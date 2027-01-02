#pragma once
#include "CoreMinimal.h"
#include "Brushes/SlateRoundedBoxBrush.h"
#include "Widgets/SLeafWidget.h"
#include "KzTafel.h"
class AKzWagen;

/* Anzeige über dem Spiel: Tacho, FPS, Hilfe, Meldungen, Pause */
class SKzAnzeige : public SLeafWidget
{
public:
	SLATE_BEGIN_ARGS(SKzAnzeige) {} SLATE_END_ARGS()
	void Construct(const FArguments&, AKzWagen* W) { Wagen = W; SetVisibility(EVisibility::HitTestInvisible); SetCanTick(false); ForceVolatile(true); }
	virtual FVector2D ComputeDesiredSize(float) const override { return FVector2D(100, 100); }
	virtual int32 OnPaint(const FPaintArgs& A, const FGeometry& G, const FSlateRect& R, FSlateWindowElementList& L, int32 Lage, const FWidgetStyle& St, bool bAn) const override;
private:
	TWeakObjectPtr<AKzWagen> Wagen; mutable float AltS = 0; mutable TUniquePtr<FSlateRoundedBoxBrush> Rund, Kasten; mutable TUniquePtr<FSlateRoundedBoxBrush> Kreis[6]; mutable FSlateBrush KarteB; mutable FKzTafel SternT, Pfeil, Brett, PunktTafel, Platz, RundeT, StandT, AmpelT, FalschT, AuftragT, NaviT, PfeilG, PfeilB, MarkeT[2], FotoTf, FotoTl; mutable FSlateBrush FotoB; mutable float AuftragA = 0, FotoA = 0; mutable float MeldungA = 0, PunktA = 0; mutable double Uhr = 0, StandZeit = 0; mutable FString StandS, GeistS; mutable int32 Rang = 6, GeistG = 0;
};
