#pragma once
#include "CoreMinimal.h"
#include "Engine/DataAsset.h"
#include "GameFramework/Actor.h"
#include "KzWetter.generated.h"
class UMaterialInterface; class UMaterialInstanceDynamic; class UMaterialParameterCollection; class UStaticMesh; class UStaticMeshComponent; class UTextureRenderTarget2D;

/* Wetter: Regen kommt und geht, die Straße wird nass und trocknet langsam, bei starkem Regen gibt es Gewitter */
class KAZEJIMA_API FKzWetter
{
public:
	enum EWahl { Sonne, Schauer, Wechsel }; static const TCHAR* NAMEN[3]; static const TCHAR* KURZ[3];
	int32 Wahl = Sonne; double Regen = 0, Nass = 0, Soll = 0, Uhr = 100, Blitz = 0, BlitzT = 22; int32 Melden = 0; double Donner = -1; // Melden: 1 = es regnet, -1 = hört auf; Donner: Entfernung 0 (nah) bis 3, -1 = keiner
	void Setzen(int32 W, bool bSofort);
	void Schritt(double Dt, bool bFest); // bFest: im Rennen bleibt das Wetter, wie es ist
	double Belichtung(bool bNacht) const { return 1 + Blitz * (bNacht ? 2.2 : .8); }
};

/* Netze und Stoffe für Regen, Schirme, Navi und Aufträge */
UCLASS()
class KAZEJIMA_API UKzWegDaten : public UDataAsset
{
	GENERATED_BODY()
public:
	UPROPERTY() TObjectPtr<UMaterialParameterCollection> Sammlung;
	UPROPERTY() TObjectPtr<UTextureRenderTarget2D> Spiegel;
	UPROPERTY() TObjectPtr<UStaticMesh> Tropfen;
	UPROPERTY() TObjectPtr<UStaticMesh> Schirm;
	UPROPERTY() TObjectPtr<UStaticMesh> Ring;
	UPROPERTY() TObjectPtr<UStaticMesh> Innen;
	UPROPERTY() TObjectPtr<UStaticMesh> SaeuleA; // Aufträge
	UPROPERTY() TObjectPtr<UStaticMesh> SaeuleN; // Navi
	UPROPERTY() TObjectPtr<UStaticMesh> Pfeil;
	UPROPERTY() TObjectPtr<UStaticMesh> Zeichen;
	// Nacht
	UPROPERTY() TObjectPtr<UStaticMesh> Punkt;
	UPROPERTY() TObjectPtr<UStaticMesh> Fleck;
	UPROPERTY() TObjectPtr<UStaticMesh> Strahl; // Leuchtturm
	UPROPERTY() TObjectPtr<UStaticMesh> Kegel; // Autotreffen
	UPROPERTY() TObjectPtr<UStaticMesh> Welle;
	UPROPERTY() TObjectPtr<UMaterialInterface> MFleck;
	UPROPERTY() TObjectPtr<UMaterialInterface> MBalken;
	UPROPERTY() TObjectPtr<UMaterialInterface> MFilter; // Fotomodus
	UPROPERTY() TObjectPtr<UStaticMesh> Bluete; // Kirschblüten in der Luft
	UPROPERTY() TObjectPtr<UStaticMesh> Spur; // Reifenspuren
};

/* Zeigt das Wetter: Tropfen um die Kamera, Farben von Himmel und Meer, Spiegelbild auf nasser Straße */
UCLASS()
class KAZEJIMA_API AKzWetterBild : public AActor
{
	GENERATED_BODY()
public:
	AKzWetterBild(); void Start(UKzWegDaten* D); void Bild(double Dt, const FKzWetter& W, const class FKzZeit& Z, const FVector& Kamera, bool bMiami); bool bSpiegel = true;
	virtual void EndPlay(const EEndPlayReason::Type G) override;
private:
	UPROPERTY() TObjectPtr<UKzWegDaten> Daten;
	UPROPERTY() TObjectPtr<UStaticMeshComponent> Netz;
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> Stoff;
	TSharedPtr<class FKzSpiegelBild, ESPMode::ThreadSafe> Kopie; FVector Weg = FVector::ZeroVector, AltK = FVector::ZeroVector; int32 AltNr = -1;
};
