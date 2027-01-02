#include "KzBewegt.h"
#include "KzAuto.h"
#include "KzInselDaten.h"
#include "KzWetter.h"
#include "KzZeit.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInstanceDynamic.h"
using namespace Kz;

static constexpr double TAU = 2 * UE_DOUBLE_PI;
AKzBewegt::AKzBewegt() { PrimaryActorTick.bCanEverTick = false; RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Wurzel")); RootComponent->SetMobility(EComponentMobility::Movable); }

static FTransform Xyz(double Rx, double Ry, double Rz, double X, double Y, double Z) { const double a = cos(Rx), b = sin(Rx), c = cos(Ry), d = sin(Ry), e = cos(Rz), f = sin(Rz); const float M[16] = { float(c * e), float(a * f + b * e * d), float(b * f - a * e * d), 0, float(-c * f), float(a * e - b * f * d), float(b * e + a * f * d), 0, float(d), float(-b * c), float(a * c), 0, float(X), float(Y), float(Z), 1 }; return MatrixNachUnreal(M); } // Drehreihenfolge XYZ
void AKzBewegt::Lage(const FKzBeweg& B, double t, double s, double Seit, TArray<FTransform>& A)
{
	const TArray<float>& P = B.P; const FString& K = B.Art; const int32 i = B.Nr; A.Reset(); auto Dreh = [&](double Rx, double Ry, double Rz, double Sk = 1) { FTransform T = NachUnreal(Rx, Ry, Rz, P[0], P[1], P[2]); T.SetScale3D(FVector(Sk)); A.Add(T); };
	if (K == TEXT("linse")) Dreh(0, -t * .55, 0);
	else if (K == TEXT("windrad")) Dreh(0, 0, t * .9 + P[3]);
	else if (K == TEXT("rad")) Dreh(0, 0, t * .22);
	else if (K == TEXT("gondel")) for (int32 k = 0; k < B.Zahl; k++) { const double a = (double)k / B.Zahl * TAU + t * .22; A.Add(FTransform(Ort(P[0] + cos(a) * P[3], P[1] + sin(a) * P[3], P[2]))); }
	else if (K == TEXT("ballon")) A.Add(FTransform(FQuat::Identity, Ort(P[0] + sin(t * .05 + i) * 26, P[1] + sin(t * .23 + i * 2) * 5, P[2] + cos(t * .04 + i) * 26), FVector(P[3])));
	else if (K == TEXT("boot")) A.Add(Xyz(sin(t * .8 + i) * .04, P[3] + sin(t * .1 + i) * .3, sin(t * .6 + i * 2) * .07, P[0], P[1], P[2]));
	else if (K == TEXT("phoenix")) Dreh(0, .5 * sin(t * .23) + .22 * sin(t * .71), 0, P[3]);
	else if (K == TEXT("jet")) { const double a = t * .045; A.Add(NachUnreal(0, atan2(cos(a) * 1250, -sin(a) * 950), -.22, 150 + sin(a) * 1250, 230 + sin(a * 2) * 25, -150 + cos(a) * 950)); }
	else if (K == TEXT("mrad")) Dreh(-t * .12, 0, 0);
	else if (K == TEXT("mgondel")) for (int32 k = 0; k < B.Zahl; k++) { const double a = (double)k / B.Zahl * TAU + t * .12; A.Add(FTransform(Ort(P[0], P[1] + sin(a) * P[3], P[2] + cos(a) * P[3]))); }
	else if (K == TEXT("pfote")) Dreh(.12 + .42 * sin(t * 2.6), 0, P[3]);
	else if (K == TEXT("koi")) for (int32 k = 0; k < B.Zahl; k++) { const double w = t * (.22 + k % 3 * .07) * (k % 2 ? 1 : -1) + k * 1.7, R = 2.6 + k % 4 * 1.25 + sin(t * .4 + k) * .5; A.Add(NachUnreal(0, -w + (k % 2 ? 0 : UE_DOUBLE_PI) + sin(t * 5 + k) * .14, 0, P[0] + cos(w) * R, P[1], P[2] + sin(w) * R)); }
	else if (K == TEXT("stern")) for (int32 k = 0; k < B.Zahl; k++) { FTransform T = NachUnreal(0, t * 1.8 + k, 0, P[k * 3], P[k * 3 + 1] + sin(t * 2 + k) * .18, P[k * 3 + 2]); T.SetScale3D(FVector(1.05)); A.Add(T); }
	else if (K == TEXT("glocke")) Dreh(s > .75 ? -.07 * exp(-(s - .75) * .5) * sin((s - .75) * 3.4) : 0, 0, 0);
	else if (K == TEXT("balken")) A.Add(FTransform(Ort(P[0], P[1], P[2] + (s < .55 ? -1.1 * sin(s / .55 * UE_DOUBLE_PI / 2) : s < .75 ? Misch(-1.1, .45, (s - .55) / .2) : .45 * exp(-(s - .75) * 1.1) * cos((s - .75) * 2.6)))));
	else if (K == TEXT("himmel")) for (int32 k = 0; k < B.Zahl; k++) { const float* q = &P[3 + k * 6]; const double a = Seit - q[2], h = a * q[3]; FTransform T = Xyz(sin(t * .9 + q[5]) * .1, q[5], cos(t * .8 + q[5]) * .1, P[0] + q[0] + a * .55 + sin(t * .5 + q[5]) * 1.4, P[1] + 1 + h, P[2] + q[1] + a * .4 + cos(t * .43 + q[5]) * 1.4); T.SetScale3D(FVector(a < 0 ? .0001 : q[4] * Weich(0, 1.6, a) * (1 - Weich(38, 48, a)) + .0001)); A.Add(T); }
}

void AKzBewegt::Start(UKzInselDaten* D, UKzWegDaten* W, const FKzWelt& Welt)
{
	Daten = D; auto Fertig = [this](UStaticMeshComponent* C, UStaticMesh* N, bool bSch) { C->SetMobility(EComponentMobility::Movable); C->SetupAttachment(RootComponent); C->SetStaticMesh(N); C->SetCollisionEnabled(ECollisionEnabled::NoCollision); C->SetGenerateOverlapEvents(false); C->SetCanEverAffectNavigation(false); C->SetCastShadow(bSch); return C; };
	for (const FVector3f& Q : D->Bluete) Bluete.Add((int64)Q.X * 4096 + (int64)Q.Y, Q.Z);
	TArray<FTransform> T; for (const FKzBeweg& B : D->Beweg)
	{
		if (!B.Netz) continue; if (B.Art == TEXT("ball")) { Ball.Start(Welt, B.P[0], B.P[1], B.P[2]); BallNetz = Fertig(NewObject<UStaticMeshComponent>(this), B.Netz, true); BallNetz->SetRelativeScale3D(FVector(Ball.R)); BallNetz->LDMaxDrawDistance = 60000; BallNetz->RegisterComponent(); continue; }
		Lage(B, 0, 99, 999, T); if (B.Art == TEXT("stern")) { for (int32 k = 0; k < B.Zahl; k++) { FStern S; S.P = FVector(B.P[k * 3], B.P[k * 3 + 1], B.P[k * 3 + 2]); S.C = Fertig(NewObject<UStaticMeshComponent>(this), B.Netz, B.bSchatten); S.C->SetRelativeTransform(T[k]); S.C->LDMaxDrawDistance = 90000; S.C->RegisterComponent(); Sterne.Add(S); } continue; }
		FTeil E; E.B = &B; E.Mitte = T[0].GetLocation(); E.Weit = B.Art == TEXT("koi") ? 120 : B.Art == TEXT("pfote") ? 260 : 0;
		if (B.Zahl > 1) { E.I = NewObject<UInstancedStaticMeshComponent>(this); E.C = E.I; Fertig(E.I, B.Netz, B.bSchatten); if (B.Farben.Num()) E.I->SetNumCustomDataFloats(3); E.I->AddInstances(T, false); for (int32 k = 0; k * 3 + 2 < B.Farben.Num(); k++) E.I->SetCustomData(k, TArrayView<const float>(&B.Farben[k * 3], 3)); }
		else { E.C = Fertig(NewObject<UStaticMeshComponent>(this), B.Netz, B.bSchatten); E.C->SetRelativeTransform(T[0]); }
		if (E.Weit > 0) E.C->LDMaxDrawDistance = E.Weit * 200; E.C->RegisterComponent(); if (B.Art == TEXT("himmel")) E.C->SetVisibility(false); if (B.Art == TEXT("glocke")) { bGlocke = true; for (int32 k = 0; k < 3; k++) Platz[k] = B.P[3 + k]; } Teile.Add(E);
	}
	if (W && W->Bluete && Bluete.Num()) { Luft = Fertig(NewObject<UStaticMeshComponent>(this), W->Bluete, false); Luft->SetBoundsScale(8000); Luft->RegisterComponent(); Luft->SetVisibility(false); MLuft = Luft->CreateDynamicMaterialInstance(0); }
}
void AKzBewegt::Bild(double Dt, double Uhr, const FVector& Ka, const FKzZeit& Z)
{
	Schlag += Dt; Seit += Dt; TArray<FTransform> T;
	for (FTeil& E : Teile)
	{
		const FKzBeweg& B = *E.B; if (E.Weit > 0 && FVector::DistXY(E.Mitte, Ka) > E.Weit * 100) continue; if (B.Art == TEXT("himmel")) { const bool b = Seit < 62; if (E.C->IsVisible() != b) E.C->SetVisibility(b); if (!b) continue; } else if (Schlag > 30 && Schlag < 99 && (B.Art == TEXT("glocke") || B.Art == TEXT("balken"))) continue;
		Lage(B, Uhr, Schlag, Seit, T); if (E.I) E.I->BatchUpdateInstancesTransforms(0, T, false, true, true); else E.C->SetRelativeTransform(T[0]); if (B.Art == TEXT("mrad")) { bRadLicht = true; RadLicht = FTransform(-T[0].GetLocation()) * T[0]; }
	}
	for (int32 k = 0; k < Sterne.Num(); k++) { FStern& S = Sterne[k]; if (!S.bDa || FVector::DistXY(Ort(S.P.X, 0, S.P.Z), Ka) > 45000) continue; FTransform F = NachUnreal(0, Uhr * 1.8 + k, 0, S.P.X, S.P.Y + sin(Uhr * 2 + k) * .18, S.P.Z); F.SetScale3D(FVector(1.05)); S.C->SetRelativeTransform(F); }
	if (BallNetz) BallNetz->SetRelativeLocationAndRotation(Ort(Ball.X, Ball.Y, Ball.Z), Ball.Q);
	if (!Luft) return; Wind = Nach(Wind, Nahe(Ka.X / 100, Ka.Y / 100), 1.2, Dt); const bool b = Wind > .01; if (Luft->IsVisible() != b) Luft->SetVisibility(b); if (!b) return; Luft->SetWorldLocation(Ka); MLuft->SetVectorParameterValue(TEXT("Weg"), FLinearColor(Ka.X / 100, Ka.Z / 100, Ka.Y / 100, Wind)); MLuft->SetScalarParameterValue(TEXT("Uhr"), fmod(Uhr, 4096)); MLuft->SetVectorParameterValue(TEXT("Hell"), Z.Misch3(TEXT("ffffff"), TEXT("ffd3bd"), TEXT("b39cbc")));
}
double AKzBewegt::Nahe(double X, double Z) const { const float* V = Bluete.Find((int64)FMath::FloorToDouble(X / 22) * 4096 + (int64)FMath::FloorToDouble(Z / 22)); return V ? *V : 0; }
int32 AKzBewegt::SternBei(double X, double Y, double Z) const { for (int32 k = 0; k < Sterne.Num(); k++) { const FStern& S = Sterne[k]; if (S.bDa && FMath::Abs(S.P.X - X) < 2.9 && FMath::Abs(S.P.Z - Z) < 2.9 && FMath::Abs(S.P.Y - Y - .6) < 2.6) return k; } return -1; }
void AKzBewegt::SterneSetzen(const TArray<int32>& G) { for (int32 k = 0; k < Sterne.Num(); k++) { FStern& S = Sterne[k]; S.bDa = !G.Contains(k); if (S.C->IsVisible() != S.bDa) S.C->SetVisibility(S.bDa); } }
FString AKzBewegt::Stand() const { int32 n = 0; for (const FStern& S : Sterne) n += S.bDa; return FString::Printf(TEXT("%d Teile, %d von %d Sternen da, Blüten %.2f, Schlag %.1f, Ball %.1f %.1f %.1f"), Teile.Num(), n, Sterne.Num(), Wind, Schlag, Ball.X, Ball.Y, Ball.Z); }

/* ---------- Fußball ---------- */
void FKzBall::Start(const FKzWelt& W, double X0, double Z0, double R0) { Sx = X0; Sz = Z0; R = R0; bDa = true; Feld.X = X0; Feld.Z = Z0; Feld.Hw = 58; Feld.Hd = 40; Feld.H = W.Boden(X0, Z0).Y; Heim(W, 0); } // der Bolzplatz ist auf beiden Karten gleich groß
void FKzBall::Heim(const FKzWelt& W, double H) { X = Sx; Z = Sz; Y = W.Boden(X, Z).Y + R + H; Vx = Vy = Vz = Tor = Weg = 0; }
void FKzBall::Schritt(const FKzWelt& W, const TArray<FKzAuto*>& Autos, double Dt)
{
	Vy -= 13 * Dt; X += Vx * Dt; Y += Vy * Dt; Z += Vz * Dt; const double G = W.Boden(X, Z).Y + R;
	if (Y < G) { Y = G; Vy = Vy < -1 ? -Vy * .62 : 0; const double F = exp(-.45 * Dt), E = .6; Vx *= F; Vz *= F; const double A = (W.Gelaende(X + E, Z) - W.Gelaende(X - E, Z)) / (2 * E), B = (W.Gelaende(X, Z + E) - W.Gelaende(X, Z - E)) / (2 * E); if (FMath::Abs(A) + FMath::Abs(B) > .05) { Vx -= A * 7 * Dt; Vz -= B * 7 * Dt; } }
	for (FKzAuto* Wer : Autos)
	{
		FKzAuto& C = *Wer; if (FMath::Abs(C.X - X) > 6 || FMath::Abs(C.Z - Z) > 6) continue; const double L = C.S.L * .34; for (const double Of : { L, 0., -L })
		{
			const double Dx = X - C.X - sin(C.Yaw) * Of, Dy = Y - C.Y - .7, Dz = Z - C.Z - cos(C.Yaw) * Of, D = sqrt(Dx * Dx + Dy * Dy + Dz * Dz), Rr = R + .95; if (D >= Rr || D < 1e-6) continue; const double Nx = Dx / D, Ny = Dy / D, Nz = Dz / D; X += Nx * (Rr - D); Y += FMath::Max(0., Ny * (Rr - D)); Z += Nz * (Rr - D);
			const double V = (Vx - C.Vx) * Nx + (Vy - C.Vy) * Ny + (Vz - C.Vz) * Nz; if (V < 0) { Vx -= 1.55 * V * Nx; Vy -= 1.3 * V * Ny - FMath::Min(5., -V * .16); Vz -= 1.55 * V * Nz; C.Vx *= .985; C.Vz *= .985; if (V < -1.5) bKick = true; }
		}
	}
	if (const auto* H = W.Hindernisse(X, Z)) for (const FKzHindernis* O : *H)
	{
		if (Y - R > O->Oben || O->Gruppe) continue; double Nx, Nz, Rr; if (O->T == 0) { Nx = X - O->A; Nz = Z - O->B; Rr = R + O->C; } else if (O->T == 1) { const double Dx = X - O->A, Dz = Z - O->B, Lx = Dx * O->E - Dz * O->F, Lz = Dx * O->F + Dz * O->E, Ax = Lx - Klemm(Lx, -O->C, O->C), Az = Lz - Klemm(Lz, -O->D, O->D); Nx = Ax * O->E + Az * O->F; Nz = -Ax * O->F + Az * O->E; Rr = R; } else continue;
		const double D = Laenge(Nx, Nz); if (D >= Rr || D < .001) continue; Nx /= D; Nz /= D; X += Nx * (Rr - D); Z += Nz * (Rr - D); const double V = Vx * Nx + Vz * Nz; if (V < 0) { Vx -= 1.6 * V * Nx; Vz -= 1.6 * V * Nz; }
	}
}
bool FKzBall::Bild(const FKzWelt& W, double Dt)
{
	const double V = Laenge(Vx, Vz); if (V > .02) { Q = FQuat(FVector(Vz / V, -Vx / V, 0), -V / R * Dt) * Q; Q.Normalize(); }
	if (Tor > 0) { if ((Tor -= Dt) <= 0) Heim(W, 7); return false; } const double U = X - Feld.X;
	if (FMath::Abs(U) > 50.6 && FMath::Abs(U) < 54 && FMath::Abs(Z - Feld.Z) < 6.8 && Y < Feld.H + 5) { Tor = 2.6; Vx *= .15; Vz *= .3; return true; }
	if (Laenge(U, Z - Feld.Z) > 75 || Y < 1) { if ((Weg += Dt) > 5) Heim(W, 7); } else Weg = 0; return false;
}
