import sys,shutil,re; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug'); from er import er
S='D:/KazejimaUnreal/Source/Kazejima/'
for f in ('KzStart.h','KzStart.cpp','KzDialog.cpp'): shutil.copy('D:/KazejimaUnreal/Werkzeug/neu/'+f,S+f)
er('Kazejima/Kazejima.Build.cs',('"AudioMixer" });','"AudioMixer", "ImageCore" });'))
er('Kazejima/KzSpiel.h',('class SKzMenue; class SKzGrosseKarte;','class SKzMenue; class SKzStart; class SKzDialog; class SKzLaden; class SKzGrosseKarte;'),
('	void Einrichten(); FString LadeText; void KarteWechseln(bool bBruecke);','''	void Einrichten(); FString LadeText; void KarteWechseln(bool bBruecke);
	// Startmenü, Ladebild und Neuigkeiten (KzSpielStart.cpp). Lage 4 = Hauptmenü
	TSharedPtr<SKzStart> Start; TSharedPtr<SKzDialog> Dialog; TSharedPtr<SKzLaden> Lade; bool bVomMenue = false; FString PauseTitel; bool Bereit() const { return bFertig; } void MenueAuf(); void Losfahren(); void Weiter(int32 R) { Weiterreisen(R); } void MusikAnAus(); void Vollbild(); void MausZeigen() { MausAn(true); } FString LageText() const; int32 GrafikNr() const { return GrafikStufe; } void GrafikWaehlen(int32 k); void StreckenZurueck(); bool Auffrischbar() const; FString UpdateText() const; void Aktualisieren();'''),
('	void WetterBild(double Dt);','''	struct FLade { FString T; double P; TFunction<bool()> Tun; }; TArray<FLade> LadeListe; int32 LadeN = 0, LadeWarte = 0; void LadeLauf(); TFunction<bool()> Vorladen(bool bMi, double P0, double P1); bool Bauen(); void Loslegen(); void MenueZeigen(); void MenueBild(double Dt); void MenueKamera(double Dt, const FVector2D& V); void Gleiten(double Dt, FVector& Po, FVector& Bl, double& F); void NeuesZeigen(); double Sw = 0, GleitT = 1, VersatzY = 0, Gleit[7] = {};
	void WetterBild(double Dt);'''),
('int32 LadeBild = 0; TFunction<void()> LadeTun;',''))
er('Kazejima/KzSpiel.cpp',
# Einrichten in Stufen
('''	bTest = FParse::Param(FCommandLine::Get(), TEXT("KzTest")); UKzAutoDaten* D = LoadObject<UKzAutoDaten>(nullptr, TEXT("/Game/Insel/AutoDaten.AutoDaten")); if (!D || !Katalog.Laden(FPaths::ProjectContentDir() / TEXT("Daten"))) { UE_LOG(LogKz, Error, TEXT("Autodaten fehlen")); return; }
	AutoDaten = D; int32 Teil = 0;''','''	bTest = FParse::Param(FCommandLine::Get(), TEXT("KzTest")); if (!Katalog.Laden(FPaths::ProjectContentDir() / TEXT("Daten"))) { UE_LOG(LogKz, Error, TEXT("Autodaten fehlen")); return; }
	int32 Teil = 0;'''),
('Stand.Wechseln(); Modell.Bauen(this, Wurzel, D); if (!KarteLaden()) return; AKzInsel* I = Insel;\n','''Stand.Wechseln(); LadeListe = { { TEXT("Motor wird warm gefahren"), .05, Vorladen(Stand.bMiami, .05, .62) }, { Stand.bMiami ? TEXT("Hochhäuser wachsen in den Himmel") : TEXT("Häuser werden gebaut"), .7, [this] { return Bauen(); } }, { TEXT("Tank wird gefüllt"), .88, [this] { Loslegen(); return true; } }, { TEXT("Los geht’s"), 1, [this] { return ++TestN > 12 && !(TestN = 0); } } };
}
bool AKzWagen::Bauen() { AutoDaten = LoadObject<UKzAutoDaten>(nullptr, TEXT("/Game/Insel/AutoDaten.AutoDaten")); if (AutoDaten) Modell.Bauen(this, Wurzel, AutoDaten); if (AutoDaten && KarteLaden()) return true; UE_LOG(LogKz, Error, TEXT("Karte laesst sich nicht laden")); LadeListe[LadeN].Tun = [] { return false; }; if (Lade) Lade->Stand(TEXT("Da ist beim Laden etwas schiefgegangen. Bitte starte das Spiel neu."), .7); return false; }
void AKzWagen::Loslegen()
{
	UKzAutoDaten* D = AutoDaten; AKzInsel* I = Insel;
'''),
('bFertig = true; Schnitt(); Zeigen(.016); Kamera(.016); WetterBild(0); Auftrag.Start(); Sagen(TEXT("Freie Fahrt"), TEXT("In der Stadt warten Aufträge auf dich"), 3.2, TEXT("出発"));','''bFertig = true; Schnitt(); GrafikWaehlen(Stand.Grafik); MeldungT = 0; const bool bStart = bTest && FParse::Param(FCommandLine::Get(), TEXT("KzStart")); if (bStart || (!bTest && !Stand.bOrt)) MenueZeigen(); Zeigen(.016); Kamera(.016); WetterBild(0); if (Lage != 4) { Auftrag.Start(); FreiGruss(); if (!bTest) { PauseTitel = TEXT("Willkommen zurück"); PauseSetzen(true); } } NeuesZeigen();'''),
# Kartenwechsel
('if (Blendet() || Lage != 0) return; if (Auftrag.Laeuft()) Auftrag.Abbruch(TEXT("Auftrag abgebrochen")','if (Blendet() || (Lage != 0 && Lage != 4)) return; const bool bMenue = Lage == 4; if (Auftrag.Laeuft()) Auftrag.Abbruch(TEXT("Auftrag abgebrochen")'),
('TEXT("Zurück nach Kazejima"); LadeBild = 4; if (Menue) Menue->Auf(SKzMenue::Keins); MausAn(false);','TEXT("Zurück nach Kazejima"); if (Lade) Lade->Auf(LadeText, bNach); if (Start) Start->Zu(); if (Menue) Menue->Auf(SKzMenue::Keins); MausAn(false);'),
('		LadeTun = [=, this]\n		{\n			Stand.Wechseln(); if (!KarteLaden()) { UE_LOG(LogKz, Error, TEXT("Karte laesst sich nicht laden")); return; }','		const TFunction<void()> LadeTun = [=, this]\n		{\n			Lage = 0; Stand.Wechseln(); if (!KarteLaden()) { UE_LOG(LogKz, Error, TEXT("Karte laesst sich nicht laden")); return; }'),
('LebenLaden(); Schnitt(); MerkT = 0; OrtMerken(); Stand.Sichern(); Auftrag.Start();','LebenLaden(); Schnitt(); MerkT = 0; if (bMenue && !Stand.bOrt) { MenueZeigen(); return; } OrtMerken(); Stand.Sichern(); Auftrag.Start(); if (bMenue) { PauseTitel = TEXT("Willkommen zurück"); PauseSetzen(true); return; }'),
('FString(TEXT("風島")));\n		};\n','FString(TEXT("風島")));\n		};\n		LadeListe = { { LadeText, .05, Vorladen(bNach, .05, .6) }, { LadeText, .75, [LadeTun] { LadeTun(); return true; } }, { LadeText, 1, [this] { return ++LadeWarte > 14; } } }; LadeN = LadeWarte = 0;\n'),
# Tasten
('if (Neu(EKeys::M) && Ton) { static int32 Alt = 70; if (Ton->LautM) { Alt = Ton->LautM; Ton->LautM = 0; } else Ton->LautM = Alt; Ton->Merken(); Sagen(Ton->LautM ? TEXT("Musik an") : TEXT("Musik aus")); }','if (Neu(EKeys::M) && Ton) { MusikAnAus(); Sagen(Ton->LautM ? TEXT("Musik an") : TEXT("Musik aus")); } if (Neu(EKeys::F) || Neu(EKeys::F11)) Vollbild();'),
# Tick
('Super::Tick(Dt0); if (!bFertig) return;','Super::Tick(Dt0); if (!bFertig) { if (LadeListe.Num()) LadeLauf(); return; }'),
('else if (LadeBild > 0) { if (--LadeBild == 0) { const TFunction<void()> F = MoveTemp(LadeTun); LadeTun = nullptr; if (F) F(); LadeText.Reset(); } return; }','else if (LadeListe.Num()) { Blende = 0; BlendArt = 2; LadeLauf(); return; }'),
('	const bool bEsc = Neu(EKeys::Escape)','	const bool bDialog = Dialog && Dialog->Art() != SKzDialog::Keins; if (bDialog && (Neu(EKeys::Escape) || Neu(EKeys::Gamepad_FaceButton_Right) || Neu(EKeys::Gamepad_FaceButton_Bottom))) { Dialog->Zu(); return; } if (Lage == 4) { MenueBild(Dt); return; } if (bDialog) return;\n	const bool bEsc = Neu(EKeys::Escape)'),
('if (bNein) FreieFahrt(); else if (bJa) RennenAuf();','if (bNein) { if (Lage == 1) StreckenZurueck(); else FreieFahrt(); } else if (bJa) RennenAuf();'),
('if (Neu(F[k])) Grafik(k); }','if (Neu(F[k])) GrafikWaehlen(k); }'),
# Kamera
('Versatz = 0;\n	if (bWerk)','Versatz = VersatzY = 0; if (Lage == 4) { MenueKamera(Dt, V); return; }\n	if (bWerk)'),
('	Wackel = FMath::Max(0., Wackel - Dt * 2.4);','	if (GleitT < 1) Gleiten(Dt, Po, Bl, F);\n	Wackel = FMath::Max(0., Wackel - Dt * 2.4);'),
('FVector2D(-2 * Versatz, 0);','FVector2D(-2 * Versatz, 2 * VersatzY);'),
('void AKzWagen::OrtMerken() { if (Lage != 0)','void AKzWagen::OrtMerken() { if (Lage == 4) return; if (Lage != 0)'),
# Werkstatt
('Woher[3] = Auto.Y + .1; bPause = false; bWerk = true;','Woher[3] = Auto.Y + .1; bVomMenue = Lage == 4; if (bVomMenue) { bWoher = false; Lage = 0; Start->Zu(); } bPause = false; bWerk = true;'),
('if (Werkstatt) Werkstatt->SetVisibility(EVisibility::Collapsed); if (APlayerController* C = Pc(this))','if (Werkstatt) Werkstatt->SetVisibility(EVisibility::Collapsed); if (bVomMenue) { MenueZeigen(); return; } if (APlayerController* C = Pc(this))'),
('#include "KzBewegt.h"\n','#include "KzBewegt.h"\n#include "KzStart.h"\n'),
('A->Einrichten(); if (UGameViewportClient* V = W->GetGameViewport()) { ','A->Einrichten(); if (UGameViewportClient* V = W->GetGameViewport()) { A->Lade = SNew(SKzLaden, A); V->AddViewportWidgetContent(A->Lade.ToSharedRef(), 20); A->Lade->Auf(TEXT("Motor wird warm gefahren"), A->Stand.bMiami); A->Start = SNew(SKzStart, A); V->AddViewportWidgetContent(A->Start.ToSharedRef(), 11); A->Dialog = SNew(SKzDialog, A); V->AddViewportWidgetContent(A->Dialog.ToSharedRef(), 15); '))
er('Kazejima/KzSpiel.h',('void GipfelKreis();','void GipfelKreis(); void FreiGruss();'))
er('Kazejima/KzSpielRennen.cpp',
('if (b) { OrtMerken(); Stand.Sichern(); } if (Menue) Menue->Auf(b ? SKzMenue::Pause : SKzMenue::Keins); MausAn(b);','if (b) { OrtMerken(); Stand.Sichern(); } else PauseTitel.Reset(); if (Menue) Menue->Auf(b ? SKzMenue::Pause : SKzMenue::Keins); MausAn(b);'),
('void AKzWagen::StreckenwahlAuf() { Blenden([this] { OrtMerken();','void AKzWagen::StreckenwahlAuf() { Blenden([this] { if (Lage == 4) { bVomMenue = true; Start->Zu(); } else if (Lage == 0) bVomMenue = false; OrtMerken();'),
('Aufraeumen(); Lage = 0; bPause = false;','Aufraeumen(); Lage = 0; bPause = bVomMenue = false;'),
('Schnitt(); Sagen(TEXT("Freie Fahrt"), TEXT("In der Stadt warten Aufträge auf dich"), 3.2, TEXT("出発")); });','Schnitt(); FreiGruss(); });'),
('#include "KzSpiel.h"\n','#include "KzSpiel.h"\n#include "KzStart.h"\n'))
er('Kazejima/KzGarage.h',('int32 Herzen = 0,','int32 Neu = -1, Grafik = 2; bool bGab = false; int32 Herzen = 0,'))
er('Kazejima/KzGarage.cpp',('	FString T; if (Roh->TryGetStringField(TEXT("plate"), T))','	bGab = true; Roh->TryGetNumberField(TEXT("neu"), Neu);\n	FString T; if (Roh->TryGetStringField(TEXT("grafik"), T)) Grafik = T == TEXT("niedrig") ? 0 : T == TEXT("mittel") ? 1 : 2; if (Roh->TryGetStringField(TEXT("plate"), T))'),
('Roh->SetNumberField(TEXT("stand"), 4);','Roh->SetNumberField(TEXT("stand"), 4); Roh->SetNumberField(TEXT("neu"), Neu); Roh->SetStringField(TEXT("grafik"), Grafik == 0 ? TEXT("niedrig") : Grafik == 1 ? TEXT("mittel") : TEXT("hoch"));'))
# Anzeige
er('Kazejima/KzAnzeige.cpp',('	if (!W->LadeText.IsEmpty()) { Box(0, 0, B, H, FCoreStyle::Get().GetBrush("WhiteBrush"), FLinearColor(FColor::FromHex(TEXT("0c1a24")))); Text(W->LadeText, B / 2, H / 2 - 20 * S, 46, Hell, true); Text(TEXT("Einen Moment, die Karte wird geladen"), B / 2, H / 2 + 36 * S, 22, Gold, false); return Lage; }\n	if (W->Lage == 1 || W->Lage == 3)','	if (!W->Bereit() || !W->LadeText.IsEmpty()) return Lage; // das Ladebild liegt darüber\n	if (W->Lage == 1 || W->Lage == 3 || W->Lage == 4)'),
('	// Tacho wie im bisherigen Spiel','''	if (!W->Rennen) // Sterne: nur wie viele du schon hast
	{
		const int32 n = W->Stand.Sterne.Num(), N = W->SterneAlle(); const double M0 = 1.2 * S; const FString T = FString::Printf(TEXT("%d/%d"), n, N); FKzSchrift& Sch = const_cast<AKzWagen*>(W)->Katalog.Schrift; const double Br = 10 + 28 + 8 + Sch.Breite(2, T) * 24 + 15;
		SternT.Malen(FString::Printf(TEXT("%s %.3f"), *T, M0 * G.Scale), (int32)ceil(Br * M0 * G.Scale), (int32)ceil(42 * M0 * G.Scale), [&](FKzMaler& M) { const double q = M0 * G.Scale; M.Setzen({ q, 0, 0, q, 0, 0 }); FKzTafel::Rahmen(M, 0, 0, Br, 42, 11, 2, TEXT("1a1512"), TEXT("fbf4e4")); for (int32 k = 0; k < 2; k++) { TArray<FVector2D> P; for (int32 i = 0; i < 10; i++) { const double w = -UE_DOUBLE_HALF_PI + i * UE_DOUBLE_PI / 5, R0 = (i & 1 ? 5.6 : 12.6) + (k ? 0 : i & 1 ? 1.3 : 2.2); P.Add({ 24 + cos(w) * R0, 22 + sin(w) * R0 }); } M.Farbe(FColor::FromHex(k ? TEXT("f5b400") : TEXT("1a1512"))); M.Zug(P); } M.Farbe(FColor::FromHex(TEXT("1a1512"))); FKzTafel::Text(M, Sch, T, 46, 22, 24, 2, -1); });
		if (SternT.Bild) FSlateDrawElement::MakeBox(L, ++Lage, G.ToPaintGeometry(FVector2f(SternT.M.W / G.Scale, SternT.M.H / G.Scale), FSlateLayoutTransform(FVector2f(14 * M0, 14 * M0))), &SternT.Pinsel, ESlateDrawEffect::PreMultipliedAlpha, FLinearColor::White);
	}
	// Tacho wie im bisherigen Spiel'''))
