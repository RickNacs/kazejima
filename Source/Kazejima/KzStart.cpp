#include "KzStart.h"
#include "KzMenue.h"
#include "KzModell.h"
#include "KzSpiel.h"
#include "KzTon.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "Framework/Application/SlateApplication.h"
#include "GameFramework/GameUserSettings.h"
#include "GameFramework/PlayerController.h"
#include "HAL/PlatformApplicationMisc.h"
#include "ImageUtils.h"
#include "Kismet/KismetSystemLibrary.h"
#include "Rendering/DrawElements.h"
#include "Styling/CoreStyle.h"
#include "TextureResource.h"
#include "Widgets/SViewport.h"
using namespace Kz;
typedef FKzTafel K;
static const TCHAR* ROT = TEXT("d92f17"), * BLAU = TEXT("1d2f5e"), * SCHWARZ = TEXT("1a1512"), * PAPIER = TEXT("fbf4e4"), * FELDF = TEXT("e9dfc9"), * HELL = TEXT("ffffff"), * GOLDF = TEXT("ffcf5c");
static void Scheibe(FKzMaler& M, double X, double Y, double R, const TCHAR* F) { M.Farbe(K::Hx(F)); M.Beginn(); M.Kreis(X, Y, R); M.Fuellen(); }
static void Schatten(FKzMaler& M, double X, double Y, double B, double H, double R, double T) { M.Farbe(FColor::Black); M.Deckung(.18); M.Rund(X, Y + T, B, H, R); M.Deckung(1); }
/* Ein Umriss aus geraden Strichen, Maße aus den alten Symbolen */
static void Umriss(FKzMaler& M, double X, double Y, double G, std::initializer_list<FVector2D> P) { TArray<FVector2D> Q; for (const FVector2D& p : P) Q.Add(FVector2D(X, Y) + p * G); M.Zug(Q); }

