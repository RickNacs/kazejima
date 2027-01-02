#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "KzAuftrag.h"
#include "KzTafel.h"
#include "KzWegweiser.generated.h"
class UKzWegDaten; class UMaterialInstanceDynamic; class UStaticMesh; class UStaticMeshComponent; class UInstancedStaticMeshComponent;

/* Zeichen in der Welt: gelbe Kreise mit Ausrufezeichen, grünes Ziel mit Lichtsäule, blaue Pfeile vom Navi */
UCLASS()
class KAZEJIMA_API AKzWegweiser : public AActor
{
	GENERATED_BODY()
public:
	AKzWegweiser(); void Start(UKzWegDaten* D, FKzSchrift& S); void Auftraege(const FKzAuftrag& A, const FVector& Kamera); void Pfeile(double Dt, const FKzNavi& N, const FKzWelt& W, double Y, double Px, double Pz, bool bAn); int32 Zahl() const { return Sichtbar; }
private:
	struct FStueck { UStaticMeshComponent* C = nullptr; UMaterialInstanceDynamic* M = nullptr; double Alt = -1; void Deckung(double D); void Zeigen(bool b); };
	FStueck Neu(UStaticMesh* N, const TCHAR* Farbe, int32 Rang); struct FKreis { FStueck Ring, Innen, Schild; }; FKreis Gelb[5], Ziel; FStueck SaeuleA, SaeuleN, PfeilM; FKzTafel Bild;
	UPROPERTY() TArray<TObjectPtr<UObject>> Halten;
	UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Pfeil;
	double Uhr = 0; int32 Letzter = -1, Fassung = -1, Sichtbar = 0;
};
