#pragma once
#include "CoreMinimal.h"
#include "KzAuto.h"
#include "KzGarage.h"

/* Eine Rennstrecke: Mittellinie, Richtung, Krümmung und Ideallinie, Punkt für Punkt */
struct FKzStrecke { FString Id, Name, Text; bool bDrift = false; double W = 14, Ds = 3, Len = 0; int32 Runden = 1, Start = 0, N = 0; TArray<float> X, Y, Z, Tx, Tz, K, Off, Lk; };
struct FKzMedaille { FString Name; double Ab = 0; };
class KAZEJIMA_API FKzStrecken
{
public:
	bool Laden(const FString& Ordner); int32 Nr(const FString& Id) const; const FKzStrecke* Drift() const { return Liste.FindByPredicate([](const FKzStrecke& T) { return T.bDrift; }); }
	TArray<FKzStrecke> Liste; int32 Grenzen[4] = {}; FString Teile[4]; TArray<FKzMedaille> Medaillen; double Platz[4] = {}; // Startkreis vom Momiji-Pass: x, y, z, Radius
	int32 Medaille(double Punkte) const { int32 m = -1; for (int32 i = 0; i < Medaillen.Num(); i++) if (Punkte >= Medaillen[i].Ab) m = i; return m; }
	static int32 Folgen(const FKzStrecke& T, double X, double Z, int32 I0, int32 Zurueck = 8, int32 Vor = 18); // nächster Punkt in der Nähe des letzten
};

struct KAZEJIMA_API FKzBasis { double Top = 70, Acc = 14, Grip = 19, Brake = 24, TurnR = 5.2; static FKzBasis Aus(const TMap<FString, double>& P); static FKzBasis Mitte(const FKzBasis& A, const FKzBasis& B); };

/* Computerfahrer: fährt die Ideallinie, bremst vor Kurven und überholt */
class KAZEJIMA_API FKzFahrer
{
public:
	void Start(FKzAuto& Auto, const FKzStrecke& Strecke, const FKzBasis& B, double Koennen);
	void Schritt(double Dt, const TArray<FKzAuto*>& Autos, bool bLos);
	void Neu(); // zurück auf die Strecke
	FKzAuto* C = nullptr; const FKzStrecke* T = nullptr; int32 I = 0; double Bias = 0, Stuck = 0, Lost = 0, F = 1, Wob = 0; TArray<float> V;
};

struct FKzTeilnehmer
{
	FKzAuto* C = nullptr; TUniquePtr<FKzFahrer> A; FString Name, Farbe, Id; int32 I = 0, Last = 0, Cnt = 0, Done = 0, Good = 0; double Pr = 0, T0 = 0, Best = 0, Fin = 0, Wait = 0, Spread = 0, Lost = 0;
};

/* Ein laufendes Rennen: zählt Runden, Plätze und Driftpunkte. Bild, Ton und Meldungen macht der Wagen */
class KAZEJIMA_API FKzRennen
{
public:
	FKzRennen() = default; FKzRennen(const FKzRennen&) = delete; FKzRennen& operator=(const FKzRennen&) = delete;
	const FKzStrecken* Alle = nullptr; const FKzStrecke* T = nullptr; int32 Runden = 1, Stufe = 1, Teil = -1; double Zeit = -4.4, Over = 0, Falsch = 0, Punkte[4] = {}, Gas = 0; bool bRekord = false, bRunde = false; FString GeistNeu; TArray<TUniquePtr<FKzTeilnehmer>> Liste; TArray<FKzTeilnehmer*> Folge;
	FKzTeilnehmer& Ich() const { return *Liste.Last(); }
	FKzTeilnehmer& Dazu(FKzAuto& C, int32 Platz); // stellt das Auto in die Startaufstellung
	static void Aufstellen(FKzAuto& C, const FKzStrecke& T, int32 Platz, int32& I);
	void Zaehlen(double H, TFunctionRef<void(FKzTeilnehmer&, double)> Runde); // nach jedem Fahrschritt; Runde: jemand hat eine Runde geschafft
	void Tempo(); // Gegner bleiben in der Nähe: vorn etwas langsamer, hinten etwas schneller
	int32 Rang(); double Summe() const { return Punkte[0] + Punkte[1] + Punkte[2] + Punkte[3]; }
	// Fahrhilfe: Lenkung, die nötig wäre (0 = keine Hilfe), und das höchste Tempo für die nächsten Kurven
	void Hilfe(const FKzAuto& C, bool bAn, double& Need, double& VMax) const;
	// Driften: D = Punkte dieses Drifts, K = Kombo, Kt = Haltezeit, Ks = Richtung, Kq = Dauer in diese Richtung
	double D = 0, K = 1, Kt = 0, Ks = 0, Kq = 0; void DriftWeg() { D = Kt = Ks = Kq = 0; K = 1; }
	enum EDrift { Nichts, Laeuft, Fertig }; EDrift Driften(FKzAuto& Auto, double Dt, double& Wert, TFunctionRef<void(int32, int32)> Abschnitt);
	static const TCHAR* NAMEN[12]; static const TCHAR* STUFEN[3]; static FString Zeittext(double S); static FString Zahl(double V);
};

/* Mitschrift einer Fahrt: zehnmal in der Sekunde Ort, Winkel und Punkte */
class KAZEJIMA_API FKzMitschrift
{
public:
	static constexpr int32 HZ = 10; static constexpr int32 FELD = 7; static constexpr int32 MAX = 24000;
	TArray<int16> D; int32 N = 0; bool bOk = true, bAnfang = false; double A[3] = {}, X = 0, Y = 0, Z = 0, P = 0;
	void Schreiben(double Zeit, const FKzAuto& C, double Punkte);
};
/* Das Geister-Auto: die beste eigene Fahrt je Strecke und Rundenzahl */
class KAZEJIMA_API FKzGeist
{
public:
	static FString Datei(const FString& Ordner, const FKzStrecke& T, int32 Runden);
	static FString Fertig(const FKzMitschrift& M, const FString& Ordner, const FKzStrecke& T, int32 Runden, double Zeit, double Punkte, const FString& Auto, const FString& Farbe, const FKzTune& Tune); // '', 'erster' oder 'besser'
	static bool Kopf(const FString& Ordner, const FKzStrecke& T, int32 Runden, double& Zeit, double& Punkte, FString& Auto);
	bool Laden(const FString& Ordner, const FKzStrecke& T, int32 Runden); void Setzen(const TArray<int16>& D, const double A[3], const FKzStrecke& T);
	void Stellen(double Zeit, double Mx, double Mz, bool bAn, const FKzAuto::FMasse& S); // Mx, Mz = eigenes Auto: ganz nah wird der Geist unsichtbar
	bool Stand(double Pr, double Zeit, double& Sek, double& Pkt); // Rückstand an dieser Stelle der Strecke
	int32 N = 0; double X = 0, Y = 0, Z = 0, Yaw = 0, Pitch = 0, Roll = 0, Spin = 0, Lenk = 0, K = 0, Zeit = 0, Punkte = 0; bool bSichtbar = false; FString Auto, Farbe; FKzTune Tune;
private:
	bool Sprung(int32 I) const { return Kz::Laenge(Px[I + 1] - Px[I], Pz[I + 1] - Pz[I]) > 13; } TArray<float> Px, Py, Pz, Pa, Pn, Pr, Pp, Pf; int32 Zeiger = 0; double Vor = -1;
};
