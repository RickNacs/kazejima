#include "KzMenue.h"
#include "KzSpiel.h"
#include "KzStart.h"
#include "KzTon.h"
#include "KzGrosseKarte.h"
#include "KzLebenAktor.h"
#include "KzLebenDaten.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "Framework/Application/SlateApplication.h"
#include "Kismet/KismetSystemLibrary.h"
#include "GameFramework/PlayerController.h"
#include "Rendering/DrawElements.h"
#include "Styling/CoreStyle.h"
using namespace Kz;
static const TCHAR* ROT = TEXT("d92f17"), * BLAU = TEXT("1d2f5e"), * SCHWARZ = TEXT("1a1512"), * PAPIER = TEXT("fbf4e4"), * FELD = TEXT("e9dfc9"), * HELL = TEXT("ffffff"), * GOLD = TEXT("ffcf5c");
typedef FKzTafel K;
void SKzMenue::Construct(const FArguments&, AKzWagen* W) { Wagen = W; SetCanTick(true); SetVisibility(EVisibility::Collapsed); ForceVolatile(true); }
void SKzMenue::Auf(EArt A) { Ist = A; Breit = A == Ergebnis ? 600 : A == Pause ? KX + KG + RD : 560; Zieh.Reset(); Reiter = 0; Warte = -1; TastenText.Reset(); if (A == Pause && Wagen.IsValid()) Wagen->NaviHinweis.Reset(); Maus = FVector2D(-1, -1); bNeu = true; Lauf++; SetVisibility(A == Keins ? EVisibility::Collapsed : EVisibility::Visible); }

/* ---------- Bausteine ---------- */
bool SKzMenue::Knopf(double X, double Y, double B, double H, const FString& N, TFunction<void()> Tun) { Knoepfe.Add({ X, Y, B, H, N, MoveTemp(Tun) }); return Maus.X >= X && Maus.X < X + B && Maus.Y >= Y && Maus.Y < Y + H; }
void SKzMenue::Gross(FKzMaler& M, double X, double Y, double B, double H, const FString& N, int32 So, TFunction<void()> Tun) // 0 = rot, 1 = blau, 2 = weiß
{
	FKzSchrift& S = Wagen->Katalog.Schrift; const bool b = Knopf(X, Y, B, H, N, MoveTemp(Tun)); if (So == 0) K::Schild(M, X, Y, B, H, 11, b ? TEXT("ee3f24") : ROT); else if (So == 1) { M.Farbe(K::Hx(b ? TEXT("2b4488") : BLAU)); M.Rund(X, Y, B, H, 11); } else K::Rahmen(M, X, Y, B, H, 11, 2, SCHWARZ, b ? TEXT("eeeeee") : HELL); M.Farbe(K::Hx(So == 2 ? SCHWARZ : HELL)); K::Text(M, S, N, X + B / 2, Y + H / 2 + 1, So ? 20 : H > 52 ? 22 : 18, So ? 2 : 0);
}
void SKzMenue::Wahl(FKzMaler& M, double X, double Y, double B, const TArray<FString>& N, int32 Nr, const FString& Vor, TFunction<void(int32)> Tun)
{
	FKzSchrift& S = Wagen->Katalog.Schrift; M.Farbe(K::Hx(FELD)); M.Rund(X, Y, B, 50, 10); double Su = 0; for (const FString& T : N) Su += S.Breite(2, T) * 17 + 24; double Kx = X + 3; for (int32 i = 0; i < N.Num(); i++) { const double Br = (S.Breite(2, N[i]) * 17 + 24) * (B - 6) / Su; const bool b = i == Nr, m = Knopf(Kx, Y + 3, Br, 44, Vor + N[i], [Tun, i] { Tun(i); }); if (b || m) { M.Farbe(K::Hx(b ? SCHWARZ : TEXT("f5f0e6"))); M.Rund(Kx, Y + 3, Br, 44, 8); } M.Farbe(K::Hx(b ? HELL : SCHWARZ)); K::Text(M, S, N[i], Kx + Br / 2, Y + 26, 17); Kx += Br; }
}
void SKzMenue::Zeile(FKzMaler& M, const FString& T, double Y) { M.Farbe(K::Hx(SCHWARZ)); K::Text(M, Wagen->Katalog.Schrift, T, RD, Y, 19, 2, -1); }
void SKzMenue::Zahlwahl(FKzMaler& M, double Y, const FString& Na, const FString& Wert, TFunction<void(int32)> Tun)
{
	FKzSchrift& S = Wagen->Katalog.Schrift; Zeile(M, Na, Y + 24); const double X = Breit - RD - 190; for (int32 i = 0; i < 2; i++) { const double Kx = X + i * 142; const bool b = Knopf(Kx, Y, 48, 46, Na + (i ? TEXT(" +") : TEXT(" -")), [Tun, i] { Tun(i ? 1 : -1); }); M.Farbe(K::Hx(b ? TEXT("2b4488") : BLAU)); M.Rund(Kx, Y, 48, 46, 9); M.Farbe(K::Hx(HELL)); M.Kasten(Kx + 16, Y + 21.5, 16, 3); if (i) M.Kasten(Kx + 22.5, Y + 15, 3, 16); } M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, Wert, X + 95, Y + 24, Wert.Len() > 2 ? 21 : 28);
}
void SKzMenue::Kopf(FKzMaler& M, const FString& T, const TCHAR* Ja, double X, double& Y, double Gr, double Jg) { FKzSchrift& S = Wagen->Katalog.Schrift; M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, T, X, Y + 22, Gr, 0, -1); M.Farbe(K::Hx(ROT)); K::Text(M, S, Ja, Breit - RD, Y + 22, Jg > 0 ? Jg : Gr > 32 ? 34 : 21, 0, 1); }
void SKzMenue::Umriss(FKzMaler& M, const FKzStrecke& T, double X, double Y, const FColor& F)
{
	double X0 = 1e9, X1 = -1e9, Z0 = 1e9, Z1 = -1e9; for (int32 i = 0; i < T.N; i++) { X0 = FMath::Min<double>(X0, T.X[i]); X1 = FMath::Max<double>(X1, T.X[i]); Z0 = FMath::Min<double>(Z0, T.Z[i]); Z1 = FMath::Max<double>(Z1, T.Z[i]); } const double G = FMath::Min(82 / (X1 - X0), 52 / (Z1 - Z0)); TArray<FVector2D> P; const int32 Je = FMath::Max(1, T.N / 90); for (int32 i = 0; i < T.N; i += Je) P.Add({ X + 46 + (T.X[i] - (X0 + X1) / 2) * G, Y + 31 + (T.Z[i] - (Z0 + Z1) / 2) * G }); M.Farbe(F); K::Strich(M, P, 3.8, true);
}
/* Text auf mehrere Zeilen verteilen */
static TArray<FString> Umbruch(FKzSchrift& S, const FString& T, double Gr, double B) { TArray<FString> W, L; T.ParseIntoArray(W, TEXT(" ")); for (const FString& Q : W) { if (L.Num() && S.Breite(2, L.Last() + TEXT(" ") + Q) * Gr <= B) L.Last() += TEXT(" ") + Q; else L.Add(Q); } return L; }

