#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "KzAuto.h"
#include "KzRauch.generated.h"
class UInstancedStaticMeshComponent; class UStaticMesh;

/* Qualm, Staub, Flammen und Konfetti: kleine Wolken nach den Regeln aus dem alten Spiel */
UCLASS()
class KAZEJIMA_API AKzRauch : public AActor
{
	GENERATED_BODY()
public:
	static double Nacht; AKzRauch(); void Start(UStaticMesh* Wolke, UStaticMesh* Spur);
	/* Farbe = nullptr heißt normaler weißer Rauch; Knall = Auspuffstufe */
	void Auto(FKzAuto& C, double Dt, const float* Farbe, int32 Knall, double Blueten = 0); // Blueten: wie viele Kirschbäume hier stehen
	void Landen(const FKzAuto& C, const float* Farbe); void Platsch(double X, double Z); void Poof(double X, double Y, double Z, int32 N, const FLinearColor& F); void Konfetti(double X, double Y, double Z); void Funken(double X, double Y, double Z, int32 N);
	void Bild(double Dt, const FVector& Kamera); int32 Lebend = 0, Spuren = 0; void Leer();
private:
	struct FTeil { double X = 0, Y = 0, Z = 0, Vx = 0, Vy = 0, Vz = 0, S0 = 0, S1 = 0, R = 0, L = 1, A = 0, G = 0, W = 0, Blatt = 0; FLinearColor F; }; void Spur(FKzAuto& C, int32 K, double X, double Y, double Z, double A);
	void Neu(double X, double Y, double Z, double Vx, double Vy, double Vz, double S0, double S1, double L, double A, const FLinearColor& F, double G = 0, double W = 1.6);
	void Rauch(double X, double Y, double Z, double Vx, double Vz, double K, const float* F); void Qualm(double X, double Y, double Z, double Vx, double Vz, const float* F); void Matsch(double X, double Y, double Z, double Vx, double Vz); void Gischt(double X, double Y, double Z, double Vx, double Vz, double Sp); void Staub(double X, double Y, double Z, double Vx, double Vz, bool bSand); void Flamme(double X, double Y, double Z, double Vx, double Vz);
	UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> SpurNetz; int32 SpurKopf = 0;
	UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Netz; TArray<FTeil> Teile; int32 Kopf = 0; bool bWar = false;
};
