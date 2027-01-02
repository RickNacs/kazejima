#include "KzWegweiser.h"
#include "KzWetter.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInstanceDynamic.h"
using namespace Kz;
static constexpr int32 PFEILE = 14; static constexpr double ABSTAND = 9;

AKzWegweiser::AKzWegweiser() { PrimaryActorTick.bCanEverTick = false; RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Wurzel")); RootComponent->SetMobility(EComponentMobility::Movable); }
void AKzWegweiser::FStueck::Deckung(double D) { if (M && FMath::Abs(D - Alt) > .002) { Alt = D; M->SetScalarParameterValue(TEXT("Deckung"), D); } }
void AKzWegweiser::FStueck::Zeigen(bool b) { if (C && C->IsVisible() != b) C->SetVisibility(b); }
static void Schlicht(UPrimitiveComponent* C, int32 Rang) { C->SetMobility(EComponentMobility::Movable); C->SetCollisionEnabled(ECollisionEnabled::NoCollision); C->SetGenerateOverlapEvents(false); C->SetCanEverAffectNavigation(false); C->SetCastShadow(false); C->SetTranslucentSortPriority(Rang); }
AKzWegweiser::FStueck AKzWegweiser::Neu(UStaticMesh* N, const TCHAR* F, int32 Rang)
{
	FStueck S; S.C = NewObject<UStaticMeshComponent>(this); Schlicht(S.C, Rang); S.C->SetupAttachment(RootComponent); S.C->SetStaticMesh(N); S.C->RegisterComponent(); S.C->SetVisibility(false); S.M = S.C->CreateDynamicMaterialInstance(0); if (S.M) S.M->SetVectorParameterValue(TEXT("Farbe"), FLinearColor(FColor::FromHex(F))); Halten.Add(S.C); Halten.Add(S.M); return S;
}
void AKzWegweiser::Start(UKzWegDaten* D, FKzSchrift& S)
{
	const TCHAR* GELB = TEXT("ffc21a"), * GRUEN = TEXT("35c46a"), * BLAU = TEXT("2f9bff");
	Bild.Malen(TEXT("!"), 128, 128, [&S](FKzMaler& M) { M.Farbe(FKzTafel::Hx(TEXT("1a1512"))); M.Beginn(); M.Kreis(64, 56, 52); M.Fuellen(); M.Zug({ FVector2D(44, 100), FVector2D(64, 126), FVector2D(84, 100) }); M.Farbe(FKzTafel::Hx(TEXT("ffc21a"))); M.Beginn(); M.Kreis(64, 56, 45); M.Fuellen(); M.Farbe(FKzTafel::Hx(TEXT("1a1512"))); FKzTafel::Text(M, S, TEXT("!"), 64, 58, 74, 2); });
	for (FKreis& K : Gelb) { K.Ring = Neu(D->Ring, GELB, 2); K.Innen = Neu(D->Innen, GELB, 2); K.Innen.Deckung(.16); K.Schild = Neu(D->Zeichen, GELB, 6); if (K.Schild.M) K.Schild.M->SetTextureParameterValue(TEXT("Bild"), Bild.Bild.Get()); K.Schild.C->SetBoundsScale(8); }
	Ziel.Ring = Neu(D->Ring, GRUEN, 2); Ziel.Innen = Neu(D->Innen, GRUEN, 2); Ziel.Innen.Deckung(.2); SaeuleA = Neu(D->SaeuleA, GRUEN, 4); SaeuleN = Neu(D->SaeuleN, BLAU, 4);
	Pfeil = NewObject<UInstancedStaticMeshComponent>(this); Schlicht(Pfeil, 2); Pfeil->SetupAttachment(RootComponent); Pfeil->SetStaticMesh(D->Pfeil); TArray<FTransform> T; T.Init(FTransform(FQuat::Identity, FVector::ZeroVector, FVector(.001)), PFEILE); Pfeil->AddInstances(T, false); Pfeil->RegisterComponent(); Pfeil->SetVisibility(false); PfeilM.M = Pfeil->CreateDynamicMaterialInstance(0); if (PfeilM.M) PfeilM.M->SetVectorParameterValue(TEXT("Farbe"), FLinearColor(FColor::FromHex(TEXT("1f9dff")))); Halten.Add(PfeilM.M);
}
void AKzWegweiser::Auftraege(const FKzAuftrag& A, const FVector& Ka)
{
	const double Puls = .5 + .5 * sin(A.Uhr * 4); Sichtbar = 0; for (int32 k = 0; k < 5; k++)
	{
		const auto& K = A.Kunden[k]; FKreis& Q = Gelb[k]; const bool b = A.bAn && K.Platz && K.bAn && K.P; for (FStueck* S : { &Q.Ring, &Q.Innen, &Q.Schild }) S->Zeigen(b); if (!b) continue; Sichtbar++; const FVector O = Ort(K.Platz->X, A.U.Y + .06, K.Platz->Z); Q.Ring.C->SetWorldLocation(O); Q.Innen.C->SetWorldLocation(O); Q.Ring.Deckung(.55 + Puls * .4);
		const FKzPerson& P = *K.P; const double E = Klemm(Laenge(Ka.X / 100 - P.X, Ka.Y / 100 - P.Z) / 26, 1, 4.5); Q.Schild.C->SetWorldLocation(Ort(P.X, P.Y + P.H + 2.75 + sin(A.Uhr * 2.4) * .09 + (E - 1) * .65, P.Z)); if (Q.Schild.M && FMath::Abs(E - Q.Schild.Alt) > .01) { Q.Schild.Alt = E; Q.Schild.M->SetScalarParameterValue(TEXT("Groesse"), 1.3 * E); }
	}
	const FKzAuftrag::FZiel* Z = A.bAn ? A.Ziel() : nullptr; for (FStueck* S : { &Ziel.Ring, &Ziel.Innen, &SaeuleA }) S->Zeigen(Z != nullptr); if (!Z) return; const FVector O = Ort(Z->X, A.U.Welt->Boden(Z->X, Z->Z).Y + .06, Z->Z); for (FStueck* S : { &Ziel.Ring, &Ziel.Innen, &SaeuleA }) S->C->SetWorldLocation(O); Ziel.Ring.Deckung(.6 + Puls * .4); SaeuleA.Deckung(Klemm((Laenge(A.U.Ich->X - Z->X, A.U.Ich->Z - Z->Z) - 5) / 25, 0, 1) * .8);
}
void AKzWegweiser::Pfeile(double Dt, const FKzNavi& N, const FKzWelt& W, double Y, double Px, double Pz, bool bAn)
{
	bAn = bAn && N.bZiel; const bool bP = bAn && N.Weg.Num() > 1; SaeuleN.Zeigen(bAn); if (Pfeil->IsVisible() != bP) { Pfeil->SetVisibility(bP); Letzter = -1; } if (!bAn) return; Uhr += Dt;
	SaeuleN.C->SetWorldLocation(Ort(N.Zx, W.Boden(N.Zx, N.Zz).Y, N.Zz)); SaeuleN.Deckung(Klemm((Laenge(Px - N.Zx, Pz - N.Zz) - 8) / 30, 0, 1) * .85); if (!bP) return; PfeilM.Deckung(.8 + .12 * sin(Uhr * 4));
	const int32 K0 = (int32)ceil((N.Stand + 12) / ABSTAND); if (K0 == Letzter && N.Fassung == Fassung) return; Letzter = K0; Fassung = N.Fassung;
	// Höhe der Fahrbahn: unter und über Brücken zählt die Ebene, die zur letzten Höhe passt
	auto Hoehe = [&W](double X, double Z, double Vor) { const FKzBoden G = W.Boden(X, Z); return G.St && G.Rampe < 0 && FMath::Abs(G.By - Vor) < FMath::Abs(G.Y - Vor) ? G.By : G.Y; };
	const double E = N.Lang(); TArray<FTransform> T; T.Init(FTransform(FQuat::Identity, Ort(Px, Y, Pz), FVector(.0001)), PFEILE); for (int32 k = K0, n = 0; n < PFEILE && k * ABSTAND < E - 3; k++, n++) { const double Q = k * ABSTAND, A = N.Richtung(Q - 2, Q + 2); const FVector2D P = N.Bei(Q); Y = Hoehe(P.X, P.Y, Y); const double Y1 = Hoehe(P.X + sin(A) * 1.4, P.Y + cos(A) * 1.4, Y), Y0 = Hoehe(P.X - sin(A), P.Y - cos(A), Y); T[n] = NachUnreal(-atan2(Y1 - Y0, 2.4), A, 0, P.X, FMath::Max(Y, (Y0 + Y1) / 2) + .09, P.Y); }
	Pfeil->BatchUpdateInstancesTransforms(0, T, true, true, true);
}
