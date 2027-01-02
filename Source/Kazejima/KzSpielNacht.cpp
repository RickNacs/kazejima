/* Tageslauf, Autotreffen und Fotomodus */
#include "KzSpiel.h"
#include "KzFoto.h"
#include "KzLebenAktor.h"
#include "KzMenue.h"
#include "KzNacht.h"
#include "KzRauch.h"
#include "KzTon.h"
#include "KzTreffen.h"
#include "Async/Async.h"
#include "Camera/CameraComponent.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "GameFramework/PlayerController.h"
#include "HAL/FileManager.h"
#include "IImageWrapper.h"
#include "IImageWrapperModule.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/CommandLine.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Modules/ModuleManager.h"
#include "HighResScreenshot.h"
#include "UnrealClient.h"
#include "Windows/WindowsHWrapper.h"
#include "Windows/AllowWindowsPlatformTypes.h"
#include <shlobj.h>
#include "Windows/HideWindowsPlatformTypes.h"
using namespace Kz;
DEFINE_LOG_CATEGORY_STATIC(LogKzF, Log, All);

/* ---------- Tageslauf: eine Spielstunde dauert 30 Sekunden, ein Tag also 12 Minuten. Die Uhr läuft nur beim Fahren ---------- */
void AKzWagen::ZeitZeigen() { if (Stand.Zeit == FKzZeit::Wechsel) Tageszeit.Uhrzeit(Stand.Uhr, true); else Tageszeit.Fest(Stand.Zeit); }
void AKzWagen::ZeitWaehlen(int32 Z) { Stand.Zeit = Z; Stand.Sichern(); ZeitZeigen(); if (Menue) Menue->Auffrischen(); WetterBild(0); }
void AKzWagen::TagLauf(double Dt)
{
	if (Stand.Zeit != FKzZeit::Wechsel || Lage == 1 || (Tageszeit.Dunkel() && !Rennen && TreffAkt && (TreffAkt->Laeuft() || Laenge(Auto.X - TreffAkt->Platz.X, Auto.Z - TreffAkt->Platz.Z) < 60))) return; // beim Autotreffen wartet die Uhr, damit dort nicht mitten in der Show der Morgen kommt
	const double A = Stand.Uhr, B = Stand.Uhr = fmod(A + Dt / 30, 24); Tageszeit.Uhrzeit(B, false); if (floor(A * 3) != floor(B * 3)) Stand.Sichern(); if (Lage != 0) return;
	if (A < 17.6 && B >= 17.6) Punkte(TEXT("Die Sonne geht unter"), TEXT("Bald gehen die Laternen an"), 2.6); if (A < 5.6 && B >= 5.6) Punkte(TEXT("Die Sonne geht auf"), TEXT("Ein neuer Tag beginnt"), 2.6);
}

/* ---------- Autotreffen ---------- */
void AKzWagen::TreffenSchritt(double Dt)
{
	if (!TreffAkt) return; AKzTreffen::FUmfeld U; U.Ich = &Auto; U.Stand = &Stand; U.bFrei = Lage == 0 && !bWerk; U.bRennen = Rennen.IsValid(); U.bHupe = bHupe; if (Ton && Ton->Kern) U.Schlag = Ton->Kern->Schlag.load(); U.Sagen = [this](const FString& T, const FString& S, double L) { Sagen(T, S, L); }; U.Punkte = [this](const FString& T, const FString& S, double L) { Punkte(T, S, L); }; U.Klang = [this](const TCHAR* N) { if (Ton) Ton->Spielen(N); }; U.Feier = [this] { Rauch->Konfetti(Auto.X, Auto.Y, Auto.Z); };
	TreffAkt->Schritt(Dt, Tageszeit, Cam->GetComponentLocation(), U); if (Ton) Ton->bKlub = TreffAkt->bMusik && !bWerk;
}
void AKzWagen::TreffenKreis()
{
	if (!TreffAkt || Auftrag.Laeuft() || TreffAkt->Laeuft()) return; const double D = Laenge(Auto.X - TreffAkt->Platz.X, Auto.Z - TreffAkt->Platz.Z), V = Auto.Tempo(); if (D > 26) return; if (!Tageszeit.Dunkel()) { if (D < 12 && V < 14) Tipp(TEXT("Das Autotreffen ist nur nachts")); return; } if (D > AKzTreffen::R) return;
	if (V < 2.2 && Auto.Bo < .1) { KreisText = TEXT("Dein Auto zeigen"); KreisTun = [this] { AKzTreffen::FUmfeld U; U.Sagen = [this](const FString& T, const FString& S, double L) { Sagen(T, S, L); }; U.Klang = [this](const TCHAR* N) { if (Ton) Ton->Spielen(N); }; TreffAkt->Zeigen(U); }; } else if (V < 14) Tipp(TEXT("Anhalten und dein Auto zeigen"));
}

