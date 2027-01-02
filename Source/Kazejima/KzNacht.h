#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "KzNacht.generated.h"
class AKzInsel; class FKzZeit; class UInstancedStaticMeshComponent; class UKzWegDaten; class UMaterialInstanceDynamic; class USpotLightComponent; class UStaticMeshComponent; class FKzAuto;

/* Lichter der Nacht: Laternen, helle Flecken am Boden, Scheinwerfer und der Leuchtturm */
UCLASS()
class KAZEJIMA_API AKzNacht : public AActor
{
	GENERATED_BODY()
public:
	enum EAuto { Aus, Fahrt, Halle };
	AKzNacht(); void Start(UKzWegDaten* W, AKzInsel* I);
	void Bild(double Dt, const FKzZeit& Z, const FVector& Kamera, const FKzAuto& C, int32 Art); // Art: Scheinwerfer aus, beim Fahren oder in der Werkstatt
	FString Lage() const; double Uhr = 0; void RadDrehen(const FTransform& T); // Lage: für den Prüflauf; RadDrehen: Lichter am Riesenrad
private:
	double Frei(const FVector& R) const; void Umgefahren();
	UPROPERTY() TObjectPtr<AKzInsel> Insel;
	UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Punkte;
	UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Flecken;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> FleckNetze;
	UPROPERTY() TObjectPtr<UStaticMeshComponent> Rad;
	UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Strahl;
	UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Blende;
	UPROPERTY() TObjectPtr<USpotLightComponent> Turm;
	UPROPERTY() TObjectPtr<USpotLightComponent> Lampe;
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> MPunkt;
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> MStrahl;
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> MBlende;
	TMap<int32, int32> Zu; TSet<int32> Weg; TArray<int32> PunktZu; FVector Ort0 = FVector::ZeroVector; double Ende = 300; // Zu: Ding -> Fleck
};
