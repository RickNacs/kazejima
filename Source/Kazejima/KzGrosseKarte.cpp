#include "KzGrosseKarte.h"
#include "KzSpiel.h"
#include "KzLebenAktor.h"
#include "KzLebenDaten.h"
#include "KzTon.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "Framework/Application/SlateApplication.h"
#include "GameFramework/PlayerController.h"
#include "Rendering/DrawElements.h"
#include "Styling/CoreStyle.h"
using namespace Kz; typedef FKzTafel Kt;

void SKzGrosseKarte::Construct(const FArguments&, AKzWagen* W) { Wagen = W; SetCanTick(false); SetVisibility(EVisibility::Collapsed); ForceVolatile(true); SetClipping(EWidgetClipping::ClipToBounds); }
double SKzGrosseKarte::Halb() const { return Wagen.IsValid() ? Wagen->Netz.Halb : 900; }
void SKzGrosseKarte::Masse(const FGeometry& G) const { const FVector2D S(G.GetLocalSize()); if (S.Y < 10) return; U = S.Y / 1080 * 1.29; B = S.X / U; H = S.Y / U; }
void SKzGrosseKarte::Auf(bool b) { bOffen = true; bPause = b; Masse(GetTickSpaceGeometry()); Zoom = 1; Cx = Cz = 0; Kreuz = Maus = FVector2D(-1, -1); bZug = false; Hinweis.Reset(); const FKzAuto& C = Wagen->Auto; Begrenzen(); if (FMath::Abs(C.X) > Halb()) Cx = Klemm(C.X, -Halb(), Halb()); SetVisibility(EVisibility::Visible); }
void SKzGrosseKarte::Zu() { bOffen = bZug = false; SetVisibility(EVisibility::Collapsed); }
void SKzGrosseKarte::Begrenzen() { Zoom = Klemm(Zoom, 1, 6); const double h = Halb(), X = FMath::Max(0., h - B / 2 / K() + 60 / K()), Z = FMath::Max(0., h - H / 2 / K() + 100 / K()); Cx = Klemm(Cx, -X, X); Cz = Klemm(Cz, -Z, Z); }
void SKzGrosseKarte::Naeher(double F, double X, double Y) { const double Wx = ZuX(X), Wz = ZuZ(Y); Zoom = Klemm(Zoom * F, 1, 6); Cx = Wx - (X - B / 2) / K(); Cz = Wz - (Y - Mitte()) / K(); Begrenzen(); }
void SKzGrosseKarte::Marke(double X, double Y)
{
	const FKzOrt* O = nullptr; for (int32 i = Namen.Num() - 1; i >= 0 && !O; i--) if (FMath::Abs(Namen[i].X - X) < Namen[i].Bh && FMath::Abs(Namen[i].Y - Y) < Namen[i].Hh) O = &Wagen->Netz.Orte[Namen[i].Nr]; const bool b = O ? Wagen->NaviSetzen(O->X, O->Z, O->Name) : Wagen->NaviSetzen(ZuX(X), ZuZ(Y), FString()); Hinweis = b ? FString() : FString(TEXT("Da stehst du schon"));
}
FString SKzGrosseKarte::Info() const { return !Hinweis.IsEmpty() ? Hinweis : Wagen->Navi.Info(Wagen->Auto.X, Wagen->Auto.Z); }
/* Linie in Stücken; mit Rand wird sie am Kreis abgeschnitten (kleine Karte) */
void SKzGrosseKarte::Weglinie(const TArray<FKzWegPunkt>& W, TFunctionRef<FVector2D(double, double)> Pu, TFunctionRef<void(const TArray<FVector2f>&)> F, double Rk)
{
	TArray<FVector2f> Z; auto Fertig = [&] { if (Z.Num() > 1) F(Z); Z.Reset(); }; if (W.Num() < 2) return; FVector2D P = Pu(W[0].X, W[0].Z);
	for (int32 i = 1; i < W.Num(); i++)
	{
		const FVector2D Q = Pu(W[i].X, W[i].Z), D = Q - P; const double a = D.SizeSquared(); if (a < .25 && i < W.Num() - 1) continue; double t0 = 0, t1 = 1; if (Rk > 0) { const double b = 2 * (P | D), c = P.SizeSquared() - Rk * Rk, Di = b * b - 4 * a * c; if (a < 1e-9 || Di <= 0) { Fertig(); P = Q; continue; } t0 = FMath::Max(0., (-b - sqrt(Di)) / (2 * a)); t1 = FMath::Min(1., (-b + sqrt(Di)) / (2 * a)); if (t1 <= t0) { Fertig(); P = Q; continue; } }
		if (!Z.Num() || t0 > 0) { Fertig(); Z.Add(FVector2f(P + D * t0)); } Z.Add(FVector2f(P + D * t1)); if (t1 < 1) Fertig(); P = Q;
	}
	Fertig();
}
void SKzGrosseKarte::Lauf(double Dt)
{
	AKzWagen* W = Wagen.Get(); APlayerController* C = W ? Cast<APlayerController>(W->GetController()) : nullptr; if (!C) return; auto An = [C](const FKey& Q) { return C->IsInputKeyDown(Q) ? 1. : 0.; }; auto Neu = [C](const FKey& Q) { return C->WasInputKeyJustPressed(Q); };
	const double X = FMath::Min(1., An(EKeys::Right) + An(EKeys::D)) - FMath::Min(1., An(EKeys::Left) + An(EKeys::A)), Y = FMath::Min(1., An(EKeys::Down) + An(EKeys::S)) - FMath::Min(1., An(EKeys::Up) + An(EKeys::W)); if (X != 0 || Y != 0) { Cx += X * 700 * Dt / K(); Cz += Y * 700 * Dt / K(); Begrenzen(); }
	if (Neu(EKeys::Add) || Neu(EKeys::Equals) || Neu(FKey(TEXT("+")))) Naeher(1.3, B / 2, Mitte()); if (Neu(EKeys::Subtract) || Neu(EKeys::Hyphen)) Naeher(1 / 1.3, B / 2, Mitte()); if (Neu(EKeys::X) || Neu(EKeys::Delete) || Neu(EKeys::Gamepad_FaceButton_Left)) { W->Navi.Loeschen(); Hinweis.Reset(); }
	auto T = [](double V) { return FMath::Abs(V) > .15 ? V : 0; }; const double Ax = T(C->GetInputAnalogKeyState(EKeys::Gamepad_LeftX)), Ay = -T(C->GetInputAnalogKeyState(EKeys::Gamepad_LeftY)), Tz = C->GetInputAnalogKeyState(EKeys::Gamepad_RightTriggerAxis) - C->GetInputAnalogKeyState(EKeys::Gamepad_LeftTriggerAxis);
	if (Ax != 0 || Ay != 0) { if (Kreuz.X < 0) Kreuz = FVector2D(VonX(Klemm(W->Auto.X, -Halb(), Halb())), VonZ(W->Auto.Z)); Kreuz += FVector2D(Ax, Ay) * 520 * Dt; const FVector2D Q(Klemm(Kreuz.X, 40, B - 40), Klemm(Kreuz.Y, 40, H - 110)); Cx += (Kreuz.X - Q.X) / K(); Cz += (Kreuz.Y - Q.Y) / K(); Kreuz = Q; Begrenzen(); } if (FMath::Abs(Tz) > .1) Naeher(exp(Tz * 1.6 * Dt), Kreuz.X < 0 ? B / 2 : Kreuz.X, Kreuz.X < 0 ? Mitte() : Kreuz.Y);
	if (Neu(EKeys::Gamepad_FaceButton_Bottom) && Kreuz.X >= 0) Marke(Kreuz.X, Kreuz.Y); if (Neu(EKeys::Escape) || Neu(EKeys::K) || Neu(EKeys::Gamepad_FaceButton_Right) || Neu(EKeys::Gamepad_DPad_Up) || Neu(EKeys::Gamepad_Special_Right)) W->KarteZu();
}
int32 SKzGrosseKarte::OnPaint(const FPaintArgs& A, const FGeometry& G, const FSlateRect& R, FSlateWindowElementList& L, int32 Lage, const FWidgetStyle& St, bool bAn) const
{
	AKzWagen* W = Wagen.Get(); if (!W || !W->Leben) return Lage; Masse(G); FKzSchrift& Sf = W->Katalog.Schrift; const double S = K(), Ms = U * G.Scale; const FSlateBrush* Weiss = FCoreStyle::Get().GetBrush("WhiteBrush"); const FKzLeben& Le = W->Leben->Leben;
	auto Kasten = [&](double X, double Y, double Br, double Ho, const FSlateBrush* P, const FLinearColor& F) { FSlateDrawElement::MakeBox(L, ++Lage, G.ToPaintGeometry(FVector2f(Br * U, Ho * U), FSlateLayoutTransform(FVector2f(X * U, Y * U))), P, ESlateDrawEffect::None, F); };
	auto Tafel = [&](FKzTafel& T, const FString& Key, double Br, double Ho, double X, double Y, TFunctionRef<void(FKzMaler&)> F, double Wi = 0, FVector2D Um = FVector2D::ZeroVector) { T.Malen(FString::Printf(TEXT("%.3f|"), Ms) + Key, (int32)ceil(Br * Ms), (int32)ceil(Ho * Ms), [&](FKzMaler& M) { M.Setzen({ Ms, 0, 0, Ms, 0, 0 }); F(M); }); const FPaintGeometry Pg = G.ToPaintGeometry(FVector2f(T.M.W / G.Scale, T.M.H / G.Scale), FSlateLayoutTransform(FVector2f(X * U, Y * U))); if (Wi != 0) FSlateDrawElement::MakeRotatedBox(L, ++Lage, Pg, &T.Pinsel, ESlateDrawEffect::PreMultipliedAlpha, (float)Wi, FVector2f(Um * U), FSlateDrawElement::RelativeToElement, FLinearColor::White); else FSlateDrawElement::MakeBox(L, ++Lage, Pg, &T.Pinsel, ESlateDrawEffect::PreMultipliedAlpha, FLinearColor::White); };
	Kasten(0, 0, B, H, Weiss, FLinearColor(FColor::FromHex(TEXT("24729c")))); if (UTexture2D* T = W->Leben->Daten->KartenBild) { if (KartenB.GetResourceObject() != T) KartenB.SetResourceObject(T); Kasten(VonX(Le.KarteX0), VonZ(Le.KarteZ0), Le.KarteW * S, Le.KarteH * S, &KartenB, FLinearColor::White); }
	const double Br = Klemm(5 * sqrt(Zoom), 5, 9); auto Pu = [&](double X, double Z) { return FVector2D(VonX(X), VonZ(Z)) * U; }; auto Weg = [&](const TArray<FKzWegPunkt>& Q, const TCHAR* F0, const TCHAR* F1) { for (int32 k = 0; k < 2; k++) { Lage++; const FLinearColor F(FColor::FromHex(k ? F1 : F0)); Weglinie(Q, Pu, [&](const TArray<FVector2f>& P) { FSlateDrawElement::MakeLines(L, Lage, G.ToPaintGeometry(), P, ESlateDrawEffect::None, F, true, (float)(Br * U * (k ? 1 : 1.7))); }, 0); } };
	if (W->Navi.bZiel) Weg(W->Navi.Weg, TEXT("0c2f5c"), TEXT("2f9bff")); if (W->Auftrag.Laeuft()) Weg(W->Auftrag.Weg, TEXT("0f3d22"), TEXT("3fdc7c"));
	Namen.Reset(); const TArray<FKzOrt>& Orte = W->Netz.Orte; while (Schilder.Num() < Orte.Num()) Schilder.Add(MakeShared<FKzTafel>());
	for (int32 i = 0; i < Orte.Num(); i++) { const double Wb = Sf.Breite(2, Orte[i].Name) * 16 + 18, Hb = 28, X = VonX(Orte[i].U), Y = VonZ(Orte[i].V); if (Namen.ContainsByPredicate([&](const FName4& Q) { return FMath::Abs(Q.X - X) < (Q.Bh + Wb / 2) * .72 && FMath::Abs(Q.Y - Y) < (Q.Hh + Hb / 2) * .62; })) continue; Tafel(*Schilder[i], Orte[i].Name, Wb + 4, Hb + 4, X - Wb / 2 - 2, Y - Hb / 2 - 2, [&](FKzMaler& M) { Kt::Rahmen(M, 1, 1, Wb + 2, Hb + 2, 8, 2, TEXT("ffffff"), TEXT("d92f17")); M.Farbe(FColor::White); Kt::Text(M, Sf, Orte[i].Name, Wb / 2 + 2, Hb / 2 + 3, 16); }); Namen.Add({ X, Y, Wb / 2 + 3, Hb / 2 + 4, i }); }
	if (W->Navi.bZiel) Tafel(Nadel, TEXT("N"), 36, 48, VonX(W->Navi.Zx) - 18, VonZ(W->Navi.Zz) - 45, [](FKzMaler& M) { for (int32 k = 0; k < 2; k++) { const double R = k ? 14 : 17; M.Farbe(k ? Kt::Hx(TEXT("2f9bff")) : FColor::White); M.Beginn(); M.Kreis(18, 18, R); M.Fuellen(); M.Zug(k ? TArray<FVector2D>{ { 5, 24 }, { 31, 24 }, { 18, 45 } } : TArray<FVector2D>{ { 2, 25 }, { 34, 25 }, { 18, 48 } }); } M.Farbe(FColor::White); M.Beginn(); M.Kreis(18, 18, 5.5); M.Fuellen(); });
	const FKzAuto& C = W->Auto; Tafel(Pfeil, TEXT("P"), 36, 36, Klemm(VonX(C.X), 16, B - 16) - 18, Klemm(VonZ(C.Z), 16, H - 16) - 18, [&](FKzMaler& M) { M.Setzen({ Ms * 1.368, 0, 0, Ms * 1.368, 18 * Ms, 18 * Ms }); const TArray<FVector2D> P = { { 0, -9.5 }, { 6.84, 7.6 }, { 0, 3.99 }, { -6.84, 7.6 } }; M.Farbe(FColor::White); Kt::Strich(M, P, 4, true); M.Zug(P); M.Farbe(FColor::FromHex(TEXT("e0261c"))); M.Zug(P); }, UE_DOUBLE_PI - C.Yaw, FVector2D(18, 18));
	if (Kreuz.X >= 0) Tafel(KreuzT, TEXT("K"), 40, 40, Kreuz.X - 20, Kreuz.Y - 20, [](FKzMaler& M) { for (const double D : { 6., 3. }) { M.Farbe(D > 4 ? Kt::Hx(TEXT("1a1512")) : FColor::White); const double E = D / 2; M.Rund(4 - E, 20 - E, 11 + D, D, E); M.Rund(25 - E, 20 - E, 11 + D, D, E); M.Rund(20 - E, 4 - E, D, 11 + D, E); M.Rund(20 - E, 25 - E, D, 11 + D, E); } });
	// Leiste unten und Knöpfe rechts oben
	Knoepfe.Reset(); const FString In = Info(), Zk = W->Navi.bZiel && !bPause ? TEXT("Losfahren") : TEXT("Zurück"), Lk = TEXT("Markierung löschen"); const double Bi = Sf.Breite(2, In) * 20, Bz = Sf.Breite(0, Zk) * 18 + 40, Bl = W->Navi.bZiel ? Sf.Breite(2, Lk) * 17 + 28 : 0, Wb = 22 + Bi + 16 + (Bl > 0 ? Bl + 10 : 0) + Bz + 14, X0 = (B - Wb) / 2, Y0 = H - 16 - 70; if (Bl > 0) Knoepfe.Add({ X0 + 22 + Bi + 16, Y0 + 12, Bl, 46, 1 }); Knoepfe.Add({ X0 + Wb - 14 - Bz, Y0 + 12, Bz, 46, 0 }); Knoepfe.Add({ B - 16 - 52, 16, 52, 52, 2 }); Knoepfe.Add({ B - 16 - 52, 76, 52, 52, 3 });
	int32 Ue = -1; for (const FKnopf& Q : Knoepfe) if (Maus.X >= Q.X && Maus.X < Q.X + Q.B && Maus.Y >= Q.Y && Maus.Y < Q.Y + Q.H) Ue = Q.Nr;
	Tafel(Leiste, In + Zk + FString::Printf(TEXT("%d%d"), Bl > 0, Ue < 2 ? Ue : -1), Wb + 4, 74, X0 - 2, Y0 - 2, [&](FKzMaler& M) { Kt::Rahmen(M, 2, 2, Wb, 70, 16, 3, TEXT("1a1512"), TEXT("ffffff")); M.Farbe(Kt::Hx(TEXT("1a1512"))); Kt::Text(M, Sf, In, 24, 38, 20, 2, -1); if (Bl > 0) { const double X = 24 + Bi + 16; Kt::Rahmen(M, X, 14, Bl, 46, 10, 2, TEXT("1a1512"), Ue == 1 ? TEXT("eeeeee") : TEXT("ffffff")); M.Farbe(Kt::Hx(TEXT("1a1512"))); Kt::Text(M, Sf, Lk, X + Bl / 2, 38, 17); } Kt::Schild(M, Wb + 2 - 14 - Bz, 14, Bz, 46, 10, Ue == 0 ? TEXT("ee3f24") : TEXT("d92f17")); M.Farbe(FColor::White); Kt::Text(M, Sf, Zk, Wb + 2 - 14 - Bz / 2, 38, 18, 0); });
	Tafel(ZoomT, FString::FromInt(Ue), 52, 112, B - 68, 16, [&](FKzMaler& M) { for (int32 i = 0; i < 2; i++) { const double Y = i * 60; Kt::Rahmen(M, 0, Y, 52, 52, 11, 2, TEXT("1a1512"), Ue == 2 + i ? TEXT("eeeeee") : TEXT("ffffff")); M.Farbe(Kt::Hx(TEXT("1a1512"))); M.Kasten(16, Y + 24, 20, 4); if (!i) M.Kasten(24, Y + 16, 4, 20); } }); return Lage;
}