/* ---------- Seiten ---------- */
void SKzMenue::MalStrecken(FKzMaler& M, double& Y)
{
	AKzWagen* W = Wagen.Get(); FKzStand& St = W->Stand; FKzSchrift& S = W->Katalog.Schrift; const double B = Breit - 2 * RD; const FKzStrecke& T = W->Strecken.Liste[W->Strecken.Nr(St.Strecke)]; { const bool b = Knopf(RD, Y, 88, 44, TEXT("Zurück"), [W] { W->StreckenZurueck(); }); K::Rahmen(M, RD, Y, 88, 44, 9, 2, SCHWARZ, b ? TEXT("eeeeee") : HELL); M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, TEXT("Zurück"), RD + 44, Y + 23, 17); } Kopf(M, TEXT("Rennen"), TEXT("レース"), RD + 102, Y, 30); Y += 60;
	for (const FKzStrecke& Q : W->Strecken.Liste)
	{
		const bool b = Q.Id == St.Strecke, m = Knopf(RD, Y, B, 80, Q.Name, [W, Id = Q.Id] { W->StreckeWaehlen(Id); }); M.Farbe(K::Hx(b ? BLAU : m ? TEXT("e8d9ba") : TEXT("f1e7d2"))); M.Rund(RD, Y, B, 80, 12); const FColor F = K::Hx(b ? HELL : SCHWARZ); Umriss(M, Q, RD + 14, Y + 9, F); M.Farbe(F); K::Text(M, S, Q.Name, RD + 122, Y + 21, 23, 2, -1); const TArray<FString> L = Umbruch(S, Q.Text, 15.5, 246); for (int32 i = 0; i < L.Num() && i < 2; i++) K::Text(M, S, L[i], RD + 122, Y + 43 + i * 18, 15.5, 2, -1);
		K::Text(M, S, FString::Printf(TEXT("%.1f km"), Q.Len / 1000).Replace(TEXT("."), TEXT(",")), RD + B - 14, Y + 30, 19, 2, 1); const double R = Q.bDrift ? St.DriftI : St.Runde.FindRef(Q.Id); K::Text(M, S, Q.bDrift ? R > 0 ? TEXT("Rekord ") + FKzRennen::Zahl(R) : FString(TEXT("noch kein Rekord")) : R > 0 ? TEXT("Beste Runde ") + FKzRennen::Zeittext(R) : FString(TEXT("noch keine Zeit")), RD + B - 14, Y + 52, 15.5, 2, 1); Y += 89;
	}
	Y += 7; if (!T.bDrift)
	{
		Zeile(M, TEXT("Gegner"), Y + 26); Wahl(M, Breit - RD - 300, Y, 300, { FKzRennen::STUFEN[0], FKzRennen::STUFEN[1], FKzRennen::STUFEN[2] }, St.Stufe, TEXT(""), [this, W](int32 i) { W->Stand.Stufe = i; W->Stand.Sichern(); bNeu = true; }); Y += 62;
		Zahlwahl(M, Y, TEXT("Runden"), FString::FromInt(St.Runden.FindRef(T.Id)), [this, W, Id = T.Id](int32 d) { int32& n = W->Stand.Runden.FindOrAdd(Id); n = FMath::Clamp(n + d, 1, 9); W->Stand.Sichern(); bNeu = true; }); Y += 58;
	}
	Zeile(M, TEXT("Geister-Auto"), Y + 14); { double Zeit = 0, Pkt = 0; FString Au; FString Tx = TEXT("kommt nach deiner ersten Fahrt"); if (FKzGeist::Kopf(W->GeistOrdner(), T, W->RundenZahl(T), Zeit, Pkt, Au)) { Tx = T.bDrift ? FKzRennen::Zahl(Pkt) + TEXT(" Punkte") : FKzRennen::Zeittext(Zeit); const int32 n = W->Katalog.Nr(Au); if (n >= 0) Tx += TEXT(" im ") + W->Katalog.Autos[n].Name; } K::Text(M, S, Tx, RD, Y + 36, 15.5, 2, -1); }
	Wahl(M, Breit - RD - 130, Y, 130, { TEXT("An"), TEXT("Aus") }, St.bGeist ? 0 : 1, TEXT("Geist "), [this, W](int32 i) { W->Stand.bGeist = i == 0; W->Stand.Sichern(); bNeu = true; }); Y += 66; Gross(M, RD, Y, B, 58, TEXT("An den Start"), 0, [W] { W->RennenAuf(); }); Y += 58;
}
void SKzMenue::MalErgebnis(FKzMaler& M, double& Y)
{
	AKzWagen* W = Wagen.Get(); if (!W->Rennen) return; FKzRennen& R = *W->Rennen; const FKzStrecke& T = *R.T; FKzSchrift& S = W->Katalog.Schrift; const double B = Breit - 2 * RD; auto Dazu = [](FString A, const FString& Q) { if (Q.IsEmpty()) return A; if (!A.EndsWith(TEXT("!")) && !A.EndsWith(TEXT("."))) A += TEXT("."); return A + TEXT(" ") + Q; }; const FString Gt = R.GeistNeu == TEXT("erster") ? TEXT("Diese Fahrt fährt beim nächsten Mal als Geister-Auto mit.") : R.GeistNeu.IsEmpty() ? TEXT("") : TEXT("Das ist dein neues Geister-Auto.");
	FString Titel, Unter; const TCHAR* Ja = TEXT("結果"); TArray<TArray<FString>> L; TArray<int32> Ich; TArray<FString> Ko; double Sp[4] = { RD + 10, RD + 78, RD + B - 128, RD + B - 10 };
	if (T.bDrift)
	{
		const double P = floor(R.Summe() + .5); const auto& Me = W->Strecken.Medaillen; const int32 m = W->Strecken.Medaille(P); Ko = { TEXT(""), TEXT("Abschnitt"), TEXT("Punkte"), TEXT("Medaille") }; for (int32 i = 0; i < 4; i++) L.Add({ FString::FromInt(i + 1), W->Strecken.Teile[i], FKzRennen::Zahl(R.Punkte[i]), TEXT("") }); L.Add({ TEXT(""), TEXT("Zusammen"), FKzRennen::Zahl(P), m < 0 ? TEXT("–") : Me[m].Name }); Ich.Add(4);
		Titel = m < 0 ? TEXT("Geschafft") : Me[m].Name; if (m == 2) Ja = TEXT("優勝"); Unter = T.Name + TEXT(", Zeit ") + FKzRennen::Zeittext(R.Over); if (R.bRekord) Unter = Dazu(Unter, TEXT("Neuer Rekord!")); if (m + 1 < Me.Num()) Unter = Dazu(Unter, FString::Printf(TEXT("%s gibt es ab %s Punkten"), *Me[m + 1].Name, *FKzRennen::Zahl(Me[m + 1].Ab)));
	}
	else // wer noch fährt, bekommt eine hochgerechnete Zeit
	{
		if (Ergeb.Num() == 0 || ErgebNr != Lauf) { ErgebNr = Lauf; Ergeb.Reset(); for (auto& E : R.Liste) Ergeb.Add({ E.Get(), E->Fin != 0 ? E->Fin : R.Zeit + FMath::Max(1., (R.Runden * T.N - E->Pr) * T.Ds / FMath::Max(18., E->Pr * T.Ds / R.Zeit)), E->Best }); Ergeb.StableSort([](const FErg& a, const FErg& b) { return a.Zeit < b.Zeit; }); }
		Ko = { TEXT("Platz"), TEXT("Name"), TEXT("Zeit"), TEXT("Beste Runde") }; int32 r = 0; for (int32 i = 0; i < Ergeb.Num(); i++) { const FErg& E = Ergeb[i]; if (E.E == &R.Ich()) { r = i + 1; Ich.Add(i); } L.Add({ FString::FromInt(i + 1), E.E->Name, FKzRennen::Zeittext(E.Zeit), FKzRennen::Zeittext(E.Best > 0 ? E.Best : E.Zeit / R.Runden) }); }
		Titel = r == 1 ? FString(TEXT("Gewonnen!")) : FString::Printf(TEXT("%d. Platz"), r); if (r == 1) Ja = TEXT("優勝"); Unter = FString::Printf(TEXT("%s, %d %s, %s"), *T.Name, R.Runden, R.Runden > 1 ? TEXT("Runden") : TEXT("Runde"), FKzRennen::STUFEN[R.Stufe]); if (R.bRekord) Unter = Dazu(Unter, TEXT("Neue Bestzeit!")); else if (R.bRunde) Unter = Dazu(Unter, TEXT("Neue beste Runde!"));
	}
	Kopf(M, Titel, Ja, RD, Y, 38); Y += 60; M.Farbe(K::Hx(SCHWARZ)); for (const FString& Q : Umbruch(S, Dazu(Unter, Gt), 19, B)) { K::Text(M, S, Q, RD, Y + 8, 19, 2, -1); Y += 24; } Y += 14; for (int32 i = 0; i < 4; i++) K::Text(M, S, Ko[i], Sp[i], Y + 8, 15.5, 2, i < 2 ? -1 : 1); Y += 24;
	for (int32 z = 0; z < L.Num(); z++) { M.Farbe(K::Hx(FELD)); M.Kasten(RD, Y, B, 2); if (Ich.Contains(z)) { M.Farbe(K::Hx(GOLD)); M.Kasten(RD, Y + 2, B, 36); } M.Farbe(K::Hx(SCHWARZ)); for (int32 i = 0; i < 4; i++) if (!L[z][i].IsEmpty()) K::Text(M, S, L[z][i], Sp[i], Y + 21, 19, 2, i < 2 ? -1 : 1); Y += 38; }
	Y += 18; const double Hb = (B - 10) / 2; Gross(M, RD, Y, Hb, 50, TEXT("Nochmal"), 0, [W] { W->RennenAuf(); }); Gross(M, RD + Hb + 10, Y, Hb, 50, TEXT("Strecke wählen"), 1, [W] { W->StreckenwahlAuf(); }); Y += 60; Gross(M, RD, Y, Hb, 50, TEXT("Freie Fahrt"), 2, [W] { W->FreieFahrt(); }); Gross(M, RD + Hb + 10, Y, Hb, 50, TEXT("Hauptmenü"), 2, [W] { W->MenueAuf(); }); Y += 50;
}
/* Pause: links die Knöpfe, in der Mitte die Einstellungen, rechts die Karte, unten deine Werte */
void SKzMenue::MalPause(FKzMaler& M, double& Y)
{
	AKzWagen* W = Wagen.Get(); const bool bR = W->Rennen.IsValid(); FKzSchrift& S = W->Katalog.Schrift;
	const FString Ti = bR ? FString(W->Rennen->T->Name) : W->PauseTitel.IsEmpty() ? FString(TEXT("Pause")) : W->PauseTitel; Kopf(M, Ti, TEXT("一時停止"), RD, Y, FMath::Min(34., LB / FMath::Max(.1, (double)W->Katalog.Schrift.Breite(0, Ti))), 34); /* lange Titel enden vor den Reitern */
	Wahl(M, MX, 20, MB, { TEXT("Allgemein"), TEXT("Steuerung") }, Reiter, TEXT("Reiter "), [this](int32 i) { Reiter = i; Warte = -1; TastenText.Reset(); bNeu = true; });
	const double Unten = FMath::Max(MalLinks(M, KY), Reiter ? MalTasten(M, KY) : FMath::Max(MalMitte(M, KY), MalKarte(M))); Y = Unten; if (bR) return;
	const FKzStand& Q = W->Stand; double Schnell = 0; for (const auto& P : Q.Radar) Schnell = FMath::Max(Schnell, P.Value); const FString Leer = TEXT("–");
	const TArray<TPair<FString, FString>> L = { { TEXT("Sterne"), FString::Printf(TEXT("%d / %d"), Q.Sterne.Num(), W->SterneAlle()) }, { TEXT("Versteckte Autos"), FString::Printf(TEXT("%d / 4"), Q.Fund.Num()) }, { TEXT("Aufträge"), Q.Auftraege ? FString::Printf(TEXT("%d (%d ♥)"), Q.Auftraege, Q.Herzen) : Leer }, { TEXT("Bester Drift"), Q.Drift > 0 ? FKzRennen::Zahl(Q.Drift) : Leer }, { TEXT("Bester Burnout"), Q.Burnout > 0 ? FKzRennen::Zahl(Q.Burnout) : Leer }, { TEXT("Weitester Sprung"), Q.Sprung > 0 ? FString::Printf(TEXT("%d m"), FMath::RoundToInt32(Q.Sprung)) : Leer }, { TEXT("Blitzerfoto"), Schnell > 0 ? FString::Printf(TEXT("%d km/h"), FMath::FloorToInt32(Schnell + .5)) : Leer } };
	Y += 22; const double B = Breit - 2 * RD, Fb = B / L.Num(); M.Farbe(K::Hx(TEXT("f1e7d2"))); M.Rund(RD, Y, B, 78, 12);
	for (int32 i = 0; i < L.Num(); i++) { const double X = RD + Fb * (i + .5); if (i) { M.Farbe(K::Hx(TEXT("dccfb2"))); M.Kasten(RD + Fb * i - 1, Y + 16, 2, 46); } M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, L[i].Value, X, Y + 29, 24); M.Farbe(K::Hx(TEXT("6f6350"))); K::Text(M, S, L[i].Key, X, Y + 57, 15); } Y += 78;
}
/* Ein Knopf der linken Spalte: Name links, die Taste dazu klein rechts */
void SKzMenue::Eintrag(FKzMaler& M, double Y, double H, const FString& N, const TCHAR* Taste, int32 So, TFunction<void()> Tun)
{
	FKzSchrift& S = Wagen->Katalog.Schrift; const bool b = Knopf(RD, Y, LB, H, N, MoveTemp(Tun));
	if (So == 0) K::Schild(M, RD, Y, LB, H, 12, b ? TEXT("ee3f24") : ROT); else if (So == 1) { M.Farbe(K::Hx(b ? TEXT("2b4488") : BLAU)); M.Rund(RD, Y, LB, H, 12); } else if (b) { M.Farbe(K::Hx(TEXT("eadfc6"))); M.Rund(RD, Y, LB, H, 12); }
	M.Farbe(K::Hx(So == 2 ? SCHWARZ : HELL)); if (So == 0) K::Text(M, S, N, RD + LB / 2, Y + H / 2 + 1, 23, 0); else K::Text(M, S, N, RD + 20, Y + H / 2 + 1, So == 1 ? 21 : 19, 2, -1);
	if (Taste) { M.Farbe(K::Hx(TEXT("3d539a"))); M.Rund(RD + LB - 46, Y + H / 2 - 15, 30, 30, 7); M.Farbe(K::Hx(HELL)); K::Text(M, S, Taste, RD + LB - 31, Y + H / 2 + 1, 17); }
}
double SKzMenue::MalLinks(FKzMaler& M, double Y)
{
	AKzWagen* W = Wagen.Get(); const bool bR = W->Rennen.IsValid(); auto E = [&](const TCHAR* N, const FString& Ta, int32 So, TFunction<void()> Tun) { const double H = So == 0 ? 64 : So == 1 ? 54 : 42; Eintrag(M, Y, H, N, Ta.Len() == 1 ? *Ta : nullptr, So, MoveTemp(Tun)); Y += H + (So == 2 ? 2 : 10); };
	E(TEXT("Weiterfahren"), FString(), 0, [W] { W->PauseSetzen(false); });
	if (bR) { E(TEXT("Rennen neu starten"), FString(), 1, [W] { W->RennenAuf(); }); E(TEXT("Strecke wählen"), FString(), 1, [W] { W->StreckenwahlAuf(); }); } else { E(TEXT("Rennen fahren"), FString(), 1, [W] { W->StreckenwahlAuf(); }); E(TEXT("Werkstatt"), W->Stand.Tasten.Name(EKeys::G), 1, [W] { W->WerkstattAuf(); }); }
	E(TEXT("Fotomodus"), W->Stand.Tasten.Name(EKeys::B), 1, [W] { W->FotoAuf(); }); E(TEXT("Auto zurücksetzen"), FString(), 1, [W] { W->PauseSetzen(false); W->Zuruecksetzen(); });
	if (!bR && W->Auftrag.Laeuft()) E(TEXT("Auftrag abbrechen"), W->Stand.Tasten.Name(EKeys::X), 1, [W] { W->PauseSetzen(false); W->Auftrag.Abbruch(); });
	Y += 6; M.Farbe(K::Hx(TEXT("dccfb2"))); M.Kasten(RD, Y, LB, 2); Y += 12; if (bR) E(TEXT("Freie Fahrt"), FString(), 2, [W] { W->FreieFahrt(); });
	E(TEXT("Hauptmenü"), FString(), 2, [W] { W->MenueAuf(); }); E(TEXT("Fehler & Kritik"), FString(), 2, [W] { if (W->Dialog) W->Dialog->Auf(SKzDialog::Kritik); }); E(TEXT("Spiel beenden"), FString(), 2, [W] { UKismetSystemLibrary::QuitGame(W, Cast<APlayerController>(W->GetController()), EQuitPreference::Quit, false); }); return Y - 2;
}
/* Regler: anklicken oder ziehen, in Schritten von 5 */
void SKzMenue::Regler(FKzMaler& M, double X, double Y, double B, const FString& N, int32 Wert, TFunction<void(int32)> Tun)
{
	FKzSchrift& S = Wagen->Katalog.Schrift; M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, N, X, Y + 11, 18, 2, -1); K::Text(M, S, Wert ? FString::Printf(TEXT("%d %%"), Wert) : FString(TEXT("Aus")), X + B, Y + 11, 18, 2, 1);
	const double X0 = X + 13, L = B - 26, My = Y + 41, Kx = X0 + L * Wert / 100; const bool b = Knopf(X, Y + 22, B, 38, N, [this, X0, L, Tun] { const int32 n = FMath::Clamp(FMath::RoundToInt32((Maus.X - X0) / L * 20) * 5, 0, 100); Tun(n); }) || Zieh == N;
	M.Farbe(K::Hx(TEXT("dccfb2"))); M.Rund(X, My - 6, B, 12, 6); if (Wert) { M.Farbe(K::Hx(ROT)); M.Rund(X, My - 6, Kx - X, 12, 6); } M.Farbe(K::Hx(SCHWARZ)); M.Rund(Kx - 13, My - 13, 26, 26, 13); M.Farbe(K::Hx(b ? GOLD : HELL)); M.Rund(Kx - 9, My - 9, 18, 18, 9);
}
double SKzMenue::MalMitte(FKzMaler& M, double Y)
{
	AKzWagen* W = Wagen.Get(); FKzSchrift& S = W->Katalog.Schrift; const double X = MX; auto Reihe = [&](const TCHAR* Na, const TArray<FString>& N, int32 Nr, const TCHAR* Vor, TFunction<void(int32)> Tun) { M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, Na, X, Y + 9, 18, 2, -1); Wahl(M, X, Y + 23, MB, N, Nr, Vor, MoveTemp(Tun)); Y += 84; };
	if (!W->Rennen) Reihe(TEXT("Karte"), { TEXT("Insel"), TEXT("Costa Brisa") }, W->Stand.bMiami ? 1 : 0, TEXT("Karte "), [W](int32 i) { if ((i == 1) != W->Stand.bMiami) W->KarteWechseln(false); });
	Reihe(TEXT("Tageszeit"), { TEXT("Tag"), TEXT("Abend"), TEXT("Nacht"), TEXT("Wechsel") }, W->Stand.Zeit, TEXT("Zeit "), [W](int32 i) { W->ZeitWaehlen(i); });
	Reihe(TEXT("Wetter"), { FKzWetter::NAMEN[0], FKzWetter::NAMEN[1], FKzWetter::NAMEN[2] }, W->Stand.Wetter, TEXT("Wetter "), [W](int32 i) { W->WetterWaehlen(i); });
	Reihe(TEXT("Grafik"), { TEXT("Auto"), TEXT("Niedrig"), TEXT("Mittel"), TEXT("Hoch") }, (W->GrafikNr() + 1) % 4, TEXT("Grafik "), [W](int32 i) { W->GrafikWaehlen((i + 3) % 4); });
	if (W->Rennen) { auto Schalter = [&](const TCHAR* Na, const TCHAR* Vor, bool FKzStand::* F) { M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, Na, X, Y + 26, 18, 2, -1); Wahl(M, X + MB - 130, Y, 130, { TEXT("An"), TEXT("Aus") }, W->Stand.*F ? 0 : 1, Vor, [this, W, F](int32 i) { W->Stand.*F = i == 0; W->Stand.Sichern(); bNeu = true; }); Y += 58; }; Schalter(TEXT("Geister-Auto"), TEXT("Geist "), &FKzStand::bGeist); Schalter(TEXT("Fahrhilfe im Rennen"), TEXT("Hilfe "), &FKzStand::bHilfe); }
	if (UKzTon* T = W->Ton) { Regler(M, X, Y, MB, TEXT("Geräusche"), T->LautG, [W](int32 n) { W->Lauter(n - W->Ton->LautG, 0); }); Y += 66; Regler(M, X, Y, MB, TEXT("Musik"), T->LautM, [W](int32 n) { W->Lauter(0, n - W->Ton->LautM); }); Y += 60; } return Y;
}
/* Reiter Steuerung: links steht, was die Taste macht, rechts die Taste zum Anklicken */
double SKzMenue::MalTasten(FKzMaler& M, double Y)
{
	AKzWagen* W = Wagen.Get(); FKzSchrift& S = W->Katalog.Schrift; const FKzTasten& T = W->Stand.Tasten; const double Sb = 405, Zh = 44;
	for (int32 i = 0; i < FKzTasten::ZAHL; i++)
	{
		const double X = MX + (i / 10) * (Sb + 28), Zy = Y + (i % 10) * Zh; const bool bW = i == Warte; const FString Ta = bW ? FString(TEXT("Taste drücken …")) : FKzTasten::Anzeige(T.Ist[i]); M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, FKzTasten::Aktion(i).Name, X, Zy + 19, 18, 2, -1);
		const bool b = Knopf(X + Sb - 160, Zy, 160, 36, FString(TEXT("Taste ")) + FKzTasten::Aktion(i).Id, [this, i] { Warte = Warte == i ? -1 : i; TastenText.Reset(); bNeu = true; }); K::Rahmen(M, X + Sb - 160, Zy, 160, 36, 9, 2, SCHWARZ, bW ? GOLD : b ? TEXT("f1e7d2") : HELL); M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, Ta, X + Sb - 80, Zy + 19, FMath::Min(18., 18 * 144 / FMath::Max(1., S.Breite(2, Ta) * 18)));
	}
	{ const double X = MX + Sb + 28, Zy = Y + 9 * Zh; const bool b = Knopf(X + Sb - 160, Zy, 160, 36, TEXT("Tasten zurück"), [this, W] { W->Stand.Tasten.Standard(); W->Stand.Sichern(); Warte = -1; TastenText = TEXT("Alle Tasten sind wieder wie am Anfang."); bNeu = true; }); M.Farbe(K::Hx(b ? TEXT("2b4488") : BLAU)); M.Rund(X + Sb - 160, Zy, 160, 36, 9); M.Farbe(K::Hx(HELL)); K::Text(M, S, TEXT("Zurücksetzen"), X + Sb - 80, Zy + 19, 18); M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, TEXT("Alle Tasten"), X, Zy + 19, 18, 2, -1); }
	Y += 10 * Zh + 6; M.Farbe(K::Hx(TEXT("6f6350"))); K::Text(M, S, Warte >= 0 ? TEXT("Drücke jetzt die neue Taste. Mit Esc bleibt es, wie es war.") : !TastenText.IsEmpty() ? *TastenText : TEXT("Klick auf eine Taste, um sie zu ändern. Die Pfeiltasten gehen zum Fahren immer auch."), MX, Y + 12, 17, 2, -1); return Y + 26;
}
/* Rechts die Karte zum Anklicken. Kartenbild und Wege kommen in OnPaint darüber */
double SKzMenue::MalKarte(FKzMaler& M)
{
	AKzWagen* W = Wagen.Get(); FKzSchrift& S = W->Katalog.Schrift; const double X = KX, Y = KY; M.Farbe(K::Hx(SCHWARZ)); M.Rund(X - 3, Y - 3, KG + 6, KG + 6, 8); M.Farbe(K::Hx(TEXT("24729c"))); M.Kasten(X, Y, KG, KG); if (W->Rennen) return Y + KG;
	Knopf(X, Y, KG, KG, TEXT("Karte"), [this, W, X, Y] { const double h = W->Netz.Halb * 2; W->NaviSetzen(((Maus.X - X) / KG - .5) * h, ((Maus.Y - Y) / KG - .5) * h, FString()); });
	double Yy = Y + KG + 14; const FString In = W->NaviHinweis.IsEmpty() ? W->Navi.Info(W->Auto.X, W->Auto.Z) : W->NaviHinweis; M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, In, X + KG / 2, Yy + 10, FMath::Min(18., 18 * KG / FMath::Max(1., S.Breite(2, In) * 18))); Yy += 30;
	const bool bZ = W->Navi.bZiel; const double Gb = bZ ? (KG - 10) / 2 : KG; Gross(M, X, Yy, Gb, 48, TEXT("Große Karte"), 1, [W] { W->KarteAuf(); }); if (bZ) Gross(M, X + Gb + 10, Yy, Gb, 48, TEXT("Ziel löschen"), 2, [W] { W->Navi.Loeschen(); W->NaviHinweis.Reset(); }); return Yy + 48;
}
void SKzMenue::Malen(FKzMaler& M)
{
	Knoepfe.Reset(); M.Setzen({ Masse, 0, 0, Masse, 4 * Masse, 4 * Masse }); M.Farbe(FColor::Black); M.Deckung(.13); M.Rund(0, 10, Breit, Hoch, 18); M.Deckung(1); K::Rahmen(M, 0, 0, Breit, Hoch, 18, 3, PAPIER, SCHWARZ); M.Farbe(K::Hx(PAPIER)); M.Rund(6, 6, Breit - 12, Hoch - 12, 12); double Y = 24; if (Ist == Strecken) MalStrecken(M, Y); if (Ist == Ergebnis) MalErgebnis(M, Y); if (Ist == Pause) MalPause(M, Y); if (FMath::Abs(Y + 24 - Hoch) > .5) { Hoch = Y + 24; bNeu = true; } // Höhe passt sich dem Inhalt an
}

