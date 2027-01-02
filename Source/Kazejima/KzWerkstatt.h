#pragma once
#include "CoreMinimal.h"
#include "Styling/SlateBrush.h"
#include "UObject/StrongObjectPtr.h"
#include "Widgets/SLeafWidget.h"
#include "KzMaler.h"
class AKzWagen; class UTexture2D;

/* Das Werkstatt-Menü: links ein Bedienfeld wie im alten Spiel, selbst gemalt mit den alten Schriften. Rechts daneben dreht die Maus das Auto */
class SKzWerkstatt : public SLeafWidget
{
public:
	SLATE_BEGIN_ARGS(SKzWerkstatt) {} SLATE_END_ARGS()
	void Construct(const FArguments&, AKzWagen* W);
	virtual FVector2D ComputeDesiredSize(float) const override { return FVector2D(100, 100); }
	virtual int32 OnPaint(const FPaintArgs& A, const FGeometry& G, const FSlateRect& R, FSlateWindowElementList& L, int32 Lage, const FWidgetStyle& St, bool bAn) const override;
	virtual void Tick(const FGeometry& G, const double Zeit, const float Dt) override;
	virtual FReply OnMouseButtonDown(const FGeometry& G, const FPointerEvent& E) override;
	virtual FReply OnMouseButtonDoubleClick(const FGeometry& G, const FPointerEvent& E) override { return OnMouseButtonDown(G, E); }
	virtual FReply OnMouseButtonUp(const FGeometry& G, const FPointerEvent& E) override;
	virtual FReply OnMouseMove(const FGeometry& G, const FPointerEvent& E) override;
	virtual FReply OnMouseWheel(const FGeometry& G, const FPointerEvent& E) override;
	virtual void OnMouseLeave(const FPointerEvent& E) override { Maus = FVector2D(-1, -1); bNeu = true; }
	virtual void OnMouseCaptureLost(const FCaptureLostEvent&) override { Loslassen(); }
	virtual bool SupportsKeyboardFocus() const override { return true; }
	virtual FReply OnKeyDown(const FGeometry& G, const FKeyEvent& E) override;
	virtual FReply OnKeyChar(const FGeometry& G, const FCharacterEvent& E) override;
	virtual void OnFocusLost(const FFocusEvent&) override { Feld = 0; bNeu = true; }
	void Auffrischen() { bNeu = true; } void Aufmachen() { Reiter = 0; Rolle = 0; Feld = 0; bZeigAuto = bNeu = true; } void ZumAuto() { bZeigAuto = bNeu = true; }
	bool Klicken(const FString& Name); // für den Prüflauf: Knopf mit diesem Namen drücken
	FVector2D KnopfOrt(const FString& Name) const { for (const FKnopf& K : Knoepfe) if (K.Name == Name) return FVector2D(K.X + K.B / 2, K.Y + K.H / 2); return FVector2D(-1, -1); } FVector2D MalOrt(double U, double V) const { return FVector2D(FeldMX + U * FeldMB, FeldMY + V * FeldMH); }
	void Testmaus(const FVector2D& P, int32 Art); // Prüflauf: echte Mausereignisse, 0 = bewegen, 1 = drücken, 2 = loslassen
	static constexpr double BREIT = 480; static constexpr double HOCH = 680; static constexpr double RAND = 32; double MalZeit = 0;
	const TArray<uint8>& Pixel() const { return Maler.Px; } FIntPoint Mass() const { return FIntPoint(Maler.W, Maler.H); }
private:
	struct FKnopf { double X, Y, B, H; FString Name; TFunction<void()> Tun; bool bInhalt, bHalten; };
	void Malen(double Masse); void Seite(double X, double& Y, double B); void Loslassen(); FVector2D Punkt(const FGeometry& Ge, const FPointerEvent& E) const;
	bool Knopf(double X, double Y, double B, double H, const FString& Name, TFunction<void()> Tun, bool bHalten = false); // gibt zurück, ob die Maus darauf steht
	void Links(const FString& T, double X, double Y, double Gr, int32 Art = 2); void Mitte(const FString& T, double X, double Y, double Gr, int32 Art = 2); void Rahmen(double X, double Y, double B, double H, double R, double D, const TCHAR* Aussen, const TCHAR* Innen);
	void Waehler(double X, double& Y, double B, const FString& Name, const FString& Wert, const TCHAR* Punktfarbe, TFunction<void(int32)> Tun); void Tippfeld(double X, double& Y, double B, const FString& Name, int32 Nr, const TCHAR* Tipp); void Chip(double X, double Y, double B, const FString& Name, TFunction<void()> Tun); void Malfeld(double X, double& Y, double B);
	FString Hinweis; bool bLeer = false; int32 Drueber() const; FString FeldText() const; void FeldSetzen(FString T); void Pinsel(const FVector2D& P);
	TWeakObjectPtr<AKzWagen> Wagen; TStrongObjectPtr<UTexture2D> Bild; mutable FSlateBrush Pinselbild; FKzMaler Maler; TArray<FKnopf> Knoepfe; TArray<FString> Alt; int32 Reiter = 0, Feld = 0, Stift = -2, Ueber = -1; double Rolle = 0, RolleMax = 0, Masse = 1, InhaltY = 0, InhaltH = 0, FeldZeit = 0, KlebT = -1, FeldMX = 0, FeldMY = 0, FeldMB = 0, FeldMH = 0; bool bNeu = true, bZeigAuto = false, bZug = false, bMalt = false, bBurnout = false, bInhalt = false, bFeldNeu = false, bBalken = false; FVector2D Maus = FVector2D(-1, -1), Letzt; FIntPoint Strich;
};
