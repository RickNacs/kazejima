#pragma once
#include "CoreMinimal.h"
#include "Widgets/SLeafWidget.h"
#include "KzTafel.h"
class AKzWagen;

/* Grundlage für Menüs aus mehreren gemalten Feldern: malt nur neu, was sich ändert, und verteilt die Maus. Maße wie im alten Spiel bei 900 Zeilen */
class SKzFlaeche : public SLeafWidget
{
public:
	SLATE_BEGIN_ARGS(SKzFlaeche) {} SLATE_END_ARGS()
	virtual FVector2D ComputeDesiredSize(float) const override { return FVector2D(100, 100); }
	virtual int32 OnPaint(const FPaintArgs& A, const FGeometry& G, const FSlateRect& R, FSlateWindowElementList& L, int32 Lage, const FWidgetStyle& St, bool bAn) const override;
	virtual void Tick(const FGeometry& G, const double Zeit, const float Dt) override;
	virtual FReply OnMouseButtonDown(const FGeometry& G, const FPointerEvent& E) override;
	virtual FReply OnMouseButtonDoubleClick(const FGeometry& G, const FPointerEvent& E) override { return OnMouseButtonDown(G, E); }
	virtual FReply OnMouseButtonUp(const FGeometry& G, const FPointerEvent& E) override;
	virtual FReply OnMouseMove(const FGeometry& G, const FPointerEvent& E) override;
	virtual void OnMouseLeave(const FPointerEvent&) override { Maus = FVector2D(-999, -999); }
	virtual bool SupportsKeyboardFocus() const override { return true; }
	virtual FReply OnKeyDown(const FGeometry& G, const FKeyEvent& E) override;
	virtual FReply OnKeyChar(const FGeometry& G, const FCharacterEvent& E) override;
	virtual void OnFocusLost(const FFocusEvent&) override { Feld = 0; Auffrischen(); }
	void Auffrischen() { for (FTeil& T : Teile) T.bNeu = true; } bool Klicken(const FString& Name); bool Hat(const FString& Name) const; void Maustest(const FVector2D& P); double MalZeit() const { double Z = 0; for (const FTeil& T : Teile) Z = FMath::Max(Z, T.T.Zeit); return Z; }
	static constexpr double RAND = 20, HOCH = 900; double Breite = 1600; int32 Feld = 0, Hinten = 0; // Hinten: so viele Zeichen stehen hinter der Schreibmarke
protected:
	struct FKnopf { double X, Y, B, H; FString Name; TFunction<void()> Tun; }; struct FTeil { FKzTafel T; double X = 0, Y = 0, B = 100, H = 100; bool bDa = true, bNeu = true; int32 Ueber = -1; TArray<FKnopf> K; }; // X, Y = Ecke auf dem Schirm; rundherum bleiben 20 Punkte für Schatten frei
	void Bauen(AKzWagen* W, int32 n); virtual void Legen() {} virtual void Malen(int32 i, FKzMaler& M) = 0; virtual void Lauf(double Dt) {} virtual void Ziehen(double Dx) {} virtual FString FeldText() const { return FString(); } virtual void FeldSetzen(const FString& T) {} virtual bool Mehrzeilig() const { return false; } virtual void Flucht() {}
	bool Knopf(double X, double Y, double B, double H, const FString& N, TFunction<void()> Tun); bool Drauf(double X, double Y, double B, double H) const; void Gross(FKzMaler& M, double X, double Y, double B, double H, const FString& N, int32 Sorte, TFunction<void()> Tun); void Wahl(FKzMaler& M, double X, double Y, double B, const TArray<FString>& N, int32 Nr, const FString& Vor, TFunction<void(int32)> Tun, double Gr = 17);
	void Spielfokus(FReply& R) const; TWeakObjectPtr<AKzWagen> Wagen; TArray<FTeil> Teile; int32 Malt = 0; FVector2D Maus = FVector2D(-999, -999); bool bZieht = false; double Masse = 1, FeldZeit = 0; static bool Drin(const FKnopf& Q, const FVector2D& P) { return P.X >= Q.X && P.X < Q.X + Q.B && P.Y >= Q.Y && P.Y < Q.Y + Q.H; }
};

