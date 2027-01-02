#include "KzSpiel.h"
#include "KzBewegt.h"
#include "KzLebenAktor.h"
#include "KzMenue.h"
#include "KzRauch.h"
#include "KzStart.h"
#include "KzTon.h"
#include "KzTreffen.h"
#include "KzWerkstatt.h"
#include "Camera/CameraComponent.h"
#include "Engine/AssetManager.h"
#include "Engine/StreamableManager.h"
#include "GameFramework/GameUserSettings.h"
#include "GameFramework/PlayerController.h"
#include "HttpModule.h"
#include "Interfaces/IHttpRequest.h"
#include "Interfaces/IHttpResponse.h"
#include "Dom/JsonObject.h"
#include "HAL/FileManager.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
using namespace Kz;
DEFINE_LOG_CATEGORY_STATIC(LogKzSt, Log, All);

/* ---------- Laden ---------- */
/* Jeder Schritt steht erst zwei Bilder lang auf dem Schirm, bevor er rechnet: so bleibt das Ladebild nie leer */
void AKzWagen::LadeLauf()
{
	const FLade& S = LadeListe[LadeN]; if (LadeWarte == 0 && Lade) Lade->Stand(S.T, S.P); if (++LadeWarte <= 2) return; const TFunction<bool()> F = S.Tun; if (!F()) return; LadeWarte = 0; if (++LadeN < LadeListe.Num()) return; LadeListe.Reset(); LadeN = 0; LadeText.Reset(); if (Lade) Lade->Zu();
}
/* Holt die Kartendaten im Hintergrund von der Platte, dabei rollt das kleine Auto weiter */
TFunction<bool()> AKzWagen::Vorladen(bool bMi, double P0, double P1)
{
	struct FV { TSharedPtr<FStreamableHandle> H; double T0 = 0; }; const TSharedRef<FV> V = MakeShared<FV>(); return [=, this]
	{
		if (V->T0 == 0) { V->T0 = FPlatformTime::Seconds(); TArray<FSoftObjectPath> L = { FSoftObjectPath(TEXT("/Game/Insel/AutoDaten.AutoDaten")), FSoftObjectPath(TEXT("/Game/Insel/WegDaten.WegDaten")) }; for (const TCHAR* N : { TEXT("InselDaten"), TEXT("LebenDaten"), TEXT("RennDaten"), TEXT("AutoDaten") }) L.AddUnique(FSoftObjectPath(FKzKarte::Pfad(bMi, N))); V->H = UAssetManager::GetStreamableManager().RequestAsyncLoad(L); }
		const double T = FPlatformTime::Seconds() - V->T0, q = FMath::Max(V->H ? V->H->GetProgress() * .9 : 1., 1 - exp(-T / 2.5)); static const TCHAR* Tx[2][6] = { { TEXT("Insel wird aufgeschüttet"), TEXT("Straßen werden geteert"), TEXT("Meer wird eingelassen"), TEXT("Rasen wird ausgerollt"), TEXT("Ideallinie wird gesucht"), TEXT("Rampen werden aufgestellt") }, { TEXT("Costa Brisa taucht aus dem Meer auf"), TEXT("Straßen werden geteert"), TEXT("Der Ozean wird eingelassen"), TEXT("Strand wird aufgeschüttet"), TEXT("Ideallinie wird gesucht"), TEXT("Brücken werden gespannt") } };
		if (Lade) Lade->Stand(LadeText.IsEmpty() ? FString(Tx[bMi][FMath::Clamp((int32)(q * 6), 0, 5)]) : LadeText, P0 + (P1 - P0) * q); if (V->H && !V->H->HasLoadCompleted() && T < 60) return false; if (V->H) { TArray<UObject*> L; V->H->GetLoadedAssets(L); for (UObject* O : L) if (O) Behalten.AddUnique(O); } UE_LOG(LogKzSt, Display, TEXT("VORGELADEN in %.2f s"), T); return true;
	};
}

