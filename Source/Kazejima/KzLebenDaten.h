#pragma once
#include "KzInselDaten.h"
#include "KzLebenDaten.generated.h"

USTRUCT()
struct FKzAutoNetze
{
	GENERATED_BODY()
	UPROPERTY() TArray<TObjectPtr<UStaticMesh>> Teile;
	UPROPERTY() TArray<int32> Heck;
	UPROPERTY() TArray<FKzRad> Raeder;
	UPROPERTY() TArray<TObjectPtr<UMaterialInterface>> Stoffe; // eigene Farbe je Teil, danach die der Räder
};
/* Netze und Stoffe für Gras, Fußgänger, Verkehr und Karte */
UCLASS()
class KAZEJIMA_API UKzLebenDaten : public UDataAsset
{
	GENERATED_BODY()
public:
	UPROPERTY() TObjectPtr<UStaticMesh> Gras;
	UPROPERTY() TArray<TObjectPtr<UStaticMesh>> Leute;
	UPROPERTY() TArray<FKzAutoNetze> Autos;
	UPROPERTY() TObjectPtr<UMaterialInterface> Karte;
	UPROPERTY() TObjectPtr<UTexture2D> KartenBild;
};
