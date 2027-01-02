#pragma once
#include "CoreMinimal.h"
#include "InputCoreTypes.h"
class FJsonObject;

/* Tastenbelegung: jede Aktion hat eine übliche Taste (so heißt sie im ganzen Spiel) und die, die der Spieler gewählt hat */
struct FKzTasten
{
	struct FAktion { FKey Std; const TCHAR* Id; const TCHAR* Name; }; static constexpr int32 ZAHL = 19; static const FAktion& Aktion(int32 i);
	FKey Ist[ZAHL]; FKzTasten() { Standard(); } void Standard(); bool IstStandard() const;
	int32 Nr(const FKey& Std) const; int32 Belegt(const FKey& K) const; // Nr: Aktion zur üblichen Taste, Belegt: Aktion, die gerade auf K liegt
	FKey Um(const FKey& K, bool bMenue) const; // welche Taste wirklich zählt. Feste Zweittasten (Pfeile, Umschalt, P) weichen, sobald der Spieler sie selbst belegt
	static bool Erlaubt(const FKey& K); int32 Setzen(int32 i, const FKey& K); // tauscht, wenn K schon vergeben ist, und sagt mit wem (-1 = mit niemandem)
	static FString Anzeige(const FKey& K); FString Name(const FKey& Std) const { return Anzeige(Um(Std, false)); }
	void Lesen(const FJsonObject& J); void Schreiben(FJsonObject& J) const;
};