/* ---------- Hauptmenü ---------- */
void AKzWagen::FreiGruss() { const int32 n = SterneAlle() - Stand.Sterne.Num(); Sagen(TEXT("Freie Fahrt"), n > 0 ? FString::Printf(TEXT("Noch %d %s versteckt. In der Stadt gibt es Aufträge"), n, n == 1 ? TEXT("Stern ist") : TEXT("Sterne sind")) : FString(TEXT("In der Stadt warten Aufträge auf dich")), 3.2, TEXT("出発")); }
void AKzWagen::MenueAuf() { Blenden([this] { MenueZeigen(); }); }
void AKzWagen::MenueZeigen()
{
	Aufraeumen(); const double* S = Insel->Welt.Start; bWerk = bProbe = bPause = bVomMenue = false; PauseTitel.Reset(); MeldungT = PktZeit = 0; Lage = 4; if (Werkstatt) Werkstatt->SetVisibility(EVisibility::Collapsed); Auto.Stellen(S[0], S[1], S[2]); for (int32 i = 0; i < 3; i++) Heim[i] = S[i]; Heim[3] = Auto.Y + .1; Stand.bOrt = false; Stand.Sichern(); Orb = S[2] + 2.55; Sw = 0; if (Menue) Menue->Auf(SKzMenue::Keins); if (Start) Start->Auf(); MausAn(true); Schnitt(); if (!Starter.IsEmpty() && FPlatformTime::Seconds() - NetzZeit > 60) { NetzZeit = FPlatformTime::Seconds(); NeuesteHolen(nullptr); }
}
void AKzWagen::StreckenZurueck() { if (bVomMenue) MenueAuf(); else FreieFahrt(); }
/* Losfahren ohne Abblenden: die Kamera gleitet vom Menü hinter das Auto */
void AKzWagen::Losfahren()
{
	if (Blendet() || Lage != 4) return; Lage = 0; bVomMenue = false; if (Start) Start->Zu(); MausAn(false); GleitT = 0; GleitD = 1.5; Gleit[7] = 0; Auto.Nitro = 1; HilfeT = 14; if (Leben) Leben->Rennen(false, {}, Auto.X, Auto.Z); Auftrag.Start(); Schnitt(); FreiGruss();
}
void AKzWagen::MenueBild(double Dt)
{
	if (!Blendet() && !(Dialog && Dialog->Art() != SKzDialog::Keins)) { if (Neu(EKeys::Left) || Neu(EKeys::Gamepad_DPad_Left)) Weiterreisen(-1); if (Neu(EKeys::Right) || Neu(EKeys::Gamepad_DPad_Right)) Weiterreisen(1); Schnelltasten(false); if (Neu(EKeys::Gamepad_FaceButton_Left)) StreckenwahlAuf(); if (Neu(EKeys::Gamepad_FaceButton_Top)) WerkstattAuf(); if (Neu(EKeys::Enter) || Neu(EKeys::Gamepad_FaceButton_Bottom)) { Losfahren(); if (Lage != 4) return; } }
	Auto.In = FKzEingabe(); const int32 n = FMath::Max(1, (int32)ceil(Dt * 120 - .01)); for (int32 q = 0; q < n; q++) { Auto.Lenken(0, Dt / n, false); Auto.Schritt(Dt / n); } Auto.LandV = Auto.StossV = 0; Auto.bDing = false;
	Insel->DingeBewegen(Dt, Auto.X, Auto.Z); Zeigen(Dt); Kamera(Dt); WetterBild(Dt); TreffenSchritt(Dt); const FVector Ka = Cam->GetComponentLocation(), Re = Cam->GetRightVector(); Rauch->Bild(Dt, Ka); if (Leben) Leben->Bild(Dt, Auto, Ka, false); if (Ton) Ton->Bild(Dt, Auto, {}, Ka.X / 100, Ka.Y / 100, Re.X, Re.Y, false, false);
}
/* Das Auto steht in der freien Fläche zwischen Schildern und Garage, die Kamera schwenkt langsam hin und her */
void AKzWagen::MenueKamera(double Dt, const FVector2D& V)
{
	const FKzAuto& c = Auto; const double q = V.Y / SKzFlaeche::HOCH, X0 = Start ? Start->RandLinks() * q : 0, Y1 = Start ? Start->RandUnten() * q : V.Y, Zi = FMath::Min((V.X - X0) * .66, Y1 * 1.75), D = Klemm(4.7 * V.Y / (2 * tan(FMath::DegreesToRadians(19.)) * FMath::Max(60., Zi)), 6.5, 22), As = V.Y > 1 ? V.X / V.Y : 1.78; Sw += Dt; Orb += cos(Sw * .17) * .12 * Dt; Versatz = ((X0 + V.X) / 2) / V.X - .5; VersatzY = Y1 / 2 / V.Y - .5;
	CY = FMath::Abs(c.Yv - CY) > 3 ? c.Yv : Nach(CY, c.Yv, 9, Dt); FVector Po(c.X - sin(Orb) * D, CY + 1.5, c.Z - cos(Orb) * D); Po.Y = FMath::Max(Po.Y, Insel->Welt.Boden(Po.X, Po.Z).Y + .7); const FVector Bl(c.X, CY + .62, c.Z); Cam->SetWorldLocationAndRotation(Ort(Po.X, Po.Y, Po.Z), (Ort(Bl.X, Bl.Y, Bl.Z) - Ort(Po.X, Po.Y, Po.Z)).Rotation()); Cam->SetFieldOfView(FMath::RadiansToDegrees(2 * atan(tan(FMath::DegreesToRadians(19.)) * As))); const double G[7] = { Orb, D, Po.Y - CY, .62, 38, Versatz, VersatzY }; for (int32 i = 0; i < 7; i++) Gleit[i] = G[i];
}
void AKzWagen::Gleiten(double Dt, FVector& Po, FVector& Bl, double& F)
{
	GleitT = FMath::Min(1., GleitT + Dt / GleitD); const FKzAuto& c = Auto; const double k = Weich(0, 1, GleitT), A1 = atan2(c.X - Po.X, c.Z - Po.Z), A = Gleit[0] + WinkelDiff(A1, Gleit[0]) * k, D = Misch(Gleit[1], Laenge(c.X - Po.X, c.Z - Po.Z), k), La = Misch(Gleit[7], (Bl.X - c.X) * sin(A1) + (Bl.Z - c.Z) * cos(A1), k); Po = FVector(c.X - sin(A) * D, CY + Misch(Gleit[2], Po.Y - CY, k), c.Z - cos(A) * D); Bl = FVector(c.X + sin(A) * La, CY + Misch(Gleit[3], Bl.Y - CY, k), c.Z + cos(A) * La); F = Misch(Gleit[4], F, k); Versatz = Gleit[5] * (1 - k); VersatzY = Gleit[6] * (1 - k);
}

