#pragma once
#include "CoreMinimal.h"
#include "KzAuto.h"
#include "KzGarage.h"
#include "KzModell.generated.h"
class UKzAutoDaten; class UStaticMeshComponent; class UMaterialInstanceDynamic; class UTexture2D; class USceneComponent; class AActor;

/* Wie ein Auto aussehen soll. Leere Farbe bei Streifen, Neon oder Schild heißt: gibt es nicht */
struct FKzAussehen { FString Lack, Streifen, Neon, Schild; FKzTune Tune; FKzKleber Kleber; };

/* Ein umbaubares Auto im Bild */
USTRUCT()
struct FKzModell
{
	GENERATED_BODY()
	UPROPERTY() TObjectPtr<USceneComponent> Wurzel;
	UPROPERTY() TObjectPtr<USceneComponent> Karosse;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Teile; // 0 Lack, 1 Zweitlack, 2 Teile, 3 Licht, 4 Rücklicht, 5 Auspuff, 6 Spoiler Lack, 7 Spoiler Teile, 8/9 Schilder, 10/11 Neonröhren
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Raeder;
	UPROPERTY() TObjectPtr<UStaticMeshComponent> Schein;
	UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> Stoffe; // 0 Lack, 1 Zweitlack, 2 Rücklicht, 3 Felgen, 4 Schild, 5 Neonschein, 6 Neonröhre
	UPROPERTY() TObjectPtr<UTexture2D> Folie;
	UPROPERTY() TObjectPtr<UTexture2D> SchildBild;
	UPROPERTY() TObjectPtr<UKzAutoDaten> Daten;
	KAZEJIMA_API static double Ruhe; // so hell sind Rücklichter ohne Bremse, nachts mehr
	int32 Nr = -1; double Bremslicht = .35; FVector RadOrt[4]; double Sturz[4] = {}; FString SchildText; double MalZeit = 0;
	KAZEJIMA_API void Bauen(AActor* A, USceneComponent* An, UKzAutoDaten* D);
	KAZEJIMA_API void Anziehen(FKzKatalog& K, int32 Nr, const FKzAussehen& A);
	KAZEJIMA_API void Kleben(FKzKatalog& K, const FKzKleber& Q, int32 Kit);
	KAZEJIMA_API void Stellen(const FKzAuto& C, double Dt); // fährt mit dem Auto mit
	KAZEJIMA_API void Hinstellen(const FTransform& T, const FKzSpec& S); // steht irgendwo
	KAZEJIMA_API void Zeigen(bool b);
};
namespace KzBild { KAZEJIMA_API UTexture2D* Machen(const FKzMaler& G, bool bSrgb, bool bStufen); }