/* ---------- Grundlage ---------- */
void SKzFlaeche::Bauen(AKzWagen* W, int32 n) { Wagen = W; Teile.SetNum(n); SetCanTick(true); SetVisibility(EVisibility::Collapsed); ForceVolatile(true); }
bool SKzFlaeche::Drauf(double X, double Y, double B, double H) const { const FTeil& T = Teile[Malt]; const double Mx = Maus.X - T.X, My = Maus.Y - T.Y; return Mx >= X && Mx < X + B && My >= Y && My < Y + H; }
bool SKzFlaeche::Knopf(double X, double Y, double B, double H, const FString& N, TFunction<void()> Tun) { Teile[Malt].K.Add({ X, Y, B, H, N, MoveTemp(Tun) }); return Drauf(X, Y, B, H); }
void SKzFlaeche::Gross(FKzMaler& M, double X, double Y, double B, double H, const FString& N, int32 So, TFunction<void()> Tun)
{
	const bool b = Knopf(X, Y, B, H, N, MoveTemp(Tun)); if (So == 0) K::Schild(M, X, Y, B, H, 11, b ? TEXT("ee3f24") : ROT); else if (So == 1) { M.Farbe(K::Hx(b ? TEXT("2b4488") : BLAU)); M.Rund(X, Y, B, H, 11); } else K::Rahmen(M, X, Y, B, H, 10, 2, SCHWARZ, b ? TEXT("eeeeee") : HELL); M.Farbe(K::Hx(So == 2 ? SCHWARZ : HELL)); K::Text(M, Wagen->Katalog.Schrift, N, X + B / 2, Y + H / 2 + 1, 18, So ? 2 : 0);
}
void SKzFlaeche::Wahl(FKzMaler& M, double X, double Y, double B, const TArray<FString>& N, int32 Nr, const FString& Vor, TFunction<void(int32)> Tun, double Gr)
{
	FKzSchrift& S = Wagen->Katalog.Schrift; M.Farbe(K::Hx(FELDF)); M.Rund(X, Y, B, 50, 10); double Su = 0; for (const FString& T : N) Su += S.Breite(2, T) * Gr + 14; double Kx = X + 3;
	for (int32 i = 0; i < N.Num(); i++) { const double Br = (S.Breite(2, N[i]) * Gr + 14) * (B - 6) / Su; const bool b = i == Nr, m = Knopf(Kx, Y + 3, Br, 44, Vor + N[i], [Tun, i] { Tun(i); }); if (b || m) { M.Farbe(K::Hx(b ? SCHWARZ : TEXT("f5f0e6"))); M.Rund(Kx, Y + 3, Br, 44, 8); } M.Farbe(K::Hx(b ? HELL : SCHWARZ)); K::Text(M, S, N[i], Kx + Br / 2, Y + 26, Gr); Kx += Br; }
}
void SKzFlaeche::Tick(const FGeometry& G, const double, const float Dt)
{
	if (!Wagen.IsValid() || GetVisibility() != EVisibility::Visible) return; const double S = G.GetLocalSize().Y / HOCH * G.Scale; if (S <= .1) return; if (S != Masse) { Masse = S; Auffrischen(); } Breite = G.GetLocalSize().X / G.GetLocalSize().Y * HOCH; FeldZeit += Dt; if (Feld && fmod(FeldZeit, .5) < Dt) Auffrischen(); Lauf(Dt); Legen();
	for (int32 i = 0; i < Teile.Num(); i++)
	{
		FTeil& T = Teile[i]; if (!T.bDa) { T.K.Reset(); T.Ueber = -1; continue; } const int32 U = T.K.IndexOfByPredicate([&](const FKnopf& Q) { return Drin(Q, Maus - FVector2D(T.X, T.Y)); }); if (U != T.Ueber) { T.Ueber = U; T.bNeu = true; } if (!T.bNeu) continue;
		T.bNeu = false; static int32 Nr = 0; Malt = i; T.T.Malen(FString::FromInt(++Nr), (int32)ceil((T.B + 2 * RAND) * S), (int32)ceil((T.H + 2 * RAND) * S), [&](FKzMaler& M) { T.K.Reset(); M.Setzen({ S, 0, 0, S, RAND * S, RAND * S }); Malen(i, M); });
	}
}
int32 SKzFlaeche::OnPaint(const FPaintArgs& A, const FGeometry& G, const FSlateRect& R, FSlateWindowElementList& L, int32 Lage, const FWidgetStyle& St, bool bAn) const
{
	const double S = G.GetLocalSize().Y / HOCH; for (const FTeil& T : Teile) if (T.bDa && T.T.Bild) FSlateDrawElement::MakeBox(L, ++Lage, G.ToPaintGeometry(FVector2f(T.T.M.W / G.Scale, T.T.M.H / G.Scale), FSlateLayoutTransform(FVector2f((T.X - RAND) * S, (T.Y - RAND) * S))), &T.T.Pinsel, ESlateDrawEffect::PreMultipliedAlpha, FLinearColor::White); return Lage;
}
void SKzFlaeche::Spielfokus(FReply& R) const { if (GEngine && GEngine->GameViewport) if (TSharedPtr<SViewport> V = GEngine->GameViewport->GetGameViewportWidget()) R.SetUserFocus(V.ToSharedRef(), EFocusCause::SetDirectly); }
FReply SKzFlaeche::OnMouseMove(const FGeometry& G, const FPointerEvent& E) { const FVector2D P = FVector2D(G.AbsoluteToLocal(E.GetScreenSpacePosition())) / (G.GetLocalSize().Y / HOCH); if (bZieht) Ziehen(P.X - Maus.X); Maus = P; return FReply::Handled(); }
FReply SKzFlaeche::OnMouseButtonUp(const FGeometry& G, const FPointerEvent& E) { bZieht = false; return FReply::Handled().ReleaseMouseCapture(); }
FReply SKzFlaeche::OnMouseButtonDown(const FGeometry& G, const FPointerEvent& E)
{
	FReply R = FReply::Handled(); AKzWagen* W = Wagen.Get(); if (!W || W->Blendet() || E.GetEffectingButton() != EKeys::LeftMouseButton) return R; Maus = FVector2D(G.AbsoluteToLocal(E.GetScreenSpacePosition())) / (G.GetLocalSize().Y / HOCH); const int32 Alt = Feld; Feld = Hinten = 0; bool bAuf = false;
	for (int32 i = Teile.Num() - 1; i >= 0 && !bAuf; i--) if (const FTeil& T = Teile[i]; T.bDa) { const FVector2D P = Maus - FVector2D(T.X, T.Y); bAuf = P.X >= 0 && P.X < T.B && P.Y >= 0 && P.Y < T.H; const int32 k = T.K.IndexOfByPredicate([&](const FKnopf& Q) { return Drin(Q, P); }); if (k >= 0) { const TFunction<void()> F = T.K[k].Tun; if (W->Ton) W->Ton->Spielen(TEXT("click")); F(); bAuf = true; } }
	if (Feld) { FeldZeit = 0; R.SetUserFocus(AsShared(), EFocusCause::SetDirectly); } else Spielfokus(R); if (Alt != Feld || bAuf) Auffrischen(); if (!bAuf) { bZieht = true; R.CaptureMouse(AsShared()); } return R;
}
FReply SKzFlaeche::OnKeyDown(const FGeometry& G, const FKeyEvent& E)
{
	if (!Feld) return FReply::Unhandled(); const FKey Ta = E.GetKey(); FString T = FeldText(); const int32 n = T.Len(); Hinten = FMath::Clamp(Hinten, 0, n); const int32 p = n - Hinten; FeldZeit = 0; Auffrischen(); if (Ta == EKeys::BackSpace) { if (E.IsControlDown()) { Hinten = 0; FeldSetzen(FString()); } else if (p > 0) FeldSetzen(T.Left(p - 1) + T.Mid(p)); }
	else if (Mehrzeilig() && Ta == EKeys::Delete) { if (Hinten > 0) { Hinten--; FeldSetzen(T.Left(p) + T.Mid(p + 1)); } } else if (Mehrzeilig() && Ta == EKeys::Left) Hinten = FMath::Min(n, Hinten + 1); else if (Mehrzeilig() && Ta == EKeys::Right) Hinten = FMath::Max(0, Hinten - 1); else if (Mehrzeilig() && Ta == EKeys::Home) Hinten = n; else if (Mehrzeilig() && Ta == EKeys::End) Hinten = 0; else if (Ta == EKeys::V && E.IsControlDown()) { FString Z; FPlatformApplicationMisc::ClipboardPaste(Z); FeldSetzen(T.Left(p) + Z.Replace(TEXT("\r"), TEXT("")) + T.Mid(p)); }
	else if (Ta == EKeys::Enter && Mehrzeilig()) FeldSetzen(T.Left(p) + TEXT("\n") + T.Mid(p)); else if (Ta == EKeys::Enter || Ta == EKeys::Escape || Ta == EKeys::Tab) { Feld = 0; if (Ta == EKeys::Escape) Flucht(); FReply R = FReply::Handled(); Spielfokus(R); return R; } return FReply::Handled();
}
FReply SKzFlaeche::OnKeyChar(const FGeometry& G, const FCharacterEvent& E) { if (!Feld) return FReply::Unhandled(); const TCHAR C = E.GetCharacter(); if (C >= 32 && C != 127) { const FString T = FeldText(); const int32 p = FMath::Max(0, T.Len() - Hinten); FeldSetzen(T.Left(p) + FString(1, &C) + T.Mid(p)); FeldZeit = 0; Auffrischen(); } return FReply::Handled(); }
bool SKzFlaeche::Hat(const FString& N) const { for (const FTeil& T : Teile) if (T.bDa && T.K.ContainsByPredicate([&](const FKnopf& Q) { return Q.Name == N; })) return true; return false; }
bool SKzFlaeche::Klicken(const FString& N) { for (const FTeil& T : Teile) if (T.bDa) for (const FKnopf& Q : T.K) if (Q.Name == N) { Maustest(FVector2D(T.X + Q.X + Q.B / 2, T.Y + Q.Y + Q.H / 2)); return true; } return false; }
void SKzFlaeche::Maustest(const FVector2D& P)
{
	const FGeometry& G = GetTickSpaceGeometry(); const FVector2D Q(G.LocalToAbsolute(P * (G.GetLocalSize().Y / HOCH))); FSlateApplication& A = FSlateApplication::Get(); const TSet<FKey> Le, An = { EKeys::LeftMouseButton }; A.ProcessMouseMoveEvent(FPointerEvent(0, 0, Q, Q, Le, EKeys::Invalid, 0, FModifierKeysState())); A.ProcessMouseButtonDownEvent(nullptr, FPointerEvent(0, 0, Q, Q, An, EKeys::LeftMouseButton, 0, FModifierKeysState())); A.ProcessMouseButtonUpEvent(FPointerEvent(0, 0, Q, Q, Le, EKeys::LeftMouseButton, 0, FModifierKeysState()));
}

