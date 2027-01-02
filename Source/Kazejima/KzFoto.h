#pragma once
#include "CoreMinimal.h"
#include "Widgets/SLeafWidget.h"
#include "KzTafel.h"
class AKzWagen;

/* Leiste, Mausbedienung und Mini-Bild vom Fotomodus */
class SKzFoto : public SLeafWidget
{
public:
	SLATE_BEGIN_ARGS(SKzFoto) {} SLATE_END_ARGS()
	void Construct(const FArguments&, AKzWagen* W); void Auf(); void Zu();
	virtual FVector2D ComputeDesiredSize(float) const override { return FVector2D(100, 100); }
	virtual int32 OnPaint(const FPaintArgs& A, const FGeometry& G, const FSlateRect& R, FSlateWindowElementList& L, int32 Lage, const FWidgetStyle& St, bool bAn) const override;
	virtual void Tick(const FGeometry& G, const double Zeit, const float Dt) override;
	virtual FReply OnMouseButtonDown(const FGeometry& G, const FPointerEvent& E) override;
	virtual FReply OnMouseButtonDoubleClick(const FGeometry& G, const FPointerEvent& E) override { return OnMouseButtonDown(G, E); }
	virtual FReply OnMouseButtonUp(const FGeometry& G, const FPointerEvent& E) override;
	virtual FReply OnMouseMove(const FGeometry& G, const FPointerEvent& E) override;
	virtual FReply OnMouseWheel(const FGeometry& G, const FPointerEvent& E) override;
	bool Klicken(const FString& Name); void Ziehen(const FVector2D& Von, const FVector2D& Um); // nur für den Prüflauf
private:
	struct FKnopf { double X, Y, B, H; FString Name; TFunction<void()> Tun; };
	void Malen(FKzMaler& M); void MalKarte(FKzMaler& M); void Regler(double X); FVector2D Ecke(const FGeometry& G) const; double Mass(const FGeometry& G) const { return G.GetLocalSize().Y / 1080 * 1.2; }
	TWeakObjectPtr<AKzWagen> Wagen; FKzTafel Leiste, Karte, Hilfe; TArray<FKnopf> Knoepfe; double Breit = 1000, Masse = 1, HilfeB = 800, KarteH = 60, SX[2] = {}, KarteA = 0; int32 Zieht = 0, Ueber = -1; FVector2D Maus = FVector2D(-1, -1), Alt = FVector2D::ZeroVector; // Zieht: 1 = umsehen, 2 = Zoom, 3 = Schräg
	static constexpr double HOCH = 66, SB = 130;
};
