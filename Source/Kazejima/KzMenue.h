#pragma once
#include "CoreMinimal.h"
#include "Widgets/SLeafWidget.h"
#include "KzTafel.h"
class AKzWagen; struct FKzStrecke; struct FKzTeilnehmer;

/* Gemalte Menüs: Streckenwahl, Ergebnis und Pause, im Stil vom alten Spiel */
class SKzMenue : public SLeafWidget
{
public:
	enum EArt { Keins, Strecken, Ergebnis, Pause };
	SLATE_BEGIN_ARGS(SKzMenue) {} SLATE_END_ARGS()
	void Construct(const FArguments&, AKzWagen* W);
	virtual FVector2D ComputeDesiredSize(float) const override { return FVector2D(100, 100); }
	virtual int32 OnPaint(const FPaintArgs& A, const FGeometry& G, const FSlateRect& R, FSlateWindowElementList& L, int32 Lage, const FWidgetStyle& St, bool bAn) const override;
	virtual void Tick(const FGeometry& G, const double Zeit, const float Dt) override;
	virtual FReply OnMouseButtonDown(const FGeometry& G, const FPointerEvent& E) override;
	virtual FReply OnMouseButtonDoubleClick(const FGeometry& G, const FPointerEvent& E) override { return OnMouseButtonDown(G, E); }
	virtual FReply OnMouseButtonUp(const FGeometry& G, const FPointerEvent& E) override;
	virtual bool SupportsKeyboardFocus() const override { return Warte >= 0; } virtual FReply OnKeyDown(const FGeometry& G, const FKeyEvent& E) override; virtual void OnFocusLost(const FFocusEvent&) override { Warte = -1; bNeu = true; }
	virtual FReply OnMouseMove(const FGeometry& G, const FPointerEvent& E) override;
	virtual void OnMouseLeave(const FPointerEvent&) override { Maus = FVector2D(-1, -1); bNeu = true; }
	void Auf(EArt A); void Auffrischen() { bNeu = true; } EArt Art() const { return Ist; } double Rand() const { return Ist == Keins || Ist == Pause ? 0 : (LINKS + Breit) * GR; } // Rand: so breit ist das Menü links, bei 1080 Zeilen
	bool Klicken(const FString& Name); FVector2D KnopfOrt(const FString& Name) const; void Testmaus(const FVector2D& P); void Testziehen(const FString& N, double Teil); double MalZeit() const { return Tafel.Zeit; }
	static constexpr double GR = 1.2; static constexpr double LINKS = 32;
private:
	struct FKnopf { double X, Y, B, H; FString Name; TFunction<void()> Tun; };
	void Malen(FKzMaler& M); void MalStrecken(FKzMaler& M, double& Y); void MalErgebnis(FKzMaler& M, double& Y); void MalPause(FKzMaler& M, double& Y); double MalKarte(FKzMaler& M); double MalLinks(FKzMaler& M, double Y); double MalMitte(FKzMaler& M, double Y); void Eintrag(FKzMaler& M, double Y, double H, const FString& N, const TCHAR* Taste, int32 So, TFunction<void()> Tun); void Regler(FKzMaler& M, double X, double Y, double B, const FString& N, int32 Wert, TFunction<void(int32)> Tun); double MalTasten(FKzMaler& M, double Y); int32 Reiter = 0, Warte = -1; FString TastenText; FString Zieh; // Reiter: 0 Allgemein, 1 Steuerung. Warte: diese Aktion bekommt die nächste Taste. dieser Regler wird gerade gezogen
	static constexpr double RD = 24, LB = 270, MX = RD + LB + 28, MB = 400, KX = MX + MB + 28, KY = 88, KG = 410; // Maße der Pause: Rand, linke Spalte, Mitte, Karte
	 bool bPins = false; FSlateBrush KartenB; void Kopf(FKzMaler& M, const FString& T, const TCHAR* Ja, double X, double& Y, double Gr, double Jg = 0);
	bool Knopf(double X, double Y, double B, double H, const FString& N, TFunction<void()> Tun); void Gross(FKzMaler& M, double X, double Y, double B, double H, const FString& N, int32 Sorte, TFunction<void()> Tun); void Wahl(FKzMaler& M, double X, double Y, double B, const TArray<FString>& N, int32 Nr, const FString& Vor, TFunction<void(int32)> Tun); void Zeile(FKzMaler& M, const FString& T, double Y); void Umriss(FKzMaler& M, const FKzStrecke& T, double X, double Y, const FColor& F);
	void Zahlwahl(FKzMaler& M, double Y, const FString& Name, const FString& Wert, TFunction<void(int32)> Tun); FVector2D Punkt(const FGeometry& G, const FPointerEvent& E) const; FVector2D Ecke(const FGeometry& G) const; int32 Drueber() const;
	struct FErg { const FKzTeilnehmer* E; double Zeit, Best; }; TArray<FErg> Ergeb; int32 ErgebNr = -1; // Endstand, einmal ausgerechnet
	TWeakObjectPtr<AKzWagen> Wagen; FKzTafel Tafel; TArray<FKnopf> Knoepfe; EArt Ist = Keins; double Breit = 560, Hoch = 700, Masse = 1; int32 Ueber = -1, Lauf = 0; bool bNeu = true; FVector2D Maus = FVector2D(-1, -1);
};
