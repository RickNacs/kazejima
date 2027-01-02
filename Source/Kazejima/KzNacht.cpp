#include "KzNacht.h"
#include "KzInselDaten.h"
#include "KzSpiel.h"
#include "KzWetter.h"
#include "KzZeit.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/SpotLightComponent.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInstanceDynamic.h"
using namespace Kz;

AKzNacht::AKzNacht() { PrimaryActorTick.bCanEverTick = false; RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Wurzel")); RootComponent->SetMobility(EComponentMobility::Movable); }
void AKzNacht::Start(UKzWegDaten* W, AKzInsel* I)
{
	Insel = I; const UKzInselDaten& D = *I->Daten;
	auto Netz = [this]<class T>(T* C, UStaticMesh* M) { C->SetMobility(EComponentMobility::Movable); C->SetupAttachment(RootComponent); C->SetStaticMesh(M); C->SetCollisionEnabled(ECollisionEnabled::NoCollision); C->SetGenerateOverlapEvents(false); C->SetCanEverAffectNavigation(false); C->SetCastShadow(false); return C; };
	auto Viele = [&](UStaticMesh* M, int32 Zahlen, int32 n) { auto* C = Netz(NewObject<UInstancedStaticMeshComponent>(this), M); C->SetNumCustomDataFloats(Zahlen); TArray<FTransform> T; T.Init(FTransform::Identity, n); C->AddInstances(T, false); return C; };
	const int32 n = D.Punkte.Num(), f = D.Flecken.Num(); int32 La = 0; while (La < f && D.Flecken[La].W > 15) La++; // erst die Laternen, am Ende die Automaten
	Punkte = Viele(W->Punkt, 4, n); { TArray<FTransform> T; for (int32 k = 0; k < n; k++) { const FVector4f& P = D.Punkte[k]; const FLinearColor& F = D.PunktFarben[k]; T.Add(FTransform(Ort(P.X, P.Y, P.Z))); const float Z[4] = { F.R, F.G, F.B, P.W }; Punkte->SetCustomData(k, TArrayView<const float>(Z, 4)); } Punkte->BatchUpdateInstancesTransforms(0, T); }
	Flecken = Viele(W->Fleck, 3, f); { TArray<FTransform> T; for (int32 k = 0; k < f; k++) { const FVector4f& P = D.Flecken[k]; T.Add(FTransform(FQuat::Identity, Ort(P.X, P.Y, P.Z), FVector(P.W, P.W, 1))); Flecken->SetCustomData(k, TArrayView<const float>(&D.FleckFarben[k].R, 3)); PunktZu.Add(k < La ? k : n - f + k); } Flecken->BatchUpdateInstancesTransforms(0, T); }
	for (UStaticMesh* M : D.FleckNetze) { UStaticMeshComponent* C = Netz(NewObject<UStaticMeshComponent>(this), M); FleckNetze.Add(C); } if (D.RadLicht) Rad = Netz(NewObject<UStaticMeshComponent>(this), D.RadLicht);
	// Leuchtturm: eine Reihe weicher Scheiben, die zusammen den Strahl ergeben
	Ort0 = D.Turm; { TArray<FVector2f> S; for (double d = .6; d < 300;) { const double q = .6 + .026 * d; S.Add(FVector2f(d, q)); d += q * .75; } Strahl = Viele(W->Strahl, 2, S.Num()); for (int32 k = 0; k < S.Num(); k++) Strahl->SetCustomData(k, TArrayView<const float>(&S[k].X, 2)); Strahl->SetRelativeLocation(Ort(Ort0.X, Ort0.Y, Ort0.Z)); Strahl->SetBoundsScale(700); }
	Blende = Viele(W->Punkt, 4, 1); Blende->SetRelativeLocation(Ort(Ort0.X, Ort0.Y, Ort0.Z)); Blende->SetBoundsScale(60); { const float Z[4] = { 1, .82f, .5f, 3.5f }; Blende->SetCustomData(0, TArrayView<const float>(Z, 4)); } Punkte->SetBoundsScale(1.1f);
	int32 Li = 8; auto An = [&Li](UPrimitiveComponent* C) { C->SetTranslucentSortPriority(Li); C->RegisterComponent(); C->SetVisibility(false); }; for (UPrimitiveComponent* C : { (UPrimitiveComponent*)Punkte, (UPrimitiveComponent*)Strahl, (UPrimitiveComponent*)Blende }) An(C); Li = 1; An(Flecken); for (UStaticMeshComponent* C : FleckNetze) An(C); if (Rad) An(Rad);
	MPunkt = Punkte->CreateDynamicMaterialInstance(0); MStrahl = Strahl->CreateDynamicMaterialInstance(0); MBlende = Blende->CreateDynamicMaterialInstance(0); MBlende->SetScalarParameterValue(TEXT("Fern"), 0);
	auto Spot = [this](const TCHAR* F, double Weit, double Winkel, double Innen, double Abfall) { USpotLightComponent* L = NewObject<USpotLightComponent>(this); L->SetMobility(EComponentMobility::Movable); L->SetupAttachment(RootComponent); L->bUseInverseSquaredFalloff = false; L->SetLightFalloffExponent(Abfall); L->SetAttenuationRadius(Weit * 100); L->SetOuterConeAngle(FMath::RadiansToDegrees(Winkel)); L->SetInnerConeAngle(FMath::RadiansToDegrees(Innen)); L->SetLightColor(FLinearColor(FColor::FromHex(F))); L->SetCastShadows(false); L->SetIntensity(1); L->SetVisibility(false); L->RegisterComponent(); return L; };
	Turm = Spot(TEXT("ffe8b4"), 300, .085, .002, 2.2); Lampe = Spot(TEXT("fff1cf"), 95, .5, .075, 2.7);
	// welche Laterne gehört zu welchem Fleck
	for (int32 k = 0; k < I->Welt.Dinge.Num(); k++) { const FKzDing& O = I->Welt.Dinge[k]; const FString& Na = I->Welt.DingArten[O.Art].Name; const bool bL = Na.StartsWith(TEXT("lamp")), bA = Na.StartsWith(TEXT("automat")); if (!bL && !bA) continue; const double q = bL ? -1.4 : .8, X = O.X + sin(O.Yaw) * q, Z = O.Z + cos(O.Yaw) * q; for (int32 i = 0; i < f; i++) if (FMath::Abs(D.Flecken[i].X - X) < .3 && FMath::Abs(D.Flecken[i].Z - Z) < .3) { Zu.Add(k, i); break; } }
}
void AKzNacht::Umgefahren()
{
	auto Setz = [this](int32 k, bool b) { const UKzInselDaten& D = *Insel->Daten; const FLinearColor F = b ? D.FleckFarben[k] : FLinearColor::Black; Flecken->SetCustomData(k, TArrayView<const float>(&F.R, 3), true); Punkte->SetCustomDataValue(PunktZu[k], 3, b ? D.Punkte[PunktZu[k]].W : 0, true); };
	TSet<int32> Neu; for (const int32 k : Insel->Wach) if (const int32* i = Zu.Find(k)) Neu.Add(*i); for (const int32 i : Neu) if (!Weg.Contains(i)) Setz(i, false); for (const int32 i : Weg) if (!Neu.Contains(i)) Setz(i, true); Weg = MoveTemp(Neu);
}
/* Wie weit kommt das Licht vom Leuchtturm? Bis zum Boden oder zum ersten Haus im Weg */
double AKzNacht::Frei(const FVector& R) const
{
	const FKzWelt& W = Insel->Welt; for (double d = 12; d < 300; d += 4) { const double X = Ort0.X + R.X * d, Y = Ort0.Y + R.Y * d, Z = Ort0.Z + R.Z * d; if (W.Gelaende(X, Z) > Y) return d; if (const auto* L = W.Hindernisse(X, Z)) for (const FKzHindernis* O : *L) { if (O->Gruppe || O->Oben < Y) continue; const double U = X - O->A, V = Z - O->B; if (O->T == 0 ? U * U + V * V < O->C * O->C && O->C > 1 : O->T == 1 && FMath::Abs(U * O->E - V * O->F) < O->C && FMath::Abs(U * O->F + V * O->E) < O->D) return d; } } return 300;
}
void AKzNacht::Bild(double Dt, const FKzZeit& Z, const FVector& Ka, const FKzAuto& C, int32 Art)
{
	if (!Punkte) return; const double N = Z.Nacht; auto Da = [](USceneComponent* Q, bool b) { if (Q && Q->IsVisible() != b) Q->SetVisibility(b); }; Umgefahren(); Uhr += Dt;
	Da(Punkte, N > .2); Da(Rad, N > .2); MPunkt->SetScalarParameterValue(TEXT("Staerke"), N > .8 ? 1 : .4); Da(Flecken, N > .8); for (UStaticMeshComponent* Q : FleckNetze) Da(Q, N > .8);
	const bool bT = N > .3; Da(Strahl, bT); Da(Blende, bT); Da(Turm, bT); static constexpr double LICHT = UE_DOUBLE_PI * 1.15;
	if (bT)
	{
		const double Kr = N > .8 ? 1 : .62, a = Uhr * .55; const FVector R = FVector(cos(a), -.06, sin(a)).GetSafeNormal(), O = Ort(Ort0.X, Ort0.Y, Ort0.Z); const double E = Frei(R); Ende = Nach(Ende, E, E < Ende ? 30 : 9, FMath::Max(Dt, .001));
		MStrahl->SetVectorParameterValue(TEXT("Ri"), FLinearColor(R.X, R.Z, R.Y, 0)); MStrahl->SetVectorParameterValue(TEXT("Ende"), FLinearColor(Ende, Kr, 0, 0)); Turm->SetWorldLocationAndRotation(O, FVector(R.X, R.Z, R.Y).Rotation()); Turm->SetAttenuationRadius(FMath::Min(300., Ende + 45) * 100); Turm->SetIntensity(11 * Kr * LICHT * Z.Exp);
		const FVector Q = (Ka - O) / 100; const double Wt = FMath::Max(.1, Q.Size()), k = pow(FMath::Max(0., (Q | FVector(R.X, R.Z, R.Y)) / Wt), 90) * Kr; MBlende->SetScalarParameterValue(TEXT("Staerke"), .25 * Kr + .75 * k); Blende->SetCustomDataValue(0, 3, 3.5 + k * FMath::Min(26., Wt * .16), true);
	}
	const bool bL = N > .2 && Art != Aus; Da(Lampe, bL); if (!bL) return; const double S = sin(C.Yaw), K = cos(C.Yaw), L = C.S.L / 2 - .2, P = sin(C.Pitch); FVector A, B;
	if (Art == Halle) { A = FVector(Ka.X / 100, C.Yv + 5.5, Ka.Y / 100); B = FVector(C.X, C.Yv + .5, C.Z); } else { A = FVector(C.X + S * L, C.Yv + 3.4 + P * L, C.Z + K * L); B = FVector(C.X + S * 27, C.Yv - .4 + P * 27, C.Z + K * 27); }
	const FVector Au = Ort(A.X, A.Y, A.Z); Lampe->SetWorldLocationAndRotation(Au, (Ort(B.X, B.Y, B.Z) - Au).Rotation()); Lampe->SetIntensity((Art == Halle ? 2.6 : Misch(1.3, 5, Weich(.4, .95, N))) * LICHT * Z.Exp);
}
void AKzNacht::RadDrehen(const FTransform& T) { if (Rad) Rad->SetWorldTransform(T); }
FString AKzNacht::Lage() const { return FString::Printf(TEXT("Punkte %d, Flecken %d, Turm %d (%.0f m), Scheinwerfer %d, umgefahren %d von %d"), Punkte->IsVisible(), Flecken->IsVisible(), Turm->IsVisible(), Ende, Lampe->IsVisible(), Weg.Num(), Zu.Num()); }
