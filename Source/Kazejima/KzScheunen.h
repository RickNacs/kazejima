#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "KzModell.h"
#include "KzWelt.h"
#include "KzScheunen.generated.h"
class UKzAutoDaten;

/* Versteckte Autos: alte Scheunen mit Tor, verstaubtem Auto und Ring davor */
UCLASS()
class KAZEJIMA_API AKzScheunen : public AActor
{
	GENERATED_BODY()
public:
	AKzScheunen(); void Start(FKzWelt& W, UKzAutoDaten* D, UKzAutoDaten* T, FKzKatalog& K, FKzStand& S);
	bool Oeffnen(int32 I); int32 Schritt(double Dt, bool bFaehrt); // gibt die Scheune zurück, deren Auto gerade gefunden wurde, sonst -1
	void Anziehen(int32 I); bool Offen(int32 I) const { return Orte[I].Ziel > 0; } bool Gefunden(int32 I) const; int32 Zahl() const { return Orte.Num(); } bool Tipp(int32 I) { const bool b = Orte[I].bTipp; Orte[I].bTipp = true; return !b; }
	static FVector2D Hof(const FKzWelt::FScheune& H, double U, double V) { const double S = sin(H.Yaw), C = cos(H.Yaw); return { H.X + S * V + C * U, H.Z + C * V - S * U }; }
private:
	struct FOrt { double Auf = 0, Ziel = 0, T = -1; bool bTipp = false; int32 Nr = -1; }; TArray<FOrt> Orte; void Stellen(int32 I);
	UPROPERTY() TArray<FKzModell> Autos;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Tore;
	FKzWelt* Welt = nullptr; FKzKatalog* Katalog = nullptr; FKzStand* Stand = nullptr;
};
