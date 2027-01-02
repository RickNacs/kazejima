#include "KzRauch.h"
#include "Components/InstancedStaticMeshComponent.h"
using namespace Kz;

static constexpr int32 ZAHL = 1500, SPUREN = 2600;
static double Zu() { return FMath::FRand(); } static double R(double V) { return (FMath::FRand() - .5) * V; }
AKzRauch::AKzRauch() { PrimaryActorTick.bCanEverTick = false; RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Wurzel")); RootComponent->SetMobility(EComponentMobility::Movable); }
void AKzRauch::Start(UStaticMesh* W, UStaticMesh* Sp)
{
	if (Sp) { SpurNetz = NewObject<UInstancedStaticMeshComponent>(this); SpurNetz->SetMobility(EComponentMobility::Movable); SpurNetz->SetupAttachment(RootComponent); SpurNetz->SetStaticMesh(Sp); SpurNetz->SetNumCustomDataFloats(9); SpurNetz->SetCollisionEnabled(ECollisionEnabled::NoCollision); SpurNetz->SetGenerateOverlapEvents(false); SpurNetz->SetCanEverAffectNavigation(false); SpurNetz->SetCastShadow(false); SpurNetz->SetTranslucentSortPriority(0); TArray<FTransform> T; T.Init(FTransform(FQuat::Identity, FVector(0, 0, -100000)), SPUREN); SpurNetz->AddInstances(T, false); SpurNetz->RegisterComponent(); }
	Teile.SetNum(ZAHL); Netz = NewObject<UInstancedStaticMeshComponent>(this); Netz->SetMobility(EComponentMobility::Movable); Netz->SetupAttachment(RootComponent); Netz->SetStaticMesh(W); Netz->SetNumCustomDataFloats(4); Netz->SetCollisionEnabled(ECollisionEnabled::NoCollision); Netz->SetGenerateOverlapEvents(false); Netz->SetCanEverAffectNavigation(false); Netz->SetCastShadow(false); Netz->SetTranslucentSortPriority(5);
	TArray<FTransform> T; T.Init(FTransform(FQuat::Identity, FVector::ZeroVector, FVector(.0001)), ZAHL); Netz->AddInstances(T, false); Netz->RegisterComponent(); Netz->SetVisibility(false);
}
void AKzRauch::Neu(double X, double Y, double Z, double Vx, double Vy, double Vz, double S0, double S1, double L, double A, const FLinearColor& F, double G, double W) { FTeil& T = Teile[Kopf]; Kopf = (Kopf + 1) % ZAHL; T.X = X; T.Y = Y; T.Z = Z; T.Vx = Vx; T.Vy = Vy; T.Vz = Vz; T.S0 = S0; T.S1 = S1; T.R = T.L = L; T.A = A; T.F = F; T.G = G; T.W = W; T.Blatt = 0; }
double AKzRauch::Nacht = 0;
static FLinearColor Bunt(const float* F) { const float H = Zu() * .2, N = 1 - .5 * AKzRauch::Nacht; return FLinearColor(10 + (F[0] + (1 - F[0]) * H) * N, (F[1] + (1 - F[1]) * H) * N, (F[2] + (1 - F[2]) * H) * N); } // plus 10 heißt: leuchtet auch nachts in der eigenen Farbe; // jede Wolke etwas anders
void AKzRauch::Rauch(double X, double Y, double Z, double Vx, double Vz, double K, const float* F) { if (F) Neu(X + R(.35), Y + .2, Z + R(.35), Vx * .62 + R(1.5), .8 + Zu() * .9, Vz * .62 + R(1.5), .9, 3.2 + K * 1.8, 1.1 + Zu() * .6, .34 + .2 * K, Bunt(F), 0, 1.3); else Neu(X + R(.3), Y + .15, Z + R(.3), Vx * .25 + R(1.2), .7 + Zu() * .8, Vz * .25 + R(1.2), .7, 2.6 + K * 1.6, .9 + Zu() * .5, .16 + .16 * K, FLinearColor(.86, .87, .9)); }
void AKzRauch::Qualm(double X, double Y, double Z, double Vx, double Vz, const float* F) { Neu(X + R(.5), Y + .2, Z + R(.5), Vx + R(2.2), .5 + Zu() * 1.1, Vz + R(2.2), .7, 3.4 + Zu() * 1.6, 1.4 + Zu() * .9, .28 + (F ? .1 : 0), F ? Bunt(F) : FLinearColor(.9, .91, .94), 0, 1.1); }
void AKzRauch::Staub(double X, double Y, double Z, double Vx, double Vz, bool bS) { Neu(X + R(.4), Y + .15, Z + R(.4), Vx * .3 + R(1.5), .8 + Zu(), Vz * .3 + R(1.5), .5, 2.4, .8 + Zu() * .4, .3, bS ? FLinearColor(.8, .66, .43) : FLinearColor(.42, .38, .22)); }
void AKzRauch::Matsch(double X, double Y, double Z, double Vx, double Vz) { Neu(X + R(.4), Y + .12, Z + R(.4), Vx * .35 + R(3), 1.8 + Zu() * 3.2, Vz * .35 + R(3), .16 + Zu() * .14, .1, .5 + Zu() * .4, .95, Zu() < .3 ? FLinearColor(.2, .26, .1) : FLinearColor(.23, .15, .08), 11, .6); }
void AKzRauch::Gischt(double X, double Y, double Z, double Vx, double Vz, double Sp) { Neu(X + R(.35), Y + .12, Z + R(.35), Vx * .55 + R(2), .7 + Sp * .055 + Zu() * 1.2, Vz * .55 + R(2), .3, 1.3 + Sp * .035, .4 + Zu() * .3, .035, FLinearColor(.78, .84, .9), 2.5, 1.5); }
void AKzRauch::Flamme(double X, double Y, double Z, double Vx, double Vz) { Neu(X, Y, Z, Vx + R(.8), R(.5), Vz + R(.8), .42, .08, .1 + Zu() * .07, .85, Zu() < .5 ? FLinearColor(1.2, 1.9, 3.4) : FLinearColor(3, 1.6, .5), 0, .1); }
void AKzRauch::Funken(double X, double Y, double Z, int32 N) { for (int32 i = 0; i < N; i++) Neu(X, Y, Z, R(14), Zu() * 5.6, R(14), .16, .04, .3 + Zu() * .4, 1, FLinearColor(2.4, 1.3, .35), 14, .4); }
void AKzRauch::Platsch(double X, double Z) { for (int32 i = 0; i < 70; i++) Neu(X + R(3), .1, Z + R(3), R(8), 4 + Zu() * 9, R(8), .5, 1.5, .9 + Zu() * .7, .75, FLinearColor(.85, .95, 1), 13, .5); }
void AKzRauch::Poof(double X, double Y, double Z, int32 N, const FLinearColor& F) { for (int32 i = 0; i < N; i++) Neu(X, Y, Z, R(9), Zu() * 6, R(9), .35, .1, .5 + Zu() * .4, 1, F, 6, 1); }
void AKzRauch::Konfetti(double X, double Y, double Z) { for (int32 i = 0; i < 140; i++) { const FLinearColor F = FLinearColor(Zu() * 360, .85, .95).HSVToLinearRGB(); Neu(X + R(14), Y + 5 + Zu() * 4, Z + R(14), R(5), 1 + Zu() * 4, R(5), .46, .38, 2.4 + Zu() * 1.8, 1, F, 3.2, 1.2); } }
void AKzRauch::Landen(const FKzAuto& C, const float* F) { for (int32 i = 0; i < 14; i++) if (C.Off > .5) Staub(C.X + R(2), C.Y, C.Z + R(3), C.Vx, C.Vz, false); else Rauch(C.X + R(2), C.Y, C.Z + R(3), C.Vx, C.Vz, .3, F); }
/* ein Stück Reifenspur anhängen; der Speicher läuft im Kreis */
void AKzRauch::Spur(FKzAuto& C, int32 K, double X, double Y, double Z, double A)
{
	FKzAuto::FSpur& P = C.Spur[K]; if (A <= .02) { P.Da = 0; return; } if (!P.Da) { P = { X, Y, Z, 0, 0, 0, 1 }; return; } const double Dx = X - P.X, Dz = Z - P.Z, D = Laenge(Dx, Dz); if (D < .4) return; if (D > 5) { P.Da = 0; return; }
	const double B = C.S.Tw * .42, Nx = -Dz / D * B, Nz = Dx / D * B; const bool b = P.Da == 2; if (SpurNetz)
	{
		const float V[9] = { (float)(b ? P.Nx : Nx), (float)(b ? P.Nz : Nz), (float)Dx, (float)(Y - P.Y), (float)Dz, (float)Nx, (float)Nz, (float)P.A, (float)A }; SpurNetz->SetCustomData(SpurKopf, TArrayView<const float>(V, 9), false); SpurNetz->UpdateInstanceTransform(SpurKopf, FTransform(FQuat::Identity, Ort(P.X, P.Y, P.Z), FVector(12, 12, 4)), false, true, true); SpurKopf = (SpurKopf + 1) % SPUREN; Spuren++;
	}
	P = { X, Y, Z, Nx, Nz, A, 2 };
}
void AKzRauch::Leer() { for (FTeil& P : Teile) P.R = 0; if (SpurNetz && Spuren) { TArray<FTransform> T; T.Init(FTransform(FQuat::Identity, FVector(0, 0, -100000)), SPUREN); SpurNetz->BatchUpdateInstancesTransforms(0, T, false, true, true); } Spuren = SpurKopf = 0; }
void AKzRauch::Auto(FKzAuto& C, double Dt, const float* Fa, int32 Knall, double Blueten)
{
	const double Sf = sin(C.Yaw), Cf = cos(C.Yaw), Sp = C.Tempo(), Slip = C.bBoden ? FMath::Abs(C.Vl) : 0, Bo = C.Bo, L = C.S.L; const bool bBr = C.In.Bremse > .6 && C.Vf > 9 && C.bBoden, bBu = C.bBoden && C.In.Gas > .9 && C.Vf > .5 && C.Vf < 8 && C.Ax > 6, bStr = C.Off < .5;
	const double A = Bo > .2 ? .72 * Bo : C.bBoden ? Klemm((Slip - 3.2) * .09, 0, .55) + (bBr ? .22 : 0) + (bBu ? .3 : 0) + (C.In.bHand && Sp > 4 ? .3 : 0) : 0;
	for (int32 k = 0; k < 4; k++)
	{
		if (k < 2 && (Bo > .2 || (!bBr && Slip < 6))) { C.Spur[k].Da = 0; continue; } const double s = k % 2 ? -1 : 1, z = k < 2 ? C.S.Zf : C.S.Zr;
		Spur(C, k, C.X + Sf * z + Cf * s * C.S.Tr / 2, C.Y + sin(C.Pitch) * z + sin(C.Roll) * s * C.S.Tr / 2 + .035, C.Z + Cf * z - Sf * s * C.S.Tr / 2, bStr ? FMath::Min(.7, A) * (1 - .6 * C.Nass) : FMath::Min(.3 + .3 * C.Nass, A * .5 + (Sp > 8 - 5 * C.Nass ? .12 + .3 * C.Nass : 0)));
	}
	if (C.bBoden && Sp > 9 && Blueten > .1) for (double n = FMath::Min(3., Dt * Sp * 1.5 * Blueten); n > 0; n--) if (n >= 1 || Zu() < n) // unter Kirschbäumen wirbelt das Auto Blütenblätter auf
	{
		static const FLinearColor ROSA[3] = { FLinearColor(1, .56, .71), FLinearColor(1, .44, .61), FLinearColor(1, .7, .81) }; const int32 a = Kopf; Neu(C.X - Sf * L * .5 + R(1.4), C.Y + .1, C.Z - Cf * L * .5 + R(1.4), C.Vx * .42 + R(4), 1.4 + Zu() * 2.6, C.Vz * .42 + R(4), .21, .19, 1 + Zu() * .9, .95, ROSA[FMath::RandHelper(3)], 2.2, 1.2); Teile[a].Blatt = 1;
	}
	for (int32 k = 2; k < 4; k++)
	{
		const double s = k % 2 ? -1 : 1, z = C.S.Zr, Wx = C.X + Sf * z + Cf * s * C.S.Tr / 2, Wz = C.Z + Cf * z - Sf * s * C.S.Tr / 2, Wy = C.Y + sin(C.Pitch) * z + sin(C.Roll) * s * C.S.Tr / 2;
		if (Bo > .2) { const double H = -L * .12; for (double n = Dt * 38 * Bo * (bStr ? 1 : .6); n > 0; n--) if (n >= 1 || Zu() < n) { if (bStr) Qualm(Wx + Sf * H, Wy, Wz + Cf * H, -Sf * 1.6 + Cf * s * 3.4 + C.Vx, -Cf * 1.6 - Sf * s * 3.4 + C.Vz, Fa); else if (C.Nass > .3) Matsch(Wx, Wy, Wz, -Sf * 16, -Cf * 16); else Staub(Wx, Wy, Wz, -Sf * 9, -Cf * 9, C.SandK > .3); } continue; }
		if (bStr && C.bBoden && C.Nass > .25 && Sp > 7 && Zu() < Dt * FMath::Min(55., Sp * 1.7) * C.Nass) Gischt(Wx, Wy, Wz, C.Vx, C.Vz, Sp);
		if (bStr && A > (Fa ? .08 : .16) && Zu() < Dt * 60 * FMath::Min(1., A * (Fa ? 2.6 : 1.7)) * (1 - (Fa ? .5 : .75) * C.Nass)) Rauch(Wx, Wy, Wz, C.Vx, C.Vz, FMath::Min(1., A * 1.5), Fa); if (!bStr && C.bBoden && Sp > 6 && Zu() < Dt * FMath::Min(40., Sp * 1.3)) { if (C.Nass > .3) Matsch(Wx, Wy, Wz, C.Vx, C.Vz); else Staub(Wx, Wy, Wz, C.Vx, C.Vz, C.SandK > .3); }
	}
	if (Knall && C.Schalt > .06 && C.Gang > 1 && C.In.Gas > 0 && Zu() < .3 * Knall) { const double H = -L / 2 - .15; Flamme(C.X + Sf * H + Cf * .5, C.Y + .32, C.Z + Cf * H - Sf * .5, C.Vx * .97, C.Vz * .97); } // Flammen beim Schalten
	if (C.bNOn) for (const double s : { 1., -1. }) for (int32 i = 0; i < 2; i++) { const double H = -L / 2 - .12 - i * .35; Flamme(C.X + Sf * H + Cf * s * .5, C.Y + .36 + C.S.Lift, C.Z + Cf * H - Sf * s * .5, C.Vx * .96, C.Vz * .96); }
}
void AKzRauch::Bild(double Dt, const FVector& Ka)
{
	if (!Netz) return; TArray<FTransform> T; T.Init(FTransform(FQuat::Identity, Ka, FVector(.0001)), ZAHL); TArray<TPair<double, int32>> L; L.Reserve(ZAHL);
	for (int32 i = 0; i < ZAHL; i++) { FTeil& P = Teile[i]; if (P.R <= 0) continue; P.R -= Dt; if (P.R <= 0) continue; const double D = exp(-P.W * Dt); P.Vx *= D; P.Vz *= D; P.Vy = P.Vy * (P.G != 0 ? 1 : D) - P.G * Dt; P.X += P.Vx * Dt; P.Y += P.Vy * Dt; P.Z += P.Vz * Dt; L.Add({ -(Ort(P.X, P.Y, P.Z) - Ka).SizeSquared(), i }); }
	Lebend = L.Num(); if (!Lebend) { if (bWar) { Netz->SetVisibility(false); bWar = false; } return; } if (!bWar) { Netz->SetVisibility(true); bWar = true; } L.Sort([](const auto& A, const auto& B) { return A.Key < B.Key; }); // hinten zuerst
	for (int32 n = 0; n < L.Num(); n++) { const FTeil& P = Teile[L[n].Value]; const double t = 1 - P.R / P.L; T[n].SetLocation(Ort(P.X, P.Y, P.Z)); T[n].SetScale3D(FVector(Misch(P.S0, P.S1, FMath::Sqrt(t)))); const float Z[4] = { P.F.R, P.F.G, P.F.B, (float)(P.Blatt + P.A * (1 - t) * FMath::Min(1., t * 9 + .25)) }; Netz->SetCustomData(n, TArrayView<const float>(Z, 4), false); }
	Netz->BatchUpdateInstancesTransforms(0, T, true, true, true);
}
