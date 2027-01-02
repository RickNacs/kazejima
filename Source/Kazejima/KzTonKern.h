#pragma once
#include "CoreMinimal.h"

/* Rechnet den ganzen Ton des Spiels: Motoren, Reifen, Wind, Hupe, Geräusche und Musik. Läuft im Ton-Thread; das Spiel schickt nur Stellwerte. */
struct FKzMotorWert { int32 Zyl = 6; double Rate = 1, Tief = 700, Laut = 0, Seite = 0; };
struct FKzTonStand
{
	FKzMotorWert Ich, Andere[4]; double Reifen = 0, Rf0 = 980, Rf1 = 1530, Wind = 0, WindF = 500, Rollen = 0, Nitro = 0, Hupe = 0, Geraeusche = 1, Musik = 1, Regen = 0; bool bKlub = false, bMenue = false; // bKlub: Musik vom Autotreffen, bMenue: das ruhige Stück aus dem Menü
};
class KAZEJIMA_API FKzTonKern
{
public:
	bool Laden(const FString& Ordner);
	void Stand(const FKzTonStand& S) { FScopeLock L(&Schloss); Neu = S; }
	void Spielen(const TCHAR* Name, double Laut = 1) { if (const int32* I = Namen.Find(Name)) { FScopeLock L(&Schloss); Auftraege.Add({ *I, Laut }); } }
	void Rechnen(float* Aus, int32 Rahmen, int32 Kanaele, double Rate); // Aus: Rahmen * Kanaele Werte
	std::atomic<double> Schlag{ -1 }; // Taktschlag der Klubmusik, -1 = läuft nicht
	std::atomic<float> Spitze{ 0 }; std::atomic<int64> Gerechnet{ 0 }; float Endlaut = 1;
private:
	struct FKlang { int32 N = 0, Schleife = -1; double Sr = 32000; TArray<float> D; };
	struct FFilter { double B0 = 0, B1 = 0, B2 = 0, A1 = 0, A2 = 0, X1 = 0, X2 = 0, Y1 = 0, Y2 = 0; void Tief(double F, double Q, double Sr); void Band(double F, double Q, double Sr); void Hoch(double F, double Q, double Sr); double Lauf(double X) { const double Y = B0 * X + B1 * X1 + B2 * X2 - A1 * Y1 - A2 * Y2; X2 = X1; X1 = X; Y2 = Y1; Y1 = Y; return Y; } };
	struct FMotor { int32 Zyl = 0; double Pa = 0, Pb = 0, Rate = 1, Tief = 700, Laut = 0, Seite = 0; FFilter F, Fb; };
	struct FStimme { int32 K; double P, Laut; };
	void MotorLauf(FMotor& M, const FKzMotorWert& Z, bool bVoll, double* L, double* R, int32 n, double Rate);
	double Rauschen(double& P, double Schritt);
	TArray<FKlang> Klaenge; TMap<FString, int32> Namen; TMap<int32, int32> Motoren; int32 KMusik = -1, KHupe = -1, KKlub = -1, KMenue = -1;
	FCriticalSection Schloss; FKzTonStand Neu, Ziel; TArray<TPair<int32, double>> Auftraege; TArray<FStimme> Stimmen;
	FMotor Ich, Andere[4]; FFilter Fr0, Fr1, Fw, Fro, Fn, Fh, Fb; TArray<float> Rausch; double Pr[7] = {}, Regen = 0, Reifen = 0, Wind = 0, WindF = 500, Rollen = 0, Nitro = 0, Hupe = 0, Ger = 1, Mus = 1, PMu[3] = {}, WMu[3] = {}, PHupe = 0, Druck = 0, KnieK = 0, Ausgleich = 1;
};
