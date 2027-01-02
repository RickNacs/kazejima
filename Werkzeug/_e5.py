import sys; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug'); from er import er
er('Kazejima/KzTon.h',('	double Regen = 0; int32 LautG = 70','	double Regen = 0; bool bKlub = false; int32 LautG = 70'))
er('Kazejima/KzSpiel.h',
('#include "KzWetter.h"\n','#include "KzWetter.h"\n#include "KzZeit.h"\n'),
('class AKzBahn; class AKzWegweiser;','class AKzBahn; class AKzNacht; class AKzTreffen; class SKzFoto; class UMaterialInterface; class AKzWegweiser;'),
('	void Wetter(double Regen); // Licht, Himmelslicht und Nebel','	void Tageslicht(const FKzZeit& Z); // Licht, Himmelslicht und Nebel nach Uhrzeit und Regen'),
('double AltK = 0, LichtI = 0,','int32 AltNr = -1; double LichtI = 0,'),
('	UPROPERTY() TObjectPtr<UTextureRenderTarget2D> FotoBild;','''	// Tageszeit, Autotreffen und Fotomodus (KzSpielNacht.cpp)
	FKzZeit Tageszeit; TSharedPtr<SKzFoto> FotoFeld; bool bFoto = false; void ZeitWaehlen(int32 Z); void FotoAuf(); void FotoZu(); void FotoKnipsen(); void FotoZumAuto(); struct FFoto { double X = 0, Y = 0, Z = 0, Yaw = 0, Nick = 0, DYaw = 0, DNick = 0, Zoom = 30, Schraeg = 0, MeldT = 0, Blitz = 0, V[3] = {}; int32 Filter = 0, Nr = 0; bool bPause = false, bLaeuft = false; FTransform Vor; float VorF = 90; FString Text, Ort, Datei; TArray<uint8> Mini; int32 Mw = 0, Mh = 0; } Foto;
	static double FotoBlick(double Zoom) { return 88 * pow(12 / 88., Zoom / 100); }
	UPROPERTY() TObjectPtr<UTextureRenderTarget2D> FotoBild;'''),
('	UPROPERTY() TObjectPtr<AKzWetterBild> WetterAkt;','''	void ZeitZeigen(); void TagLauf(double Dt); void TreffenSchritt(double Dt); void TreffenKreis(); struct FKzTreffenHilfe; void FotoLauf(double Dt); void FotoStellen(); void FotoPlatz(double X, double Z); void FotoZielen(); void FotoFertig(TArray<FColor>&& Px, int32 B, int32 H); int32 GrafikStufe = 2;
	UPROPERTY() TObjectPtr<AKzNacht> NachtAkt;
	UPROPERTY() TObjectPtr<AKzTreffen> TreffAkt;
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> FilterStoff;
	UPROPERTY() TObjectPtr<AKzWetterBild> WetterAkt;'''),
)
er('Kazejima/KzWetter.h',('	UPROPERTY() TObjectPtr<UMaterialInterface> MBalken;','	UPROPERTY() TObjectPtr<UMaterialInterface> MBalken;\n	UPROPERTY() TObjectPtr<UMaterialInterface> MFilter; // Fotomodus'))
er('Kazejima/KzSpielWelt.cpp',
('''void AKzInsel::Wetter(double K)
{
	if (K == AltK || !Licht) return; AltK = K; auto F = [K](const TCHAR* T, const TCHAR* G) { return AKzWetterBild::Farbe(T, G, K); }; const bool bMi = bMiamiK; Licht->SetLightColor(F(TEXT("fff0d6"), TEXT("dde5ec")), false); Licht->SetIntensity(LichtI * Misch(1, .3, K));
	const FLinearColor S = F(TEXT("cfe4ff"), TEXT("c2cdd8")), S0(FColor::FromHex(TEXT("cfe4ff"))); Himmelslicht->SetLightColor(FLinearColor(S.R / S0.R, S.G / S0.G, S.B / S0.B)); Himmelslicht->SetIntensity(HimmelI * Misch(1, .92, K));
	Nebel->SetFogDensity(.009 * pow(.034 / .009, K)); Nebel->SetStartDistance(Misch(bMi ? 28000 : 20000, 3500, K)); Nebel->SetFogMaxOpacity(Misch(.85, 1, K)); Nebel->SetFogInscatteringColor(F(bMi ? TEXT("c4ecf5") : TEXT("bfe1f2"), TEXT("a3aeb7")) * .9f);''',
'''void AKzInsel::Tageslicht(const FKzZeit& Z)
{
	if (Z.Nr == AltNr || !Licht) return; AltNr = Z.Nr; const double K = Z.Regen; const bool bMi = bMiamiK; Licht->SetWorldRotation((-FVector(Z.Licht.X, Z.Licht.Z, Z.Licht.Y)).Rotation()); Licht->SetLightColor(Z.Sonne, false); Licht->SetIntensity(LichtI * Z.SonneI / (bMi ? 1.6 : 1.5) * Z.Exp);
	const FLinearColor S = Z.Himmel, S0(FColor::FromHex(TEXT("cfe4ff"))); Himmelslicht->SetLightColor(FLinearColor(S.R / S0.R, S.G / S0.G, S.B / S0.B)); Himmelslicht->SetIntensity(HimmelI * Z.HimmelI / .74 * Z.Exp); if (Z.W[2] > Z.W[0]) Himmelslicht->SetCubemapBlend(Daten->UmgebungA, Daten->UmgebungN, Z.W[2] / (Z.W[1] + Z.W[2])); else Himmelslicht->SetCubemapBlend(Daten->Umgebung, Daten->UmgebungA, Z.W[1] / (Z.W[0] + Z.W[1])); // vom Boden kommt abends und nachts weniger Licht
	Nebel->SetFogDensity(.009 * (bMi ? 2500 : 1900) / Z.FernT * pow(.034 / .009, K)); Nebel->SetStartDistance(Misch(bMi ? 28000 * Z.NahT / 280 : 20000 * Z.NahT / 230, 3500, K)); Nebel->SetFogMaxOpacity(Misch(.85, 1, K)); Nebel->SetFogInscatteringColor(Z.Hor * .9f);'''),
('Insel->Wetter(Wetter.Regen); const double Bl = log2(Wetter.Belichtung());','Tageszeit.Rechnen(Wetter.Regen); Insel->Tageslicht(Tageszeit); FKzModell::Ruhe = .3 + .7 * Tageszeit.Nacht; AKzRauch::Nacht = Tageszeit.Nacht; if (NachtAkt) NachtAkt->Bild(Dt, Tageszeit, Cam->GetComponentLocation(), Auto, bWerk ? AKzNacht::Halle : Lage == 1 ? AKzNacht::Aus : AKzNacht::Fahrt); const double Bl = log2(Wetter.Belichtung(Tageszeit.Dunkel()));'),
('WetterAkt->Bild(Dt, Wetter, Cam','WetterAkt->Bild(Dt, Wetter, Tageszeit, Cam'),
('#include "KzMenue.h"\n','#include "KzMenue.h"\n#include "KzNacht.h"\n'),
('Navi.Start(Netz); if (!Leben) return;','if (!Netz.Orte.ContainsByPredicate([](const FKzOrt& O) { return O.Name == TEXT("Autotreffen"); }) && TreffAkt) { FKzOrt O = Netz.Orte[0]; O.Name = TEXT("Autotreffen"); O.X = TreffAkt->Anfahrt[0]; O.Z = TreffAkt->Anfahrt[1]; Netz.Orte.Add(O); } Navi.Start(Netz); if (!Leben) return;'),
('#include "KzTon.h"\n','#include "KzTon.h"\n#include "KzTreffen.h"\n'),
)
er('Kazejima/KzSpiel.cpp',
('bMiamiK = bMiami; AltK = 0;','bMiamiK = bMiami; AltNr = -1;'),
('Fort(Scheunen); Fort(Bahn); Fort(Leben);','Fort(Scheunen); Fort(Bahn); Fort(TreffAkt); Fort(NachtAkt); Fort(Leben);'),
('if (!Insel->Aufbauen(bMi)) return false;','if (!Insel->Aufbauen(bMi)) return false; Tageszeit.Start(bMi); ZeitZeigen(); if (!WegDaten) WegDaten = LoadObject<UKzWegDaten>(nullptr, TEXT("/Game/Insel/WegDaten.WegDaten")); if (WegDaten) { NachtAkt = W->SpawnActor<AKzNacht>(); NachtAkt->Start(WegDaten, Insel); }'),
('if (bTest) Stand.Wetter = FKzWetter::Sonne;','if (bTest) { Stand.Wetter = FKzWetter::Sonne; Stand.Zeit = FKzZeit::Tag; FParse::Value(FCommandLine::Get(), TEXT("KzZeit="), Stand.Zeit); }'),
('WegDaten = LoadObject<UKzWegDaten>(nullptr, TEXT("/Game/Insel/WegDaten.WegDaten")); if (WegDaten) { WetterAkt','if (WegDaten) { WetterAkt'),
('if (WegDaten) Leben->SchirmLaden(WegDaten->Schirm); } else { Leben->Destroy(); Leben = nullptr; } AuftragEinrichten();','if (WegDaten) Leben->SchirmLaden(WegDaten->Schirm); } else { Leben->Destroy(); Leben = nullptr; } if (WegDaten) { TreffAkt = GetWorld()->SpawnActor<AKzTreffen>(); TreffAkt->Start(Insel->Welt, WegDaten, AutoDaten, Katalog, Leben); } AuftragEinrichten();'),
('#include "KzWerkstatt.h"\n','#include "KzWerkstatt.h"\n#include "KzNacht.h"\n#include "KzTreffen.h"\n#include "KzFoto.h"\n'),
('	if (!bPause) { MeldungT -= Dt;','	if (bFoto) { FotoLauf(Dt); return; }\n	if (!bPause) { MeldungT -= Dt;'),
('if (Neu(EKeys::T) && Lage == 0) WerkstattAuf();','if ((Neu(EKeys::T) || Neu(EKeys::G)) && Lage == 0) WerkstattAuf(); if (Neu(EKeys::B) && Lage != 3) FotoAuf();'),
('if (Neu(EKeys::X) && Lage == 0) Auftrag.Abbruch();','if (Neu(EKeys::X) && Lage == 0) Auftrag.Abbruch(); if (Neu(EKeys::T)) { ZeitWaehlen((Stand.Zeit + 1) % 4); Punkte(FKzZeit::NAMEN[Stand.Zeit], FString(), 1.1); } if (Neu(EKeys::G) && Lage == 0) WerkstattAuf(); if (Neu(EKeys::B) && !Blendet()) { FotoAuf(); return; }'),
('Insel->DingeBewegen(Dt, Auto.X, Auto.Z); Zeigen(Dt); Kamera(Dt); if (bTestKam)','TagLauf(Dt); Insel->DingeBewegen(Dt, Auto.X, Auto.Z); Zeigen(Dt); Kamera(Dt); if (bTestKam)'),
('	Rauch->Bild(Dt, Cam->GetComponentLocation()); const FVector Ka','	TreffenSchritt(Dt); Rauch->Bild(Dt, Cam->GetComponentLocation()); const FVector Ka'),
('Zeigen(Dt); Kamera(Dt); WetterBild(Dt); const FVector Ka = Cam->GetComponentLocation(); Rauch->Bild(Dt, Ka);','Zeigen(Dt); Kamera(Dt); WetterBild(Dt); TreffenSchritt(Dt); const FVector Ka = Cam->GetComponentLocation(); Rauch->Bild(Dt, Ka);'),
('Zeigen(Dt); Kamera(Dt); WetterBild(Dt); const FVector Ka = Cam->GetComponentLocation(), Re','Zeigen(Dt); Kamera(Dt); WetterBild(Dt); TreffenSchritt(Dt); const FVector Ka = Cam->GetComponentLocation(), Re'),
('bGras = k > 0;','bGras = k > 0; GrafikStufe = k;'),
('	Auftrag.Schritt(Dt);\n	if (KreisTun &&','	TreffenKreis(); Auftrag.Schritt(Dt);\n	if (KreisTun &&'),
('V->AddViewportWidgetContent(A->GrosseKarte.ToSharedRef(), 13);','V->AddViewportWidgetContent(A->GrosseKarte.ToSharedRef(), 13); A->FotoFeld = SNew(SKzFoto, A); V->AddViewportWidgetContent(A->FotoFeld.ToSharedRef(), 14);'),
)
er('Kazejima/KzMenue.cpp',
('TEXT("Werkstatt (T)"), 1,','TEXT("Werkstatt (G)"), 1,'),
('	Zeile(M, TEXT("Wetter"), Y + 25);','	Gross(M, RD, Y - 4, B, 48, TEXT("Fotomodus (B)"), 1, [W] { W->FotoAuf(); }); Y += 58;\n	Zeile(M, TEXT("Tageszeit"), Y + 25); Wahl(M, Breit - RD - 340, Y, 340, { TEXT("Tag"), TEXT("Abend"), TEXT("Nacht"), TEXT("Wechsel") }, W->Stand.Zeit, TEXT("Zeit "), [W](int32 i) { W->ZeitWaehlen(i); if (W->Ton) W->Ton->Spielen(TEXT("click")); }); Y += 58;\n	Zeile(M, TEXT("Wetter"), Y + 25);'))
er('Kazejima/KzTestRennen.inl',('TEXT("Werkstatt (T)")','TEXT("Werkstatt (G)")')) if 'Werkstatt (T)' in open('Source/Kazejima/KzTestRennen.inl',encoding='utf-8').read() else None
er('Kazejima/KzAnzeige.cpp',('	if (W->GrosseKarte && W->GrosseKarte->bOffen) return Lage;','	if (W->bFoto || (W->GrosseKarte && W->GrosseKarte->bOffen)) return Lage;'),
('Z  Wetter     X  Auftrag abbrechen     F1 F2 F3  Grafik     Esc  Pause und Rennen','T  Tageszeit     Z  Wetter     B  Foto     X  Auftrag abbrechen     Esc  Pause und Rennen'),('Z  Wetter     F1 F2 F3  Grafik     Esc  Pause")','T  Tageszeit     Z  Wetter     B  Foto     Esc  Pause")'))
