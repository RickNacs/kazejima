#include "KzAuftrag.h"
#include "KzRennen.h"
using namespace Kz;
static double R() { return FMath::FRand(); }
template<class T> static const T& Eins(const TArray<T>& L) { return L[FMath::RandHelper(L.Num())]; }
static double Weit(const FKzHalt& A, const FKzHalt& B) { return Laenge(A.X - B.X, A.Z - B.Z); }
static const TCHAR* NAMEN[2][12] = { { TEXT("Mika"), TEXT("Yuki"), TEXT("Kenta"), TEXT("Hana"), TEXT("Sora"), TEXT("Emi"), TEXT("Taro"), TEXT("Rin"), TEXT("Daiki"), TEXT("Aiko"), TEXT("Jun"), TEXT("Nana") }, { TEXT("Luis"), TEXT("Carmen"), TEXT("Diego"), TEXT("Rosa"), TEXT("Tony"), TEXT("Maria"), TEXT("José"), TEXT("Emma"), TEXT("Jake"), TEXT("Lola"), TEXT("Rico"), TEXT("Mia") } };
static const int32 ARTEN[7] = { 0, 1, 2, 3, 4, 0, 1 };

void FKzAuftrag::Einrichten(const FUmfeld& Um) { Ende(); U = Um; auto& E = U.Leute->Einzel; for (int32 k = 0; k < 5; k++) { Kunden[k] = FKunde(); Kunden[k].P = &E[k]; } Gast = &E[5]; Letzte.Reset(); Stop(); }
void FKzAuftrag::Stop() { Ende(); bAn = false; for (FKunde& K : Kunden) { K.bAn = false; K.Platz = nullptr; if (K.P) K.P->bAus = true; } if (Gast) Gast->bAus = true; }
void FKzAuftrag::Start() { Stop(); bAn = true; for (int32 k = 0; k < 5; k++) Stellen(k); Pause = 1.2; }
void FKzAuftrag::Stellen(int32 Nr) // einen Kunden an eine freie Haltestelle stellen
{
	FKunde& K = Kunden[Nr]; TArray<TPair<double, const FKzHalt*>> F; for (const FKzHalt& P : U.Netz->Plaetze) { const double D = Laenge(P.X - U.Ich->X, P.Z - U.Ich->Z); if (D <= 25) continue; bool b = true; for (const FKunde& Q : Kunden) if (&Q != &K && Q.Platz && Weit(*Q.Platz, P) <= 60) b = false; if (b) F.Add({ D, &P }); } if (!F.Num()) return;
	if (U.bMiami) F.Sort([](const auto& A, const auto& B) { return A.Key < B.Key; }); // Costa Brisa ist groß: Kunden warten in deiner Nähe
	K.Platz = F[U.bMiami ? (int32)(pow(R(), 1.6) * FMath::Min(F.Num(), 260)) : FMath::RandHelper(F.Num())].Value; TArray<int32> Rest; for (const int32 A : ARTEN) { bool b = true; for (const FKunde& Q : Kunden) if (&Q != &K && Q.Platz && Q.Art == A) b = false; if (b) Rest.Add(A); } K.Art = NurArt >= 0 ? NurArt : Rest.Num() ? Eins(Rest) : ARTEN[FMath::RandHelper(7)];
	TArray<FString> N; for (const TCHAR* Q : NAMEN[U.bMiami]) { bool b = true; for (const FKunde& O : Kunden) if (&O != &K && O.Name == Q) b = false; if (b) N.Add(Q); } K.Name = Eins(N); FKzPerson& P = *K.P; P.X = P.Fx = K.Platz->Px; P.Z = P.Fz = K.Platz->Pz; P.Yaw = P.FYaw = K.Platz->Yaw; P.Y = U.Ys; P.H = P.Vy = P.Schreck = P.Wink = 0; P.bAus = P.bGelaende = false; K.bAn = true;
}
void FKzAuftrag::Annehmen(int32 Nr)
{
	FKunde& K = Kunden[Nr]; if (!K.Platz || !bAn) return; Lauf.Emplace(); FLauf& L = *Lauf; L.K = Nr; L.Art = K.Art; L.Name = K.Name; const FKzHalt& P = *K.Platz; auto Stadt = [this](const FKzHalt& Von, double Min, double Max) { TArray<const FKzHalt*> Q; for (const FKzHalt& O : U.Netz->Plaetze) { const double D = Weit(O, Von); if (D > Min && D < Max) Q.Add(&O); } return Q.Num() ? Eins(Q) : &Eins(U.Netz->Plaetze); };
	if (L.Art == Taxi) { TArray<const FKzFahrziel*> Q; for (const FKzFahrziel& O : U.Netz->Ziele) if (O.Name != Letzte) Q.Add(&O); const FKzFahrziel& O = *Eins(Q); Letzte = O.Name; L.Ziele.Add({ O.X, O.Z, O.Name }); L.Titel = TEXT("Fahrgast: ") + K.Name; L.Text = TEXT("Bring mich zum Ziel: ") + O.Name; L.Wort = O.Text; K.P->bAus = true; }
	if (L.Art == Paket) { const FKzHalt* V = &P; for (int32 i = 0; i < 3; i++) { V = Stadt(*V, 90, 210); L.Ziele.Add({ V->X, V->Z, FString::Printf(TEXT("Paket %d von 3"), i + 1), V }); } L.Titel = TEXT("Pakete für ") + K.Name; L.Text = TEXT("Bring drei Pakete in die Stadt"); L.Wort = TEXT("Bitte schnell ausliefern!"); }
	if (L.Art == Suppe) { const FKzHalt* V = Stadt(P, 190, 420); L.Ziele.Add({ V->X, V->Z, U.bMiami ? TEXT("Kaffee abgeben") : TEXT("Suppe abgeben"), V }); L.Titel = (U.bMiami ? TEXT("Kubanischer Kaffee von ") : TEXT("Heiße Suppe von ")) + K.Name; L.Text = U.bMiami ? TEXT("Nicht anstoßen, sonst schwappt er über") : TEXT("Nicht anstoßen, sonst schwappt sie über"); L.Wort = TEXT("Fahr vorsichtig!"); }
	if (L.Art == Burnout) { L.Soll = 10000; L.Max = L.T = 40; L.Titel = TEXT("Burnout-Show für ") + K.Name; L.Text = TEXT("Gas und Bremse zusammen drücken"); L.Wort = TEXT("Zeig mir einen Burnout!"); }
	if (L.Art == Blitz) { TArray<const FKzBlitzer*> Q; for (const FKzBlitzer& B : U.Netz->Blitzer) Q.Add(&B); Q.Sort([&P](const FKzBlitzer& A, const FKzBlitzer& B) { return Laenge(A.Tx - P.X, A.Tz - P.Z) < Laenge(B.Tx - P.X, B.Tz - P.Z); }); L.B = Q[FMath::RandHelper(FMath::Min(4, Q.Num()))]; L.Tempo = L.B->Limit + 40; L.Ziele.Add({ L.B->Tx, L.B->Tz, L.B->Name, nullptr, true }); L.Titel = TEXT("Blitzerfoto für ") + K.Name; L.Text = FString::Printf(TEXT("Lass dich mit %d km/h blitzen"), L.Tempo); L.Wort = TEXT("Ich sammle Blitzerfotos!"); }
	if (L.Ziele.Num()) { double X = U.Ich->X, Z = U.Ich->Z, S = 0; TArray<FKzWegPunkt> W; for (const FZiel& Q : L.Ziele) { S += U.Netz->Suche(X, Z, Q.X, Q.Z, W); X = Q.X; Z = Q.Z; } L.Max = L.T = floor(15 + S / 14 + .5) + (L.Ziele.Num() - 1) * 4 + (L.Art == Suppe ? 8 : L.Art == Blitz ? 25 : 0); }
	for (int32 k = 0; k < 5; k++) { Kunden[k].bAn = false; if (k != Nr) Kunden[k].P->bAus = true; } if (!K.P->bAus) K.P->Wink = 2.5; U.Klang(TEXT("lap")); U.Sagen(L.Wort, L.Text, 3.6, TEXT("依頼"), false); ZielSetzen();
}
void FKzAuftrag::ZielSetzen()
{
	Weg.Reset(); WegT = 0; const FZiel* Q = Ziel(); if (!Q) return; Gast->bAus = true; if (Q->P) { FKzPerson& G = *Gast; G.X = G.Fx = Q->P->Px; G.Z = G.Fz = Q->P->Pz; G.Yaw = G.FYaw = Q->P->Yaw; G.Y = U.Ys; G.H = G.Vy = G.Schreck = G.Wink = 0; G.bAus = G.bGelaende = false; WegIn = 0; }
}
void FKzAuftrag::Weiter() { Ende(); for (FKunde& K : Kunden) if (K.Platz) { K.P->bAus = false; K.bAn = true; } Pause = 2.5; }
void FKzAuftrag::Abbruch(const FString& G, const FString& S) { if (!Lauf) return; const int32 k = Lauf->K; U.Sagen(G, S, 2.6, TEXT(""), true); U.Klang(TEXT("nope")); Gast->bAus = true; Weiter(); Stellen(k); }
void FKzAuftrag::Geschafft()
{
	const FLauf L = *Lauf; const FKzAuto& Me = *U.Ich; const double Z = L.T / L.Max; int32 n = Z > .38 ? 3 : Z > .15 ? 2 : 1; if (L.Art == Suppe) n = FMath::Min(n, L.Voll >= 85 ? 3 : L.Voll >= 50 ? 2 : 1); int32& F = *U.Fertig; F++; *U.Herzen += n; U.Sichern(); U.Klang(TEXT("win")); U.Feier();
	const bool bL = F == LACK; FString H; for (int32 i = 0; i < 3; i++) H += i < n ? TEXT("♥") : TEXT("♡"); U.Sagen(bL ? FString(TEXT("Neuer Lack freigeschaltet!")) : TEXT("Auftrag geschafft ") + H, bL ? FString(TEXT("Rosé-Gold gibt es jetzt in der Werkstatt")) : F < LACK ? FString::Printf(TEXT("Noch %d bis zum Lack Rosé-Gold"), LACK - F) : FString::Printf(TEXT("Schon %d Aufträge erledigt"), F), bL ? 5.5 : 3.4, TEXT("ありがとう"), false);
	if (L.Art == Taxi) // aussteigen, winken, später gehen
	{
		const double C = cos(Me.Yaw), S = sin(Me.Yaw); double X = Me.X + C * 2.3, W = Me.Z - S * 2.3; if (U.Leute->Frei(X, W) < .4) { X = Me.X - C * 2.3; W = Me.Z + S * 2.3; } FKzPerson& G = *Gast; G.X = G.Fx = X; G.Z = G.Fz = W; G.Yaw = G.FYaw = atan2(Me.X - X, Me.Z - W); G.Y = U.Welt->Boden(X, W).Y; G.H = G.Vy = G.Schreck = 0; G.Wink = 5; G.bAus = false; G.bGelaende = true; WegIn = 14;
	}
	else { Gast->Wink = 4; WegIn = 14; if (L.Art == Burnout) Kunden[L.K].P->Wink = 5; }
	Weiter(); FKunde& K = Kunden[L.K]; if (L.Art == Burnout) { K.bAn = false; K.Platz = nullptr; K.Neu = 9; } else Stellen(L.K);
}
int32 FKzAuftrag::WegStelle() const { double B = 1e9; int32 i = 0; for (int32 k = 0; k < Weg.Num(); k++) { const double A = Laenge(Weg[k].X - U.Ich->X, Weg[k].Z - U.Ich->Z); if (A < B) { B = A; i = k; } } return i; }
double FKzAuftrag::WegRest(const FZiel& Q) const { const double D = Laenge(Q.X - U.Ich->X, Q.Z - U.Ich->Z); if (Weg.Num() < 2) return D; const int32 i = WegStelle(); return FKzNetz::Laenge(Weg, i) + (i < Weg.Num() - 1 ? 0 : D); }
FString FKzAuftrag::Info() const
{
	if (!Lauf) return FString(); const FLauf& L = *Lauf; FString I; if (L.Art == Suppe) I = FString::Printf(TEXT("%s: %d %%"), U.bMiami ? TEXT("Kaffee") : TEXT("Suppe"), (int32)floor(L.Voll + .5)); if (L.Art == Burnout) I = FKzRennen::Zahl(FMath::Min(L.Show, L.Soll)) + TEXT(" von ") + FKzRennen::Zahl(L.Soll); if (const FZiel* Q = Ziel()) { const double D = WegRest(*Q); const FString M = D > 950 ? FKzNavi::Meter(D) : FString::Printf(TEXT("%d m"), (int32)floor(D / 10 + .5) * 10); I = M + (I.IsEmpty() ? TEXT("") : TEXT("  ·  ")) + I; } return I;
}
double FKzAuftrag::Pfeil(double Blick) const
{
	const FZiel* Q = Ziel(); if (!Q) return 0; double Zx = Q->X, Zz = Q->Z; if (Weg.Num() > 3 && WegRest(*Q) > 60) { int32 i = WegStelle(); double L = 0; while (i < Weg.Num() - 1 && L < 26) { L += Laenge(Weg[i + 1].X - Weg[i].X, Weg[i + 1].Z - Weg[i].Z); i++; } Zx = Weg[i].X; Zz = Weg[i].Z; } return -WinkelDiff(atan2(Zx - U.Ich->X, Zz - U.Ich->Z), Blick);
}
void FKzAuftrag::Schritt(double Dt)
{
	if (!bAn) return; Uhr += Dt; const FKzAuto& Me = *U.Ich; const double V = Me.Tempo(); if (Pause > 0) Pause -= Dt;
	for (int32 k = 0; k < 5; k++) { FKunde& K = Kunden[k]; if (K.Neu > 0 && (K.Neu -= Dt) <= 0) Stellen(k); if (K.Platz && K.bAn && K.P->Wink <= 0 && Laenge(Me.X - K.Platz->X, Me.Z - K.Platz->Z) < 34) K.P->Wink = 1.6; }
	if (U.bMiami && !Lauf && (FernT -= Dt) <= 0) { FernT = 2; for (int32 k = 0; k < 5; k++) if (Kunden[k].Platz && Laenge(Kunden[k].Platz->X - Me.X, Kunden[k].Platz->Z - Me.Z) > 900) Stellen(k); } if (WegIn > 0 && !Gast->bAus && (WegIn -= Dt) <= 0) Gast->bAus = true;
	if (!Lauf) // im gelben Kreis anhalten
	{
		if (Pause > 0) return; for (int32 k = 0; k < 5; k++) { const FKunde& K = Kunden[k]; if (!K.Platz || !K.bAn || Laenge(Me.X - K.Platz->X, Me.Z - K.Platz->Z) >= RING + .6) continue; if (V > 2.2 || Me.Bo > .1) { if (V < 14) U.Tipp(TEXT("Anhalten für den Auftrag"), .5); } else U.Kreis(TEXT("Auftrag annehmen"), [this, k] { Annehmen(k); }); return; } return;
	}
	FLauf& L = *Lauf; L.T -= Dt; if (L.T <= 0) { Abbruch(TEXT("Zeit vorbei"), TEXT("Such dir einen neuen Auftrag")); return; } const FZiel* Q = Ziel(); if (!Q) return;
	const double Nah = Laenge(Me.X - Q->X, Me.Z - Q->Z); if ((WegT -= Dt) <= 0) { WegT = 1.5; if (Nah > 45) U.Netz->Suche(Me.X, Me.Z, Q->X, Q->Z, Weg); else Weg.Reset(); } if (Nah < 40 && Q->P && Gast->Wink <= 0) Gast->Wink = 1.6;
	if (Q->bDurch && Nah < 12 && Me.Vx * L.B->Dx + Me.Vz * L.B->Dz < -4) U.Tipp(TEXT("Falsche Seite: dreh um und fahr zurück"), 2.2); // Blitzer lösen nur in einer Fahrtrichtung aus
	if (!Q->bDurch && Nah < RING + .8 && FMath::Abs(Me.Y - U.Welt->Boden(Q->X, Q->Z).Y) < 2) { if (V > 2.5) { if (V < 14) U.Tipp(TEXT("Anhalten"), .4); } else U.Kreis(L.Art == Taxi ? TEXT("Fahrgast aussteigen lassen") : L.Art == Paket ? TEXT("Paket abgeben") : U.bMiami ? TEXT("Kaffee abgeben") : TEXT("Suppe abgeben"), [this] { Abgeben(); }); }
}
void FKzAuftrag::Abgeben() { if (!Lauf) return; FLauf& L = *Lauf; if (++L.I >= L.Ziele.Num()) { Geschafft(); return; } Gast->Wink = 3; U.Klang(TEXT("star")); const int32 n = L.Ziele.Num() - L.I; U.Sagen(TEXT("Abgeliefert"), FString::Printf(TEXT("Noch %d %s"), n, n > 1 ? TEXT("Pakete") : TEXT("Paket")), 1.5, TEXT(""), false); ZielSetzen(); }
/* Meldungen aus dem Spiel */
void FKzAuftrag::Stoss(double V) { if (!Lauf || Lauf->Art != Suppe || V < 2.5) return; FLauf& L = *Lauf; L.Voll = FMath::Max(0., L.Voll - FMath::Min(45., V * 2.4)); if (L.Voll <= 0) Abbruch(U.bMiami ? TEXT("Der Kaffee ist verschüttet") : TEXT("Die Suppe ist verschüttet"), TEXT("Beim nächsten Mal vorsichtiger")); else U.Tipp(U.bMiami ? TEXT("Kaffee schwappt über!") : TEXT("Suppe schwappt über!"), .9); }
void FKzAuftrag::Show(double V) { if (!Lauf || Lauf->Art != Burnout || V <= 0) return; FLauf& L = *Lauf; const FKzPerson& P = *Kunden[L.K].P; if (Laenge(U.Ich->X - P.X, U.Ich->Z - P.Z) > 45) { if (R() < .05) U.Tipp(TEXT("Zu weit weg"), .9); return; } L.Show += V; if (L.Show >= L.Soll) Geschafft(); }
void FKzAuftrag::Geblitzt(const FKzBlitzer& B, int32 V) { if (!Lauf || Lauf->Art != Blitz || Lauf->B != &B) return; if (V >= Lauf->Tempo) Geschafft(); else U.Sagen(TEXT("Zu langsam"), FString::Printf(TEXT("%d km/h, du brauchst %d"), V, Lauf->Tempo), 2.2, TEXT(""), false); }
