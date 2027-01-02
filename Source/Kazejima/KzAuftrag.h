#pragma once
#include "CoreMinimal.h"
#include "KzAuto.h"
#include "KzLeute.h"
#include "KzNavi.h"

/* Aufträge: Leute in der Stadt winken am Straßenrand. Fünf Arten: Fahrgast, Pakete, heiße Suppe, Burnout-Show und Blitzerfoto */
class KAZEJIMA_API FKzAuftrag
{
public:
	enum EArt { Taxi, Paket, Suppe, Burnout, Blitz };
	static constexpr double RING = 3.4; static constexpr int32 LACK = 10;
	struct FZiel { double X = 0, Z = 0; FString N; const FKzHalt* P = nullptr; bool bDurch = false; };
	struct FKunde { FKzPerson* P = nullptr; const FKzHalt* Platz = nullptr; int32 Art = 0; FString Name; bool bAn = false; double Neu = 0; };
	struct FLauf { int32 K = 0, Art = 0, I = 0, Tempo = 0; const FKzBlitzer* B = nullptr; double T = 0, Max = 0, Voll = 100, Show = 0, Soll = 0; FString Name, Text, Titel, Wort; TArray<FZiel> Ziele; };
	/* Was der Auftrag vom Spiel braucht */
	struct FUmfeld { const FKzWelt* Welt = nullptr; const FKzNetz* Netz = nullptr; const FKzAuto* Ich = nullptr; FKzLeute* Leute = nullptr; double Ys = 0, Y = 0; bool bMiami = false; int32* Fertig = nullptr; int32* Herzen = nullptr; TFunction<void(const FString&, const FString&, double, const TCHAR*, bool)> Sagen; TFunction<void(const FString&, double)> Tipp; TFunction<void(const TCHAR*)> Klang; TFunction<void()> Sichern, Feier; TFunction<void(const FString&, TFunction<void()>)> Kreis; } U;
	void Einrichten(const FUmfeld& Um); void Start(); void Stop(); void Schritt(double Dt); void Abbruch(const FString& Grund = TEXT("Auftrag abgebrochen"), const FString& Sub = FString());
	void Stoss(double V); void Show(double V); void Geblitzt(const FKzBlitzer& B, int32 V); void Annehmen(int32 K);
	bool Laeuft() const { return Lauf.IsSet(); } const FZiel* Ziel() const { return Lauf && Lauf->Ziele.IsValidIndex(Lauf->I) ? &Lauf->Ziele[Lauf->I] : nullptr; } FString Info() const; double Pfeil(double Blick) const;
	FKunde Kunden[5]; FKzPerson* Gast = nullptr; TOptional<FLauf> Lauf; TArray<FKzWegPunkt> Weg; double Uhr = 0; bool bAn = false; int32 NurArt = -1; // NurArt: für den Prüflauf
private:
	void Stellen(int32 K); void ZielSetzen(); void Ende() { Lauf.Reset(); Weg.Reset(); } void Weiter(); void Geschafft(); void Abgeben(); double WegRest(const FZiel& Q) const; int32 WegStelle() const;
	double WegT = 0, Pause = 0, FernT = 2, WegIn = 0; FString Letzte;
};