/* ---------- Maus ---------- */
FVector2D SKzGrosseKarte::Punkt(const FGeometry& G, const FPointerEvent& E) const { return FVector2D(G.AbsoluteToLocal(E.GetScreenSpacePosition())) / U; }
FReply SKzGrosseKarte::OnMouseButtonDown(const FGeometry& G, const FPointerEvent& E)
{
	FReply R = FReply::Handled(); if (GEngine && GEngine->GameViewport) if (TSharedPtr<SViewport> V = GEngine->GameViewport->GetGameViewportWidget()) R.SetUserFocus(V.ToSharedRef(), EFocusCause::SetDirectly); AKzWagen* W = Wagen.Get(); if (!W || !bOffen) return R; Maus = Punkt(G, E); Kreuz = FVector2D(-1, -1); if (E.GetEffectingButton() == EKeys::RightMouseButton) { W->Navi.Loeschen(); Hinweis.Reset(); return R; } if (E.GetEffectingButton() != EKeys::LeftMouseButton) return R;
	for (const FKnopf& Q : Knoepfe) if (Maus.X >= Q.X && Maus.X < Q.X + Q.B && Maus.Y >= Q.Y && Maus.Y < Q.Y + Q.H) { if (W->Ton) W->Ton->Spielen(TEXT("click")); if (Q.Nr == 0) W->KarteZu(); else if (Q.Nr == 1) { W->Navi.Loeschen(); Hinweis.Reset(); } else Naeher(Q.Nr == 2 ? 1.5 : 1 / 1.5, B / 2, Mitte()); return R; }
	if (Maus.Y > H - 88 && FMath::Abs(Maus.X - B / 2) < 200) return R; bZug = true; bWeit = false; Zug = Von = Maus; return R.CaptureMouse(SharedThis(this));
}
FReply SKzGrosseKarte::OnMouseMove(const FGeometry& G, const FPointerEvent& E) { Maus = Punkt(G, E); if (!bZug) return FReply::Handled(); if (!bWeit) { if ((Maus - Von).Size() < 7) return FReply::Handled(); bWeit = true; Zug = Maus; return FReply::Handled(); } Cx -= (Maus.X - Zug.X) / K(); Cz -= (Maus.Y - Zug.Y) / K(); Zug = Maus; Begrenzen(); return FReply::Handled(); }
FReply SKzGrosseKarte::OnMouseButtonUp(const FGeometry& G, const FPointerEvent& E) { if (!bZug || E.GetEffectingButton() != EKeys::LeftMouseButton) return FReply::Handled(); bZug = false; if (!bWeit && Wagen.IsValid()) { const FVector2D P = Punkt(G, E); Marke(P.X, P.Y); } return FReply::Handled().ReleaseMouseCapture(); }
FReply SKzGrosseKarte::OnMouseWheel(const FGeometry& G, const FPointerEvent& E) { const FVector2D P = Punkt(G, E); Naeher(exp(E.GetWheelDelta() * 100 * .0018), P.X, P.Y); return FReply::Handled(); }
FVector2D SKzGrosseKarte::KnopfOrt(const FString& N) const { const int32 Nr = N == TEXT("Zu") ? 0 : N == TEXT("Weg") ? 1 : N == TEXT("+") ? 2 : 3; for (const FKnopf& Q : Knoepfe) if (Q.Nr == Nr) return FVector2D(Q.X + Q.B / 2, Q.Y + Q.H / 2) * U; return FVector2D(-1, -1); }
void SKzGrosseKarte::Testmaus(const FVector2D& P) { const FVector2D Q(GetTickSpaceGeometry().LocalToAbsolute(P)); FSlateApplication& A = FSlateApplication::Get(); const TSet<FKey> Le, An = { EKeys::LeftMouseButton }; A.ProcessMouseMoveEvent(FPointerEvent(0, 0, Q, Q, Le, EKeys::Invalid, 0, FModifierKeysState())); A.ProcessMouseButtonDownEvent(nullptr, FPointerEvent(0, 0, Q, Q, An, EKeys::LeftMouseButton, 0, FModifierKeysState())); A.ProcessMouseButtonUpEvent(FPointerEvent(0, 0, Q, Q, Le, EKeys::LeftMouseButton, 0, FModifierKeysState())); }
