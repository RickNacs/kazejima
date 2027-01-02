#pragma once
#include "CoreMinimal.h"

/* Tag, Abend und Nacht: Farben von Himmel, Sonne, Meer und Nebel, dazu der Lauf von Sonne und Mond. Werte wie im alten Spiel */
class KAZEJIMA_API FKzZeit
{
public:
	enum EWahl { Tag, Abend, Nachts, Wechsel }; static const TCHAR* NAMEN[4]; static const TCHAR* KURZ[4];
	void Start(bool bMiami) { bMi = bMiami; bNeu = true; }
	void Fest(int32 Nr); // 0 = Tag, 1 = Abend, 2 = Nacht
	void Uhrzeit(double H, bool bSofort); // läuft weiter; bSofort: gesprungen
	void Rechnen(double Regen); // danach stimmen alle Werte unten
	bool bLauf = false, bNeu = true; double W[3] = { 1, 0, 0 }, Hell = 1, Regen = -1; int32 Name = 0, Nr = 0; // Nr zählt hoch, wenn sich etwas geändert hat
	FVector Dir = FVector(0, 1, 0), Licht = FVector(0, 1, 0); // Meter-Raum mit y oben; Licht = daher kommen die Schatten
	FLinearColor Sonne, Himmel, Boden, Zen, Hor, Glow, Scheibe, Deep, Shal, MSonne, Wolke, WolkeL, Berg, Schnee; double SonneI = 1.5, HimmelI = .74, WolkeI = .62, DiscA = .9991, DiscB = .9995, N = 0, Nacht = 0, Nah = 230, Fern = 1900, Exp = 1, NahT = 230, FernT = 1900; // NahT, FernT: ohne Regen
	bool Dunkel() const { return Nacht > .8; }
	FLinearColor Misch3(const TCHAR* T, const TCHAR* A, const TCHAR* N) const;
	FLinearColor Trocken(int32 Was) const; static FLinearColor Tagwert(int32 Was, bool bMiami); // 0 = Himmel oben, 1 = Horizont, 2 = Boden, ohne Regen
private:
	bool bMi = false;
};
