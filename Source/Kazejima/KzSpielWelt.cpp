#include "KzSpiel.h"
#include "KzBewegt.h"
#include "KzGrosseKarte.h"
#include "KzInselDaten.h"
#include "KzLebenAktor.h"
#include "KzMenue.h"
#include "KzNacht.h"
#include "KzRauch.h"
#include "KzTon.h"
#include "KzTreffen.h"
#include "KzWegweiser.h"
#include "Camera/CameraComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/SceneCaptureComponent2D.h"
#include "Components/SkyLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/TextureRenderTarget2D.h"
#include "GameFramework/PlayerController.h"
using namespace Kz;
DEFINE_LOG_CATEGORY_STATIC(LogKzW, Log, All);

/* ---------- Wetter ---------- */
void AKzInsel::Tageslicht(const FKzZeit& Z)
{
	if (Z.Nr == AltNr || !Licht) return; AltNr = Z.Nr; const double K = Z.Regen; const bool bMi = bMiamiK; Licht->SetWorldRotation((-FVector(Z.Licht.X, Z.Licht.Z, Z.Licht.Y)).Rotation()); Licht->SetLightColor(Z.Sonne); Licht->SetIntensity(LichtI * Z.SonneI / (bMi ? 1.6 : 1.5) * Z.Exp);
	const FLinearColor S = Z.Himmel, S0(FColor::FromHex(TEXT("cfe4ff"))); Himmelslicht->SetLightColor(FLinearColor(S.R / S0.R, S.G / S0.G, S.B / S0.B)); Himmelslicht->SetIntensity(HimmelI * Z.HimmelI / .74 * Z.Exp); if (Z.W[2] > Z.W[0]) Himmelslicht->SetCubemapBlend(Daten->UmgebungA, Daten->UmgebungN, Z.W[2] / (Z.W[1] + Z.W[2])); else Himmelslicht->SetCubemapBlend(Daten->Umgebung, Daten->UmgebungA, Z.W[1] / (Z.W[0] + Z.W[1])); // vom Boden kommt abends und nachts weniger Licht
	Nebel->SetFogDensity(.009 * (bMi ? 2500 : 1900) / Z.FernT * pow(.034 / .009, K)); Nebel->SetStartDistance(Misch(bMi ? 28000 * Z.NahT / 280 : 20000 * Z.NahT / 230, 3500, K)); Nebel->SetFogMaxOpacity(Misch(.85, 1, K)); Nebel->SetFogInscatteringColor(Z.Hor * .9f); const bool b = K < .8; for (UStaticMeshComponent* C : Wolken) if (C->IsVisible() != b) C->SetVisibility(b);
}
void AKzWagen::WetterWaehlen(int32 W) { Stand.Wetter = W; Stand.Sichern(); Wetter.Setzen(W, bPause); if (Menue) Menue->Auffrischen(); WetterBild(0); }
void AKzWagen::WetterBild(double Dt)
{
	Tageszeit.Rechnen(Wetter.Regen); Insel->Tageslicht(Tageszeit); FKzModell::Ruhe = .3 + .7 * Tageszeit.Nacht; AKzRauch::Nacht = Tageszeit.Nacht; if (NachtAkt) NachtAkt->Bild(Dt, Tageszeit, Cam->GetComponentLocation(), Auto, bWerk ? AKzNacht::Halle : Lage == 1 ? AKzNacht::Aus : AKzNacht::Fahrt); Insel->WolkenDrehen(Dt); if (Bewegt) { Bewegt->Bild(Dt, NachtAkt ? NachtAkt->Uhr : 0, Cam->GetComponentLocation(), Tageszeit); if (NachtAkt && Bewegt->bRadLicht) NachtAkt->RadDrehen(Bewegt->RadLicht); } const double Bl = log2(Wetter.Belichtung(Tageszeit.Dunkel())); if (Cam->PostProcessSettings.AutoExposureBias != Bl) Cam->PostProcessSettings.AutoExposureBias = Bl; if (WetterAkt) WetterAkt->Bild(Dt, Wetter, Tageszeit, Cam->GetComponentLocation(), Stand.bMiami); if (Leben) Leben->Regen = Wetter.Regen; if (Ton) { Ton->Regen = Wetter.Regen; }
}
void AKzWagen::WetterSchritt(double Dt)
{
	Wetter.Schritt(Dt, Rennen.IsValid()); if (Wetter.Melden && Lage == 0 && !bWerk) Punkte(Wetter.Melden > 0 ? TEXT("Es regnet") : TEXT("Der Regen hört auf"), Wetter.Melden > 0 ? TEXT("Die Straße wird rutschig") : TEXT("Die Straße trocknet langsam"), 2.6);
	if (Wetter.Donner >= 0 && Ton && !bWerk && (Lage == 0 || Lage == 2 || Lage == 3)) Ton->Spielen(Wetter.Donner < 1.1 ? TEXT("donnernah") : Wetter.Donner < 1.9 ? TEXT("donnermittel") : TEXT("donnerfern")); Auto.Nass = Wetter.Nass; for (auto& C : GegnerAutos) C->Nass = Wetter.Nass; if (Leben) for (FKzAuto* C : Leben->Autos) if (C) C->Nass = Wetter.Nass;
}

