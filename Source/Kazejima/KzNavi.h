#pragma once
#include "CoreMinimal.h"
#include "KzWelt.h"

/* Straßennetz beider Karten: kürzeste Wege, Haltestellen, Orte und Blitzer */
struct FKzWegPunkt { double X = 0, Z = 0; bool bKreuz = false; };
struct FKzOrt { FString Name; double X = 0, Z = 0, U = 0, V = 0; }; // U, V = Platz des Schilds auf der Karte
struct FKzHalt { double X = 0, Z = 0, Px = 0, Pz = 0, Yaw = 0; };
struct FKzFahrziel { FString Name, Text; double X = 0, Z = 0; };
struct FKzBlitzer { int32 Id = 0; FString Name; double X = 0, Y = 0, Z = 0, Tx = 0, Tz = 0, Dx = 0, Dz = 0, W = 0; int32 Limit = 0; double S = 0, T = 0; bool bS = false; };
class KAZEJIMA_API FKzNetz
{
public:
	bool Laden(const FString& Ordner);
	double Suche(double X0, double Z0, double X1, double Z1, TArray<FKzWegPunkt>& W) const; // gibt die Länge mit Anfahrt zurück
	bool Nahe(double X, double Z, double& Ax, double& Az) const; // nächster Punkt auf einer Straße dieser Karte
	static double Laenge(const TArray<FKzWegPunkt>& W, int32 Ab = 0);
	double Halb = 900; TArray<FKzHalt> Plaetze; TArray<FKzFahrziel> Ziele; TArray<FKzOrt> Orte; TArray<FKzBlitzer> Blitzer;
private:
	TArray<double> Kx, Kz; TArray<TArray<TPair<int32, double>>> Ke;
};

/* Navi: führt zu einem markierten Ziel */
class KAZEJIMA_API FKzNavi
{
public:
	struct FEcke { double S, D; };
	void Start(const FKzNetz& N) { Netz = &N; Loeschen(); }
	bool Setzen(double X, double Z, const FString& Name, double Ax, double Az); // Ax, Az = Auto; falsch: du stehst schon da
	void Loeschen() { bZiel = false; Weg.Reset(); S.Reset(); Ecken.Reset(); }
	enum EErg { Ruht, Faehrt, Da }; EErg Schritt(double Dt, double X, double Z, double Yaw, double Blick);
	FVector2D Bei(double Q) const; double Richtung(double A, double B) const { const FVector2D P = Bei(A), Q = Bei(B); return atan2(Q.X - P.X, Q.Y - P.Y); } double Lang() const { return S.Num() ? S.Last() : 0; }
	static FString Meter(double D); FString Info(double X, double Z);
	bool bZiel = false; double Zx = 0, Zz = 0; FString Name, Text, Weit; double Pfeil = 0, Stand = 0; TArray<FKzWegPunkt> Weg; TArray<double> S; TArray<FEcke> Ecken; int32 Fassung = 0; // Fassung zählt bei jedem neuen Weg hoch
private:
	void Suchen(double X, double Z); double Stelle(double X, double Z, double& D);
	const FKzNetz* Netz = nullptr; int32 Idx = 0, Nr = 0; double WegT = 0;
};
