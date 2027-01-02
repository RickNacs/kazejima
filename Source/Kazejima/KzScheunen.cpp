#include "KzScheunen.h"
#include "KzAutoDaten.h"
#include "Components/StaticMeshComponent.h"
using namespace Kz;

AKzScheunen::AKzScheunen() { PrimaryActorTick.bCanEverTick = false; RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Wurzel")); RootComponent->SetMobility(EComponentMobility::Movable); }
bool AKzScheunen::Gefunden(int32 I) const { return Stand->Fund.Contains(Welt->Scheunen[I].Id); }
void AKzScheunen::Start(FKzWelt& W, UKzAutoDaten* D, UKzAutoDaten* To, FKzKatalog& K, FKzStand& S)
{
	Welt = &W; Katalog = &K; Stand = &S; auto Teil = [this](USceneComponent* An, UStaticMesh* M, bool bSchatten) { UStaticMeshComponent* C = NewObject<UStaticMeshComponent>(this); C->SetMobility(EComponentMobility::Movable); C->SetupAttachment(An); C->SetStaticMesh(M); C->SetCollisionEnabled(ECollisionEnabled::NoCollision); C->SetCastShadow(bSchatten); C->RegisterComponent(); return C; };
	for (int32 i = 0; i < W.Scheunen.Num(); i++)
	{
		const auto& H = W.Scheunen[i]; FOrt O; O.Nr = K.Nr(H.Id); USceneComponent* Halt = NewObject<USceneComponent>(this); Halt->SetMobility(EComponentMobility::Movable); Halt->SetupAttachment(RootComponent); Halt->RegisterComponent(); Halt->SetWorldTransform(NachUnreal(0, H.Yaw, 0, H.X, H.Y, H.Z)); for (int32 t = 0; t < 2; t++) Tore.Add(Teil(Halt, To->Tore[i * 2 + t], true));
		if (Gefunden(i)) O.Auf = O.Ziel = 1; Orte.Add(O); Autos.AddDefaulted(); Autos[i].Bauen(this, Halt, D); Anziehen(i); if (To->Ringe.IsValidIndex(i)) { UStaticMeshComponent* R = Teil(RootComponent, To->Ringe[i], false); R->SetWorldLocation(Ort(H.Kx, 0, H.Kz)); R->SetCullDistance(26000); } Stellen(i);
	}
}
void AKzScheunen::Anziehen(int32 I)
{
	const FKzSpec& S = Katalog->Autos[Orte[I].Nr]; FKzAussehen A; if (Gefunden(I)) { const FKzEigen& E = Stand->Autos[S.Id]; A.Lack = E.Lack; A.Tune = E.Tune; A.Kleber = E.Kleber; if (E.bStreifen || !S.Streif.IsEmpty()) A.Streifen = S.HatStreif(E.Lack); } else { A.Lack = TEXT("#8b7d68"); A.Tune.W[FKzTune::Lack] = 2; }
	Autos[I].Anziehen(*Katalog, Orte[I].Nr, A); Autos[I].Hinstellen(NachUnreal(0, 0, 0, 0, .06, -5.6), S);
}
void AKzScheunen::Stellen(int32 I)
{
	const FOrt& O = Orte[I]; const double W = Misch(0, 1.95, O.Auf * O.Auf * (3 - 2 * O.Auf)); for (int32 t = 0; t < 2; t++) { const FVector4d& Q = Welt->Scheunen[I].Tor.Num() == 2 ? Welt->Scheunen[I].Tor[t] : Katalog->Tore[I][t]; Tore[I * 2 + t]->SetRelativeTransform(NachUnreal(0, Q.W * W, 0, Q.X, Q.Y, Q.Z)); }
	const auto& H = Welt->Scheunen[I]; Welt->Hart[H.Riegel].Oben = O.Auf >= 1 ? -99 : H.Y + 4.35;
}
bool AKzScheunen::Oeffnen(int32 I) { FOrt& O = Orte[I]; if (O.Ziel > 0 || Gefunden(I)) return false; O.Ziel = 1; O.T = 0; return true; }
int32 AKzScheunen::Schritt(double Dt, bool bF)
{
	int32 Neu = -1; for (int32 i = 0; i < Orte.Num(); i++)
	{
		FOrt& O = Orte[i]; if (O.Auf < O.Ziel) { O.Auf = FMath::Min(O.Ziel, O.Auf + Dt / 1.7); Stellen(i); } if (O.T >= 0) { O.T += Dt; if (O.T > 1.9) { O.T = -1; Stand->Fund.AddUnique(Welt->Scheunen[i].Id); Anziehen(i); Neu = i; } }
		const bool bWeg = Stand->Auto == Welt->Scheunen[i].Id && bF; Autos[i].Zeigen(!bWeg); Welt->Hart[Welt->Scheunen[i].Stand].Oben = bWeg ? -99 : Welt->Scheunen[i].Y + 1.4;
	} return Neu;
}