er('Kazejima/KzAnzeige.h',('mutable FKzTafel Pfeil,','mutable FKzTafel SternT, Pfeil,'))
# Menü
er('Kazejima/KzMenue.cpp',('TEXT("Zurück"), [W] { W->FreieFahrt(); });','TEXT("Zurück"), [W] { W->StreckenZurueck(); });'),
('	Y += 18; Gross(M, RD, Y, (B - 20) / 3, 50, TEXT("Nochmal"), 0, [W] { W->RennenAuf(); }); Gross(M, RD + (B + 10) / 3, Y, (B - 20) / 3, 50, TEXT("Strecke wählen"), 1, [W] { W->StreckenwahlAuf(); }); Gross(M, RD + (B + 10) / 3 * 2, Y, (B - 20) / 3, 50, TEXT("Freie Fahrt"), 2, [W] { W->FreieFahrt(); }); Y += 50;','	Y += 18; const double Hb = (B - 10) / 2; Gross(M, RD, Y, Hb, 50, TEXT("Nochmal"), 0, [W] { W->RennenAuf(); }); Gross(M, RD + Hb + 10, Y, Hb, 50, TEXT("Strecke wählen"), 1, [W] { W->StreckenwahlAuf(); }); Y += 60; Gross(M, RD, Y, Hb, 50, TEXT("Freie Fahrt"), 2, [W] { W->FreieFahrt(); }); Gross(M, RD + Hb + 10, Y, Hb, 50, TEXT("Hauptmenü"), 2, [W] { W->MenueAuf(); }); Y += 50;'),
('bR ? W->Rennen->T->Name : FString(TEXT("Pause"))','bR ? W->Rennen->T->Name : W->PauseTitel.IsEmpty() ? FString(TEXT("Pause")) : W->PauseTitel'),
('else { Gross(M, RD, Y, B, 48, TEXT("Rennen fahren"), 1, [W] { W->StreckenwahlAuf(); }); Y += 58; Gross(M, RD, Y, Hb, 48, TEXT("Werkstatt (G)"), 1, [W] { W->WerkstattAuf(); }); } Gross(M, RD + Hb + 10, Y, Hb, 48, TEXT("Auto zurücksetzen"), 1, [W] { W->PauseSetzen(false); W->Zuruecksetzen(); }); Y += 62;','else { Gross(M, RD, Y, Hb, 48, TEXT("Rennen fahren"), 1, [W] { W->StreckenwahlAuf(); }); Gross(M, RD + Hb + 10, Y, Hb, 48, TEXT("Werkstatt (G)"), 1, [W] { W->WerkstattAuf(); }); Y += 58; Gross(M, RD, Y, Hb, 48, TEXT("Fotomodus (B)"), 1, [W] { W->FotoAuf(); }); } Gross(M, RD + Hb + 10, Y, Hb, 48, TEXT("Auto zurücksetzen"), 1, [W] { W->PauseSetzen(false); W->Zuruecksetzen(); }); Y += 62;'),
('	if (!bR) { Gross(M, RD, Y - 4, B, 48, W->Stand.bMiami ? TEXT("Zurück nach Kazejima") : TEXT("Auf nach Costa Brisa"), 1, [W] { W->KarteWechseln(false); }); Y += 58; if (W->Auftrag','	if (!bR) { if (W->Auftrag'),
('W->Auftrag.Abbruch(); }); Y += 54; } }\n	Gross(M, RD, Y - 4, B, 48, TEXT("Fotomodus (B)"), 1, [W] { W->FotoAuf(); }); Y += 58;\n','W->Auftrag.Abbruch(); }); Y += 54; } Zeile(M, TEXT("Karte"), Y + 25); Wahl(M, Breit - RD - 300, Y, 300, { TEXT("Insel"), TEXT("Costa Brisa") }, W->Stand.bMiami ? 1 : 0, TEXT("Karte "), [W](int32 i) { if ((i == 1) != W->Stand.bMiami) W->KarteWechseln(false); }); Y += 58; }\n	else { Gross(M, RD, Y - 4, B, 48, TEXT("Fotomodus (B)"), 1, [W] { W->FotoAuf(); }); Y += 58; }\n'),
('	if (bR) { auto Schalter','	Zeile(M, TEXT("Grafik"), Y + 25); Wahl(M, Breit - RD - 320, Y, 320, { TEXT("Niedrig"), TEXT("Mittel"), TEXT("Hoch") }, W->GrafikNr(), TEXT("Grafik "), [W](int32 i) { W->GrafikWaehlen(i); }); Y += 58;\n	if (bR) { auto Schalter'),
('const TArray<TPair<FString, FString>> L = { { TEXT("Bester Drift")','const TArray<TPair<FString, FString>> L = { { TEXT("Sterne"), FString::Printf(TEXT("%d von %d"), Q.Sterne.Num(), W->SterneAlle()) }, { TEXT("Bester Drift")'),
('M.Rund(RD, Y, B, 93, 10);','M.Rund(RD, Y, B, 120, 10);'),('for (int32 i = 0; i < 6; i++) { const double X = RD + 14 + (i % 2) * (Hb + 6)','for (int32 i = 0; i < L.Num(); i++) { const double X = RD + 14 + (i % 2) * (Hb + 6)'),('Y += 105;\n','Y += 132;\n'),
('if (bR) { Gross(M, RD, Y, Hb, 46, TEXT("Freie Fahrt"), 2, [W] { W->FreieFahrt(); }); Gross(M, RD + Hb + 10, Y, Hb, 46, TEXT("Spiel beenden"), 2, Ende); } else Gross(M, RD, Y, B, 46, TEXT("Spiel beenden"), 2, Ende); Y += 46;','const double Db = (B - 20) / 3; if (bR) Gross(M, RD, Y, Db, 46, TEXT("Freie Fahrt"), 2, [W] { W->FreieFahrt(); }); else Gross(M, RD, Y, Db, 46, TEXT("Fehler & Kritik"), 2, [W] { if (W->Dialog) W->Dialog->Auf(SKzDialog::Kritik); }); Gross(M, RD + Db + 10, Y, Db, 46, TEXT("Hauptmenü"), 2, [W] { W->MenueAuf(); }); Gross(M, RD + 2 * Db + 20, Y, Db, 46, TEXT("Spiel beenden"), 2, Ende); Y += 46;'),
('#include "KzSpiel.h"\n','#include "KzSpiel.h"\n#include "KzStart.h"\n'))
open(S+'KzSpielStart.cpp','w',encoding='utf-8',newline='\n').write('''#include "KzSpiel.h"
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
using namespace Kz;
DEFINE_LOG_CATEGORY_STATIC(LogKzS, Log, All);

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
		if (Lade) Lade->Stand(LadeText.IsEmpty() ? FString(Tx[bMi][FMath::Clamp((int32)(q * 6), 0, 5)]) : LadeText, P0 + (P1 - P0) * q); if (V->H && !V->H->HasLoadCompleted() && T < 60) return false; if (V->H) { TArray<UObject*> L; V->H->GetLoadedAssets(L); for (UObject* O : L) if (O) Behalten.AddUnique(O); } UE_LOG(LogKzS, Display, TEXT("VORGELADEN in %.2f s"), T); return true;
	};
}

/* ---------- Hauptmenü ---------- */
void AKzWagen::FreiGruss() { const int32 n = SterneAlle() - Stand.Sterne.Num(); Sagen(TEXT("Freie Fahrt"), n > 0 ? FString::Printf(TEXT("Noch %d %s versteckt. In der Stadt gibt es Aufträge"), n, n == 1 ? TEXT("Stern ist") : TEXT("Sterne sind")) : FString(TEXT("In der Stadt warten Aufträge auf dich")), 3.2, TEXT("出発")); }
void AKzWagen::MenueAuf() { Blenden([this] { MenueZeigen(); }); }
void AKzWagen::MenueZeigen()
{
	Aufraeumen(); const double* S = Insel->Welt.Start; bWerk = bProbe = bPause = bVomMenue = false; PauseTitel.Reset(); MeldungT = PktZeit = 0; Lage = 4; if (Werkstatt) Werkstatt->SetVisibility(EVisibility::Collapsed); Auto.Stellen(S[0], S[1], S[2]); for (int32 i = 0; i < 3; i++) Heim[i] = S[i]; Heim[3] = Auto.Y + .1; Stand.bOrt = false; Stand.Sichern(); Orb = S[2] + 2.55; Sw = 0; if (Menue) Menue->Auf(SKzMenue::Keins); if (Start) Start->Auf(); MausAn(true); Schnitt();
}
void AKzWagen::StreckenZurueck() { if (bVomMenue) MenueAuf(); else FreieFahrt(); }
/* Losfahren ohne Abblenden: die Kamera gleitet vom Menü hinter das Auto */
void AKzWagen::Losfahren()
{
	if (Blendet() || Lage != 4) return; Lage = 0; bVomMenue = false; if (Start) Start->Zu(); MausAn(false); GleitT = 0; Auto.Nitro = 1; HilfeT = 14; if (Leben) Leben->Rennen(false, {}, Auto.X, Auto.Z); Auftrag.Start(); Schnitt(); FreiGruss();
}
void AKzWagen::MenueBild(double Dt)
{
	if (!Blendet() && !(Dialog && Dialog->Art() != SKzDialog::Keins)) { if (Neu(EKeys::Left) || Neu(EKeys::Gamepad_DPad_Left)) Weiterreisen(-1); if (Neu(EKeys::Right) || Neu(EKeys::Gamepad_DPad_Right)) Weiterreisen(1); if (Neu(EKeys::M)) MusikAnAus(); if (Neu(EKeys::F) || Neu(EKeys::F11)) Vollbild(); if (Neu(EKeys::Gamepad_FaceButton_Left)) StreckenwahlAuf(); if (Neu(EKeys::Gamepad_FaceButton_Top)) WerkstattAuf(); if (Neu(EKeys::Enter) || Neu(EKeys::Gamepad_FaceButton_Bottom)) { Losfahren(); if (Lage != 4) return; } }
	Auto.In = FKzEingabe(); const int32 n = FMath::Max(1, (int32)ceil(Dt * 120 - .01)); for (int32 q = 0; q < n; q++) { Auto.Lenken(0, Dt / n, false); Auto.Schritt(Dt / n); } Auto.LandV = Auto.StossV = 0; Auto.bDing = false;
	Insel->DingeBewegen(Dt, Auto.X, Auto.Z); Zeigen(Dt); Kamera(Dt); WetterBild(Dt); TreffenSchritt(Dt); const FVector Ka = Cam->GetComponentLocation(), Re = Cam->GetRightVector(); Rauch->Bild(Dt, Ka); if (Leben) Leben->Bild(Dt, Auto, Ka, false); if (Ton) Ton->Bild(Dt, Auto, {}, Ka.X / 100, Ka.Y / 100, Re.X, Re.Y, true, false);
}
/* Das Auto steht in der freien Fläche zwischen Schildern und Garage, die Kamera schwenkt langsam hin und her */
void AKzWagen::MenueKamera(double Dt, const FVector2D& V)
{
	const FKzAuto& c = Auto; const double q = V.Y / SKzFlaeche::HOCH, X0 = Start ? Start->RandLinks() * q : 0, Y1 = Start ? Start->RandUnten() * q : V.Y, Zi = FMath::Min((V.X - X0) * .66, Y1 * 1.75), D = Klemm(4.7 * V.Y / (2 * tan(FMath::DegreesToRadians(19.)) * FMath::Max(60., Zi)), 6.5, 22), As = V.Y > 1 ? V.X / V.Y : 1.78; Sw += Dt; Orb += cos(Sw * .17) * .12 * Dt; Versatz = ((X0 + V.X) / 2) / V.X - .5; VersatzY = Y1 / 2 / V.Y - .5;
	CY = FMath::Abs(c.Yv - CY) > 3 ? c.Yv : Nach(CY, c.Yv, 9, Dt); FVector Po(c.X - sin(Orb) * D, CY + 1.5, c.Z - cos(Orb) * D); Po.Y = FMath::Max(Po.Y, Insel->Welt.Boden(Po.X, Po.Z).Y + .7); const FVector Bl(c.X, CY + .62, c.Z); Cam->SetWorldLocationAndRotation(Ort(Po.X, Po.Y, Po.Z), (Ort(Bl.X, Bl.Y, Bl.Z) - Ort(Po.X, Po.Y, Po.Z)).Rotation()); Cam->SetFieldOfView(FMath::RadiansToDegrees(2 * atan(tan(FMath::DegreesToRadians(19.)) * As))); const double G[7] = { Orb, D, Po.Y - CY, .62, 38, Versatz, VersatzY }; for (int32 i = 0; i < 7; i++) Gleit[i] = G[i];
}
void AKzWagen::Gleiten(double Dt, FVector& Po, FVector& Bl, double& F)
{
	GleitT = FMath::Min(1., GleitT + Dt / 1.5); const FKzAuto& c = Auto; const double k = Weich(0, 1, GleitT), A1 = atan2(c.X - Po.X, c.Z - Po.Z), A = Gleit[0] + WinkelDiff(A1, Gleit[0]) * k, D = Misch(Gleit[1], Laenge(c.X - Po.X, c.Z - Po.Z), k), La = ((Bl.X - c.X) * sin(A1) + (Bl.Z - c.Z) * cos(A1)) * k; Po = FVector(c.X - sin(A) * D, CY + Misch(Gleit[2], Po.Y - CY, k), c.Z - cos(A) * D); Bl = FVector(c.X + sin(A) * La, CY + Misch(Gleit[3], Bl.Y - CY, k), c.Z + cos(A) * La); F = Misch(Gleit[4], F, k); Versatz = Gleit[5] * (1 - k); VersatzY = Gleit[6] * (1 - k);
}

/* ---------- Kleinigkeiten ---------- */
void AKzWagen::MusikAnAus() { if (!Ton) return; static int32 Alt = 70; if (Ton->LautM) { Alt = Ton->LautM; Ton->LautM = 0; } else Ton->LautM = Alt; Ton->Merken(); if (Start) Start->Auffrischen(); }
void AKzWagen::GrafikWaehlen(int32 k) { Grafik(k); if (Stand.Grafik != k) { Stand.Grafik = k; Stand.Sichern(); } if (Menue) Menue->Auffrischen(); }
void AKzWagen::Vollbild()
{
	UGameUserSettings* U = GEngine ? GEngine->GetGameUserSettings() : nullptr; if (!U) return; const bool bFenster = U->GetFullscreenMode() == EWindowMode::Windowed; const FIntPoint De = U->GetDesktopResolution(); U->SetFullscreenMode(bFenster ? EWindowMode::WindowedFullscreen : EWindowMode::Windowed); U->SetScreenResolution(bFenster ? De : FIntPoint(De.X * 3 / 4, De.Y * 3 / 4)); U->ApplyResolutionSettings(false); if (!bTest) U->SaveSettings();
}
FString AKzWagen::LageText() const
{
	static const TCHAR* Z[4] = { TEXT("Tag"), TEXT("Abend"), TEXT("Nacht"), TEXT("Tag und Nacht wechseln") }, * G[3] = { TEXT("niedrig"), TEXT("mittel"), TEXT("hoch") }; return FString::Printf(TEXT("Version %s, %s, %s, %s, Ort %d/%d, %s, %s, Grafik %s"), *SKzDialog::Version(), Stand.bMiami ? TEXT("Costa Brisa") : TEXT("Kazejima"), *Spec().Name, Rennen ? *(TEXT("Rennen ") + Rennen->T->Name) : Lage == 4 ? TEXT("Menü") : TEXT("Freie Fahrt"), FMath::RoundToInt32(Auto.X), FMath::RoundToInt32(Auto.Z), Z[FMath::Clamp(Stand.Zeit, 0, 3)], Auto.Nass > .1 ? TEXT("nass") : TEXT("trocken"), G[FMath::Clamp(GrafikStufe, 0, 2)]);
}
/* Nach einem Update geht einmal auf, was neu ist. Beim allerersten Spielen gibt es nichts Neues */
void AKzWagen::NeuesZeigen() { const int32 V = SKzDialog::VersionNr(), Ab = Stand.Neu >= 0 ? Stand.Neu : Stand.bGab ? 24 : V; if (Stand.Neu != V) { Stand.Neu = V; Stand.Sichern(); } if (!bTest && Ab < V && Dialog) Dialog->Auf(SKzDialog::Neues, TEXT("Das ist neu"), Ab); }
bool AKzWagen::Auffrischbar() const { return true; }
FString AKzWagen::UpdateText() const { return TEXT("Aktualisieren"); }
void AKzWagen::Aktualisieren() { if (Dialog) Dialog->Auf(SKzDialog::Neues); }
''')
