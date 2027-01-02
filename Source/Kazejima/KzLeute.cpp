#include "KzLeute.h"
#include "Algo/Reverse.h"
using namespace Kz;
static double R() { return FMath::FRand(); }
static constexpr double BAHN[2] = { 24.7, 25.7 };

double FKzLeute::Frei(double X, double Z) const // Abstand zum nächsten Hindernis, höchstens 1.5
{
	double D = 1.5;
	if (const auto* L = Welt->Hindernisse(X, Z)) for (const FKzHindernis* O : *L)
	{
		if (O->Oben < Leben->YS + .3) continue; double E;
		if (O->T == 0) E = Laenge(X - O->A, Z - O->B) - O->C;
		else if (O->T == 1) { const double A = X - O->A, B = Z - O->B, U = FMath::Abs(A * O->E - B * O->F) - O->C, V = FMath::Abs(A * O->F + B * O->E) - O->D; E = U > 0 && V > 0 ? Laenge(U, V) : FMath::Max(U, V); }
		else { const double A = O->C - O->A, B = O->D - O->B, Q = A * A + B * B, T = Klemm(((X - O->A) * A + (Z - O->B) * B) / (Q != 0 ? Q : 1), 0, 1); E = Laenge(X - O->A - A * T, Z - O->B - B * T) - O->E; } if (E < D) D = E;
	}
	if (const auto* L = Welt->DingeBei(X, Z)) for (const int32 I : *L) { const FKzDing& O = Welt->Dinge[I]; const double Ra = Welt->DingArten[O.Art].R, E = Laenge(X - O.X, Z - O.Z) - (Ra != 0 ? Ra : .3) * O.Gr; if (E < D) D = E; } return D;
}
FVector2D FKzLeute::Punkt(int32 I, int32 J, int32 S, double U, double O) const { const double X = Bx(I), Z = Bz(J); return S == 0 ? FVector2D(X + U, Z + O) : S == 1 ? FVector2D(X + U, Z - O) : S == 2 ? FVector2D(X + O, Z + U) : FVector2D(X - O, Z + U); }
/* je Gehwegseite zwei Spuren, die um Laternen, Bäume und Tonnen herumführen */
const TArray<FVector2D>& FKzLeute::Weg(int32 I, int32 J, int32 S, int32 B)
{
	const int32 Kn = ((I * 64 + J) * 4 + S) * 2 + B; if (const auto* W = Wege.Find(Kn)) return *W; constexpr int32 n = 34, m = 17; const double L = BAHN[B]; TArray<double> Kos; TArray<TArray<int32>> C;
	for (int32 a = 0; a <= n; a++)
	{
		const double U = Misch(-L, L, (double)a / n); TArray<double> Ne; TArray<int32> Von;
		for (int32 c = 0; c < m; c++) { const double O = 23.9 + c * .2; const FVector2D P = Punkt(I, J, S, U, O); const double F = Frei(P.X, P.Y), E = (a == 0 || a == n ? 60 : 1.2) * FMath::Square(O - L) + (F < .75 ? 40 * FMath::Square(.75 - F) + (F < .3 ? 200 : 0) : 0); double Best = 1e9; int32 w = 0; for (int32 d = 0; d < m; d++) { const double G = a ? Kos[d] + 9 * FMath::Square((c - d) * .2) : 0; if (G < Best) { Best = G; w = d; } } Ne.Add(Best + E); Von.Add(w); }
		C.Add(Von); Kos = Ne;
	}
	int32 c = 0; for (int32 i = 1; i < m; i++) if (Kos[i] < Kos[c]) c = i; TArray<FVector2D> P; P.SetNum(n + 1); for (int32 a = n; a >= 0; a--) { P[a] = Punkt(I, J, S, Misch(-L, L, (double)a / n), 23.9 + c * .2); c = C[a][c]; } return Wege.Add(Kn, P);
}
void FKzLeute::Route(FKzPerson& P, bool bNurBlock) // an der Ecke: weiter am Block entlang oder über den Zebrastreifen
{
	const FKzEcke Q = P.E; TArray<TPair<FKzEcke, bool>> W; auto Dazu = [&](const FKzEcke& E, bool z) { if (!P.bVor || !(E == P.Vor)) W.Add({ E, z }); }; Dazu({ Q.I, Q.J, -Q.Sx, Q.Sz }, false); Dazu({ Q.I, Q.J, Q.Sx, -Q.Sz }, false);
	if (!bNurBlock && !bRennen) { if (Hat(Q.I + Q.Sx, Q.J)) for (int32 k = 0; k < 2; k++) Dazu({ Q.I + Q.Sx, Q.J, -Q.Sx, Q.Sz }, true); if (Hat(Q.I, Q.J + Q.Sz)) for (int32 k = 0; k < 2; k++) Dazu({ Q.I, Q.J + Q.Sz, Q.Sx, -Q.Sz }, true); }
	const auto G = W[FMath::RandHelper(W.Num())]; const FKzEcke& E = G.Key; const double L = BAHN[P.B];
	if (G.Value) P.W = { FVector2D(Bx(Q.I) + Q.Sx * L, Bz(Q.J) + Q.Sz * L), FVector2D(Bx(E.I) + E.Sx * L, Bz(E.J) + E.Sz * L) };
	else { const int32 S = E.Sx != Q.Sx ? (Q.Sz > 0 ? 0 : 1) : Q.Sx > 0 ? 2 : 3; P.W = Weg(Q.I, Q.J, S, P.B); if ((E.Sx != Q.Sx ? Q.Sx : Q.Sz) > 0) Algo::Reverse(P.W); }
	P.Vor = Q; P.bVor = true; P.E = E; P.K = 1; P.bZebra = G.Value; P.Warte = G.Value ? .3 + R() * .9 : 0;
}
void FKzLeute::Setzen(FKzPerson& P, double Px, double Pz, double Min, double Max) // irgendwo an einem Gehweg absetzen
{
	TArray<FIntPoint> B; for (const FIntPoint& Q : Bloecke) if (Max >= 1e8 || Laenge(Bx(Q.X) - Px, Bz(Q.Y) - Pz) < Max + 40) B.Add(Q); if (!B.Num()) return;
	for (int32 v = 0; v < 40; v++) { const FIntPoint Q = B[FMath::RandHelper(B.Num())]; P.E = { Q.X, Q.Y, R() < .5 ? 1 : -1, R() < .5 ? 1 : -1 }; P.bVor = false; P.B = FMath::RandHelper(2); Route(P, true); P.K = 1 + FMath::RandHelper(FMath::Max(1, P.W.Num() - 2)); const FVector2D O = P.W[P.K]; const double D = Laenge(O.X - Px, O.Y - Pz); if ((D < Min || D > Max) && v < 39) continue; P.X = O.X; P.Z = O.Y; break; }
	P.Y = Leben->YS; P.Vy = P.H = P.Sx = P.Sz = P.Schreck = P.Ruhe = P.Wink = P.Amp = P.Warte = 0; P.Yaw = R() * 2 * UE_DOUBLE_PI;
}
/* Im Rennen bleiben alle auf ihrer Seite, denn über die Straßen führt die Strecke */
void FKzLeute::Rennen(bool b, double Px, double Pz) { for (FKzPerson& P : Liste) P.C = nullptr; for (FKzPerson& P : Einzel) P.C = nullptr; /* die Autos davor gibt es gleich nicht mehr */ if (b == bRennen) return; bRennen = b; if (b) for (FKzPerson& P : Liste) if (!P.bFest && P.bZebra) Setzen(P, Px, Pz, 0, 1e9); }
void FKzLeute::Gruppe(FKzPerson& A, FKzPerson& B) // zwei Leute bleiben stehen und unterhalten sich, wo neben dem Weg Platz ist
{
	for (int32 v = 0; v < 60; v++)
	{
		const FIntPoint Bl = Plaetze[FMath::RandHelper(Plaetze.Num())]; const int32 i = Bl.X, j = Bl.Y, S = FMath::RandHelper(4); const double U = R() * 40 - 20, O = 22.6 + R() * 1.1; const FVector2D Q = Punkt(i, j, S, U, O); if (Frei(Q.X, Q.Y) < 1 || Liste.ContainsByPredicate([&](const FKzPerson& P) { return P.bFest && Laenge(P.Fx - Q.X, P.Fz - Q.Y) < 6; })) continue;
		bool bEng = false; for (int32 k = 0; k < 2; k++) for (const FVector2D& P : Weg(i, j, S, k)) if (Laenge(P.X - Q.X, P.Y - Q.Y) < 1.1) bEng = true; if (bEng) continue;
		const double W = R() * 2 * UE_DOUBLE_PI, C = cos(W) * .48, D = sin(W) * .48; for (int32 k = 0; k < 2; k++) { FKzPerson& P = k ? B : A; const double M = k ? -1 : 1; P.bFest = true; P.Fx = P.X = Q.X + C * M; P.Fz = P.Z = Q.Y + D * M; P.FYaw = P.Yaw = atan2(-C * M, -D * M); } return;
	}
}
void FKzLeute::Start(const FKzLeben& Le, const FKzWelt& We)
{
	Leben = &Le; Welt = &We; for (const auto& T : Le.Teile) for (int32 i = T.I0; i < T.I1; i++) for (int32 j = T.J0; j < T.J1; j++) { Bloecke.Add(FIntPoint(i, j)); if (j >= T.G) Plaetze.Add(FIntPoint(i, j)); } for (const auto& Q : Le.Personen) { FKzPerson P; P.Art = Q.Art; P.Nr = Q.Nr; P.Gr = Q.Gr; P.V = Q.V; P.Ph = R() * 6; P.Schirm = R() < .62 ? FMath::RandHelper(8) : -1; Liste.Add(P); }
	Einzel.Reset(); static const int32 Arten[6] = { 0, 1, 2, 0, 1, 1 }; static const int32 Gaeste[15] = { 0, 1, 0, 2, 0, 1, 0, 1, 0, 2, 0, 1, 0, 0, 1 }; for (int32 k = 0; k < 21; k++) { FKzPerson P; P.Art = k > 5 ? Gaeste[k - 6] : k == 2 && Le.bMiami ? 1 : Arten[k]; P.Gr = 1; P.V = 1.3; P.Ph = R() * 6; P.bFest = P.bAus = true; P.Y = Le.YS; Einzel.Add(P); }
	for (FKzPerson& P : Liste) Setzen(P, 0, 0, 0, 1e9); for (int32 k = 0; k < 20; k++) if (!Liste[k].bFest && !Liste[60 + k].bFest) Gruppe(Liste[k], Liste[60 + k]);
}
void FKzLeute::Sprung(FKzPerson& P, const FKzAuto& C, double L, double Vx, double Vz, double Zeit, bool bIch) // zur Seite springen: weg von der Fahrlinie, aber nicht in eine Wand
{
	double S = L >= 0 ? 1 : -1; const double Nx = Vz, Nz = -Vx; auto Ziel = [&](double Q, double& X, double& Z) { const double W = 2.5 - L * Q; X = P.X + Nx * Q * W; Z = P.Z + Nz * Q * W; return W; }; double X, Z, W = Ziel(S, X, Z); if (Frei(X, Z) < .3) { double A, B; const double W2 = Ziel(-S, A, B); if (Frei(A, B) >= .3) { S = -S; W = W2; } }
	const double T = Klemm(Zeit * .8, .16, .5); P.Sx = Nx * S * W / T; P.Sz = Nz * S * W / T; P.Vy = 4.9 * T; P.Flug = T; P.H = FMath::Max(P.H, .01); P.Schreck = 1.5 + R() * .8; P.C = &C; if (bIch && HuiT <= 0) { HuiT = .5; Hui++; }
}
void FKzLeute::Schritt(double Dt, const TArray<FKzAuto*>& Autos, const FKzAuto& Ich, double Kx, double Kz, bool bHupe)
{
	double Nah = 1e9; for (const auto& T : Leben->Teile) { const double Rx0 = Leben->X0 + T.I0 * 72 - 8, Rx1 = Leben->X0 + T.I1 * 72 + 8, Rz0 = Leben->Z0 + T.J0 * 72 - 8, Rz1 = Leben->Z0 + T.J1 * 72 + 8; Nah = FMath::Min(Nah, FMath::Max(0., Laenge(FMath::Max(FMath::Max(Rx0 - Kx, Kx - Rx1), 0.), FMath::Max(FMath::Max(Rz0 - Kz, Kz - Rz1), 0.)) - 8)); } bDa = Nah < 230; TArray<FKzPerson*> Alle; if (bDa) for (FKzPerson& P : Liste) Alle.Add(&P); for (FKzPerson& P : Einzel) if (!P.bAus) Alle.Add(&P); if (!Alle.Num()) return; HuiT -= Dt;
	for (FKzPerson* Pz : Alle)
	{
		FKzPerson& P = *Pz;
		const double Dm = Laenge(P.X - Kx, P.Z - Kz); if (!P.bFest && Nah < 40 && Dm > 150 && R() < Dt) Setzen(P, Kx, Kz, 95, 145); double Tempo = 0, Ziel = P.Yaw;
		if (Dm < 140) for (const FKzAuto* C : Autos) // Autos im Blick behalten
		{
			const double Dx = P.X - C->X, Dz = P.Z - C->Z; if (Dx * Dx + Dz * Dz > 3600 || FMath::Abs(C->Y - P.Y) > 2.5) continue; const double Sp = C->Tempo();
			if (Sp > 2.2 && P.H <= 0) { const double Vx = C->Vx / Sp, Vz = C->Vz / Sp, F = Dx * Vx + Dz * Vz - C->S.L / 2, L = Dx * Vz - Dz * Vx; if (F > -1.5 && F < 1 + Sp * .62 && FMath::Abs(L) < 1.75) Sprung(P, *C, L, Vx, Vz, FMath::Max(0., F) / Sp, C == &Ich); }
		}
		if (P.H > 0) { P.Vy -= 9.8 * Dt; P.H += P.Vy * Dt; P.Flug -= Dt; if (P.Flug > 0 || P.H > .5) { const double X = P.X + P.Sx * Dt, Z = P.Z + P.Sz * Dt; if (Frei(X, Z) > .15) { P.X = X; P.Z = Z; } } if (P.H <= 0) P.H = P.Sx = P.Sz = 0; }
		else if (P.Schreck > 0) { P.Schreck -= Dt; if (P.C) Ziel = atan2(P.C->X - P.X, P.C->Z - P.Z); }
		else if (P.bFest) { const double Dx = P.Fx - P.X, Dz = P.Fz - P.Z, D = Laenge(Dx, Dz); if (D > .12) { Tempo = FMath::Min(1.3, D * 3); Ziel = atan2(Dx, Dz); P.X += Dx / D * Tempo * Dt; P.Z += Dz / D * Tempo * Dt; } else Ziel = P.FYaw; }
		else if (P.Warte > 0 || (P.bZebra && P.K == 1 && !P.bLos)) // am Zebrastreifen schauen, ob die Straße frei ist
		{
			const FVector2D A = P.W[0], B = P.W[1]; Ziel = atan2(B.X - A.X, B.Y - A.Y); P.Warte -= Dt;
			if (P.Warte <= 0) { const double Mx = (A.X + B.X) / 2, Mz = (A.Y + B.Y) / 2; P.bLos = !Autos.ContainsByPredicate([&](const FKzAuto* C) { const double Sp = C->Tempo(), Dx = Mx - C->X, Dz = Mz - C->Z, D = Laenge(Dx, Dz); if (D < 9 && Sp > .5) return true; if (Sp < 2 || D > 75) return false; const double F = (Dx * C->Vx + Dz * C->Vz) / Sp; return F > 0 && F / Sp < 3.4 && FMath::Abs(Dx * C->Vz - Dz * C->Vx) / Sp < 9; }); if (!P.bLos) P.Warte = .4 + R() * .5; }
		}
		else if (P.Ruhe > 0) P.Ruhe -= Dt;
		else
		{
			const FVector2D T = P.W[P.K], V = P.W[P.K - 1]; const double Gx = T.X - V.X, Gz = T.Y - V.Y; double G = Laenge(Gx, Gz); if (G == 0) G = 1; const double Dx = T.X - Gz / G * .28 - P.X, Dz = T.Y + Gx / G * .28 - P.Z, D = Laenge(Dx, Dz); // etwas rechts halten
			Tempo = P.V * (P.bZebra ? 1.25 : 1); Ziel = atan2(Dx, Dz); const double M = FMath::Min(D, Tempo * Dt); if (D > .001) { P.X += Dx / D * M; P.Z += Dz / D * M; } if (D < .35) { if (++P.K >= P.W.Num()) { P.bLos = false; Route(P); } else if (!P.bZebra && R() < .006) P.Ruhe = 2 + R() * 5; }
		}
		if (Dm < 140) for (const FKzAuto* C : Autos) // nie im Auto stehen
		{
			const double Dx = P.X - C->X, Dz = P.Z - C->Z; if (Dx * Dx + Dz * Dz > 16 || FMath::Abs(C->Y - P.Y) > 2.5) continue; const double S = sin(C->Yaw), K = cos(C->Yaw), A = Dx * K - Dz * S, B = Dx * S + Dz * K, Hw = 1.35, Hl = C->S.L / 2 + .35;
			if (FMath::Abs(A) < Hw && FMath::Abs(B) < Hl && P.Y + P.H < C->Y + 1.5) { const double Q = A >= 0 ? Hw : -Hw, X = C->X + Q * K + B * S, Z = C->Z - Q * S + B * K; if (Frei(X, Z) > .1) { P.X = X; P.Z = Z; } else { P.H = C->Y + 1.55 - P.Y; P.Vy = 2; } P.Schreck = FMath::Max(P.Schreck, 1.); P.C = C; }
		}
		if (bHupe && P.H <= 0 && P.Wink <= 0 && Laenge(P.X - Ich.X, P.Z - Ich.Z) < 16 && Ich.Tempo() < 9) P.Wink = 1.8 + R(); if (P.Wink > 0) { P.Wink -= Dt; if (Tempo == 0) Ziel = atan2(Ich.X - P.X, Ich.Z - P.Z); }
		auto Feld = [](double V, double V0) { const double Q = fmod(fmod(V - V0, 72) + 72, 72); return FMath::Abs(Q - 36); }; const bool bDrin = Feld(P.X, Leben->X0) < 28 && Feld(P.Z, Leben->Z0) < 28 && Hat((int32)floor((P.X - Leben->X0) / 72), (int32)floor((P.Z - Leben->Z0) / 72)); P.Y = Nach(P.Y, P.bGelaende ? Welt->Boden(P.X, P.Z).By : bDrin ? Leben->YS : Leben->Y, 14, Dt);
		if (P.H <= 0) P.Yaw += WinkelDiff(Ziel, P.Yaw) * (1 - exp(-9 * Dt)); P.Amp = Nach(P.Amp, P.H > 0 ? .7 : Tempo > 0 ? (P.Art == 2 && !Leben->bMiami ? .24 : .52) : 0, 10, Dt); P.Ph += Dt * (Tempo > 0 ? Tempo * 4.6 / P.Gr : 2.2);
	}
}
void FKzLeute::Gang(const FKzPerson& P, float* A, double& Hub) const
{
	const double Auf = P.H > 0 ? 2.3 : P.Schreck > .5 ? 2.5 + sin(P.Ph * 6) * .25 : 0, W = P.Wink > 0 ? 2.7 + sin(P.Wink * 11) * .3 : 0, Rede = P.bFest && Auf == 0 && W == 0 && P.Amp < .05 ? .45 + .4 * sin(P.Ph * .9 + P.Nr) : 0;
	A[0] = (float)fmod(P.Ph, 2 * UE_DOUBLE_PI); A[1] = (float)P.Amp; A[2] = (float)FMath::Max3(Auf, W, Rede); A[3] = (float)Auf; Hub = P.H + FMath::Abs(cos(P.Ph)) * P.Amp * .05;
}
double FKzLeute::Voraus(const FKzAuto& C, double S, double K, double Weit) const { double D = 1e9; if (!bDa) return D; for (const FKzPerson& P : Liste) { if (P.Y > Leben->Y + .09) continue; const double Dx = P.X - C.X, Dz = P.Z - C.Z, F = Dx * S + Dz * K; if (F > 1 && F < Weit && F < D && FMath::Abs(Dx * K - Dz * S) < 2.4) D = F; } return D; }