/* ---------- Sterne, Fußball und die Glocke auf dem Gipfel ---------- */
int32 AKzWagen::SterneAlle() const { return Bewegt ? Bewegt->Sterne.Num() : 30; }
void AKzWagen::SterneUndBall(double Dt)
{
	if (!Bewegt) return; const int32 i = Bewegt->SternBei(Auto.X, Auto.Y, Auto.Z); if (i >= 0)
	{
		const FVector S = Bewegt->Sterne[i].P; Stand.Sterne.AddUnique(i); Bewegt->SterneSetzen(Stand.Sterne); Stand.Sichern(); if (Ton) Ton->Spielen(TEXT("star")); Rauch->Poof(S.X, S.Y, S.Z, 26, FLinearColor(2.2, 1.5, .3)); Auto.Nitro = 1; const int32 n = Stand.Sterne.Num(), N = SterneAlle();
		if (n >= N) { if (Ton) Ton->Spielen(TEXT("win")); Rauch->Konfetti(Auto.X, Auto.Y, Auto.Z); Sagen(TEXT("Alle Sterne gefunden!"), TEXT("Der Goldlack in der Garage ist jetzt frei"), 6); } else Sagen(FString::Printf(TEXT("Stern %d von %d"), n, N), TEXT("Nitro ist wieder voll")); UE_LOG(LogKzW, Display, TEXT("STERN %d: %d von %d"), i, n, N);
	}
	FKzBall& B = Bewegt->Ball; if (!B.bDa) return; if (B.bKick) { B.bKick = false; if (Ton) Ton->Spielen(TEXT("kick")); }
	if (B.Bild(Insel->Welt, Dt) && Laenge(Auto.X - B.X, Auto.Z - B.Z) < 160) { B.Tore++; if (Ton) Ton->Spielen(TEXT("goal")); Rauch->Konfetti(B.X, B.Y, B.Z); Sagen(TEXT("Tor!"), B.Tore > 1 ? FString::Printf(TEXT("Schon %d Tore heute"), B.Tore) : FString(TEXT("Sauber reingeschoben"))); UE_LOG(LogKzW, Display, TEXT("TOR %d"), B.Tore); }
}
void AKzWagen::GipfelKreis()
{
	if (!Bewegt || !Bewegt->GlockeFrei()) return; const double* P = Bewegt->Platz; if (Laenge(Auto.X - P[0], Auto.Z - P[1]) > P[2]) return; const double V = Auto.Tempo();
	if (V < 2.2 && Auto.Bo < .1) { KreisText = TEXT("Glocke läuten"); KreisTun = [this] { if (!Bewegt || !Bewegt->Laeuten()) return; if (Ton) Ton->Spielen(TEXT("glocke")); Punkte(TEXT("Der Wind trägt deinen Wunsch davon"), FString(), 4.2); }; } else if (V < 14) Tipp(TEXT("Anhalten für die Glocke"));
}