/* Das Hauptmenü: Schilder am Torii, unten die Garage, oben rechts die Ecke */
class SKzStart : public SKzFlaeche
{
public:
	void Construct(const FArguments&, AKzWagen* W); void Auf(); void Zu(); bool bOffen = false;
	double RandLinks() const { return 40 + 390; } double RandUnten() const { return Teile.Num() > 1 ? Teile[1].Y : 590; } // dort beginnen die Felder: dazwischen steht das Auto
protected:
	virtual void Legen() override; virtual void Malen(int32 i, FKzMaler& M) override; virtual void Lauf(double Dt) override; virtual void Ziehen(double Dx) override; virtual FString FeldText() const override; virtual void FeldSetzen(const FString& T) override; bool bLeer = false;
private:
	void Mast(FKzMaler& M); void Garage(FKzMaler& M); void Ecke(FKzMaler& M); void Laut(FKzMaler& M); bool bLaut = false; double SchildT = -1;
};

/* Neuigkeiten und "Fehler & Kritik schreiben" */
class SKzDialog : public SKzFlaeche
{
public:
	enum EArt { Keins, Neues, Kritik }; void Construct(const FArguments&, AKzWagen* W); void Auf(EArt A, const FString& T = FString(), int32 Ab = 0); void Zu(); EArt Art() const { return Ist; }
	virtual FReply OnMouseWheel(const FGeometry& G, const FPointerEvent& E) override; virtual int32 OnPaint(const FPaintArgs& A, const FGeometry& G, const FSlateRect& R, FSlateWindowElementList& L, int32 Lage, const FWidgetStyle& St, bool bAn) const override;
	struct FNeu { int32 V = 0; FString N; TArray<FString> P; }; static const TArray<FNeu>& Liste(); static FString Version(); static int32 VersionNr(); static FString Adresse(const FString& Art, const FString& Text, const FString& Ganz);
	struct FText { int32 Art = 0; FString Text, Lage, Tag; }; TArray<FText> Alte; FString Entwurf, Sagt; // Alte: schon geschriebene Texte, bleiben auf diesem Computer
protected:
	virtual void Legen() override; virtual void Malen(int32 i, FKzMaler& M) override; virtual void Lauf(double Dt) override; virtual FString FeldText() const override { return Entwurf; } virtual void FeldSetzen(const FString& T) override { Entwurf = T.Left(1000); } virtual bool Mehrzeilig() const override { return true; } virtual void Flucht() override { Zu(); }
private:
	void MalNeues(FKzMaler& M); bool bFokus = false; void MalKritik(FKzMaler& M); void Senden(int32 Nr, bool bGit); void Merken(); void Holen(); FString Ganz(const FText& T) const; EArt Ist = Keins; FString Titel; int32 Ab = 0, TextArt = 0; bool bAlte = false; double Rolle = 0, RolleMax = 0, SagT = 0;
};

/* Ladebild: beide Inseln von oben, Wolken, und ein kleines Auto fährt den Balken entlang */
class SKzLaden : public SLeafWidget
{
public:
	SLATE_BEGIN_ARGS(SKzLaden) {} SLATE_END_ARGS()
	void Construct(const FArguments&, AKzWagen* W); void Auf(const FString& T, bool bMiami); void Stand(const FString& T, double P) { Text = T; Ziel = P; } void Zu() { bZu = true; } bool bOffen = false; double Alpha = 1;
	virtual FVector2D ComputeDesiredSize(float) const override { return FVector2D(100, 100); } virtual void Tick(const FGeometry& G, const double Zeit, const float Dt) override;
	virtual int32 OnPaint(const FPaintArgs& A, const FGeometry& G, const FSlateRect& R, FSlateWindowElementList& L, int32 Lage, const FWidgetStyle& St, bool bAn) const override;
private:
	TWeakObjectPtr<AKzWagen> Wagen; FString Text; double Ist = .03, Ziel = .03, Uhr = 0; bool bMi = false, bZu = false; FKzTafel Logo, Schild[2], Tafel, Wolke[2], Auto; TStrongObjectPtr<UTexture2D> Bild[2]; FSlateBrush Pinsel[2], Weiss;
};
