#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "KzWelt.h"
#include "KzBewegt.generated.h"
struct FKzBeweg; class FKzAuto; class FKzZeit; class UInstancedStaticMeshComponent; class UKzInselDaten; class UKzWegDaten; class UMaterialInstanceDynamic; class UStaticMeshComponent;

/* Der Fußball auf dem Bolzplatz: rollt, springt und lässt sich mit dem Auto schießen */
struct KAZEJIMA_API FKzBall
{
	double X = 0, Y = 0, Z = 0, Vx = 0, Vy = 0, Vz = 0, R = 1.7, Tor = 0, Weg = 0, Sx = 0, Sz = 0; int32 Tore = 0; bool bKick = false, bDa = false; FKzFlaeche Feld; FQuat Q = FQuat::Identity;
	void Start(const FKzWelt& W, double X, double Z, double R); void Heim(const FKzWelt& W, double H); void Schritt(const FKzWelt& W, const TArray<FKzAuto*>& Autos, double Dt); bool Bild(const FKzWelt& W, double Dt); // true = gerade ein Tor gefallen
};

/* Alles, was sich in der Welt von selbst bewegt: Riesenrad, Windräder, Ballons, Boote, Flugzeug, Koi, Phönix, Glocke. Dazu Sterne, Fußball und Kirschblüten in der Luft */
UCLASS()
class KAZEJIMA_API AKzBewegt : public AActor
{
	GENERATED_BODY()
public:
	AKzBewegt(); void Start(UKzInselDaten* D, UKzWegDaten* W, const FKzWelt& Welt);
	void Bild(double Dt, double Uhr, const FVector& Kamera, const FKzZeit& Z);
	static void Lage(const FKzBeweg& B, double T, double Schlag, double Seit, TArray<FTransform>& Aus); // Formeln aus dem alten Spiel
	// Sterne
	struct FStern { FVector P; bool bDa = true; UStaticMeshComponent* C = nullptr; }; TArray<FStern> Sterne; int32 SternBei(double X, double Y, double Z) const; void SterneSetzen(const TArray<int32>& Gefunden);
	// Glocke auf dem Gipfel
	bool bGlocke = false; double Platz[3] = {}; double Schlag = 99, Seit = 999; bool Laeuten() { if (Schlag < 5) return false; Schlag = 0; if (Seit > 40) Seit = -.75; return true; } bool GlockeFrei() const { return bGlocke && Schlag >= 5; }
	FKzBall Ball; double Nahe(double X, double Z) const; // wie viele Kirschbäume stehen hier, 0 bis 1
	double Wind = 0; FTransform RadLicht; bool bRadLicht = false; FString Stand() const;
private:
	struct FTeil { const FKzBeweg* B = nullptr; UStaticMeshComponent* C = nullptr; UInstancedStaticMeshComponent* I = nullptr; double Weit = 0; FVector Mitte; }; TArray<FTeil> Teile; TMap<int64, float> Bluete; UStaticMeshComponent* BallNetz = nullptr;
	UPROPERTY() TObjectPtr<UKzInselDaten> Daten;
	UPROPERTY() TObjectPtr<UStaticMeshComponent> Luft;
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> MLuft;
};
