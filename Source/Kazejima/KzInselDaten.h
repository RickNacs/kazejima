#pragma once
#include "Engine/DataAsset.h"
#include "KzInselDaten.generated.h"
class UStaticMesh; class UTexture2D; class UTextureCube; class UMaterialInterface;

/* Ein Teil der Insel: ein Netz, einmal oder viele Male aufgestellt */
USTRUCT()
struct FKzTeil
{
	GENERATED_BODY()
	UPROPERTY() TObjectPtr<UStaticMesh> Netz;
	UPROPERTY() TArray<FTransform> Orte;
	UPROPERTY() TArray<float> Farben;
	UPROPERTY() FString Ding;
	UPROPERTY() bool bSchatten = true;
	UPROPERTY() bool bWolke = false; // bei Regen verschwinden die einzelnen Wolken
	UPROPERTY() float Weit = 0; // so weit weg noch zu sehen, 0 = immer
	UPROPERTY() bool bAuto = false; // geparktes Auto: jedes einzeln aufstellen, damit es in der Ferne einfacher gezeichnet wird
	UPROPERTY() TObjectPtr<UMaterialInterface> Stoff; // statt des eigenen Stoffs, Farben gelten je Ort
};
/* Ein Teil, das sich bewegt. P = Ort und Zahlen für die Bewegung, in Metern mit y nach oben */
USTRUCT()
struct FKzBeweg
{
	GENERATED_BODY()
	UPROPERTY() TObjectPtr<UStaticMesh> Netz;
	UPROPERTY() FString Art;
	UPROPERTY() int32 Nr = 0;
	UPROPERTY() int32 Zahl = 1;
	UPROPERTY() TArray<float> P;
	UPROPERTY() TArray<float> Farben;
	UPROPERTY() bool bSchatten = true;
};
USTRUCT()
struct FKzRad
{
	GENERATED_BODY()
	UPROPERTY() TObjectPtr<UStaticMesh> Netz;
	UPROPERTY() FVector Ort = FVector::ZeroVector; // Meter, y oben
	UPROPERTY() float Sturz = 0;
};
/* Teile, die nur im Rennen da sind, und der Stoff vom Geister-Auto */
UCLASS()
class KAZEJIMA_API UKzRennDaten : public UDataAsset
{
	GENERATED_BODY()
public:
	UPROPERTY() TArray<FKzTeil> Teile;
	UPROPERTY() TArray<int32> Strecke; // zu welcher Strecke das Teil gehört
	UPROPERTY() TObjectPtr<UMaterialInterface> Geist;
};
UCLASS()
class KAZEJIMA_API UKzInselDaten : public UDataAsset
{
	GENERATED_BODY()
public:
	UPROPERTY() TArray<FKzTeil> Teile;
	UPROPERTY() TArray<FKzBeweg> Beweg;
	UPROPERTY() TArray<FVector3f> Bluete; // Felder von 22 m mit Kirschbäumen: i, j, Dichte
	UPROPERTY() TArray<TObjectPtr<UStaticMesh>> Karosserie;
	UPROPERTY() TArray<int32> Heck;
	UPROPERTY() TArray<FKzRad> Raeder;
	UPROPERTY() TObjectPtr<UMaterialInterface> Himmel;
	UPROPERTY() TObjectPtr<UMaterialInterface> Wasser;
	UPROPERTY() TObjectPtr<UTextureCube> Umgebung;
	UPROPERTY() TObjectPtr<UTextureCube> UmgebungA; // Abend
	UPROPERTY() TObjectPtr<UTextureCube> UmgebungN; // Nacht
	UPROPERTY() TArray<FVector4f> Punkte; // Lichter der Nacht in Metern, y oben; w = Größe
	UPROPERTY() TArray<FLinearColor> PunktFarben;
	UPROPERTY() TArray<FVector4f> Flecken; // helle Kreise unter Laternen und Automaten; w = Breite
	UPROPERTY() TArray<FLinearColor> FleckFarben;
	UPROPERTY() TArray<TObjectPtr<UStaticMesh>> FleckNetze;
	UPROPERTY() TObjectPtr<UStaticMesh> RadLicht;
	UPROPERTY() FVector Turm = FVector::ZeroVector;
};