/* ---------- Fotomodus: das Spiel steht still, die Kamera fliegt frei um das Auto ---------- */
static double VonBlick(double F) { return Klemm(100 * log(F / 88) / log(12 / 88.), 0, 100); } // Zoom 0 bis 100 ist ein Blickwinkel von 88 bis 12 Grad
static double Seiten() { FVector2D V(1920, 1080); if (GEngine && GEngine->GameViewport) GEngine->GameViewport->GetViewportSize(V); return V.Y > 1 ? V.X / V.Y : 1.78; }
void AKzWagen::FotoAuf()
{
	if (bFoto || Blendet() || bWerk || Lage == 1 || Lage == 3 || !FotoFeld) return; FFoto& F = Foto; const int32 Nr = F.Nr, Fi = F.Filter; F = FFoto(); F.Nr = Nr; F.Filter = Fi; F.bPause = bPause; if (!bPause) { OrtMerken(); Stand.Sichern(); } bPause = bFoto = true; GeistT = 0; Modell.Zeigen(true); if (Menue) Menue->Auf(SKzMenue::Keins); MausAn(true); F.Vor = Cam->GetComponentTransform(); F.VorF = Cam->FieldOfView;
	const FVector P = Cam->GetComponentLocation() / 100, R = Cam->GetForwardVector(); F.X = P.X; F.Y = P.Z; F.Z = P.Y; F.Yaw = F.DYaw = atan2(R.X, R.Y); F.Nick = F.DNick = asin(Klemm(R.Z, -1, 1)); F.Zoom = VonBlick(FMath::RadiansToDegrees(2 * atan(tan(FMath::DegreesToRadians(Cam->FieldOfView / 2)) / Seiten()))); const double D = Laenge(F.X - Auto.X, F.Z - Auto.Z); if (D < 3.2 || D > 60) FotoZumAuto(); FotoFeld->Auf(); FotoStellen();
}
void AKzWagen::FotoZu()
{
	if (!bFoto) return; bFoto = false; Foto.MeldT = 0; Cam->SetWorldTransform(Foto.Vor); Cam->SetFieldOfView(Foto.VorF); Cam->PostProcessSettings.WeightedBlendables.Array.Reset(); FotoFeld->Zu(); if (Foto.bPause) { if (Menue) Menue->Auf(SKzMenue::Pause); } else { bPause = false; MausAn(false); }
}
void AKzWagen::FotoZielen() { FFoto& F = Foto; const double Dx = Auto.X - F.X, Dy = Auto.Yv + .6 - F.Y, Dz = Auto.Z - F.Z; F.Yaw = F.DYaw = atan2(Dx, Dz); F.Nick = F.DNick = atan2(Dy, Laenge(Dx, Dz)); }
void AKzWagen::FotoZumAuto() { FFoto& F = Foto; const double A = Auto.Yaw + .55; F.X = Auto.X - sin(A) * 7; F.Z = Auto.Z - cos(A) * 7; F.Y = Auto.Yv + 2; F.Schraeg = 0; F.Zoom = VonBlick(50); FotoPlatz(F.X, F.Z); FotoZielen(); }
/* Boden, Hauswände und das eigene Auto halten die Kamera auf */
void AKzWagen::FotoPlatz(double Nx, double Nz)
{
	FFoto& F = Foto; const double D = Laenge(Nx - Auto.X, Nz - Auto.Z); if (D > 140) { Nx = Auto.X + (Nx - Auto.X) * 140 / D; Nz = Auto.Z + (Nz - Auto.Z) * 140 / D; }
	auto Zu = [&](double A, double B) { const double Ex = A - Auto.X, Ez = B - Auto.Z, S = sin(Auto.Yaw), K = cos(Auto.Yaw); return Verdeckt(A, F.Y, B) || (FMath::Abs(Ex * S + Ez * K) < Auto.S.L / 2 + .25 && FMath::Abs(Ex * K - Ez * S) < 1.2 && F.Y < Auto.Yv + 1.75 && F.Y > Auto.Yv - .5); };
	if (!Zu(Nx, Nz) || Zu(F.X, F.Z)) { F.X = Nx; F.Z = Nz; } else if (!Zu(Nx, F.Z)) F.X = Nx; else if (!Zu(F.X, Nz)) F.Z = Nz; const FKzBoden B = Insel->Welt.Boden(F.X, F.Z); const double G = FMath::Max(B.St && B.Rampe < 0 && F.Y < B.Y - 1.5 ? B.By : B.Y, 0.) + .3; F.Y = Klemm(F.Y, G, FMath::Max(G, Auto.Y + 90));
}
void AKzWagen::FotoStellen()
{
	const FFoto& F = Foto; const double C = cos(F.Nick); FRotator R = FVector(sin(F.Yaw) * C, cos(F.Yaw) * C, sin(F.Nick)).Rotation(); R.Roll = F.Schraeg; Cam->SetWorldLocationAndRotation(Ort(F.X, F.Y, F.Z), R); Cam->SetFieldOfView(FMath::RadiansToDegrees(2 * atan(tan(FMath::DegreesToRadians(FotoBlick(F.Zoom)) / 2) * Seiten()))); Versatz = 0;
	auto& L = Cam->PostProcessSettings.WeightedBlendables.Array; if (F.Filter && WegDaten && WegDaten->MFilter) { if (!FilterStoff) FilterStoff = UMaterialInstanceDynamic::Create(WegDaten->MFilter, this); FilterStoff->SetScalarParameterValue(TEXT("Art"), F.Filter); if (!L.Num()) L.Add(FWeightedBlendable(1, FilterStoff)); } else L.Reset(); WetterBild(0);
}
void AKzWagen::FotoLauf(double Dt)
{
	const FKey FotoTaste = Stand.Tasten.Um(EKeys::B, false); static const TSet<FKey> Fest = { EKeys::W, EKeys::A, EKeys::S, EKeys::D, EKeys::Q, EKeys::E, EKeys::R, EKeys::SpaceBar, EKeys::Up, EKeys::Down, EKeys::Left, EKeys::Right, EKeys::LeftShift, EKeys::RightShift }; // im Fotomodus bleiben die Tasten zum Fliegen fest
	FFoto& F = Foto; F.Blitz = FMath::Max(0., F.Blitz - Dt * .85 / .38); F.MeldT -= Dt; if (F.Warte > 0 && (F.Warte -= Dt) <= 0) FotoFertig({}, 1, 1); if (Ton) Ton->Bild(Dt, Auto, {}, 0, 0, 1, 0, false, false); if (NeuRoh(EKeys::Escape) || (NeuRoh(FotoTaste) && !Fest.Contains(FotoTaste)) || NeuRoh(EKeys::P) || NeuRoh(EKeys::Gamepad_FaceButton_Right)) { FotoZu(); return; } if (NeuRoh(EKeys::R)) FotoZumAuto(); if (NeuRoh(EKeys::SpaceBar) || NeuRoh(EKeys::Enter) || NeuRoh(EKeys::Gamepad_FaceButton_Bottom)) FotoKnipsen();
	auto An = [this](const FKey& A, const FKey& B) { return TasteRoh(A) || TasteRoh(B) ? 1. : 0.; }; double W[3] = { An(EKeys::D, EKeys::Right) - An(EKeys::A, EKeys::Left), (TasteRoh(EKeys::E) ? 1. : 0.) - (TasteRoh(EKeys::Q) ? 1. : 0.), An(EKeys::W, EKeys::Up) - An(EKeys::S, EKeys::Down) };
	if (const APlayerController* C = Cast<APlayerController>(GetController())) { auto A = [C](const FKey& K) { const double V = C->GetInputAnalogKeyState(K); return FMath::Abs(V) > .14 ? V : 0; }; const double S = FotoBlick(F.Zoom) / 58; F.DYaw -= A(EKeys::Gamepad_RightX) * 2.2 * S * Dt; F.DNick = Klemm(F.DNick + A(EKeys::Gamepad_RightY) * 1.7 * S * Dt, -1.5, 1.5); W[0] += A(EKeys::Gamepad_LeftX); W[1] += A(EKeys::Gamepad_RightTriggerAxis) - A(EKeys::Gamepad_LeftTriggerAxis); W[2] += A(EKeys::Gamepad_LeftY); }
	const double L = FMath::Max(1., FVector(W[0], W[1], W[2]).Size()), Sp = An(EKeys::LeftShift, EKeys::RightShift) > 0 ? 28 : 8, K = 1 - exp(-9 * Dt), M = 1 - exp(-22 * Dt); for (int32 i = 0; i < 3; i++) { F.V[i] += (W[i] / L * Sp - F.V[i]) * K; if (FMath::Abs(F.V[i]) < .002) F.V[i] = 0; }
	F.Yaw += (F.DYaw - F.Yaw) * M; F.Nick += (F.DNick - F.Nick) * M; const double S = sin(F.Yaw), C = cos(F.Yaw); F.Y += F.V[1] * Dt; FotoPlatz(F.X + (S * F.V[2] - C * F.V[0]) * Dt, F.Z + (C * F.V[2] + S * F.V[0]) * Dt); FotoStellen();
}
static FString FotoOrdner()
{
	if (FParse::Param(FCommandLine::Get(), TEXT("KzTest"))) return FPaths::ConvertRelativePathToFull(FPaths::ProjectSavedDir() / TEXT("Bilder/Foto")); // Prüflauf: nicht in die Bilder des Nutzers
	FString O; PWSTR P = nullptr; if (SUCCEEDED(SHGetKnownFolderPath(FOLDERID_Pictures, 0, nullptr, &P))) O = FString(P); if (P) CoTaskMemFree(P); return O.IsEmpty() ? O : O / TEXT("Kazejima");
}
void AKzWagen::FotoKnipsen()
{
	FFoto& F = Foto; if (!bFoto || F.bLaeuft) return; F.bLaeuft = true; F.Blitz = .85; if (Ton) Ton->Spielen(TEXT("knips")); FotoStellen(); const double As = Seiten(); const int32 Lang = GrafikStufe > 1 ? 3840 : 2560, B = As >= 1 ? Lang : FMath::RoundToInt32(Lang * As), H = As >= 1 ? FMath::RoundToInt32(Lang / As) : Lang;
	// das normale Spielbild, nur größer: so sieht das Foto genauso aus wie auf dem Schirm, ohne Leiste
	UGameViewportClient* G = GEngine ? GEngine->GameViewport : nullptr; F.Warte = 6; if (FotoGriff.IsValid()) UGameViewportClient::OnScreenshotCaptured().Remove(FotoGriff);
	FotoGriff = UGameViewportClient::OnScreenshotCaptured().AddWeakLambda(this, [this](int32 Br, int32 Ho, const TArray<FColor>& Bi) { if (Foto.Warte <= 0) return; Foto.Warte = 0; TArray<FColor> Px = Bi; for (FColor& C : Px) C.A = 255; if (Px.Num() != Br * Ho) Px.Reset(); FotoFertig(MoveTemp(Px), Br, Ho); }); // bleibt angemeldet: Abmelden von innen würde seine eigenen Daten löschen
	FHighResScreenshotConfig& Ko = GetHighResScreenshotConfig(); Ko.SetHDRCapture(false); if (!G || !G->Viewport || !Ko.SetResolution(B, H) || !G->Viewport->TakeHighResScreenShot()) F.Warte = .01;
}
/* Als Datei speichern: läuft nebenher, damit nichts stockt */
void AKzWagen::FotoFertig(TArray<FColor>&& Px, int32 B, int32 H)
{
	FFoto& F = Foto; const FString O = FotoOrdner(); if (Px.Num()) { F.Mw = 480; F.Mh = FMath::Max(1, 480 * H / B); F.Mini.SetNumUninitialized(F.Mw * F.Mh * 4); for (int32 y = 0; y < F.Mh; y++) for (int32 x = 0; x < F.Mw; x++) { const int32 X0 = x * B / F.Mw, Y0 = y * H / F.Mh, n = FMath::Max(1, B / F.Mw); int32 S[3] = {}, Z = 0; for (int32 j = 0; j < n && Y0 + j < H; j++) for (int32 i = 0; i < n && X0 + i < B; i++) { const FColor& C = Px[(Y0 + j) * B + X0 + i]; S[0] += C.B; S[1] += C.G; S[2] += C.R; Z++; } uint8* A = &F.Mini[(y * F.Mw + x) * 4]; for (int32 k = 0; k < 3; k++) A[k] = (uint8)(S[k] / Z); A[3] = 255; } }
	auto Melden = [W = TWeakObjectPtr<AKzWagen>(this), B, H](bool b, const FString& D) { if (AKzWagen* A = W.Get()) { FFoto& Q = A->Foto; Q.bLaeuft = false; Q.Nr++; Q.MeldT = 4.5; Q.Datei = D; if (!b) Q.Mini.Reset(); Q.Text = b ? TEXT("Bild gespeichert") : TEXT("Das hat nicht geklappt"); Q.Ort = b ? TEXT("Im Ordner Bilder, Kazejima") : TEXT("Versuch es noch einmal"); UE_LOG(LogKzF, Display, TEXT("FOTO %s: %d x %d, %lld Byte"), b ? TEXT("gespeichert") : TEXT("FEHLER"), B, H, b ? IFileManager::Get().FileSize(*D) : 0); } };
	if (!Px.Num() || O.IsEmpty()) { Melden(false, FString()); return; } TSharedPtr<IImageWrapper> J = FModuleManager::LoadModuleChecked<IImageWrapperModule>(TEXT("ImageWrapper")).CreateImageWrapper(EImageFormat::JPEG); const FString D = O / (TEXT("Kazejima ") + FDateTime::Now().ToString(TEXT("%Y-%m-%d %H.%M.%S")) + TEXT(".jpg"));
	Async(EAsyncExecution::ThreadPool, [J, Px = MoveTemp(Px), B, H, O, D, Melden] { bool b = J.IsValid() && J->SetRaw(Px.GetData(), (int64)Px.Num() * 4, B, H, ERGBFormat::BGRA, 8); if (b) { IFileManager::Get().MakeDirectory(*O, true); b = FFileHelper::SaveArrayToFile(J->GetCompressed(95), *D); } AsyncTask(ENamedThreads::GameThread, [Melden, b, D] { Melden(b, D); }); });
}
