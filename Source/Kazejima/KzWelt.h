#pragma once
#include "CoreMinimal.h"

/* Rechenhelfer. Alle Fahrdaten sind in Metern: x und z liegen flach, y zeigt nach oben. */
namespace Kz
{
	inline double Klemm(double V, double A, double B) { return V < A ? A : V > B ? B : V; }
	inline double Misch(double A, double B, double T) { return A + (B - A) * T; }
	inline double Weich(double A, double B, double V) { const double T = Klemm((V - A) / (B - A), 0, 1); return T * T * (3 - 2 * T); }
	inline double Nach(double A, double B, double K, double Dt) { return Misch(A, B, 1 - FMath::Exp(-K * Dt)); }
	inline double Vorz(double V) { return V > 0 ? 1. : V < 0 ? -1. : 0.; }
	inline double Laenge(double A, double B) { return FMath::Sqrt(A * A + B * B); }
	KAZEJIMA_API double WinkelDiff(double A, double B);
	/* Drehung und Ort aus der Fahrwelt (Meter, y oben) in Unreal (Zentimeter, z oben) umrechnen */
	KAZEJIMA_API FTransform NachUnreal(double Rx, double Ry, double Rz, double X, double Y, double Z);
	KAZEJIMA_API FTransform MatrixNachUnreal(const float* M);
	inline FVector Ort(double X, double Y, double Z) { return FVector(X * 100, Z * 100, Y * 100); }
	enum EBelag { Asphalt = 0, Gras = 1, Sand = 2, Holz = 3 };
}

struct FKzStrasse { FString Name; int32 N = 0; bool bZu = false; double W = 0, Prio = 0; TArray<FIntPoint> Bruecken; TArray<float> X, Z, Y, Tx, Tz; };
struct FKzRampe
{
	double X, Z, Yaw, W, L, Y0, Y1, P, Top, Ab, R, C, S; bool bHolz;
	double Hoehe(double U) const;
	double Stufe(double U) const { return U < Ab + 2.6 || (Top != 0 && U > L / 2 - 2.6) ? .7 : .3; }
};
struct FKzFlaeche { double X, Z, Hw, Hd, H; bool bGitter; };
struct FKzTrichter { double X, Z, R; int32 NA, NB; double U0 = 0, V0 = 0; bool bGras = false; TArray<FVector> G, Farbe; /* U0 > 0: Flicken, wird beim Laden gezeichnet */ const FVector& At(int32 A, int32 B) const { return G[A * (NB + 1) + B]; } };
struct FKzHindernis { int32 T; double A, B, C, D, E, F, Oben, Unten; int32 Gruppe = 0; }; // Gruppe: 1 + Nummer der Rennstrecke, nur im Rennen da

/* Zwei Karten: die Insel Kazejima und Costa Brisa (intern Miami). Die Meeresbrücke führt auf beiden zum Tor, dort geht es drüben weiter */
struct KAZEJIMA_API FKzKarte
{
	static FString Daten(bool bMi); static FString Pfad(bool bMi, const TCHAR* N); // Fahrdaten und Bilder
	static double Raus(bool bMi) { return bMi ? 1 : -1; } static double TorX(bool bMi) { return bMi ? 3240 : -2700; } static double TorZ(bool bMi) { return bMi ? -36 : 45; }
};

/* Kennung eines Bauwerks: 0 = keins, 1.. = Straße (Brücke), 10001.. = Rampe */
struct FKzBoden { double Y = 0; int32 S = 1; int32 Rampe = -1; int32 St = 0; double By = 0; int32 Bs = 1; double Stufe = .3; };

/* Umwerfbares: Pylonen, Kisten, Laternen ... */
struct FKzDingArt { FString Name; double R, Verlust, Hoch, Flug, Ruhe, Dreh; bool bHaufen; };
struct FKzDing { int32 Art, Nr; double X, Y, Z, Yaw, Gr, Px, Py, Pz, T = 0; FQuat Q, Q0; FVector V = FVector::ZeroVector, W = FVector::ZeroVector; bool bAn = false; };

class KAZEJIMA_API FKzWelt
{
public:
	bool Laden(const FString& Ordner);
	double Gelaende(double X, double Z) const;
	FKzBoden Boden(double X, double Z) const;
	bool NaechsteStrasse(double X, double Z, double Yaw, double& Ox, double& Oz, double& Oy, double& OYaw) const;
	const TArray<const FKzHindernis*>* Hindernisse(double X, double Z) const { return Gitter.Find(Feld(X, Z, 14)); }
	const TArray<int32>* DingeBei(double X, double Z) const { return DingGitter.Find(Feld(X, Z, 12)); }

	TArray<FKzRampe> Rampen; TArray<FKzStrasse> Strassen; TArray<FKzFlaeche> Flaechen; TArray<FKzTrichter> Trichter; TArray<FKzHindernis> Hart;
	TArray<FKzHindernis> Treffen; void TreffenDazu(TArray<FKzHindernis>&& L) { Treffen = MoveTemp(L); for (const FKzHindernis& O : Treffen) Einordnen(O); } // Autos beim Autotreffen, nur nachts da
	TArray<FKzDingArt> DingArten; TArray<FKzDing> Dinge;
	double Start[3] = { 0, 0, 0 }, Werk[3] = { 0, 0, 0 };
	struct FScheune { FString Id; double X, Y, Z, Yaw, Kx, Kz, Kr; int32 Riegel, Stand; TArray<FVector4d> Tor; }; bool bMiami = false; TArray<FScheune> Scheunen; // versteckte Autos
	TMap<FString, double> AutoP, AutoS, AutoHaube; double AutoTief = 0;
private:
	void Einordnen(const FKzHindernis& O);
	struct FTreffer { int32 R = -1, I = 0; double T = 0, E = 0, Y = 0; };
	bool StrasseBei(double X, double Z, FTreffer& O, int32 Nur = -1) const; int32 Meer = -1, Drift = -1;
	bool AufBruecke(const FKzStrasse& R, int32 I, int32 M, FIntPoint& Aus) const;
	bool TrichterHoehe(double X, double Z, double Y, double& H, bool& bGras) const;
	static int64 Feld(double X, double Z, double C) { return (int64)FMath::FloorToDouble(X / C) * 8192 + (int64)FMath::FloorToDouble(Z / C); }
	int32 N = 0; double Zelle = 5, Halb = 900, X0 = 0, Z0 = 0; TArray<float> H;
	TMap<int64, TArray<FIntPoint>> Segmente; TMap<int64, TArray<const FKzHindernis*>> Gitter; TMap<int64, TArray<int32>> DingGitter;
};
