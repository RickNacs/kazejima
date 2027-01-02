#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/Pawn.h"
#include "KzAuftrag.h"
#include "KzAuto.h"
#include "KzGarage.h"
#include "KzModell.h"
#include "KzNavi.h"
#include "KzRennen.h"
#include "KzWelt.h"
#include "KzWetter.h"
#include "KzZeit.h"
#include "KzSpiel.generated.h"
class AKzBahn; class AKzBewegt; class AKzNacht; class AKzTreffen; class SKzFoto; class UMaterialInterface; class AKzWegweiser; class SKzMenue; class SKzStart; class SKzDialog; class SKzLaden; class SKzGrosseKarte; class UDirectionalLightComponent; class UExponentialHeightFogComponent; class USkyLightComponent; class USceneCaptureComponent2D; class UTextureRenderTarget2D; class AKzLebenAktor; class AKzRauch; class AKzScheunen; class SKzWerkstatt; class UKzTon; class UStaticMeshComponent; class UInstancedStaticMeshComponent; class UCameraComponent; class UKzInselDaten; class UKzAutoDaten; class UMaterialInstanceDynamic;

/* Die Insel: stellt alle Teile, Licht, Himmel, Meer und Nebel auf */
UCLASS()
class KAZEJIMA_API AKzInsel : public AActor
{
	GENERATED_BODY()
public:
	AKzInsel();
	bool Aufbauen(bool bMiami); void Folgen(const FVector& Kamera); // Himmel und Meer wandern mit
	void DingeBewegen(double Dt, double Px, double Pz); void DingeZurueck(); void WolkenDrehen(double Dt);
	void Tageslicht(const FKzZeit& Z); // Licht, Himmelslicht und Nebel nach Uhrzeit und Regen
	FKzWelt Welt; TArray<int32> Wach;
	UPROPERTY() TObjectPtr<UKzInselDaten> Daten;
private:
	void DingZeigen(const FKzDing& O); int32 AltNr = -1; double LichtI = 0, HimmelI = 0, WolkenW = 0; bool bMiamiK = false;
	UPROPERTY() TObjectPtr<UDirectionalLightComponent> Licht;
	UPROPERTY() TObjectPtr<UExponentialHeightFogComponent> Nebel;
	UPROPERTY() TObjectPtr<USkyLightComponent> Himmelslicht;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Wolken;
	UPROPERTY() TArray<TObjectPtr<UInstancedStaticMeshComponent>> DingNetze;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Weite;
};

