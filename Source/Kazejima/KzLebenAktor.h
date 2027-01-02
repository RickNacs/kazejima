#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "KzLeute.h"
#include "KzVerkehr.h"
#include "KzLebenAktor.generated.h"
class UStaticMeshComponent; class UInstancedStaticMeshComponent; class UMaterialInstanceDynamic; class UKzLebenDaten; struct FKzRad;

USTRUCT()
struct FKzAutoBild
{
	GENERATED_BODY()
	UPROPERTY() TObjectPtr<USceneComponent> Wurzel;
	UPROPERTY() TObjectPtr<USceneComponent> Karosse;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Raeder;
	UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> Heck;
	double Licht = .3; bool bDa = true;
	void Bauen(AActor* A, const TArray<TObjectPtr<UStaticMesh>>& Teile, const TArray<int32>& HeckNr, const TArray<FKzRad>& Rad, const TArray<TObjectPtr<UMaterialInterface>>& Farben);
	void Stellen(const FKzAuto& C, const TArray<FKzRad>& Rad, double Dt);
	void Zeigen(bool b);
};

/* Alles, was auf der Insel lebt: Gras, Verkehr und Fußgänger */
UCLASS()
class KAZEJIMA_API AKzLebenAktor : public AActor
{
	GENERATED_BODY()
public:
	AKzLebenAktor();
	bool Aufbauen(FKzWelt& Welt, double Px, double Pz);
	void Bild(double Dt, const FKzAuto& Ich, const FVector& Kamera, bool bHupe);
	void SchirmLaden(UStaticMesh* S); double Regen = 0; // Regen macht der Wagen
	void GrasZeigen(bool b); void Rennen(bool b, const TArray<FKzAuto*>& Gegner, double Px, double Pz); // im Rennen ist der Verkehr weg
	FKzLeben Leben; FKzVerkehr Verkehr; FKzLeute Leute; TArray<FKzAuto*> Autos; bool bGrasAn = true; // Autos[0] = eigenes Auto (setzt der Wagen)
	UPROPERTY() TObjectPtr<UKzLebenDaten> Daten;
private:
	UPROPERTY() TArray<TObjectPtr<UInstancedStaticMeshComponent>> Gras;
	UPROPERTY() TArray<TObjectPtr<UInstancedStaticMeshComponent>> LeuteNetze;
	UPROPERTY() TArray<TObjectPtr<UInstancedStaticMeshComponent>> EinzelNetze;
	UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Schirme;
	UPROPERTY() TArray<FKzAutoBild> Bilder;
	bool bLeuteDa = true, bRennen = false;
};
