#include "KzLebenAktor.h"
#include "KzLebenDaten.h"
#include "KzModell.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/Paths.h"
using namespace Kz;
DEFINE_LOG_CATEGORY_STATIC(LogKzL, Log, All);

static void OhneStoss(UPrimitiveComponent* C) { C->SetCollisionEnabled(ECollisionEnabled::NoCollision); C->SetGenerateOverlapEvents(false); C->SetCanEverAffectNavigation(false); }

/* ---------- ein Auto im Bild ---------- */
void FKzAutoBild::Bauen(AActor* A, const TArray<TObjectPtr<UStaticMesh>>& Teile, const TArray<int32>& HeckNr, const TArray<FKzRad>& Rad, const TArray<TObjectPtr<UMaterialInterface>>& Farben)
{
	auto Halter = [A](USceneComponent* An) { USceneComponent* C = NewObject<USceneComponent>(A); C->SetMobility(EComponentMobility::Movable); C->SetupAttachment(An); C->RegisterComponent(); return C; };
	auto Teil = [A](UStaticMesh* M, USceneComponent* An) { UStaticMeshComponent* C = NewObject<UStaticMeshComponent>(A); C->SetMobility(EComponentMobility::Movable); C->SetupAttachment(An); C->SetStaticMesh(M); OhneStoss(C); C->RegisterComponent(); return C; };
	if (!Wurzel) Wurzel = Halter(A->GetRootComponent()); if (!Karosse) Karosse = Halter(Wurzel);
	for (int32 k = 0; k < Teile.Num(); k++) { UStaticMeshComponent* C = Teil(Teile[k], Karosse); if (Farben.IsValidIndex(k) && Farben[k]) C->SetMaterial(0, Farben[k]); if (HeckNr.Contains(k)) Heck.Add(C->CreateDynamicMaterialInstance(0)); } for (const FKzRad& R : Rad) { Raeder.Add(Teil(R.Netz, Wurzel)); if (Farben.Num() > Teile.Num()) Raeder.Last()->SetMaterial(0, Farben.Last()); }
}
void FKzAutoBild::Stellen(const FKzAuto& C, const TArray<FKzRad>& R, double Dt)
{
	Wurzel->SetWorldTransform(NachUnreal(-C.Pitch, C.Yaw, C.Roll, C.X, C.Yv, C.Z)); Karosse->SetRelativeTransform(C.Karosse);
	for (int32 i = 0; i < Raeder.Num() && i < 4; i++) Raeder[i]->SetRelativeTransform(NachUnreal(C.RadX[i], 0, 0, 0, 0, 0) * NachUnreal(0, i < 2 ? C.LenkBild : 0, R[i].Sturz, R[i].Ort.X, C.RadY[i], R[i].Ort.Z));
	Licht = Nach(Licht, (C.In.Bremse > 0 && C.Vf > .5) || C.In.bHand ? 2.4 : FKzModell::Ruhe, 18, Dt); for (UMaterialInstanceDynamic* M : Heck) if (M) M->SetVectorParameterValue(TEXT("Leucht"), FLinearColor(1, .006, .002) * Licht);
}
void FKzAutoBild::Zeigen(bool b) { if (b == bDa) return; bDa = b; Wurzel->SetVisibility(b, true); }

