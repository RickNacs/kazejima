#include "KzBahn.h"
#include "KzAutoDaten.h"
#include "KzRennen.h"
#include "Components/StaticMeshComponent.h"
#include "Materials/MaterialInstanceDynamic.h"
using namespace Kz;

AKzBahn::AKzBahn() { PrimaryActorTick.bCanEverTick = false; RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Wurzel")); RootComponent->SetMobility(EComponentMobility::Movable); }
bool AKzBahn::Start(UKzAutoDaten* D, bool bMiami)
{
	AutoDaten = D; Daten = LoadObject<UKzRennDaten>(nullptr, *FKzKarte::Pfad(bMiami, TEXT("RennDaten"))); if (!Daten) return false;
	for (const FKzTeil& T : Daten->Teile) { UStaticMeshComponent* C = NewObject<UStaticMeshComponent>(this); C->SetMobility(EComponentMobility::Movable); C->SetupAttachment(RootComponent); C->SetStaticMesh(T.Netz); C->SetCollisionEnabled(ECollisionEnabled::NoCollision); C->SetGenerateOverlapEvents(false); C->SetCanEverAffectNavigation(false); C->SetVisibility(false); C->RegisterComponent(); Netze.Add(C); }
	Autos.Reserve(5); for (int32 i = 0; i < 5; i++) { Autos.AddDefaulted_GetRef().Bauen(this, RootComponent, D); Autos[i].Zeigen(false); } Geist.Bauen(this, RootComponent, D); Geist.Zeigen(false); Haut = UMaterialInstanceDynamic::Create(Daten->Geist, this); return true;
}
void AKzBahn::Strecke(int32 Nr) { for (int32 i = 0; i < Netze.Num(); i++) Netze[i]->SetVisibility(Daten->Strecke[i] == Nr); }
void AKzBahn::Weg() { Strecke(-1); for (FKzModell& M : Autos) M.Zeigen(false); Geist.Zeigen(false); bGeistDa = false; }
void AKzBahn::Gegner(FKzKatalog& K, int32 P, int32 A, const FKzAussehen& L) { Autos[P].Anziehen(K, A, L); Autos[P].Zeigen(true); }
void AKzBahn::GeistAnziehen(FKzKatalog& K, const FKzGeist& G)
{
	int32 Nr = K.Nr(G.Auto); if (Nr < 0) Nr = K.Nr(TEXT("skyline")); const bool bF = G.Farbe.Len() == 7 && G.Farbe[0] == '#'; FKzAussehen A; A.Lack = bF ? G.Farbe : TEXT("#ffffff"); A.Tune = G.Tune; A.Neon = TEXT("#22c8ff"); Geist.Anziehen(K, Nr, A); Tief = G.Tune[FKzTune::Tief] * .027;
	Haut->SetVectorParameterValue(TEXT("Farbe"), FMath::Lerp(FLinearColor(FColor::FromHex(TEXT("0fb4ff"))), FLinearColor(FColor::FromHex(A.Lack)), .12f)); auto Um = [this](UStaticMeshComponent* C) { for (int32 i = 0; i < FMath::Max(1, C->GetNumMaterials()); i++) C->SetMaterial(i, Haut); C->SetCastShadow(false); C->SetRenderCustomDepth(true); C->SetTranslucentSortPriority(3); }; for (UStaticMeshComponent* C : Geist.Teile) Um(C); for (UStaticMeshComponent* C : Geist.Raeder) Um(C);
}
void AKzBahn::GeistStellen(const FKzGeist& G, bool bAn)
{
	const bool b = bAn && G.bSichtbar; if (b != bGeistDa) { bGeistDa = b; Geist.Zeigen(b); } if (!b) return; Geist.Wurzel->SetWorldTransform(NachUnreal(-G.Pitch, G.Yaw, G.Roll, G.X, G.Y, G.Z)); Geist.Karosse->SetRelativeTransform(NachUnreal(0, 0, 0, 0, -Tief, 0));
	for (int32 i = 0; i < 4; i++) Geist.Raeder[i]->SetRelativeTransform(NachUnreal(G.Spin, 0, 0, 0, 0, 0) * NachUnreal(0, i < 2 ? G.Lenk : 0, Geist.Sturz[i], Geist.RadOrt[i].X, Geist.RadOrt[i].Y, Geist.RadOrt[i].Z)); Haut->SetScalarParameterValue(TEXT("Deckung"), G.K); Geist.Stoffe[5]->SetScalarParameterValue(TEXT("Deckung"), .55 * G.K);
}