/* ---------- Navi und große Karte ---------- */
bool AKzWagen::NaviSetzen(double X, double Z, const FString& N) { if (Lage != 0) return false; const bool b = Navi.Setzen(X, Z, N, Auto.X, Auto.Z); if (b && Ton) Ton->Spielen(TEXT("click")); NaviHinweis = b ? FString() : FString(TEXT("Da stehst du schon")); if (Menue) Menue->Auffrischen(); return b; }
void AKzWagen::KarteAuf() { if (Lage != 0 || bWerk || Blendet() || !GrosseKarte || GrosseKarte->bOffen) return; const bool b = bPause; if (!b) PauseSetzen(true); if (!bPause) return; if (Menue) Menue->Auf(SKzMenue::Keins); GrosseKarte->Auf(b); }
void AKzWagen::KarteZu() { if (!GrosseKarte || !GrosseKarte->bOffen) return; const bool b = GrosseKarte->bPause; GrosseKarte->Zu(); if (b) { if (Menue) Menue->Auf(SKzMenue::Pause); } else PauseSetzen(false); }
void AKzWagen::NaviSchritt(double Dt)
{
	const bool bRuhe = Auftrag.Laeuft(); const FString Wohin = Navi.Name == TEXT("Deine Markierung") ? FString() : Navi.Name; if (!bRuhe && Navi.Schritt(Dt, Auto.X, Auto.Z, Auto.Yaw, CYaw) == FKzNavi::Da) { Sagen(TEXT("Ziel erreicht"), Wohin, 2.4, TEXT("到着"), true); if (Ton) Ton->Spielen(TEXT("star")); } if (Weiser) Weiser->Pfeile(Dt, Navi, Insel->Welt, Auto.Y, Auto.X, Auto.Z, !bRuhe);
}

/* ---------- Aufträge ---------- */
void AKzWagen::AuftragEinrichten()
{
	if (!Netz.Laden(FKzKarte::Daten(Stand.bMiami))) { UE_LOG(LogKzW, Error, TEXT("Straßennetz fehlt")); return; } if (!Netz.Orte.ContainsByPredicate([](const FKzOrt& O) { return O.Name == TEXT("Autotreffen"); }) && TreffAkt) { FKzOrt O = Netz.Orte[0]; O.Name = TEXT("Autotreffen"); O.X = TreffAkt->Anfahrt[0]; O.Z = TreffAkt->Anfahrt[1]; Netz.Orte.Add(O); } Navi.Start(Netz); if (!Leben) return; FKzAuftrag::FUmfeld U; U.Welt = &Insel->Welt; U.Netz = &Netz; U.Ich = &Auto; U.Leute = &Leben->Leute; U.Ys = Leben->Leben.YS; U.Y = Leben->Leben.Y; U.bMiami = Stand.bMiami; U.Fertig = &Stand.Auftraege; U.Herzen = &Stand.Herzen;
	U.Sagen = [this](const FString& T, const FString& S, double L, const TCHAR* Ja, bool bBlau) { Sagen(T, S, L, Ja, bBlau); }; U.Tipp = [this](const FString& T, double L) { Tipp(T, L); }; U.Klang = [this](const TCHAR* N) { if (Ton) Ton->Spielen(N); }; U.Sichern = [this] { Stand.Sichern(); }; U.Feier = [this] { Auto.Nitro = 1; Rauch->Konfetti(Auto.X, Auto.Y, Auto.Z); }; U.Kreis = [this](const FString& T, TFunction<void()> F) { KreisText = T; KreisTun = MoveTemp(F); }; Auftrag.Einrichten(U);
}
void AKzWagen::AuftragRuhe() { Auftrag.Stop(); if (Weiser) { Weiser->Auftraege(Auftrag, Cam->GetComponentLocation()); Weiser->Pfeile(0, Navi, Insel->Welt, Auto.Y, Auto.X, Auto.Z, false); } }