/* ---------- Hauptmenü ---------- */
void SKzStart::Construct(const FArguments&, AKzWagen* W) { Bauen(W, 4); }
void SKzStart::Auf() { bOffen = true; bLaut = false; Feld = 0; Maus = FVector2D(-999, -999); Auffrischen(); SetVisibility(EVisibility::Visible); }
void SKzStart::Zu() { if (SchildT >= 0 && Wagen.IsValid()) { SchildT = -1; Wagen->Neubau(); } bOffen = bZieht = false; Feld = 0; SetVisibility(EVisibility::Collapsed); }
void SKzStart::Legen()
{
	auto Hin = [this](int32 i, double X, double Y, double B, double H) { FTeil& T = Teile[i]; if (T.B != B || T.H != H) T.bNeu = true; T.X = X; T.Y = Y; T.B = B; T.H = H; }; Hin(0, 40, 40, 390, 466); const double Gb = FMath::Min(1240., Breite - 80); Hin(1, (Breite - Gb) / 2, HOCH - 40 - 267, Gb, 267); const double Eb = Wagen->Auffrischbar() ? 424 : 258; Hin(2, Breite - 14 - Eb, 14, Eb, 46); Hin(3, Breite - 14 - 300, 68, 300, 138); Teile[3].bDa = bLaut;
}
void SKzStart::Lauf(double Dt) { if (SchildT >= 0) { SchildT -= Dt; if (SchildT < 0) Wagen->Neubau(); } static FString Alt; const FString N = Wagen->Stand.Auto + FString::FromInt(Wagen->Stand.Zeit * 10 + Wagen->Stand.Wetter) + (Wagen->Ton ? FString::FromInt(Wagen->Ton->LautG * 1000 + Wagen->Ton->LautM) : FString()) + Wagen->UpdateText(); if (N != Alt) { Alt = N; Auffrischen(); } }
void SKzStart::Ziehen(double Dx) { Wagen->Drehen(-Dx * .009); }
FString SKzStart::FeldText() const { if (Feld == 1 && bLeer) return FString(); return Wagen->Stand.SchildText(Wagen->Spec()); }
void SKzStart::FeldSetzen(const FString& T0) { const FString T = FKzStand::SchildSauber(T0); bLeer = T.IsEmpty(); Wagen->Stand.Schild = T.TrimStartAndEnd() == Wagen->Spec().Name ? FString() : T; SchildT = .15; }
void SKzStart::Malen(int32 i, FKzMaler& M) { if (i == 0) Mast(M); else if (i == 1) Garage(M); else if (i == 2) Ecke(M); else Laut(M); }
void SKzStart::Mast(FKzMaler& M)
{
	AKzWagen* W = Wagen.Get(); FKzSchrift& S = W->Katalog.Schrift; for (const double X : { 50.7, 321.3 }) { M.Farbe(K::Hx(ROT)); M.Kasten(X, 22, 18, 444); M.Farbe(K::Hx(SCHWARZ)); M.Kasten(X, 466, 18, 16); }
	M.Merken(); M.Dazu({ 422 / 420., 0, 0, .96, -16, 0 }); M.Farbe(K::Hx(ROT)); M.Beginn(); M.Hin(14, 17); M.Bogen2(210, 39, 406, 17); M.Linie(400, 34); M.Bogen2(210, 54, 20, 34); M.Fuellen(); M.Farbe(K::Hx(SCHWARZ)); M.Beginn(); M.Hin(0, 0); M.Bogen2(210, 25, 420, 0); M.Linie(410, 20); M.Bogen2(210, 43, 10, 20); M.Fuellen(); M.Zurueck();
	double Y = 54; Schatten(M, 0, Y, 390, 130, 14, 6); K::Rahmen(M, 0, Y, 390, 130, 14, 3, PAPIER, SCHWARZ); M.Farbe(K::Hx(PAPIER)); M.Rund(6, Y + 6, 378, 118, 8); Scheibe(M, 67, Y + 65, 52, ROT); M.Farbe(FColor::White); K::Text(M, S, TEXT("風島"), 67, Y + 66, 39, 0); M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, TEXT("Kazejima"), 135, Y + 54, 37, 0, -1); M.Farbe(K::Hx(ROT)); K::Text(M, S, W->Stand.bMiami ? TEXT("Costa Brisa") : TEXT("Die Windinsel"), 136, Y + 87, 17, 2, -1); Y += 144;
	struct FS { const TCHAR* N; const TCHAR* U; const TCHAR* Ja; const TCHAR* F; const TCHAR* F1; }; const bool b = W->Stand.bMiami; const FS L[3] = { { TEXT("Rennen"), b ? TEXT("Drei Rennen und eine Drift-Runde") : TEXT("Drei Rennen und ein Driftpass"), TEXT("レース"), ROT, TEXT("ee3f24") }, { TEXT("Freie Fahrt"), b ? TEXT("Einfach los und Costa Brisa erkunden") : TEXT("Einfach los und die Insel erkunden"), TEXT("ドライブ"), BLAU, TEXT("2b4488") }, { TEXT("Werkstatt"), TEXT("Autos wechseln und tunen"), TEXT("改造"), SCHWARZ, TEXT("40352e") } };
	for (int32 i = 0; i < 3; i++)
	{
		const bool m = Knopf(0, Y, 390, 78, L[i].N, [W, i] { if (i == 0) W->StreckenwahlAuf(); else if (i == 1) W->Losfahren(); else W->WerkstattAuf(); }); const double Yy = m ? Y - 2 : Y; Schatten(M, 0, Yy, 390, 78, 13, 5); K::Schild(M, 0, Yy, 390, 78, 13, m ? L[i].F1 : L[i].F); M.Farbe(FColor::White); M.Rund(3, Yy + 3, 384, 72, 10); M.Farbe(K::Hx(m ? L[i].F1 : L[i].F)); M.Rund(5, Yy + 5, 380, 68, 8); M.Farbe(FColor::White); const double G = 42 / 48., Ix = 20, Iy = Yy + 18;
		if (i == 0) Umriss(M, Ix, Iy, G, { { 24, 4 }, { 41, 23 }, { 30, 23 }, { 30, 44 }, { 18, 44 }, { 18, 23 }, { 7, 23 } }); else if (i == 1) Umriss(M, Ix, Iy, G, { { 42, 6 }, { 42, 30 }, { 34, 22 }, { 16, 42 }, { 7, 34 }, { 25, 14 }, { 18, 6 } });
		else { M.Merken(); M.Dazu({ G, 0, 0, G, Ix, Iy }); TArray<FVector2D> P = { { 28, 24 }, { 14, 38 }, { 10, 40 }, { 5.5, 38 }, { 4.5, 33.5 }, { 6, 30 }, { 20, 16 }, { 20.5, 11 }, { 24, 6.5 }, { 29, 4 }, { 35, 4 }, { 28, 11 }, { 29, 18 }, { 36, 19 }, { 44, 13 }, { 43.5, 18 }, { 40, 23 }, { 34, 25.4 } }; M.Zug(P); M.Zurueck(); }
		K::Text(M, S, L[i].N, 78, Yy + 29, 25, 0, -1); K::Text(M, S, L[i].U, 78, Yy + 55, FMath::Min(17., 17 * 262 / (S.Breite(2, L[i].U) * 17)), 2, -1); const FString Ja = L[i].Ja; for (int32 k = 0; k < Ja.Len(); k++) { const FString Z = Ja.Mid(k, 1); const double Zy = Yy + 39 + (k - (Ja.Len() - 1) / 2.) * 15.5; if (Z == TEXT("ー")) { M.Merken(); M.Schieben(361, Zy); M.Drehen(UE_DOUBLE_HALF_PI); K::Text(M, S, Z, 0, 0, 15, 2); M.Zurueck(); } else K::Text(M, S, Z, 361, Zy, 15, 2); } Y += 92;
	}
}
void SKzStart::Garage(FKzMaler& M)
{
	AKzWagen* W = Wagen.Get(); FKzStand& St = W->Stand; FKzSchrift& S = W->Katalog.Schrift; const FKzSpec& Sp = W->Spec(); FKzEigen& E = St.Ich(); const double B = Teile[1].B, H = Teile[1].H, Fr = (B - 40 - 78) / 3.95, C0 = 20, B0 = Fr * 1.15, C1 = C0 + B0 + 26, B1 = Fr * .9, C2 = C1 + B1 + 26, B2 = Fr * 1.1, C3 = C2 + B2 + 26, B3 = Fr * .8, My = H / 2; Schatten(M, 0, 0, B, H, 16, 6); K::Rahmen(M, 0, 0, B, H, 16, 3, PAPIER, SCHWARZ); M.Farbe(K::Hx(PAPIER)); M.Rund(5, 5, B - 10, H - 10, 11);
	for (int32 i = 0; i < 2; i++) { const double X = i ? C0 + B0 - 48 : C0, Y = My - 28, q = i ? 1 : -1, Cx = X + 24; const bool b = Knopf(X, Y, 48, 56, i ? TEXT("Nächstes Auto") : TEXT("Voriges Auto"), [W, i] { W->Weiter(i ? 1 : -1); }); M.Farbe(K::Hx(b ? TEXT("2b4488") : BLAU)); M.Rund(X, Y, 48, 56, 10); M.Farbe(FColor::White); M.Zug({ { Cx - 5 * q, My - 10 }, { Cx + 6 * q, My }, { Cx - 5 * q, My + 10 } }); }
	{ const double Mx = C0 + B0 / 2, Nb = S.Breite(0, Sp.Name) * 24, Kb = FMath::Max(29., S.Breite(2, Sp.Kanji) * 18 + 10), Ge = Nb + 9 + Kb; M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, Sp.Name, Mx - Ge / 2, My - 14, 24, 0, -1); M.Merken(); M.Schieben(Mx + Ge / 2 - Kb / 2, My - 15); M.Drehen(-4 * UE_DOUBLE_PI / 180); M.Farbe(K::Hx(ROT)); M.Rund(-Kb / 2, -14.5, Kb, 29, 6); M.Farbe(FColor::White); K::Text(M, S, Sp.Kanji, 0, 0, 18, 2); M.Zurueck(); M.Farbe(K::Hx(SCHWARZ)); TArray<FString> Wo, L; Sp.Info.ParseIntoArray(Wo, TEXT(" ")); for (const FString& Q : Wo) { if (L.Num() && S.Breite(2, L.Last() + TEXT(" ") + Q) * 16 <= B0 - 124) L.Last() += TEXT(" ") + Q; else L.Add(Q); } for (int32 i = 0; i < L.Num(); i++) K::Text(M, S, L[i], Mx, My + 15 + i * 19, 16); }
	{ double V[4]; Sp.Werte(E.Tune, V); static const TCHAR* N[4] = { TEXT("Tempo"), TEXT("Anzug"), TEXT("Kurven"), TEXT("Gelände") }; for (int32 i = 0; i < 4; i++) { const double Y = My + (i - 1.5) * 26; M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, N[i], C1, Y, 15, 2, -1); M.Farbe(K::Hx(TEXT("e3d8c0"))); const double Bx = C1 + 68, Bb = B1 - 68; M.Rund(Bx, Y - 4.5, Bb, 9, 4.5); M.Farbe(K::Hx(ROT)); M.Rund(Bx, Y - 4.5, FMath::Max(9., Bb * Klemm(V[i] / 100, 0, 1)), 9, 4.5); } }
	{
		const double Cb = 98, Fb = B2 - Cb - 12, Sch = Fb / 6, R = FMath::Min(19., Sch / 2 - 3.5); for (int32 i = 0; i < 13; i++)
		{
			const FKzWahl& F = FKzKatalog::LACKE[i]; const double Cx = C2 + Sch * (i % 6 + .5), Cy = My + (i / 6 - 1) * (2 * R + 9); const bool bFrei = St.LackFrei(i), bIst = E.Lack == F.Hex; if (bFrei) Knopf(Cx - Sch / 2, Cy - Sch / 2, Sch, Sch, F.Name, [W, i] { W->Stand.Ich().Lack = FKzKatalog::LACKE[i].Hex; W->Neubau(); }); if (bIst) { Scheibe(M, Cx, Cy, R + 5, SCHWARZ); Scheibe(M, Cx, Cy, R + 2.5, PAPIER); } if (!bFrei) M.Deckung(.35); Scheibe(M, Cx, Cy, R, TEXT("6a6258")); Scheibe(M, Cx, Cy, R - 1, F.Hex); M.Deckung(1);
			if (!bFrei && Knopf(Cx - Sch / 2, Cy - Sch / 2, Sch, Sch, F.Name + FString(TEXT(" gesperrt")), [] {})) { static const TCHAR* Hw[2][2] = { { TEXT("Gold: finde alle 30 Sterne"), TEXT("auf einer Karte") }, { TEXT("Rosé-Gold: erledige"), TEXT("10 Aufträge in der Stadt") } }; M.Farbe(K::Hx(SCHWARZ)); for (int32 q = 0; q < 2; q++) K::Text(M, S, Hw[i == FKzKatalog::GOLD ? 0 : 1][q], C2 + Sch + 8, My + 2 * R + 1 + q * 17, 15, 2, -1); }
		}
		const double Cx = C2 + B2 - Cb; const bool a = E.bStreifen, m = Knopf(Cx, My - 47.5, Cb, 44, TEXT("Streifen"), [W] { bool& b = W->Stand.Ich().bStreifen; b = !b; W->Neubau(); }); K::Rahmen(M, Cx, My - 47.5, Cb, 44, 9, 2, SCHWARZ, a ? SCHWARZ : m ? TEXT("eeeeee") : HELL); M.Farbe(K::Hx(a ? HELL : SCHWARZ)); K::Text(M, S, Sp.bPanda ? TEXT("Zweifarbig") : TEXT("Streifen"), Cx + Cb / 2, My - 24.5, 17);
		int32 Ne = 0; for (int32 i = 0; i < 6; i++) if (E.Neon == FKzKatalog::NEON[i].Hex) Ne = i; const bool n = Ne > 0, m2 = Knopf(Cx, My + 3.5, Cb, 44, TEXT("Neon"), [W, Ne] { W->Stand.Ich().Neon = FKzKatalog::NEON[(Ne + 1) % 6].Hex; W->Neubau(); }); K::Rahmen(M, Cx, My + 3.5, Cb, 44, 9, 2, SCHWARZ, n ? SCHWARZ : m2 ? TEXT("eeeeee") : HELL); Scheibe(M, Cx + 24, My + 25.5, 9.5, n ? FKzKatalog::NEON[Ne].Hex : SCHWARZ); if (!n) Scheibe(M, Cx + 24, My + 25.5, 7.5, m2 ? TEXT("eeeeee") : HELL); M.Farbe(K::Hx(n ? HELL : SCHWARZ)); K::Text(M, S, TEXT("Neon"), Cx + 41, My + 26.5, 17, 2, -1);
	}
	double Y = 16; Wahl(M, C3, Y, B3, { TEXT("Insel"), TEXT("Costa Brisa") }, St.bMiami ? 1 : 0, TEXT("Karte "), [W](int32 i) { if ((i == 1) != W->Stand.bMiami) W->KarteWechseln(false); }); Y += 59;
	{ if (Feld == 1) { M.Farbe(K::Hx(GOLDF)); M.Rund(C3 - 3, Y - 3, B3 + 6, 64, 12); } K::Rahmen(M, C3, Y, B3, 58, 9, 3, SCHWARZ, TEXT("fbfbf5")); Knopf(C3, Y, B3, 58, TEXT("Kennzeichen"), [this] { Feld = 1; bLeer = Wagen->Stand.Schild.IsEmpty(); }); M.Farbe(K::Hx(TEXT("0b5a3a"))); K::Text(M, S, TEXT("横浜 330"), C3 + B3 / 2, Y + 13, 13); K::Text(M, S, TEXT("ぜ"), C3 + 24, Y + 37, 19); const FString T = FeldText(); const double Gr = FMath::Min(28., 28 * (B3 - 60) / FMath::Max(1., S.Breite(2, T) * 28)), Tx = C3 + 38 + (B3 - 50) / 2; K::Text(M, S, T, Tx, Y + 37, Gr); if (Feld == 1 && fmod(FeldZeit, 1.) < .5) M.Kasten(Tx + S.Breite(2, T) * Gr / 2 + 2, Y + 25, 2, 24); } Y += 67;
	Wahl(M, C3, Y, B3, { TEXT("Tag"), TEXT("Abend"), TEXT("Nacht"), TEXT("Wechsel") }, St.Zeit, TEXT("Zeit "), [W](int32 i) { W->ZeitWaehlen(i); }, 16); Y += 59; Wahl(M, C3, Y, B3, { FKzWetter::NAMEN[0], FKzWetter::NAMEN[1], FKzWetter::NAMEN[2] }, St.Wetter, TEXT("Wetter "), [W](int32 i) { W->WetterWaehlen(i); }, 16);
}
void SKzStart::Ecke(FKzMaler& M)
{
	AKzWagen* W = Wagen.Get(); FKzSchrift& S = W->Katalog.Schrift; double X = 0; if (W->Auffrischbar()) { const bool b = Knopf(X, 0, 159, 46, TEXT("Aktualisieren"), [W] { W->Aktualisieren(); }); K::Rahmen(M, X, 0, 159, 46, 10, 2, SCHWARZ, b ? TEXT("ffe08a") : GOLDF); M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, W->UpdateText(), X + 79.5, 24, FMath::Min(18., 18 * 145 / FMath::Max(1., S.Breite(2, W->UpdateText()) * 18)), 2); X += 166; }
	const bool bMu = W->Ton && W->Ton->LautM > 0, bTo = W->Ton && W->Ton->LautG > 0; static const TCHAR* N[5] = { TEXT("Musik"), TEXT("Lautstärke"), TEXT("Kritik"), TEXT("Vollbild"), TEXT("Beenden") };
	for (int32 i = 0; i < 5; i++)
	{
		const bool b = Knopf(X, 0, 46, 46, N[i], [this, W, i] { if (i == 0) W->MusikAnAus(); else if (i == 1) bLaut = !bLaut; else if (i == 2) { if (W->Dialog) W->Dialog->Auf(SKzDialog::Kritik); } else if (i == 3) W->Vollbild(); else UKismetSystemLibrary::QuitGame(W, Cast<APlayerController>(W->GetController()), EQuitPreference::Quit, false); }), bAus = (i == 0 && !bMu) || (i == 1 && !bTo); K::Rahmen(M, X, 0, 46, 46, 10, 2, SCHWARZ, bAus ? TEXT("e2e1db") : b ? TEXT("e6e5df") : PAPIER); M.Farbe(K::Hx(bAus ? TEXT("a6a6a2") : SCHWARZ)); const double G = 25 / 24., Ix = X + 10.5, Iy = 10.5;
		if (i == 0) { Umriss(M, Ix, Iy, G, { { 9, 4 }, { 20, 2 }, { 20, 15.5 }, { 18, 15.5 }, { 18, 6.6 }, { 11, 8 }, { 11, 17.8 }, { 9, 17.8 } }); M.Beginn(); M.Kreis(Ix + 7.8 * G, Iy + 17.8 * G, 3.3 * G); M.Fuellen(); M.Beginn(); M.Kreis(Ix + 16.8 * G, Iy + 15.6 * G, 3.3 * G); M.Fuellen(); }
		if (i == 1) { Umriss(M, Ix, Iy, G, { { 3, 9 }, { 7, 9 }, { 13, 4 }, { 13, 20 }, { 7, 15 }, { 3, 15 } }); TArray<FVector2D> P; for (int32 k = -4; k <= 4; k++) P.Add({ Ix + (13.2 + 6 * cos(k * .22)) * G, Iy + (12 + 6 * sin(k * .22)) * G }); K::Strich(M, P, 2, false); }
		if (i == 2) { Umriss(M, Ix, Iy, G, { { 3, 3 }, { 21, 3 }, { 21, 17 }, { 12, 17 }, { 7, 21.5 }, { 7, 17 }, { 3, 17 } }); M.Farbe(K::Hx(b ? TEXT("e6e5df") : PAPIER)); M.Kasten(Ix + 11 * G, Iy + 5.5 * G, 2 * G, 6 * G); M.Kasten(Ix + 11 * G, Iy + 13 * G, 2 * G, 2 * G); }
		if (i == 3) for (int32 k = 0; k < 4; k++) { const double a = k & 1 ? -1 : 1, c = k & 2 ? -1 : 1; Umriss(M, Ix + 12 * G, Iy + 12 * G, G, { { -8 * a, -8 * c }, { -1 * a, -8 * c }, { -1 * a, -5 * c }, { -5 * a, -5 * c }, { -5 * a, -1 * c }, { -8 * a, -1 * c } }); }
		if (i == 4) { K::Strich(M, { { Ix + 5 * G, Iy + 5 * G }, { Ix + 19 * G, Iy + 19 * G } }, 3.4, false); K::Strich(M, { { Ix + 19 * G, Iy + 5 * G }, { Ix + 5 * G, Iy + 19 * G } }, 3.4, false); } X += 53;
	}
}
void SKzStart::Laut(FKzMaler& M)
{
	AKzWagen* W = Wagen.Get(); FKzSchrift& S = W->Katalog.Schrift; Schatten(M, 0, 0, 300, 138, 13, 5); K::Rahmen(M, 0, 0, 300, 138, 13, 2, SCHWARZ, PAPIER); if (!W->Ton) return;
	for (int32 k = 0; k < 2; k++) { const double Y = 14 + k * 58; const int32 V = k ? W->Ton->LautM : W->Ton->LautG; const FString N = k ? TEXT("Musik") : TEXT("Geräusche"); M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, N, 16, Y + 26, 18, 2, -1); for (int32 i = 0; i < 2; i++) { const double X = 124 + i * 114; const bool b = Knopf(X, Y, 46, 46, N + (i ? TEXT(" +") : TEXT(" -")), [W, k, i] { const int32 d = i ? 10 : -10; W->Lauter(k ? 0 : d, k ? d : 0); }); M.Farbe(K::Hx(b ? TEXT("2b4488") : BLAU)); M.Rund(X, Y, 46, 46, 9); M.Farbe(FColor::White); M.Kasten(X + 15, Y + 21.5, 16, 3); if (i) M.Kasten(X + 21.5, Y + 15, 3, 16); } M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, V ? FString::Printf(TEXT("%d %%"), V) : FString(TEXT("Aus")), 204, Y + 24, 19); }
}

