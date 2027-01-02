#pragma once
#include "CoreMinimal.h"
#include "KzVerkehr.h"

/* Menschen in der Stadt: laufen auf den Gehwegen, gehen über Zebrastreifen, unterhalten sich und springen vor Autos zur Seite. Überfahren kann man niemanden. */
struct FKzEcke { int32 I = 0, J = 0, Sx = 1, Sz = 1; bool operator==(const FKzEcke& B) const { return I == B.I && J == B.J && Sx == B.Sx && Sz == B.Sz; } };
struct FKzPerson
{
	int32 Art = 0, Nr = 0, B = 0, K = 1; double Gr = 1, V = 1, Ph = 0, X = 0, Z = 0, Y = 0, H = 0, Vy = 0, Sx = 0, Sz = 0, Flug = 0, Schreck = 0, Ruhe = 0, Wink = 0, Amp = 0, Warte = 0, Yaw = 0, Fx = 0, Fz = 0, FYaw = 0;
	bool bAus = false, bGelaende = false; int32 Schirm = -1; // bAus: nicht da; bGelaende: steht irgendwo auf der Insel; Schirm: Farbe, -1 = keiner
	bool bFest = false, bZebra = false, bLos = false, bVor = false; FKzEcke E, Vor; TArray<FVector2D> W; const FKzAuto* C = nullptr;
};
class KAZEJIMA_API FKzLeute
{
public:
	void Start(const FKzLeben& Leben, const FKzWelt& Welt);
	void Schritt(double Dt, const TArray<FKzAuto*>& Autos, const FKzAuto& Ich, double Kx, double Kz, bool bHupe);
	double Voraus(const FKzAuto& C, double S, double K, double Weit) const;
	double Frei(double X, double Z) const;
	/* Bewegung für das Bild: Schrittwinkel, Schrittweite, rechter Arm, linker Arm; Hub = Auf und Ab */
	void Gang(const FKzPerson& P, float* Aus, double& Hub) const;
	TArray<FKzPerson> Einzel; // fünf Kunden und ein Gast für die Aufträge, dann 15 Leute vom Autotreffen
	TArray<FKzPerson> Liste; bool bDa = false, bRennen = false; void Rennen(bool b, double Px, double Pz); int32 Hui = 0; // Hui: so viele sind gerade vor dem Spieler weggesprungen
private:
	bool Hat(int32 I, int32 J) const { for (const auto& T : Leben->Teile) if (I >= T.I0 && J >= T.J0 && I < T.I1 && J < T.J1) return true; return false; } TArray<FIntPoint> Bloecke, Plaetze;
	double Bx(int32 I) const { return Leben->X0 + I * 72 + 36; } double Bz(int32 J) const { return Leben->Z0 + J * 72 + 36; }
	FVector2D Punkt(int32 I, int32 J, int32 S, double U, double O) const;
	const TArray<FVector2D>& Weg(int32 I, int32 J, int32 S, int32 B);
	void Route(FKzPerson& P, bool bNurBlock = false);
	void Setzen(FKzPerson& P, double Px, double Pz, double Min, double Max);
	void Gruppe(FKzPerson& A, FKzPerson& B);
	void Sprung(FKzPerson& P, const FKzAuto& C, double L, double Vx, double Vz, double Zeit, bool bIch);
	const FKzLeben* Leben = nullptr; const FKzWelt* Welt = nullptr; TMap<int32, TArray<FVector2D>> Wege; double HuiT = 0;
};