/* ---------- Blitzer ---------- */
void AKzWagen::Radar(double Dt)
{
	for (FKzBlitzer& B : Netz.Blitzer)
	{
		if (B.T > 0) B.T -= Dt; const double Dx = Auto.X - B.Tx, Dz = Auto.Z - B.Tz; if (FMath::Abs(Dx) > 40 || FMath::Abs(Dz) > 40) { B.bS = false; continue; } const double S = Dx * B.Dx + Dz * B.Dz, L = FMath::Abs(Dx * B.Dz - Dz * B.Dx), War = B.S; const bool bWar = B.bS; B.S = S; B.bS = true;
		if (!bWar || War >= 0 || S < 0 || L > B.W * .75 || B.T > 0) continue; const int32 V = FMath::FloorToInt32(Auto.Tempo() * 3.6 + .5); if (V <= B.Limit + 3) continue; B.T = 4; Blitzen(B, V);
	}
}
void AKzWagen::Blitzen(const FKzBlitzer& B, int32 V)
{
	const FString Id = (Stand.bMiami ? TEXT("m") : TEXT("")) + FString::FromInt(B.Id); const double Alt = Stand.Radar.FindRef(Id); const bool bRek = V > Alt; if (bRek) { Stand.Radar.Add(Id, V); Stand.Sichern(); } FotoV = V; FotoText = FString::Printf(TEXT("%s, erlaubt %d"), *B.Name, B.Limit) + (bRek && Alt > 0 ? TEXT(". Neuer Rekord!") : TEXT("")); FotoLeiste = FString::Printf(TEXT("%d km/h   %s   %s"), V, *B.Name, *Stand.SchildText(Spec())); FotoT = 3.6; FotoNr++; BlitzWeiss = .8; if (Ton) Ton->Spielen(TEXT("flash"));
	if (!FotoKam)
	{
		FotoBild = NewObject<UTextureRenderTarget2D>(this); FotoBild->RenderTargetFormat = RTF_RGBA8_SRGB; FotoBild->ClearColor = FLinearColor::Black; FotoBild->InitAutoFormat(640, 400); FotoBild->UpdateResourceImmediate(true);
		FotoKam = NewObject<USceneCaptureComponent2D>(this); FotoKam->SetMobility(EComponentMobility::Movable); FotoKam->SetUsingAbsoluteLocation(true); FotoKam->SetUsingAbsoluteRotation(true); FotoKam->SetupAttachment(Wurzel); FotoKam->bCaptureEveryFrame = FotoKam->bCaptureOnMovement = false; FotoKam->CaptureSource = SCS_FinalColorLDR; FotoKam->TextureTarget = FotoBild; FotoKam->bAlwaysPersistRenderingState = false; FotoKam->RegisterComponent();
	}
	const double D = Laenge(Auto.X - B.X, Auto.Z - B.Z), F = Klemm(FMath::RadiansToDegrees(2 * atan(1.65 / FMath::Max(D, .5))), 5, 80); FotoKam->PostProcessSettings = Cam->PostProcessSettings; FotoKam->PostProcessSettings.AutoExposureBias = log2(1.35); FotoKam->PostProcessBlendWeight = 1; const FVector P = Ort(B.X, B.Y + .5, B.Z); FotoKam->SetWorldLocationAndRotation(P, (Ort(Auto.X, Auto.Y + .7, Auto.Z) - P).Rotation()); FotoKam->FOVAngle = FMath::RadiansToDegrees(2 * atan(tan(FMath::DegreesToRadians(F) / 2) * 1.6)); Zeigen(0); FotoKam->CaptureScene(); Auftrag.Geblitzt(B, V); UE_LOG(LogKzW, Display, TEXT("BLITZER %s: %d km/h, Rekord vorher %.0f"), *B.Name, V, Alt);
}