/* Das eigene Auto mit Kamera und Steuerung */
UCLASS()
class KAZEJIMA_API AKzWagen : public APawn
{
	GENERATED_BODY()
public:
	AKzWagen();
	void Einrichten(); FString LadeText; void KarteWechseln(bool bBruecke);
	// Startmenü, Ladebild und Neuigkeiten (KzSpielStart.cpp). Lage 4 = Hauptmenü
	TSharedPtr<SKzStart> Start; TSharedPtr<SKzDialog> Dialog; TSharedPtr<SKzLaden> Lade; bool bVomMenue = false; bool bLeiste = false; FString PauseTitel; bool Bereit() const { return bFertig; } void MenueAuf(); void Losfahren(); void Weiter(int32 R) { Weiterreisen(R); } void MusikAnAus(); void Vollbild(); void MausZeigen() { MausAn(true); } FString LageText() const; int32 GrafikNr() const { return Stand.Grafik; } void GrafikWaehlen(int32 k, bool bGewaehlt = true); void GrafikAuto(double Dt); void Schnelltasten(bool bFahrt); double AutoS = 0; int32 AutoN = 0, AutoZu = 0; void StreckenZurueck(); bool Auffrischbar() const; FString Starter; int32 Neueste = 0; double NetzZeit = -99; void NeuesteHolen(TFunction<void(bool)> Da); FString UpdateText() const; void Aktualisieren();
	virtual void Tick(float Dt) override;
	virtual void CalcCamera(float Dt, FMinimalViewInfo& Aus) override;
	virtual void EndPlay(const EEndPlayReason::Type G) override;
	FKzAuto Auto; bool bPause = false; int32 KameraArt = 0; double Fps = 0, HilfeT = 14; FString Meldung, MeldungU; double MeldungT = 0;
	// Werkstatt und eigene Autos
	FKzKatalog Katalog; FKzStand Stand; TSharedPtr<SKzWerkstatt> Werkstatt; bool bWerk = false, bProbe = false; double Blende = 0; FString KreisText;
	const FKzSpec& Spec() const { return Katalog.Autos[FMath::Max(0, Katalog.Nr(Stand.Auto))]; } bool Blendet() const { return BlendArt != 0; }
	void Neubau(); void Kleben(); void AutoWaehlen(const FString& Id, double Fall); void Umbauen(int32 Teil, int32 Wert, bool bLaut); void ProbeRauch(double T) { ProbeT = T; } void Drehen(double W) { Orb += W; } void WerkstattAuf(); void WerkstattEnde();
	// Rennen. Lage: 0 = freie Fahrt, 1 = Streckenwahl, 2 = Rennen, 3 = Ergebnis
	FKzStrecken Strecken; TUniquePtr<FKzRennen> Rennen; FKzGeist Geist; TSharedPtr<SKzMenue> Menue; int32 Lage = 0, Ampel = 0; FString MeldungJa, PktT, PktU, PktJa; bool bMeldungBlau = false; double PktZeit = 0;
	void PauseSetzen(bool b, const FString& Titel = FString()); void StreckenwahlAuf(); void StreckeWaehlen(const FString& Id); void RennenAuf(); void FreieFahrt(); int32 RundenZahl(const FKzStrecke& T) const; FString GeistOrdner() const; void Lauter(int32 G, int32 M); void Zuruecksetzen();
	// Wetter, Navi, Aufträge und Blitzer (KzSpielWelt.cpp)
	FKzWetter Wetter; FKzNetz Netz; FKzNavi Navi; FKzAuftrag Auftrag; TSharedPtr<SKzGrosseKarte> GrosseKarte; FString NaviHinweis, FotoText, FotoLeiste; int32 FotoV = 0, FotoNr = 0; double FotoT = 0, BlitzWeiss = 0; bool bKlein = false; void WetterWaehlen(int32 W); bool NaviSetzen(double X, double Z, const FString& N); void KarteAuf(); void KarteZu();
	// Tageszeit, Autotreffen und Fotomodus (KzSpielNacht.cpp)
	FKzZeit Tageszeit; TSharedPtr<SKzFoto> FotoFeld; bool bFoto = false; void ZeitWaehlen(int32 Z); void FotoAuf(); void FotoZu(); void FotoKnipsen(); void FotoZumAuto(); struct FFoto { double X = 0, Y = 0, Z = 0, Yaw = 0, Nick = 0, DYaw = 0, DNick = 0, Zoom = 30, Schraeg = 0, MeldT = 0, Warte = 0, Blitz = 0, V[3] = {}; int32 Filter = 0, Nr = 0; bool bPause = false, bLaeuft = false; FTransform Vor; float VorF = 90; FString Text, Ort, Datei; TArray<uint8> Mini; int32 Mw = 0, Mh = 0; } Foto;
	static double FotoBlick(double Zoom) { return 88 * pow(12 / 88., Zoom / 100); }
	UPROPERTY() TObjectPtr<UTextureRenderTarget2D> FotoBild;
	UPROPERTY() TObjectPtr<AKzLebenAktor> Leben;
	UPROPERTY() TObjectPtr<UKzTon> Ton; int32 SterneAlle() const;
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> KartenStoff;
private:
	struct FLade { FString T; double P; TFunction<bool()> Tun; }; TArray<FLade> LadeListe; int32 LadeN = 0, LadeWarte = 0; void LadeLauf(); TFunction<bool()> Vorladen(bool bMi, double P0, double P1); bool Bauen(); void Loslegen(); void MenueZeigen(); void MenueBild(double Dt); void MenueKamera(double Dt, const FVector2D& V); void Gleiten(double Dt, FVector& Po, FVector& Bl, double& F); void NeuesZeigen(); double Sw = 0, GleitT = 1, VersatzY = 0, Gleit[8] = {}, GleitD = 1.5, LetztLa = 0, LetztY = 1, LetztF = 60;
	void WetterBild(double Dt); void WetterSchritt(double Dt); void NaviSchritt(double Dt); void AuftragEinrichten(); void AuftragRuhe(); void Radar(double Dt); void Blitzen(const FKzBlitzer& B, int32 V);
	void ZeitZeigen(); void TagLauf(double Dt); void TreffenSchritt(double Dt); void TreffenKreis(); void FotoLauf(double Dt); void FotoStellen(); void FotoPlatz(double X, double Z); void FotoZielen(); void FotoFertig(TArray<FColor>&& Px, int32 B, int32 H); int32 GrafikStufe = 2;
	UPROPERTY() TObjectPtr<AKzNacht> NachtAkt;
	UPROPERTY() TObjectPtr<AKzBewegt> Bewegt;
	double Wackel = 0; void Wackeln(double V) { Wackel = FMath::Max(Wackel, V); } void SterneUndBall(double Dt); void GipfelKreis(); void FreiGruss();
	UPROPERTY() TObjectPtr<AKzTreffen> TreffAkt;
	FDelegateHandle FotoGriff;
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> FilterStoff;
	UPROPERTY() TObjectPtr<AKzWetterBild> WetterAkt;
	UPROPERTY() TObjectPtr<AKzWegweiser> Weiser;
	UPROPERTY() TObjectPtr<UKzWegDaten> WegDaten;
	UPROPERTY() TObjectPtr<USceneCaptureComponent2D> FotoKam;
	void Eingabe(double Dt);
	void Zeigen(double Dt);
	void Kamera(double Dt);
	void Schnitt();
	void Sagen(const FString& T, const FString& U = FString(), double Lang = 1.8, const FString& Ja = FString(), bool bBlau = false) { Meldung = T; MeldungU = U; MeldungT = Lang; MeldungJa = Ja; bMeldungBlau = bBlau; } void Tipp(const FString& T, double Lang = .5) { Punkte(T, FString(), Lang); } void Punkte(const FString& T, const FString& U, double Halten, const FString& Ja = FString()); // Halten 0 = bleibt stehen
	void MausAn(bool b); void Aufraeumen(); void RennenStarten(TSharedPtr<class FJsonObject> Alt = nullptr); void RennMerken(); bool RennGut(const TSharedPtr<class FJsonObject>& F) const; void Countdown(double Dt); void RennSchritt(double Dt); void RennBild(double Dt); void ImZiel(double V); bool RundeMerken(double V); void DriftWeg(); void FreiDrift(double Dt); double FreiPunkte(double Dt); bool KameraRennen(double Dt, const FVector2D& V); void Kreisen(double Hoch, double Gross, double Rx, const FVector2D& V, double& D, double& H) const; void TestRennen(double Dt);
	FKzMitschrift Schrift; TArray<TUniquePtr<FKzAuto>> GegnerAutos; double GeistT = 0, FreiD = 0, FreiDt = 0, FreiB = 0, FreiBt = 0, Heim[4] = {}, FlugI = 0; bool bFlugNeu = false, bTestRennen = false; TFunction<void()> TestFahrt; FString GeistName = TEXT("Geister"); FVector FlugPo = FVector::ZeroVector, FlugBl = FVector::ZeroVector;
	void Anziehen(); void Blenden(TFunction<void()> F) { if (BlendArt) return; BlendTun = MoveTemp(F); BlendArt = 1; } void Kreise(double Dt); void WerkBild(double Dt); void Weiterreisen(int32 Richtung); void OrtMerken(); void TestWerk(double Dt); void TasteDruecken(const FKey& K, bool b);
	void Testlauf(double Dt); void TestTasten(double Dt); void Grafik(int32 Stufe);
	bool Verdeckt(double X, double Y, double Z) const;
	bool Taste(const FKey& K) const; bool Neu(const FKey& K) const; bool TasteRoh(const FKey& K) const; bool NeuRoh(const FKey& K) const; // Roh: ohne die eigene Tastenbelegung
	UPROPERTY() TObjectPtr<AKzInsel> Insel;
	UPROPERTY() TObjectPtr<UKzAutoDaten> AutoDaten;
	UPROPERTY() TArray<TObjectPtr<UObject>> Behalten; // schon geladene Karte, damit der Rückweg schnell geht
	bool KarteLaden(); void LebenLaden(); bool bGras = true;  void MeeresTor(); void TestMiami(double Dt); bool bTestMiami = false;
	UPROPERTY() TObjectPtr<USceneComponent> Wurzel;
	UPROPERTY() FKzModell Modell;
	UPROPERTY() TObjectPtr<AKzBahn> Bahn;
	UPROPERTY() TObjectPtr<AKzRauch> Rauch;
	UPROPERTY() TObjectPtr<AKzScheunen> Scheunen;
	UPROPERTY() TObjectPtr<UCameraComponent> Cam;
	double Ziel = 0, NassT = 0, Orb = 0, ProbeT = 0, MerkT = 0, Woher[4] = {}, Versatz = 0; int32 BlendArt = 0; bool bWoher = false; TFunction<void()> BlendTun, KreisTun; bool bAnalog = false, bZurueck = false, bFertig = false, bHupe = false; FVector2D Maus = FVector2D::ZeroVector;
	double CYaw = 0, CD = 1, CY = 0, CP = 0, CF = 0, CNah = 1, CHeb = 0, CNeig = 0, BlickA = 0, BlickP = 0, BlickZa = 0, BlickZp = 0;
	bool bTest = false, bKurz = false, bTestWerk = false; double TestT = 0; int32 TestN = 0, TestBilder = 0; bool bTestKam = false; FVector TestPo = FVector::ZeroVector, TestBl = FVector::ZeroVector; double TestSumme = 0, TestMax = 0; TArray<float> TestZeiten;
};

UCLASS()
class KAZEJIMA_API AKzSpielModus : public AGameModeBase
{
	GENERATED_BODY()
public:
	AKzSpielModus();
	virtual void StartPlay() override;
};
