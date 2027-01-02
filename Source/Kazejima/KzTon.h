#pragma once
#include "CoreMinimal.h"
#include "Components/SynthComponent.h"
#include "KzTonKern.h"
#include "KzTon.generated.h"
class FKzAuto;

UCLASS()
class KAZEJIMA_API UKzTon : public USynthComponent
{
	GENERATED_BODY()
public:
	UKzTon(const FObjectInitializer& I);
	bool Bereit();
	/* jedes Bild: eigenes Auto plus die nächsten anderen. Kr = rechte Richtung der Kamera */
	void Bild(double Dt, const FKzAuto& Ich, const TArray<const FKzAuto*>& Andere, double Kx, double Kz, double Krx, double Krz, bool bAn, bool bHupe);
	void Spielen(const TCHAR* N, double Laut = 1) { if (Kern) Kern->Spielen(N, Laut); }
	void Stoss(double V); void Landen(double V); void Ruf();
	double Regen = 0; bool bKlub = false, bWerk = false; int32 LautG = 70, LautM = 70, LautAlt = 70; void Merken();
	TSharedPtr<FKzTonKern, ESPMode::ThreadSafe> Kern;
	static FKzMotorWert Motor(const FKzAuto& C, double Laut, double Pan);
	static void Stellwerte(FKzTonStand& S, const FKzAuto& P);
protected:
	virtual ISoundGeneratorPtr CreateSoundGenerator(const FSoundGeneratorInitParams& P) override;
private:
	struct FPlatz { const FKzAuto* C = nullptr; double D = 0, Pause = 0; FKzMotorWert W; }; FPlatz Plaetze[4];
};
