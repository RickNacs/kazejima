#pragma once
#include "CoreMinimal.h"
#include "KzWelt.h"

struct FKzEingabe { double Gas = 0, Bremse = 0, Lenk = 0; bool bHand = false, bNitro = false; };

/* Fahrverhalten: genau die Regeln aus der bisherigen Version (Antrieb, Grip, Drift, Sprünge, Zusammenstöße) */
class KAZEJIMA_API FKzAuto
{
public:
	struct FWerte { double Acc, Top, Grip, Brake, TurnR, OffGrip, OffTop, Drift, Lenk, NVerb, NKraft; bool bQuer; } P;
	struct FMasse { double L, Rw, Zf, Zr, Tr, Arch, Masse, Lift, Einschlag; bool bQuer; double Ton, Zyl, Tw; } S; struct FSpur { double X = 0, Y = 0, Z = 0, Nx = 0, Nz = 0, A = 0; int32 Da = 0; } Spur[4]; // Spur: letzte Stelle der Reifenspur je Rad
	FKzEingabe In; const FKzWelt* Welt = nullptr; double Nass = 0, Tief = 0, Not = 0; bool bHand = true, bSpieler = true; int32 Gruppe = 0; // bHand: von Hand gefahren; Not: Lenkung, die die Fahrhilfe gerade gibt; Gruppe: Absperrungen dieses Rennens zählen mit
	double X = 0, Y = 0, Z = 0, Yaw = 0, Vx = 0, Vy = 0, Vz = 0, W = 0, Steer = 0, Pitch = 0, Roll = 0, Luft = 0, E = 0, Hub = 0, Yv = 0;
	double GA = 0, GB = 0, Dr = 0, Beta = 0, Off = 0, SandK = 0, Ax = 0, Ay = 0, Br = 0, Bp = 0, Bh = 0, Bvr = 0, Bvp = 0, Bvh = 0, Vf = 0, Vl = 0, Rpm = .2, Schalt = 0, TrefferT = 0, Spin = 0, Bo = 0, Ueb = 0, Nitro = 1, StossV = 0, LandV = 0, LandLuft = 0, AbX = 0, AbZ = 0, Weit = 0, StossX = 0, StossY = 0, StossZ = 0; // Ab = Absprung, Weit = Sprungweite
	int32 Gang = 1, Auf = 0; bool bBoden = true, bNOn = false, bWasser = false, bDing = false;
	double RadY[4] = { 0, 0, 0, 0 }, RadX[4] = { 0, 0, 0, 0 }, LenkBild = 0; FTransform Karosse;

	void Einrichten(const FKzWelt& Welt);
	void Einrichten(const FKzWelt& Welt, const TMap<FString, double>& P, const TMap<FString, double>& S, double Tief, double Ton);
	double KurveMax(double V, bool bVonHand = false) const; // engste Kurve (1/Radius)
	static double Kurvenlage(double V, double Nass);
	static void Paare(const TArray<FKzAuto*>& Autos); // Autos stoßen gegeneinander
	void Stellen(double X, double Z, double Yaw, double Y = NAN);
	double Tempo() const { return Kz::Laenge(Vx, Vz); }
	void Lenken(double Ziel, double Dt, bool bAnalog);
	void Schritt(double Dt);
	void Hindernisse();
	void Dinge(FKzWelt& Welt, TArray<int32>& Wach, bool bIch = true);
	void Bild(double Dt);
private:
	void Stoss(double Nx, double Nz, double Pen, double Off);
};
