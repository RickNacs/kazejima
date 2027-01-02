#pragma once
#include "CoreMinimal.h"
#include "KzMaler.h"
#include "KzTasten.h"
class FJsonObject;

/* Welche Teile eingebaut sind. Reihenfolge wie in den Tabellen Leistung und Optik */
struct KAZEJIMA_API FKzTune
{
	enum { Motor, Turbo, Reifen, Fahrwerk, Bremsen, NitroT, Kit, Spoiler, Felge, FelgF, Tief, Auspuff, Lack, Zahl };
	int32 W[Zahl] = {}; int32 operator[](int32 I) const { return W[I]; }
	static const TCHAR* Schluessel[Zahl]; static int32 Stufen(int32 I);
};
struct KAZEJIMA_API FKzKit { double Rad[2] = {}; FVector SchildV, SchildH; double Rx = 0; FKzFolie Folie; };
/* Ein Auto aus dem Angebot */
struct KAZEJIMA_API FKzSpec
{
	FString Id, Name, Kanji, Info, Fund, Streif; bool bPanda = false; double Stats[4] = {}; TMap<FString, double> P, Haube; FLinearColor Felge, Lippe; double Rohr[4] = {}; FKzKit Kits[3];
	TMap<FString, double> Getunt(const FKzTune& T) const; void Werte(const FKzTune& T, double Aus[4]) const; double Zahl(const TCHAR* K, double A = 0) const { const double* V = P.Find(K); return V ? *V : A; }
	FString HatStreif(const FString& Farbe) const; // passende Streifenfarbe
};
struct FKzWahl { const TCHAR* Name; const TCHAR* Hex; }; struct FKzRauchArt { const TCHAR* Name; const TCHAR* Id; const TCHAR* Hex; float F[3]; }; struct FKzLeistung { const TCHAR* Name; const TCHAR* Info; };
class KAZEJIMA_API FKzKatalog
{
public:
	bool Laden(const FString& Ordner); int32 Nr(const FString& Id) const; TArray<FKzSpec> Autos; TArray<uint8> LeeresSchild; FVector4d Tore[2][2]; FKzSchrift Schrift;
	static const FKzWahl LACKE[13]; static const FKzWahl NEON[6]; static const FKzRauchArt RAUCH[4]; static const FKzLeistung LEISTUNG[6]; static const TCHAR* OPTIK[7]; static const TArray<const TCHAR*>& Optik(int32 I); static constexpr int32 GOLD = 11; static constexpr int32 ROSE = 12;
};
/* Was der Spieler an einem Auto eingestellt hat */
struct KAZEJIMA_API FKzEigen { FString Lack, Neon, Rauch; bool bStreifen = false; FKzTune Tune; FKzKleber Kleber; };
/* Spielstand: gleiche Namen wie im alten Spiel, Unbekanntes bleibt erhalten */
class KAZEJIMA_API FKzStand
{
public:
	FKzTasten Tasten; FString Auto = TEXT("skyline"), Schild; TMap<FString, FKzEigen> Autos; TArray<FString> Fund; int32 Auftraege = 0; TArray<int32> Sterne; int32 SterneMax() const { return FMath::Max(Sterne.Num(), Dort.Sterne.Num()); } int32 NeuV = -1, Grafik = 3, GrafikA = 2, Kam = 0; bool bGab = false; int32 Herzen = 0, Wetter = 2, Zeit = 3, Treffen = 0; double Uhr = 10; TMap<FString, double> Radar; // Wetter: 0 = Trocken, 1 = Regen, 2 = Wechselnd; Zeit: 0 = Tag, 1 = Abend, 2 = Nacht, 3 = im Wechsel; Treffen: beste Punkte beim Autotreffen
	 FString Datei; TSharedPtr<class FJsonObject> Fahrt; /* angefangenes Rennen */ bool bOrt = false; double Ort[4] = {}; // zuletzt gefahrene Stelle: x, z, Richtung, Höhe
	// Zwei Karten: Ort, Strecke und Driftrekord gibt es je Karte. Dort = die andere
	bool bMiami = false; struct FDort { bool bOrt = false; double Ort[4] = {}; FString Strecke = TEXT("mtrack"); double DriftI = 0; TArray<int32> Sterne; } Dort; void Wechseln() { Swap(bOrt, Dort.bOrt); Swap(Ort, Dort.Ort); Swap(Strecke, Dort.Strecke); Swap(DriftI, Dort.DriftI); Swap(Sterne, Dort.Sterne); bMiami = !bMiami; }
	// Rennen: gewählte Strecke, Gegnerstufe, Rundenzahl, Bestzeiten und Rekorde
	FString Strecke = TEXT("track"); int32 Stufe = 1; bool bHilfe = true, bGeist = true; TMap<FString, int32> Runden = { { TEXT("track"), 3 }, { TEXT("ring"), 1 }, { TEXT("city"), 3 }, { TEXT("mtrack"), 3 }, { TEXT("mring"), 1 }, { TEXT("mcity"), 3 } }; TMap<FString, double> Beste, Runde; double Drift = 0, DriftI = 0, Burnout = 0, Sprung = 0;
	void Laden(const FKzKatalog& K, const FString& Datei); bool Zahl(const TCHAR* N, int32& V) const; bool Sichern(); bool Meins(const FKzSpec& S) const { return S.Fund.IsEmpty() || Fund.Contains(S.Id); }
	FKzEigen& Ich() { return Autos.FindChecked(Auto); } FString SchildText(const FKzSpec& S) const { return Schild.IsEmpty() ? S.Name : Schild; } int32 RauchNr(const FString& Id) const; static FString SchildSauber(const FString& S); bool LackFrei(int32 I) const { return I < FKzKatalog::GOLD || (I == FKzKatalog::GOLD ? SterneMax() >= 30 : Auftraege >= 10); }
private:
	TSharedPtr<FJsonObject> Roh;
};
