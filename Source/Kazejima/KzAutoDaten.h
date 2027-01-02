#pragma once
#include "KzInselDaten.h"
#include "KzAutoDaten.generated.h"

/* Alle Netze eines Autos. Kit: je Bodykit 8 Netze (Lack, Zweitlack, Teile, Licht, Rücklicht, drei Auspuffe); Spoiler: je Sorte Lack und Teile */
USTRUCT()
struct FKzAutoSatz
{
	GENERATED_BODY()
	UPROPERTY() TArray<TObjectPtr<UStaticMesh>> Kit;
	UPROPERTY() TArray<TObjectPtr<UStaticMesh>> Spoiler;
	UPROPERTY() TArray<TObjectPtr<UStaticMesh>> Felgen;
};
UCLASS()
class KAZEJIMA_API UKzAutoDaten : public UDataAsset
{
	GENERATED_BODY()
public:
	UPROPERTY() TArray<FKzAutoSatz> Autos;
	UPROPERTY() TArray<TObjectPtr<UStaticMesh>> Tore; // je Scheune zwei Flügel
	UPROPERTY() TArray<TObjectPtr<UStaticMesh>> Ringe;
	UPROPERTY() TObjectPtr<UStaticMesh> Schild;
	UPROPERTY() TObjectPtr<UStaticMesh> Schein;
	UPROPERTY() TObjectPtr<UStaticMesh> Wolke;
	UPROPERTY() TObjectPtr<UStaticMesh> Kasten;
	UPROPERTY() TObjectPtr<UMaterialInterface> MLack;
	UPROPERTY() TObjectPtr<UMaterialInterface> MRad;
	UPROPERTY() TObjectPtr<UMaterialInterface> MSchild;
	UPROPERTY() TObjectPtr<UMaterialInterface> MSchein;
	UPROPERTY() TObjectPtr<UMaterialInterface> MRohr;
};