/* ---------- Kleinigkeiten ---------- */
void AKzWagen::MusikAnAus() { if (!Ton) return; if (Ton->LautM) { Ton->LautAlt = Ton->LautM; Ton->LautM = 0; } else Ton->LautM = Ton->LautAlt; Ton->Merken(); if (Start) Start->Auffrischen(); if (Menue) Menue->Auffrischen(); }
void AKzWagen::GrafikWaehlen(int32 k, bool bGewaehlt) { if (k == 3 && bGewaehlt) Stand.GrafikA = 2; AutoS = AutoN = AutoZu = 0; Grafik(k == 3 ? Stand.GrafikA : k); if (k == 3) Sagen(TEXT("Grafik: Auto")); if (Stand.Grafik != k) { Stand.Grafik = k; Stand.Sichern(); } if (Menue) Menue->Auffrischen(); }
void AKzWagen::Vollbild()
{
	UGameUserSettings* U = GEngine ? GEngine->GetGameUserSettings() : nullptr; if (!U) return; const bool bFenster = U->GetFullscreenMode() == EWindowMode::Windowed; const FIntPoint De = U->GetDesktopResolution(); U->SetFullscreenMode(bFenster ? EWindowMode::WindowedFullscreen : EWindowMode::Windowed); U->SetScreenResolution(bFenster ? De : FIntPoint(De.X * 3 / 4, De.Y * 3 / 4)); U->ApplyResolutionSettings(false); if (!bTest) U->SaveSettings();
}
FString AKzWagen::LageText() const
{
	static const TCHAR* Z[4] = { TEXT("Tag"), TEXT("Abend"), TEXT("Nacht"), TEXT("Tag und Nacht wechseln") }, * G[3] = { TEXT("niedrig"), TEXT("mittel"), TEXT("hoch") }; return FString::Printf(TEXT("Version %s, %s, %s, %s, Ort %d/%d, %s, %s, Grafik %s"), *SKzDialog::Version(), Stand.bMiami ? TEXT("Costa Brisa") : TEXT("Kazejima"), *Spec().Name, Rennen ? *(TEXT("Rennen ") + Rennen->T->Name) : Lage == 4 ? TEXT("Menü") : TEXT("Freie Fahrt"), FMath::RoundToInt32(Auto.X), FMath::RoundToInt32(Auto.Z), Z[FMath::Clamp(Stand.Zeit, 0, 3)], Auto.Nass > .1 ? TEXT("nass") : TEXT("trocken"), G[FMath::Clamp(GrafikStufe, 0, 2)]);
}
/* Nach einem Update geht einmal auf, was neu ist. Beim allerersten Spielen gibt es nichts Neues */
void AKzWagen::NeuesZeigen() { const int32 V = SKzDialog::VersionNr(), Ab = Stand.NeuV >= 0 ? Stand.NeuV : Stand.bGab ? 24 : V; if (Stand.NeuV != V) { Stand.NeuV = V; Stand.Sichern(); } if (!bTest && Ab < V && Dialog) Dialog->Auf(SKzDialog::Neues, TEXT("Das ist neu"), Ab); }

