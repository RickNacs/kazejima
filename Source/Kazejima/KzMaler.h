#pragma once
#include "CoreMinimal.h"

/* Schriften aus dem alten Spiel: 0 = kräftig, 1 = schräg, 2 = schmal. Jedes Zeichen ist ein Abstandsbild, 72 Punkte hoch */
class KAZEJIMA_API FKzSchrift
{
public:
	struct FZeichen { float Vor = 0; int32 W = 0, H = 0; float X = 0, Y = 0; TArray<uint8> D; };
	bool Laden(const FString& Ordner);
	const FZeichen& Hole(int32 Art, uint32 C); // fehlende Zeichen (etwa Kanji) kommen aus der Windows-Schrift Yu Gothic
	double Breite(int32 Art, const FString& T); // bei Schriftgröße 1
	static TArray<uint32> Zerlegen(const FString& T);
	static constexpr double PX = 72;
private:
	TMap<uint64, FZeichen> Alle;
};

/* Malt Flächen und Schrift mit weichen Kanten in ein Bild, wie die Leinwand im Browser */
class KAZEJIMA_API FKzMaler
{
public:
	struct FLage { double A = 1, B = 0, C = 0, D = 1, E = 0, F = 0; FVector2D P(double X, double Y) const { return FVector2D(A * X + C * Y + E, B * X + D * Y + F); } };
	int32 W = 0, H = 0; TArray<uint8> Px; // vormultipliziert, Blau Grün Rot Deckung
	void Neu(int32 W1, int32 H1);
	void Merken() { Stapel.Add(Ist); } void Zurueck() { Ist = Stapel.Pop(); }
	void Setzen(const FLage& L) { Ist.L = L; } void Dazu(const FLage& Q); void Schieben(double X, double Y) { Dazu({ 1, 0, 0, 1, X, Y }); } void Drehen(double Wi) { Dazu({ cos(Wi), sin(Wi), -sin(Wi), cos(Wi), 0, 0 }); } void Strecken(double X, double Y) { Dazu({ X, 0, 0, Y, 0, 0 }); }
	void Ausschnitt(double X, double Y, double B, double Ho);
	void Farbe(const FColor& C) { Ist.C = C; }
	void Deckung(double D) { Ist.Dk = D; }
	void Rund(double X, double Y, double B, double Ho, double R); // gefülltes Feld mit runden Ecken
	void Beginn() { Pfad.Reset(); } void Hin(double X, double Y); void Linie(double X, double Y); void Kurve(double X1, double Y1, double X2, double Y2, double X, double Y); void Bogen2(double X1, double Y1, double X, double Y); void Kreis(double X, double Y, double R);
	void Fuellen(); void Kasten(double X, double Y, double B, double Ho); void Zug(std::initializer_list<FVector2D> P); void Zug(const TArray<FVector2D>& P);
	void Text(FKzSchrift& S, int32 Art, const FString& T, double X, double Y, double Px, double Rand = 0); // X, Y = Mitte, Rand = Strichbreite außen herum
	void Mischen(int32 X, int32 Y, double A);
private:
	struct FIst { FLage L; FColor C = FColor::Black; double Dk = 1; double X0 = 0, Y0 = 0, X1 = 1e9, Y1 = 1e9; }; FIst Ist; TArray<FIst> Stapel; TArray<TArray<FVector2D>> Pfad; FVector2D Ort = FVector2D::ZeroVector;
};

/* Aufkleber eines Autos */
struct KAZEJIMA_API FKzKleber
{
	int32 M = 0, Mf = 0, Tf = 0, S = 0; FString Nr, T, Bild; static constexpr int32 SX = 48; static constexpr int32 SY = 8; static constexpr int32 SELBST = 8;
	static const TCHAR* MUSTER[9]; static const TCHAR* SCHRIFT[3]; struct FFarbe { const TCHAR* Name; const TCHAR* Hex; }; static const FFarbe FARBEN[10];
	FKzKleber() { Leeren(); } void Leeren() { Bild = FString::ChrN(SX * SY, '.'); }
	bool Leer() const; void Pruefen();
	static FString Text(const FString& S, int32 N); static FString Ziffern(const FString& S);
};
/* Maße der Karosserie für die Folie */
struct FKzFolie { double Z0 = 0, Z1 = 0, Y0 = 0, Y1 = 0, W = 0, Zf = 0, Zr = 0, Arch = 0, Tuer = 0, Haube[2] = {}, Dach[2] = {}, Unten = 0, Oben = 0; TArray<FVector> Umriss; };
namespace KzMal
{
	KAZEJIMA_API void Folie(FKzMaler& G, FKzSchrift& S, const FKzKleber& K, const FKzFolie& F);
	KAZEJIMA_API void Schild(FKzMaler& G, FKzSchrift& S, const TArray<uint8>& Leer, const FString& Text); // Leer = fertiges Schild ohne Namen, 512 x 256, Rot Grün Blau Deckung
	KAZEJIMA_API double Zufall(uint32& S);
}
