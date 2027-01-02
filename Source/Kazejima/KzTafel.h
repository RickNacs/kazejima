#pragma once
#include "CoreMinimal.h"
#include "Engine/Texture2D.h"
#include "Styling/SlateBrush.h"
#include "UObject/StrongObjectPtr.h"
#include "KzMaler.h"

/* Ein gemaltes Schild für die Anzeige: wird nur neu gemalt, wenn sich der Inhalt (Schluessel) ändert */
struct FKzTafel
{
	FKzMaler M; TStrongObjectPtr<UTexture2D> Bild; FSlateBrush Pinsel; FString Alt; double Zeit = 0;
	bool Malen(const FString& Schluessel, int32 W, int32 H, TFunctionRef<void(FKzMaler&)> F); // W, H in Bildpunkten
	static FColor Hx(const TCHAR* H) { return FColor::FromHex(H); }
	static void Text(FKzMaler& M, FKzSchrift& S, const FString& T, double X, double Y, double Gr, int32 Art = 2, int32 Lage = 0); // Lage: -1 = X ist links, 0 = Mitte, 1 = X ist rechts
	static void Rahmen(FKzMaler& M, double X, double Y, double B, double H, double R, double D, const TCHAR* Aussen, const TCHAR* Innen);
	static void Schild(FKzMaler& M, double X, double Y, double B, double H, double R, const TCHAR* Farbe); // Farbe mit weißer Linie innen
	static void Strich(FKzMaler& M, const TArray<FVector2D>& P, double Dick, bool bZu); // Linie mit runden Ecken
};