/* ---------- Aktualisieren: nur auf Knopfdruck. Das Spiel sieht nach, was es gibt; laden und tauschen macht die Kazejima.exe ---------- */
void AKzWagen::NeuesteHolen(TFunction<void(bool)> Da)
{
	FString Wo = TEXT("https://raw.githubusercontent.com/RickNacs/kazejima/main/"), P; if (FParse::Value(FCommandLine::Get(), TEXT("KzNetz="), P) && P.StartsWith(TEXT("http://127.0.0.1:"))) Wo = P; // Prüflauf: nur vom eigenen Computer
	const auto R = FHttpModule::Get().CreateRequest(); R->SetURL(Wo + FString::Printf(TEXT("version.json?t=%lld"), FDateTime::UtcNow().ToUnixTimestamp())); R->SetVerb(TEXT("GET")); R->SetHeader(TEXT("User-Agent"), TEXT("Kazejima")); R->SetTimeout(8); TWeakObjectPtr<AKzWagen> Ich(this);
	R->OnProcessRequestComplete().BindLambda([Ich, Da](FHttpRequestPtr, FHttpResponsePtr A, bool bOk) { if (!Ich.IsValid()) return; TSharedPtr<FJsonObject> J; int32 V = 0; bOk = bOk && A && A->GetResponseCode() == 200 && FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(A->GetContentAsString()), J) && J && J->TryGetNumberField(TEXT("version"), V) && V > 0; if (bOk) Ich->Neueste = V; UE_LOG(LogKzSt, Display, TEXT("NETZ ok %d, neueste %d, hier %d"), bOk, V, SKzDialog::VersionNr()); if (Ich->Start) Ich->Start->Auffrischen(); if (Da) Da(bOk); }); R->ProcessRequest();
}
bool AKzWagen::Auffrischbar() const { return !Starter.IsEmpty() || bTest; }
FString AKzWagen::UpdateText() const { return Neueste > SKzDialog::VersionNr() ? TEXT("Neue Version da!") : TEXT("Aktualisieren"); }
void AKzWagen::Aktualisieren()
{
	if (FPlatformTime::Seconds() - NetzZeit < 2) return; NetzZeit = FPlatformTime::Seconds();
	NeuesteHolen([this](bool bOk)
	{
		if (!Dialog || Lage != 4 || Blendet() || bWerk) return; /* schon losgefahren: nicht stören */ if (!bOk) { Dialog->Auf(SKzDialog::Neues, TEXT("Keine Verbindung zum Internet")); return; } if (Neueste <= SKzDialog::VersionNr()) { Dialog->Auf(SKzDialog::Neues, TEXT("Du hast schon die neueste Version")); return; }
		if (Starter.IsEmpty() || !IFileManager::Get().FileExists(*Starter)) { Dialog->Auf(SKzDialog::Neues, TEXT("Bitte über Kazejima.exe starten")); return; }
		OrtMerken(); Stand.Sichern(); if (FPlatformProcess::CreateProc(*Starter, TEXT("--aktualisieren"), true, false, false, nullptr, 0, *FPaths::GetPath(Starter), nullptr).IsValid()) FPlatformMisc::RequestExit(false); else Dialog->Auf(SKzDialog::Neues, TEXT("Das Aktualisieren ließ sich nicht starten"));
	});
}
