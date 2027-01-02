#pragma once
#include "CoreMinimal.h"
#include "KzAuto.h"
class FKzLeute;

/* Daten aus Content/Daten/leben.json: Gras, Karte, Fußgänger, Fahrspuren und Verkehrsautos */
struct FKzSpur { int32 N = 0, Spitze = -1; bool bMeer = false; double V = 0, Ds = 3; TArray<float> X, Z, Tx, Tz, K; };
struct FKzAutoArt { FString Id; int32 K = 0; TMap<FString, double> P, S; double Tief = 0, Ton = 1; };
struct FKzFeld { int32 Ab, Zahl; };
struct KAZEJIMA_API FKzLeben
{
	bool Laden(const FString& Ordner);
	TArray<FKzSpur> Spuren; TArray<FKzAutoArt> Autos;
	double GrasCS = 14; TMap<int64, FKzFeld> Felder; TArray<float> Gras; TArray<FVector3f> GrasFarben;
	double KarteX0 = 0, KarteZ0 = 0, KarteW = 1, KarteH = 1;
	struct FPerson { int32 Art, Nr; double Gr, V; }; TArray<FPerson> Personen; TArray<TArray<TArray<float>>> PersonFarben;
	double X0 = 0, Z0 = 0, Y = 0, YS = 0; int32 I1 = 0, J1 = 0; bool bMiami = false;
	struct FTeil { int32 I0, J0, I1, J1, G; }; TArray<FTeil> Teile; // Stadtteile; ab Reihe G stehen Leute in Gruppen zusammen
	static int64 FeldNr(int32 I, int32 J) { return (int64)(I + 1000) * 4096 + J + 1000; }
};

/* Verkehr: fährt gemütlich rechts auf seiner Spur */
struct FKzVerkehrsauto { FKzAuto C; int32 Art = 0, L = 0, I = 0, Heim = -1; double Stuck = 0, Ign = 0, Such = 0; };
class KAZEJIMA_API FKzVerkehr
{
public:
	FKzVerkehr() = default; FKzVerkehr(const FKzVerkehr&) = delete; FKzVerkehr& operator=(const FKzVerkehr&) = delete;
	void Start(const FKzLeben& Leben, const FKzWelt& Welt, int32 Zahl, double Px, double Pz);
	void Schritt(double Dt, const TArray<FKzAuto*>& Autos, const FKzAuto* Spieler, double Sx, double Sz, const FKzLeute* Leute);
	void Setzen(FKzVerkehrsauto& O, int32 I); void Verteilen(double Px, double Pz); // nach einem Rennen: alle neu auf die Straßen
	TArray<TUniquePtr<FKzVerkehrsauto>> Liste; const FKzLeben* Leben = nullptr;
private:
	bool Nahe(double Px, double Pz, double Min, double Max, const FKzVerkehrsauto& O, int32& L, int32& I) const;
	int32 AufMeer() const;
};
