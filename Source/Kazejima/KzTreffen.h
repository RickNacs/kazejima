#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "KzModell.h"
#include "KzWelt.h"
#include "KzTreffen.generated.h"
class AKzLebenAktor; class FKzZeit; class UInstancedStaticMeshComponent; class UKzAutoDaten; class UKzWegDaten; class UMaterialInstanceDynamic; class UStaticMeshComponent;

/* Autotreffen: nachts füllt sich der Platz mit getunten Autos, Neonlicht, Musik und Leuten. Tor, Bühne und Tafeln stehen immer da */
UCLASS()
class KAZEJIMA_API AKzTreffen : public AActor
{
	GENERATED_BODY()
public:
	AKzTreffen(); void Start(FKzWelt& W, UKzWegDaten* D, UKzAutoDaten* A, FKzKatalog& K, AKzLebenAktor* L);
	struct FUmfeld { const FKzAuto* Ich = nullptr; FKzStand* Stand = nullptr; bool bFrei = false, bRennen = false, bHupe = false; double Schlag = -1; // Schlag: Takt der Musik, -1 = keine Musik
		TFunction<void(const FString&, const FString&, double)> Sagen; TFunction<void(const FString&, const FString&, double)> Punkte; TFunction<void(const TCHAR*)> Klang; TFunction<void()> Feier; };
	void Schritt(double Dt, const FKzZeit& Z, const FVector& Kamera, const FUmfeld& U);
	void Zeigen(const FUmfeld& U); static int32 Wert(const FKzEigen& E); static FString Rat(const FKzEigen& E, double Show);
	bool bAn = false, bMusik = false; bool Laeuft() const { return bLauf; } FVector Platz = FVector::ZeroVector; static constexpr double R = 4.6; double Anfahrt[3] = {}; double Show = 0, LaufT = 0; int32 LetzteP = 0, LetzterRang = 0; // Platz: der Kreis zum Zeigen; Anfahrt: Ziel für das Navi
private:
	FVector2D W(double U, double V) const { return FVector2D(Ox + U * Su + V * Cu, Oz + U * Cu - V * Su); } void Schluss(const FUmfeld& U);
	UPROPERTY() TArray<FKzModell> Autos;
	UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Balken;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Kegel;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Wellen;
	UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> MKegel;
	UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> MWellen;
	UPROPERTY() TObjectPtr<AKzLebenAktor> Leben;
	FKzWelt* Welt = nullptr; double Ox = 0, Oz = 0, Oyaw = 0, Y = 0, Su = 0, Cu = 0, Uhr = 0; bool bLauf = false, bNacht = false; int32 Takt[14] = {}; TArray<double> Hoehen;
};