/* ---------- Gras, Verkehr, Leute ---------- */
AKzLebenAktor::AKzLebenAktor() { PrimaryActorTick.bCanEverTick = false; RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Wurzel")); RootComponent->SetMobility(EComponentMobility::Movable); }
bool AKzLebenAktor::Aufbauen(FKzWelt& Welt, double Px, double Pz)
{
	if (!Leben.Laden(FKzKarte::Daten(Welt.bMiami))) { UE_LOG(LogKzL, Error, TEXT("leben.json fehlt")); return false; } Daten = LoadObject<UKzLebenDaten>(nullptr, *FKzKarte::Pfad(Welt.bMiami, TEXT("LebenDaten"))); if (!Daten) { UE_LOG(LogKzL, Error, TEXT("LebenDaten fehlen")); return false; }
	auto Viele = [this](UStaticMesh* M, int32 Zahlen, bool bSchatten) { auto* I = NewObject<UInstancedStaticMeshComponent>(this); I->SetMobility(EComponentMobility::Movable); I->SetupAttachment(RootComponent); I->SetStaticMesh(M); I->SetNumCustomDataFloats(Zahlen); OhneStoss(I); I->SetCastShadow(bSchatten); return I; };
	// Gras: Kacheln aus 7 x 7 Feldern, gezeichnet wird nur, was nah am Auto ist
	constexpr int32 K = 7; TMap<int64, TArray<int32>> Ka; for (const auto& P : Leben.Felder) { const int32 i = (int32)(P.Key / 4096), j = (int32)(P.Key % 4096); auto& L = Ka.FindOrAdd((int64)(i / K) * 4096 + j / K); for (int32 q = 0; q < P.Value.Zahl; q++) L.Add(P.Value.Ab + q); }
	int32 Zahl = 0; for (const auto& P : Ka)
	{
		UInstancedStaticMeshComponent* I = Viele(Daten->Gras, 3, false); TArray<FTransform> T; T.Reserve(P.Value.Num()); for (const int32 q : P.Value) { const float* G = &Leben.Gras[q * 6]; FTransform Tr = NachUnreal(0, G[3], 0, G[0], G[1], G[2]); Tr.SetScale3D(FVector(G[4], G[4], G[4] * (G[5] > 3.5 ? 1.25 : 1))); T.Add(Tr); }
		I->SetCullDistances(10000, 10200); I->LDMaxDrawDistance = 0; I->AddInstances(T, false); for (int32 q = 0; q < P.Value.Num(); q++) I->SetCustomData(q, TArrayView<const float>(&Leben.GrasFarben[(int32)Leben.Gras[P.Value[q] * 6 + 5]].X, 3)); I->RegisterComponent(); Gras.Add(I); Zahl += T.Num();
	}
	Leute.Start(Leben, Welt); for (int32 a = 0; a < Daten->Leute.Num(); a++)
	{
		UInstancedStaticMeshComponent* I = Viele(Daten->Leute[a], 16, true); const auto& F = Leben.PersonFarben[a]; TArray<FTransform> T; T.Init(FTransform(FQuat::Identity, FVector::ZeroVector, FVector(.001)), F.Num()); I->AddInstances(T, false); I->SetBoundsScale(1.2f);
		for (int32 q = 0; q < F.Num(); q++) { float Z[16] = {}; for (int32 k = 0; k < 12; k++) Z[4 + k] = F[q][k]; I->SetCustomData(q, TArrayView<const float>(Z, 16)); } I->RegisterComponent(); LeuteNetze.Add(I);
	}
	for (const FKzPerson& P : Leute.Einzel) { UInstancedStaticMeshComponent* I = Viele(Daten->Leute[P.Art], 16, true); I->AddInstance(FTransform(FQuat::Identity, FVector::ZeroVector, FVector(.001)), false); const auto& F = Leben.PersonFarben[P.Art]; float Z[16] = {}; for (int32 k = 0; k < 4; k++) { const auto& Q = F[FMath::RandHelper(F.Num())]; for (int32 c = 0; c < 3; c++) Z[4 + k * 3 + c] = Q[k * 3 + c]; } I->SetCustomData(0, TArrayView<const float>(Z, 16)); I->SetBoundsScale(1.4f); I->RegisterComponent(); I->SetVisibility(false); EinzelNetze.Add(I); }
	Verkehr.Start(Leben, Welt, Welt.bMiami ? 20 : 16, Px, Pz); Autos.Add(nullptr); Bilder.SetNum(Verkehr.Liste.Num()); for (int32 k = 0; k < Bilder.Num(); k++) { const auto& N = Daten->Autos[Verkehr.Liste[k]->Art]; Bilder[k].Bauen(this, N.Teile, N.Heck, N.Raeder, N.Stoffe); Autos.Add(&Verkehr.Liste[k]->C); }
	UE_LOG(LogKzL, Display, TEXT("Leben: %d Grasbueschel in %d Kacheln, %d Leute, %d Autos"), Zahl, Gras.Num(), Leute.Liste.Num(), Verkehr.Liste.Num()); return true;
}
void AKzLebenAktor::SchirmLaden(UStaticMesh* S)
{
	static const TCHAR* F[8] = { TEXT("d92f17"), TEXT("1d2f5e"), TEXT("fbf4e4"), TEXT("ffcf5c"), TEXT("2f8f6a"), TEXT("e987a8"), TEXT("26282c"), TEXT("5b7fa8") }; if (!S || Schirme) return; auto* I = NewObject<UInstancedStaticMeshComponent>(this); I->SetMobility(EComponentMobility::Movable); I->SetupAttachment(RootComponent); I->SetStaticMesh(S); I->SetNumCustomDataFloats(3); OhneStoss(I); TArray<FTransform> T; T.Init(FTransform(FQuat::Identity, FVector::ZeroVector, FVector(.001)), Leute.Liste.Num()); I->AddInstances(T, false);
	for (int32 k = 0; k < Leute.Liste.Num(); k++) { const FLinearColor C(FColor::FromHex(F[FMath::Max(0, Leute.Liste[k].Schirm)])); I->SetCustomData(k, TArrayView<const float>(&C.R, 3)); } I->RegisterComponent(); I->SetVisibility(false); Schirme = I;
}
void AKzLebenAktor::GrasZeigen(bool b) { for (UInstancedStaticMeshComponent* I : Gras) I->SetVisibility(b); }
void AKzLebenAktor::Rennen(bool b, const TArray<FKzAuto*>& Gegner, double Px, double Pz)
{
	if (bRennen && !b) Verkehr.Verteilen(Px, Pz); bRennen = b; FKzAuto* Ich = Autos[0]; Autos.Reset(); Autos.Add(Ich); if (b) Autos.Append(Gegner); else for (auto& O : Verkehr.Liste) Autos.Add(&O->C); Leute.Rennen(b, Px, Pz);
}
void AKzLebenAktor::Bild(double Dt, const FKzAuto& Ich, const FVector& Ka, bool bHupe)
{
	const double Kx = Ka.X / 100, Kz_ = Ka.Y / 100; // Kamera in Metern
	for (int32 k = 0; k < Bilder.Num(); k++) { FKzAuto& C = Verkehr.Liste[k]->C; const bool b = !bRennen && Laenge(C.X - Kx, C.Z - Kz_) < 520; Bilder[k].Zeigen(b); if (b) { C.Bild(Dt); Bilder[k].Stellen(C, Daten->Autos[Verkehr.Liste[k]->Art].Raeder, Dt); } }
	Leute.Schritt(Dt, Autos, Ich, Kx, Kz_, bHupe); if (Leute.bDa != bLeuteDa) { bLeuteDa = Leute.bDa; for (UInstancedStaticMeshComponent* I : LeuteNetze) I->SetVisibility(bLeuteDa); }
	for (int32 k = 0; k < EinzelNetze.Num(); k++) { const FKzPerson& P = Leute.Einzel[k]; UInstancedStaticMeshComponent* I = EinzelNetze[k]; const bool b = !P.bAus; if (I->IsVisible() != b) I->SetVisibility(b); if (!b) continue; float G[4]; double Hub; Leute.Gang(P, G, Hub); for (int32 q = 0; q < 4; q++) I->SetCustomDataValue(0, q, G[q], false); FTransform Tr = NachUnreal(0, P.Yaw, 0, P.X, P.Y + Hub, P.Z); Tr.SetScale3D(FVector(P.Gr)); I->UpdateInstanceTransform(0, Tr, true, true, true); }
	const bool bS = bLeuteDa && Regen > .3 && Schirme; if (Schirme && Schirme->IsVisible() != bS) Schirme->SetVisibility(bS); if (!bLeuteDa) return;
	auto SchirmAuf = [this](const FKzPerson& P) { return P.Schirm >= 0 && Regen > .35 && P.H <= 0 && P.Schreck <= .5; }; // wer erschrickt, lässt den Schirm weg
	if (bS) { TArray<FTransform> S; for (const FKzPerson& P : Leute.Liste) { FTransform Q(FQuat::Identity, FVector::ZeroVector, FVector(.001)); if (SchirmAuf(P)) { const double Si = sin(P.Yaw), C = cos(P.Yaw), X = .2 * P.Gr, Z = .3 * P.Gr; Q = NachUnreal(0, P.Yaw, 0, P.X + C * X + Si * Z, P.Y + P.H + 1.98 * P.Gr, P.Z - Si * X + C * Z); Q.SetScale3D(FVector(P.Gr)); } S.Add(Q); } Schirme->BatchUpdateInstancesTransforms(0, S, true, true, true); }
	TArray<TArray<FTransform>> T; T.SetNum(LeuteNetze.Num()); for (int32 a = 0; a < T.Num(); a++) T[a].SetNum(LeuteNetze[a]->GetInstanceCount());
	for (const FKzPerson& P : Leute.Liste) { float G[4]; double Hub; Leute.Gang(P, G, Hub); if (SchirmAuf(P)) G[2] = .82f; FTransform Q = NachUnreal(0, P.Yaw, 0, P.X, P.Y + Hub, P.Z); Q.SetScale3D(FVector(P.Gr)); T[P.Art][P.Nr] = Q; for (int32 k = 0; k < 4; k++) LeuteNetze[P.Art]->SetCustomDataValue(P.Nr, k, G[k], false); }
	for (int32 a = 0; a < T.Num(); a++) LeuteNetze[a]->BatchUpdateInstancesTransforms(0, T[a], true, true, true);
}
