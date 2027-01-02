#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "KzModell.h"
#include "KzBahn.generated.h"
class UKzRennDaten; class FKzGeist;

/* Was nur im Rennen zu sehen ist: Absperrungen, Gegner und das Geister-Auto */
UCLASS()
class KAZEJIMA_API AKzBahn : public AActor
{
	GENERATED_BODY()
public:
	AKzBahn(); bool Start(UKzAutoDaten* D, bool bMiami);
	void Strecke(int32 Nr); // -1 = keine
	void Gegner(FKzKatalog& K, int32 Platz, int32 Auto, const FKzAussehen& A); void Weg(); // Weg: alles ausblenden
	void GeistAnziehen(FKzKatalog& K, const FKzGeist& G); void GeistStellen(const FKzGeist& G, bool bAn);
	UPROPERTY() TArray<FKzModell> Autos;
private:
	UPROPERTY() TObjectPtr<UKzRennDaten> Daten;
	UPROPERTY() TObjectPtr<UKzAutoDaten> AutoDaten;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Netze;
	UPROPERTY() FKzModell Geist;
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> Haut;
	double Tief = 0; bool bGeistDa = false;
};