/* ---------- Ladebild ---------- */
void SKzLaden::Construct(const FArguments&, AKzWagen* W)
{
	Wagen = W; SetCanTick(true); SetVisibility(EVisibility::Collapsed); ForceVolatile(true); static const TCHAR* N[2] = { TEXT("costa-brisa"), TEXT("kazejima") };
	for (int32 i = 0; i < 2; i++) { FImage I; if (!FImageUtils::LoadImage(*(FPaths::ProjectContentDir() / TEXT("Daten") / N[i] + TEXT(".jpg")), I)) continue; I.ChangeFormat(ERawImageFormat::BGRA8, EGammaSpace::sRGB); TArrayView64<FColor> P = I.AsBGRA8(); for (int32 y = 0; y < I.SizeY; y++) for (int32 x = 0; x < I.SizeX; x++) P[y * (int64)I.SizeX + x].A = i ? (uint8)(255 * Klemm(((double)x / I.SizeX - .04) / .1, 0, 1)) : 255; Bild[i].Reset(FImageUtils::CreateTexture2DFromImage(I)); if (Bild[i]) { Bild[i]->NeverStream = true; Bild[i]->SRGB = true; Pinsel[i].SetResourceObject(Bild[i].Get()); Pinsel[i].ImageSize = FVector2D(I.SizeX, I.SizeY); } }
}
void SKzLaden::Auf(const FString& T, bool bMiami) { Text = T; bMi = bMiami; Ist = Ziel = .03; Uhr = 0; Alpha = 1; bZu = false; bOffen = true; SetVisibility(EVisibility::HitTestInvisible); }
void SKzLaden::Tick(const FGeometry& G, const double, const float Dt)
{
	if (!bOffen || !Wagen.IsValid()) return; const double D = FMath::Min(.05, (double)Dt); Uhr += D; Ist = Nach(Ist, Ziel, 6, D); if (bZu) { Ist = Nach(Ist, 1, 14, D); Alpha -= D * 2.6; if (Alpha <= 0) { bOffen = false; SetVisibility(EVisibility::Collapsed); return; } }
	FKzSchrift& S = Wagen->Katalog.Schrift; const double Q = G.GetLocalSize().Y / 900 * G.Scale; if (Q <= .1) return; const FString Ma = FString::Printf(TEXT("%.3f"), Q); auto Px = [Q](double V) { return (int32)ceil(V * Q); };
	Logo.Malen(Ma, Px(360), Px(112), [&](FKzMaler& M) { M.Setzen({ Q, 0, 0, Q, 8 * Q, 4 * Q }); const double B = 15 + 76 + 16 + S.Breite(0, TEXT("Kazejima")) * 34 + 20; Schatten(M, 0, 0, B, 92, 14, 6); K::Rahmen(M, 0, 0, B, 92, 14, 3, PAPIER, SCHWARZ); M.Farbe(K::Hx(PAPIER)); M.Rund(6, 6, B - 12, 80, 8); Scheibe(M, 50, 46, 37, ROT); M.Farbe(FColor::White); K::Text(M, S, TEXT("風島"), 50, 47, 28, 0); M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, TEXT("Kazejima"), 104, 48, 34, 0, -1); });
	for (int32 i = 0; i < 2; i++) { const bool b = (i == 0) == bMi; const TCHAR* N = i ? TEXT("Kazejima") : TEXT("Costa Brisa"); Schild[i].Malen(Ma + (b ? TEXT("a") : TEXT("b")), Px(250), Px(72), [&](FKzMaler& M) { M.Setzen({ Q, 0, 0, Q, 0, 4 * Q }); const double B = S.Breite(0, N) * 27 + 43, X = (250 - B) / 2; Schatten(M, X, 2, B, 54, 12, 4); if (b) { M.Farbe(K::Hx(PAPIER)); M.Rund(X - 3, -1, B + 6, 60, 15); } M.Farbe(K::Hx(b ? ROT : PAPIER)); M.Rund(X, 2, B, 54, 12); M.Farbe(K::Hx(b ? HELL : SCHWARZ)); K::Text(M, S, N, 125, 30, 27, 0); }); }
	Tafel.Malen(Ma + Text, Px(580), Px(120), [&](FKzMaler& M) { M.Setzen({ Q, 0, 0, Q, 10 * Q, 4 * Q }); Schatten(M, 0, 0, 560, 98, 14, 6); K::Rahmen(M, 0, 0, 560, 98, 14, 3, PAPIER, SCHWARZ); M.Farbe(K::Hx(PAPIER)); M.Rund(6, 6, 548, 86, 8); M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, Text, 280, 29, 20, 2); M.Farbe(FColor::White); M.Kasten(22, 50, 516, 30); M.Farbe(K::Hx(TEXT("54575c"))); M.Kasten(22, 53, 516, 24); M.Farbe(FColor::White); M.Deckung(.55); for (double X = 22; X < 538; X += 48) M.Kasten(X, 63, FMath::Min(26., 538 - X), 4); M.Deckung(1); });
	Auto.Malen(Ma, Px(64), Px(28), [&](FKzMaler& M)
	{
		const double G0 = 56 / 64. * Q; M.Setzen({ G0, 0, 0, G0, 2 * Q, 1 * Q }); M.Farbe(K::Hx(ROT)); M.Zug({ { 3, 19 }, { 3, 11 }, { 14, 9 }, { 23, 2 }, { 42, 2 }, { 52, 10 }, { 62, 12 }, { 64, 19 } }); M.Farbe(K::Hx(TEXT("cfe6f2"))); M.Zug({ { 16, 9 }, { 22, 4 }, { 30, 4 }, { 30, 9 } }); M.Zug({ { 33, 4 }, { 39, 4 }, { 46, 9 }, { 33, 9 } }); M.Farbe(K::Hx(SCHWARZ)); M.Zug({ { 1, 4 }, { 10, 4 }, { 10, 6 }, { 6, 6 }, { 6, 11 }, { 4, 11 }, { 4, 6 }, { 1, 6 } }); for (const double X : { 15., 49. }) { Scheibe(M, X, 20, 5.5, SCHWARZ); Scheibe(M, X, 20, 2.3, PAPIER); }
	});
	for (int32 i = 0; i < 2; i++) Wolke[i].Malen(Ma, Px(216), Px(96), [&](FKzMaler& M) { const double G0 = 1.72 * Q; M.Setzen({ G0, 0, 0, G0, 2 * Q, 2 * Q }); const double C[2][4][3] = { { { 21, 29, 17 }, { 46, 25, 22 }, { 80, 24, 17 }, { 97, 33, 13 } }, { { 19, 32, 14 }, { 43, 27, 20 }, { 74, 25, 21 }, { 98, 35, 11 } } }; for (const double* k : C[i]) Scheibe(M, k[0], k[1], k[2], HELL); M.Kasten(20, 30, 78, 16); });
}
int32 SKzLaden::OnPaint(const FPaintArgs& A, const FGeometry& G, const FSlateRect& R, FSlateWindowElementList& L, int32 Lage, const FWidgetStyle& St, bool bAn) const
{
	if (!bOffen) return Lage; const FVector2D Gr(G.GetLocalSize()); const double S = Gr.Y / 900, D = Alpha; const FLinearColor W(D, D, D, D); const FSlateBrush* Voll = FCoreStyle::Get().GetBrush("WhiteBrush");
	auto Box = [&](const FSlateBrush* P, double X, double Y, double B, double H, const FLinearColor& F, ESlateDrawEffect E) { FSlateDrawElement::MakeBox(L, ++Lage, G.ToPaintGeometry(FVector2f(B, H), FSlateLayoutTransform(FVector2f(X, Y))), P, E, F); }; auto Tafeln = [&](const FKzTafel& T, double X, double Y, double Dk = 1) { if (T.Bild) Box(&T.Pinsel, X, Y, T.M.W / G.Scale, T.M.H / G.Scale, FLinearColor(D * Dk, D * Dk, D * Dk, D * Dk), ESlateDrawEffect::PreMultipliedAlpha); };
	Box(Voll, 0, 0, Gr.X, Gr.Y, FLinearColor(FColor::FromHex(TEXT("2f7dae"))).CopyWithNewOpacity(D), ESlateDrawEffect::None); const double Z = 1 + .07 * (1 - pow(1 - FMath::Min(1., Uhr / 16), 2.4)), Ux = Gr.X * (bMi ? .26 : .74), Uy = Gr.Y / 2; // langsam näher heran
	for (int32 i = 0; i < 2; i++) if (Bild[i]) { const double Bb = Gr.X * .57, X0 = i ? Gr.X * .43 : 0, Se = Pinsel[i].ImageSize.X / Pinsel[i].ImageSize.Y, Be = Bb / Gr.Y; const FVector2f U = Be > Se ? FVector2f(1, Se / Be) : FVector2f(Be / Se, 1); FSlateBrush& P = const_cast<FSlateBrush&>(Pinsel[i]); P.SetUVRegion(FBox2f(FVector2f(.5f) - U / 2, FVector2f(.5f) + U / 2)); Box(&P, Ux + (X0 - Ux) * Z, Uy - Uy * Z, Bb * Z, Gr.Y * Z, FLinearColor(1, 1, 1, D), ESlateDrawEffect::None); }
	const double Wb = Klemm(Gr.X * .13, 90 * S, 210 * S), Ort[3][3] = { { .43, .15, 60 }, { .01, .07, 80 }, { .82, .74, 70 } }; for (int32 i = 0; i < 3; i++) { const FKzTafel& T = Wolke[i == 1]; if (!T.Bild) continue; const double Ph = fmod(Uhr / Ort[i][2], 2.), p = Ph < 1 ? Ph : 2 - Ph, X = Gr.X * Ort[i][0] + Wb * (-.3 + 1.2 * p), Y = Gr.Y * Ort[i][1], H = Wb * T.M.H / T.M.W; Box(&T.Pinsel, X, Y + 34 * S, Wb, H, FLinearColor(.002f * D, .02f * D, .07f * D, .3f * D), ESlateDrawEffect::PreMultipliedAlpha); Box(&T.Pinsel, X, Y, Wb, H, FLinearColor(.9f * D, .9f * D, .9f * D, .9f * D), ESlateDrawEffect::PreMultipliedAlpha); }
	Tafeln(Logo, Gr.X / 2 - 168 * S, 20 * S); for (int32 i = 0; i < 2; i++) Tafeln(Schild[i], Gr.X * (i ? .75 : .25) - 125 * S, Gr.Y * .16); const double X = Gr.X / 2 - 290 * S, Y = Gr.Y - 130 * S; Tafeln(Tafel, X, Y); Box(Voll, X + 32 * S, Y + 57 * S, 516 * S * Klemm(Ist, 0, 1), 24 * S, FLinearColor(FColor::FromHex(GOLDF)).CopyWithNewOpacity(D), ESlateDrawEffect::None); Tafeln(Auto, X + (32 + 458 * Klemm(Ist, 0, 1)) * S, Y + 55 * S); return Lage;
}