/* ---------- Bild und Maus ---------- */
void SKzMenue::Tick(const FGeometry& Ge, const double, const float)
{
	AKzWagen* W = Wagen.Get(); if (!W || Ist == Keins) return; const double S = Ge.GetLocalSize().Y / 1080. * Ge.Scale * GR; if (S <= .1) return; static int32 Nr = 0; for (int32 n = 0; n < 3 && (bNeu || S != Masse); n++) { bNeu = false; Masse = S; Tafel.Malen(FString::FromInt(++Nr), (int32)ceil((Breit + 8) * S), (int32)ceil((Hoch + 16) * S), [this](FKzMaler& M) { Malen(M); }); }
}
FVector2D SKzMenue::Ecke(const FGeometry& Ge) const { const double S = Ge.GetLocalSize().Y / 1080 * GR; return FVector2D(Ist == Pause ? (Ge.GetLocalSize().X - Breit * S) / 2 : LINKS * S, (Ge.GetLocalSize().Y - Hoch * S) / 2); }
int32 SKzMenue::OnPaint(const FPaintArgs& A, const FGeometry& Ge, const FSlateRect& R, FSlateWindowElementList& L, int32 Lage, const FWidgetStyle& St, bool bAn) const
{
	if (Ist == Pause) FSlateDrawElement::MakeBox(L, ++Lage, Ge.ToPaintGeometry(), FCoreStyle::Get().GetBrush("WhiteBrush"), ESlateDrawEffect::None, FLinearColor(.004f, .01f, .018f, .6f)); if (!Tafel.Bild || bNeu) return Lage; const double S = Ge.GetLocalSize().Y / 1080 * GR; const FVector2D E = Ecke(Ge); FSlateDrawElement::MakeBox(L, ++Lage, Ge.ToPaintGeometry(FVector2f(Tafel.M.W / Ge.Scale, Tafel.M.H / Ge.Scale), FSlateLayoutTransform(FVector2f(E.X - 4 * S, E.Y - 4 * S))), &Tafel.Pinsel, ESlateDrawEffect::PreMultipliedAlpha, FLinearColor::White);
	AKzWagen* W = Wagen.Get(); if (Ist != Pause || Reiter || !W || !W->Leben) return Lage; const FKzLeben& Le = W->Leben->Leben; const double Gk = KG * S, q = Gk / (W->Netz.Halb * 2), X0 = E.X + KX * S, Y0 = E.Y + KY * S; auto Pu = [&](double X, double Z) { return FVector2D(X0 + Gk / 2 + X * q, Y0 + Gk / 2 + Z * q); }; const FGeometry Gz = Ge; const FSlateRect Fe = Ge.GetRenderBoundingRect(FSlateRect(X0, Y0, X0 + Gk, Y0 + Gk)); L.PushClip(FSlateClippingZone(Fe));
	if (UTexture2D* T = W->Leben->Daten->KartenBild) { FSlateBrush& Kb = const_cast<FSlateBrush&>(KartenB); if (Kb.GetResourceObject() != T) Kb.SetResourceObject(T); const FVector2D P = Pu(Le.KarteX0, Le.KarteZ0); FSlateDrawElement::MakeBox(L, ++Lage, Ge.ToPaintGeometry(FVector2f(Le.KarteW * q, Le.KarteH * q), FSlateLayoutTransform(FVector2f(P))), &KartenB, ESlateDrawEffect::None, FLinearColor::White); }
	auto Weg = [&](const TArray<FKzWegPunkt>& Q, const TCHAR* F0, const TCHAR* F1) { for (int32 k = 0; k < 2; k++) { Lage++; SKzGrosseKarte::Weglinie(Q, Pu, [&](const TArray<FVector2f>& P) { FSlateDrawElement::MakeLines(L, Lage, Ge.ToPaintGeometry(), P, ESlateDrawEffect::None, FLinearColor(FColor::FromHex(k ? F1 : F0)), true, (k ? 5 : 8.5f) * S); }, 0); } }; if (W->Rennen) { const FKzStrecke& T = *W->Rennen->T; TArray<FVector2f> P; for (int32 i = 0; i < T.N; i += 2) P.Add(FVector2f(Pu(T.X[i], T.Z[i]))); P.Add(FVector2f(P[0])); for (int32 k = 0; k < 2; k++) FSlateDrawElement::MakeLines(L, ++Lage, Ge.ToPaintGeometry(), P, ESlateDrawEffect::None, k ? FLinearColor(FColor::FromHex(TEXT("1d2f5e"))) : FLinearColor::White, true, (k ? 5.4f : 8.5f) * S); }
	if (!W->Rennen && W->Navi.bZiel) Weg(W->Navi.Weg, TEXT("0c2f5c"), TEXT("2f9bff")); if (W->Auftrag.Laeuft()) Weg(W->Auftrag.Weg, TEXT("0f3d22"), TEXT("3fdc7c"));
	auto Punkt = [&](double X, double Z, double R, const TCHAR* F0, const TCHAR* F1) { const FVector2D P = Pu(X, Z); for (int32 k = 0; k < 2; k++) { const double Rr = (k ? R : R + 3) * S; const FSlateRoundedBoxBrush Bb(FLinearColor::White, (float)Rr); FSlateDrawElement::MakeBox(L, ++Lage, Ge.ToPaintGeometry(FVector2f(2 * Rr, 2 * Rr), FSlateLayoutTransform(FVector2f(P.X - Rr, P.Y - Rr))), &Bb, ESlateDrawEffect::None, FLinearColor(FColor::FromHex(k ? F1 : F0))); } }; if (!W->Rennen && W->Navi.bZiel) Punkt(W->Navi.Zx, W->Navi.Zz, 7, TEXT("ffffff"), TEXT("2f9bff")); if (const auto* Zi = W->Auftrag.Ziel()) Punkt(Zi->X, Zi->Z, 7, TEXT("151618"), TEXT("3fdc7c")); const double h = W->Netz.Halb; Punkt(Klemm(W->Auto.X, -h, h), Klemm(W->Auto.Z, -h, h), 6, TEXT("ffffff"), TEXT("e0261c")); L.PopClip(); return Lage;
}
FVector2D SKzMenue::Punkt(const FGeometry& Ge, const FPointerEvent& E) const { const FVector2D P(Ge.AbsoluteToLocal(E.GetScreenSpacePosition())); return (P - Ecke(Ge)) / (Ge.GetLocalSize().Y / 1080 * GR); }
int32 SKzMenue::Drueber() const { return Knoepfe.IndexOfByPredicate([this](const FKnopf& Q) { return Maus.X >= Q.X && Maus.X < Q.X + Q.B && Maus.Y >= Q.Y && Maus.Y < Q.Y + Q.H; }); }
FReply SKzMenue::OnMouseMove(const FGeometry& Ge, const FPointerEvent& E) { Maus = Punkt(Ge, E); if (!Zieh.IsEmpty()) { if (!E.IsMouseButtonDown(EKeys::LeftMouseButton)) { Zieh.Reset(); bNeu = true; } else if (const FKnopf* Q = Knoepfe.FindByPredicate([this](const FKnopf& F) { return F.Name == Zieh; })) { const TFunction<void()> F = Q->Tun; F(); } return FReply::Handled(); } const int32 D = Drueber(); if (D != Ueber) bNeu = true; Ueber = D; return FReply::Handled(); }
FReply SKzMenue::OnMouseButtonUp(const FGeometry& Ge, const FPointerEvent& E) { if (Zieh.IsEmpty()) return FReply::Handled(); Zieh.Reset(); bNeu = true; return FReply::Handled().ReleaseMouseCapture(); }
FReply SKzMenue::OnMouseButtonDown(const FGeometry& Ge, const FPointerEvent& E)
{
	FReply R = FReply::Handled(); if (GEngine && GEngine->GameViewport) if (TSharedPtr<SViewport> V = GEngine->GameViewport->GetGameViewportWidget()) R.SetUserFocus(V.ToSharedRef(), EFocusCause::SetDirectly); if (!Wagen.IsValid() || Wagen->Blendet() || E.GetEffectingButton() != EKeys::LeftMouseButton) return R; Maus = Punkt(Ge, E); const int32 D = Drueber(); if (D >= 0) { const TFunction<void()> F = Knoepfe[D].Tun; const FString Na = Knoepfe[D].Name; if (Na == TEXT("Geräusche") || Na == TEXT("Musik")) { Zieh = Na; R.CaptureMouse(AsShared()); } else if (Wagen->Ton && Na != TEXT("Karte")) Wagen->Ton->Spielen(TEXT("click")); F(); bNeu = true; if (Warte >= 0) R.SetUserFocus(AsShared(), EFocusCause::SetDirectly); } else if (Warte >= 0) { Warte = -1; bNeu = true; } return R;
}
FReply SKzMenue::OnKeyDown(const FGeometry&, const FKeyEvent& E)
{
	if (Warte < 0 || !Wagen.IsValid()) return FReply::Unhandled(); if (E.IsRepeat()) return FReply::Handled(); const FKey T = E.GetKey(); bNeu = true; FKzTasten& Q = Wagen->Stand.Tasten;
	if (T != EKeys::Escape) { if (!FKzTasten::Erlaubt(T)) { TastenText = TEXT("Diese Taste braucht das Spiel selbst. Nimm bitte eine andere."); } else { const int32 i = Warte, j = Q.Setzen(i, T); Wagen->Stand.Sichern(); TastenText = j >= 0 ? FString::Printf(TEXT("%s war schon belegt, darum liegt „%s“ jetzt auf %s."), *FKzTasten::Anzeige(T), FKzTasten::Aktion(j).Name, *FKzTasten::Anzeige(Q.Ist[j])) : FString::Printf(TEXT("„%s“ liegt jetzt auf %s."), FKzTasten::Aktion(i).Name, *FKzTasten::Anzeige(T)); if (Wagen->Ton) Wagen->Ton->Spielen(TEXT("click")); } }
	Warte = -1; FReply R = FReply::Handled(); if (GEngine && GEngine->GameViewport) if (TSharedPtr<SViewport> V = GEngine->GameViewport->GetGameViewportWidget()) R.SetUserFocus(V.ToSharedRef(), EFocusCause::SetDirectly); return R;
}
FVector2D SKzMenue::KnopfOrt(const FString& N) const { for (const FKnopf& Q : Knoepfe) if (Q.Name == N) return FVector2D(Q.X + Q.B / 2, Q.Y + Q.H / 2); return FVector2D(-1, -1); }
bool SKzMenue::Klicken(const FString& N) { const FVector2D P = KnopfOrt(N); if (P.X < 0) return false; Testmaus(P); return true; }
/* Prüflauf: einen Regler in der Mitte greifen und bis zum gewünschten Teil (0 bis 1) ziehen */
void SKzMenue::Testziehen(const FString& N, double Teil)
{
	const FKnopf* Q = Knoepfe.FindByPredicate([&](const FKnopf& F) { return F.Name == N; }); if (!Q) { UE_LOG(LogTemp, Error, TEXT("Regler fehlt: %s"), *N); return; } const FGeometry& Ge = GetTickSpaceGeometry(); FSlateApplication& A = FSlateApplication::Get(); const TSet<FKey> Le, An = { EKeys::LeftMouseButton }; const double X = Q->X, Y = Q->Y + Q->H / 2, B = Q->B; auto P = [&](double x) { return FVector2D(Ge.LocalToAbsolute(Ecke(Ge) + FVector2D(x, Y) * (Ge.GetLocalSize().Y / 1080 * GR))); };
	FVector2D V = P(X + B / 2); A.ProcessMouseMoveEvent(FPointerEvent(0, 0, V, V, Le, EKeys::Invalid, 0, FModifierKeysState())); A.ProcessMouseButtonDownEvent(nullptr, FPointerEvent(0, 0, V, V, An, EKeys::LeftMouseButton, 0, FModifierKeysState())); for (int32 i = 1; i <= 8; i++) { const FVector2D V1 = P(X + B / 2 + (13 + (B - 26) * Teil - B / 2) * i / 8.); A.ProcessMouseMoveEvent(FPointerEvent(0, 0, V1, V, An, EKeys::Invalid, 0, FModifierKeysState())); V = V1; } A.ProcessMouseButtonUpEvent(FPointerEvent(0, 0, V, V, Le, EKeys::LeftMouseButton, 0, FModifierKeysState()));
}
void SKzMenue::Testmaus(const FVector2D& P)
{
	const FGeometry& Ge = GetTickSpaceGeometry(); const FVector2D Q(Ge.LocalToAbsolute(Ecke(Ge) + P * (Ge.GetLocalSize().Y / 1080 * GR))); FSlateApplication& A = FSlateApplication::Get(); const TSet<FKey> Le, An = { EKeys::LeftMouseButton }; A.ProcessMouseMoveEvent(FPointerEvent(0, 0, Q, Q, Le, EKeys::Invalid, 0, FModifierKeysState())); A.ProcessMouseButtonDownEvent(nullptr, FPointerEvent(0, 0, Q, Q, An, EKeys::LeftMouseButton, 0, FModifierKeysState())); A.ProcessMouseButtonUpEvent(FPointerEvent(0, 0, Q, Q, Le, EKeys::LeftMouseButton, 0, FModifierKeysState()));
}
