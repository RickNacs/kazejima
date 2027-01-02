#include "KzFoto.h"
#include "KzSpiel.h"
#include "KzTon.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "Framework/Application/SlateApplication.h"
#include "Rendering/DrawElements.h"
#include "Styling/CoreStyle.h"
#include "Widgets/SViewport.h"
using namespace Kz;
typedef FKzTafel K;
static const TCHAR* SCHWARZ = TEXT("1a1512"), * PAPIER = TEXT("fbf4e4"), * ROT = TEXT("d92f17"), * HELL = TEXT("ffffff");
static const TCHAR* FILTER[4] = { TEXT("Normal"), TEXT("Kräftig"), TEXT("Retro"), TEXT("Schwarz-weiß") };

void SKzFoto::Construct(const FArguments&, AKzWagen* W) { Wagen = W; SetCanTick(true); SetVisibility(EVisibility::Collapsed); ForceVolatile(true); }
void SKzFoto::Auf() { Zieht = 0; Maus = FVector2D(-1, -1); Leiste.Alt = FString(); KarteA = 0; SetVisibility(EVisibility::Visible); }
void SKzFoto::Zu() { Zieht = 0; SetVisibility(EVisibility::Collapsed); }
void SKzFoto::Malen(FKzMaler& M)
{
	AKzWagen* W = Wagen.Get(); FKzSchrift& S = W->Katalog.Schrift; Knoepfe.Reset(); M.Setzen({ Masse, 0, 0, Masse, 0, 0 }); K::Rahmen(M, 0, 0, Breit, HOCH, 16, 3, SCHWARZ, PAPIER); double X = 14; auto Drin = [this](double X0, double B) { return Maus.X >= X0 && Maus.X < X0 + B && Maus.Y >= 11 && Maus.Y < 55; }; const auto& F = W->Foto;
	auto Knopf = [&](const FString& N, bool bRot, TFunction<void()> Tun) { const double B = S.Breite(bRot ? 0 : 2, N) * 18 + 34; if (bRot) K::Schild(M, X, 11, B, 44, 10, Drin(X, B) ? TEXT("ee3f24") : ROT); else K::Rahmen(M, X, 11, B, 44, 10, 2, SCHWARZ, Drin(X, B) ? TEXT("eeeeee") : HELL); M.Farbe(K::Hx(bRot ? HELL : SCHWARZ)); K::Text(M, S, N, X + B / 2, 34, 18, bRot ? 0 : 2); Knoepfe.Add({ X, 11, B, 44, N, MoveTemp(Tun) }); X += B + 14; };
	Knopf(TEXT("Zurück"), false, [W] { W->FotoZu(); }); Knopf(TEXT("Zum Auto"), false, [W] { W->FotoZumAuto(); });
	for (int32 i = 0; i < 2; i++) { const TCHAR* N = i ? TEXT("Schräg") : TEXT("Zoom"); M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, N, X, 34, 18, 2, -1); X += S.Breite(2, N) * 18 + 14; SX[i] = X; const double T = i ? (F.Schraeg + 45) / 90 : F.Zoom / 100; M.Farbe(K::Hx(TEXT("cbbfa6"))); M.Rund(X, 29.5, SB, 7, 3.5); M.Farbe(K::Hx(ROT)); M.Rund(X, 29.5, FMath::Max(7., SB * T), 7, 3.5); M.Beginn(); M.Kreis(X + SB * T, 33, 10); M.Fuellen(); X += SB + 20; }
	double Su = 0; for (const TCHAR* N : FILTER) Su += S.Breite(2, N) * 17 + 24; M.Farbe(K::Hx(TEXT("e9dfc9"))); M.Rund(X, 9, Su + 6, 48, 10); X += 3; for (int32 i = 0; i < 4; i++) { const double B = S.Breite(2, FILTER[i]) * 17 + 24; const bool b = F.Filter == i; if (b || Drin(X, B)) { M.Farbe(K::Hx(b ? SCHWARZ : TEXT("f5f0e6"))); M.Rund(X, 12, B, 42, 8); } M.Farbe(K::Hx(b ? HELL : SCHWARZ)); K::Text(M, S, FILTER[i], X + B / 2, 34, 17); Knoepfe.Add({ X, 12, B, 42, FILTER[i], [W, i] { W->Foto.Filter = i; } }); X += B; } X += 17;
	Knopf(TEXT("Foto machen"), true, [W] { W->FotoKnipsen(); }); if (FMath::Abs(X - Breit) > .5) { Breit = X; Leiste.Alt = FString(); }
}
void SKzFoto::MalKarte(FKzMaler& M)
{
	const auto& F = Wagen->Foto; FKzSchrift& S = Wagen->Katalog.Schrift; const double Bh = F.Mini.Num() ? 240. * F.Mh / F.Mw : 0; M.Setzen({ Masse, 0, 0, Masse, 0, 0 }); M.Farbe(FColor::White); M.Rund(0, 0, 256, KarteH, 6); M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, F.Text, 12, Bh + 27, 21, 2, -1); K::Text(M, S, F.Ort, 12, Bh + 50, 16.5, 2, -1);
	if (F.Mini.Num()) for (int32 y = (int32)(8 * Masse); y < (int32)((8 + Bh) * Masse) && y < M.H; y++) for (int32 x = (int32)(8 * Masse); x < (int32)(248 * Masse) && x < M.W; x++) { const int32 u = FMath::Clamp((int32)((x / Masse - 8) / 240 * F.Mw), 0, F.Mw - 1), v = FMath::Clamp((int32)((y / Masse - 8) / Bh * F.Mh), 0, F.Mh - 1); FMemory::Memcpy(&M.Px[(y * M.W + x) * 4], &F.Mini[(v * F.Mw + u) * 4], 4); }
}
void SKzFoto::Tick(const FGeometry& G, const double, const float Dt)
{
	AKzWagen* W = Wagen.Get(); if (!W || !W->bFoto) return; Masse = Mass(G) * G.Scale; if (Masse <= .1) return; const auto& F = W->Foto; KarteA = FMath::Clamp(KarteA + (F.MeldT > 0 ? 1 : -1) * Dt * 5, 0., 1.);
	Ueber = Knoepfe.IndexOfByPredicate([this](const FKnopf& Q) { return Maus.X >= Q.X && Maus.X < Q.X + Q.B && Maus.Y >= Q.Y && Maus.Y < Q.Y + Q.H; }); for (int32 i = 0; i < 2; i++) Leiste.Malen(FString::Printf(TEXT("%d %d %.1f %.1f %.3f %.0f"), Ueber, F.Filter, F.Zoom, F.Schraeg, Masse, Breit), (int32)ceil(Breit * Masse), (int32)ceil(HOCH * Masse), [this](FKzMaler& M) { Malen(M); });
	Hilfe.Malen(FString::Printf(TEXT("%.3f"), Masse), (int32)ceil(HilfeB * Masse), (int32)ceil(36 * Masse), [this, W](FKzMaler& M)
	{
		static const TCHAR* L[6][2] = { { TEXT("W A S D"), TEXT("Fliegen") }, { TEXT("Q E"), TEXT("Runter, hoch") }, { TEXT("Maus ziehen"), TEXT("Umsehen") }, { TEXT("Mausrad"), TEXT("Zoom") }, { TEXT("Umschalt"), TEXT("Schneller") }, { TEXT("Leertaste"), TEXT("Foto") } }; FKzSchrift& S = W->Katalog.Schrift; double B = 28 + 5 * 16; for (const auto& Q : L) B += S.Breite(2, Q[0]) * 14 + 21 + S.Breite(2, Q[1]) * 16; const double Q0 = FMath::Min(1., HilfeB / B); M.Setzen({ Masse * Q0, 0, 0, Masse * Q0, (HilfeB - B * Q0) / 2 * Masse, 0 }); M.Farbe(K::Hx(TEXT("161616"))); M.Deckung(.77); M.Rund(0, 0, B, 36, 11); M.Deckung(1); double X = 14;
		for (const auto& Q : L) { const double T = S.Breite(2, Q[0]) * 14 + 16; M.Farbe(K::Hx(SCHWARZ)); M.Rund(X, 7, T, 22, 5); M.Farbe(FColor::White); K::Text(M, S, Q[0], X + T / 2, 19, 14); X += T + 5; K::Text(M, S, Q[1], X, 19, 16, 2, -1); X += S.Breite(2, Q[1]) * 16 + 16; }
	});
	if (F.MeldT > 0) { KarteH = (F.Mini.Num() ? 240. * F.Mh / F.Mw : 0) + 66; Karte.Malen(FString::Printf(TEXT("%d %.3f"), F.Nr, Masse), (int32)ceil(256 * Masse), (int32)ceil(KarteH * Masse), [this](FKzMaler& M) { MalKarte(M); }); }
}
FVector2D SKzFoto::Ecke(const FGeometry& G) const { const double S = Mass(G); return FVector2D((G.GetLocalSize().X - Breit * S) / 2, G.GetLocalSize().Y - (HOCH + 14) * S); }
int32 SKzFoto::OnPaint(const FPaintArgs& A, const FGeometry& G, const FSlateRect& R, FSlateWindowElementList& L, int32 Lage, const FWidgetStyle& St, bool bAn) const
{
	const AKzWagen* W = Wagen.Get(); if (!W || !W->bFoto) return Lage; const double S = Mass(G); const FVector2D E = Ecke(G); auto Bild = [&](const FKzTafel& T, double X, double Y, double Dk) { if (T.Bild) FSlateDrawElement::MakeBox(L, ++Lage, G.ToPaintGeometry(FVector2f(T.M.W / G.Scale, T.M.H / G.Scale), FSlateLayoutTransform(FVector2f(X, Y))), &T.Pinsel, ESlateDrawEffect::PreMultipliedAlpha, FLinearColor(Dk, Dk, Dk, Dk)); };
	if (W->Foto.Blitz > 0) FSlateDrawElement::MakeBox(L, ++Lage, G.ToPaintGeometry(), FCoreStyle::Get().GetBrush("WhiteBrush"), ESlateDrawEffect::None, FLinearColor(1, 1, 1, W->Foto.Blitz)); Bild(Leiste, E.X, E.Y, 1); Bild(Hilfe, (G.GetLocalSize().X - HilfeB * S) / 2, E.Y - 46 * S, 1); if (KarteA > 0) Bild(Karte, G.GetLocalSize().X - 272 * S, (16 - 14 * (1 - KarteA)) * S, KarteA); return Lage;
}
void SKzFoto::Regler(double X) { auto& F = Wagen->Foto; const double T = Klemm((X - SX[Zieht - 2]) / SB, 0, 1); if (Zieht == 2) F.Zoom = floor(T * 100 + .5); else F.Schraeg = floor(T * 90 + .5) - 45; }
FReply SKzFoto::OnMouseButtonDown(const FGeometry& G, const FPointerEvent& E)
{
	FReply R = FReply::Handled(); if (GEngine && GEngine->GameViewport) if (TSharedPtr<SViewport> V = GEngine->GameViewport->GetGameViewportWidget()) R.SetUserFocus(V.ToSharedRef(), EFocusCause::SetDirectly); if (!Wagen.IsValid() || !Wagen->bFoto || E.GetEffectingButton() != EKeys::LeftMouseButton) return R; const FVector2D P(G.AbsoluteToLocal(E.GetScreenSpacePosition())); Maus = (P - Ecke(G)) / Mass(G); Alt = P; Zieht = 0;
	if (Maus.X >= 0 && Maus.X < Breit && Maus.Y >= 0 && Maus.Y < HOCH) { for (int32 i = 0; i < 2; i++) if (Maus.X > SX[i] - 12 && Maus.X < SX[i] + SB + 12) { Zieht = 2 + i; Regler(Maus.X); return R.CaptureMouse(AsShared()); } for (const FKnopf& Q : Knoepfe) if (Maus.X >= Q.X && Maus.X < Q.X + Q.B && Maus.Y >= Q.Y && Maus.Y < Q.Y + Q.H) { const TFunction<void()> F = Q.Tun; if (Wagen->Ton) Wagen->Ton->Spielen(TEXT("click")); F(); break; } return R; }
	Zieht = 1; return R.CaptureMouse(AsShared());
}
FReply SKzFoto::OnMouseButtonUp(const FGeometry& G, const FPointerEvent& E) { Zieht = 0; return FReply::Handled().ReleaseMouseCapture(); }
FReply SKzFoto::OnMouseMove(const FGeometry& G, const FPointerEvent& E)
{
	if (!Wagen.IsValid() || !Wagen->bFoto) return FReply::Handled(); const FVector2D P(G.AbsoluteToLocal(E.GetScreenSpacePosition())), D = P - Alt; Alt = P; Maus = (P - Ecke(G)) / Mass(G); if (Zieht > 1) Regler(Maus.X); if (Zieht == 1) { auto& F = Wagen->Foto; const double S = .0042 * AKzWagen::FotoBlick(F.Zoom) / 58 * 1080 / G.GetLocalSize().Y; F.DYaw -= D.X * S; F.DNick = Klemm(F.DNick - D.Y * S, -1.5, 1.5); } return FReply::Handled();
}
FReply SKzFoto::OnMouseWheel(const FGeometry& G, const FPointerEvent& E) { if (Wagen.IsValid() && Wagen->bFoto) Wagen->Foto.Zoom = Klemm(Wagen->Foto.Zoom + Vorz(E.GetWheelDelta()) * 4, 0, 100); return FReply::Handled(); }
void SKzFoto::Ziehen(const FVector2D& Von, const FVector2D& Um)
{
	const FGeometry& G = GetTickSpaceGeometry(); FSlateApplication& A = FSlateApplication::Get(); const TSet<FKey> Le, An = { EKeys::LeftMouseButton }; const FVector2D P(G.LocalToAbsolute(Von)), Q(G.LocalToAbsolute(Von + Um)); A.ProcessMouseMoveEvent(FPointerEvent(0, 0, P, P, Le, EKeys::Invalid, 0, FModifierKeysState())); A.ProcessMouseButtonDownEvent(nullptr, FPointerEvent(0, 0, P, P, An, EKeys::LeftMouseButton, 0, FModifierKeysState())); if (!Um.IsZero()) A.ProcessMouseMoveEvent(FPointerEvent(0, 0, Q, P, An, EKeys::Invalid, 0, FModifierKeysState())); A.ProcessMouseButtonUpEvent(FPointerEvent(0, 0, Q, Q, Le, EKeys::LeftMouseButton, 0, FModifierKeysState()));
}
bool SKzFoto::Klicken(const FString& N) { for (const FKnopf& Q : Knoepfe) if (Q.Name == N) { const FGeometry& G = GetTickSpaceGeometry(); const FVector2D P = Ecke(G) + FVector2D(Q.X + Q.B / 2, Q.Y + Q.H / 2) * Mass(G); Ziehen(P, FVector2D::ZeroVector); return true; } return false; }
