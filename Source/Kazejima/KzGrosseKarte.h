#pragma once
#include "CoreMinimal.h"
#include "Styling/SlateBrush.h"
#include "Widgets/SLeafWidget.h"
#include "KzTafel.h"
class AKzWagen;

/* Karte über den ganzen Bildschirm: ziehen, heranholen, Ziel fürs Navi setzen. Sterne, Kunden und versteckte Autos stehen absichtlich nicht darauf */
class SKzGrosseKarte : public SLeafWidget
{
public:
	SLATE_BEGIN_ARGS(SKzGrosseKarte) {} SLATE_END_ARGS()
	void Construct(const FArguments&, AKzWagen* W);
	virtual FVector2D ComputeDesiredSize(float) const override { return FVector2D(100, 100); }
	virtual int32 OnPaint(const FPaintArgs& A, const FGeometry& G, const FSlateRect& R, FSlateWindowElementList& L, int32 Lage, const FWidgetStyle& St, bool bAn) const override;
	virtual FReply OnMouseButtonDown(const FGeometry& G, const FPointerEvent& E) override; virtual FReply OnMouseButtonDoubleClick(const FGeometry& G, const FPointerEvent& E) override { return OnMouseButtonDown(G, E); }
	virtual FReply OnMouseMove(const FGeometry& G, const FPointerEvent& E) override; virtual FReply OnMouseButtonUp(const FGeometry& G, const FPointerEvent& E) override; virtual FReply OnMouseWheel(const FGeometry& G, const FPointerEvent& E) override;
	void Auf(bool bAusPause); void Zu(); void Lauf(double Dt); bool bOffen = false, bPause = false; // Lauf: Tasten und Gamepad
	FVector2D Bild(double X, double Z) const { return FVector2D(VonX(X), VonZ(Z)) * U; } double Naehe() const { return Zoom; } FVector2D KnopfOrt(const FString& N) const; void Testmaus(const FVector2D& P);
	static void Weglinie(const TArray<struct FKzWegPunkt>& W, TFunctionRef<FVector2D(double, double)> P, TFunctionRef<void(const TArray<FVector2f>&)> F, double Rand); // Rand > 0: nur was näher als Rand an der Mitte (0, 0) liegt
private:
	double Halb() const; double K() const { return FMath::Min(B, H - 120) / (Halb() * 2) * Zoom; } double Mitte() const { return H / 2 - 40; } double VonX(double X) const { return (X - Cx) * K() + B / 2; } double VonZ(double Z) const { return (Z - Cz) * K() + Mitte(); } double ZuX(double Q) const { return (Q - B / 2) / K() + Cx; } double ZuZ(double V) const { return (V - Mitte()) / K() + Cz; }
	void Begrenzen(); void Naeher(double F, double X, double Y); void Marke(double X, double Y); FString Info() const; void Masse(const FGeometry& G) const; FVector2D Punkt(const FGeometry& G, const FPointerEvent& E) const;
	struct FKnopf { double X, Y, B, H; int32 Nr; }; struct FName4 { double X, Y, Bh, Hh; int32 Nr; };
	TWeakObjectPtr<AKzWagen> Wagen; mutable double B = 1280, H = 720, U = 1; double Cx = 0, Cz = 0, Zoom = 1; FVector2D Zug = FVector2D::ZeroVector, Von = FVector2D::ZeroVector, Kreuz = FVector2D(-1, -1); mutable FVector2D Maus = FVector2D(-1, -1); bool bZug = false, bWeit = false; mutable TArray<FKnopf> Knoepfe; mutable TArray<FName4> Namen; mutable TArray<TSharedPtr<FKzTafel>> Schilder; mutable FKzTafel Nadel, Pfeil, Leiste, ZoomT, KreuzT; mutable FSlateBrush KartenB; FString Hinweis;
};
