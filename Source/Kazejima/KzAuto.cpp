#include "KzAuto.h"
using namespace Kz;

static constexpr double GRAV = 16, HAFT = 1.75, RAD = .93;
static const double GAENGE[7] = { 0, .17, .31, .46, .63, .81, 1.3 };
static double Lage(double V, bool bHand, double Off, double Nass) { return (1 + FMath::Min(V * V, 5600.) * .00011) * (bHand ? 1 + .62 * Weich(8, 36, V) * (1 - Nass) * (1 - Off * .6) : 1); }

void FKzAuto::Einrichten(const FKzWelt& W0) { Einrichten(W0, W0.AutoP, W0.AutoS, W0.AutoTief, 1); }
void FKzAuto::Einrichten(const FKzWelt& W0, const TMap<FString, double>& A, const TMap<FString, double>& B, double Tief0, double Ton0)
{
	Welt = &W0; auto Q = [](const TMap<FString, double>& M, const TCHAR* K, double A) { const double* V = M.Find(K); return V ? *V : A; };
	P = { Q(A, TEXT("acc"), 14), Q(A, TEXT("top"), 70), Q(A, TEXT("grip"), 19), Q(A, TEXT("brake"), 24), Q(A, TEXT("turnR"), 5.2), Q(A, TEXT("offGrip"), .7), Q(A, TEXT("offTop"), .56), Q(A, TEXT("drift"), 1), Q(A, TEXT("lenk"), 1), Q(A, TEXT("nVerb"), .3), Q(A, TEXT("nKraft"), 9), Q(A, TEXT("quer"), 0) != 0 };
	S = { Q(B, TEXT("L"), 4.6), Q(B, TEXT("rw"), .35), Q(B, TEXT("zf"), 1.42), Q(B, TEXT("zr"), -1.25), Q(B, TEXT("tr"), 1.66), Q(B, TEXT("arch"), .4), Q(B, TEXT("mass"), 1500), Q(B, TEXT("lift"), 0), Q(B, TEXT("einschlag"), .44), Q(B, TEXT("quer"), 0) != 0, Q(B, TEXT("tone"), 1) * Ton0, Q(B, TEXT("cyl"), 6), Q(B, TEXT("tw"), .28) }; Tief = Tief0;
}
void FKzAuto::Stellen(double X1, double Z1, double Yaw1, double Y1)
{
	const FKzWelt* W0 = Welt; const FWerte P0 = P; const FMasse S0 = S; const double Na = Nass, T = Tief, Ni = Nitro; const bool bH = bHand, bSp = bSpieler; const int32 Gp = Gruppe; *this = FKzAuto(); Welt = W0; P = P0; S = S0; Nass = Na; Tief = T; Nitro = Ni; bHand = bH; bSpieler = bSp; Gruppe = Gp;
	const FKzBoden Q = Welt->Boden(X1, Z1); X = X1; Z = Z1; Yaw = Yaw1; Y = Yv = FMath::IsNaN(Y1) || Y1 > 9000 ? Q.Y : Y1; Auf = Q.St; if (Auf && Y < Q.Y - .9) Auf = 0; GA = Y;
}
void FKzAuto::Lenken(double Ziel, double Dt, bool bAnalog)
{
	const double R = (bAnalog ? 16 : FMath::Abs(Ziel) < FMath::Abs(Steer) || Ziel * Steer < 0 ? 17 : Misch(9.5, 8, Klemm(Tempo() / 55, 0, 1))) * P.Lenk; Steer += Klemm(Ziel - Steer, -R * Dt, R * Dt); In.Lenk = Steer;
}

void FKzAuto::Schritt(double Dt)
{
	const double Sf = sin(Yaw), Cf = cos(Yaw), Hb = (S.Zf - S.Zr) / 2, Ht = S.Tr / 2, X1 = X, Z1 = Z;
	// Boden unter der Mitte: Rampen und Brücken zählen nur, wenn das Auto wirklich oben ist
	double Of = 0, Sd = 0; FKzBoden Q = Welt->Boden(X1, Z1); const int32 St = Q.St && Q.Y - Y <= (Auf == Q.St ? .9 : FMath::Max(.4, Q.Stufe)) ? Q.St : 0; const double My = St ? Q.Y : Q.By;
	int32 Ra = St > 10000 ? St - 10001 : -1; const double Tp0 = tan(Pitch), Tr0 = tan(Roll); double Ec[4]; bool Frei[4];
	for (int32 i = 0; i < 4; i++)
	{
		const double Lz = i < 2 ? Hb : -Hb, Lx = i % 2 ? -Ht : Ht; Q = Welt->Boden(X1 + Sf * Lz + Cf * Lx, Z1 + Cf * Lz - Sf * Lx); const double Soll = Y + Lz * Tp0 + Lx * Tr0; double Yy = Q.By; int32 Bs = Q.Bs; bool bFrei = false;
		if (Q.St && (St == Q.St ? Q.Y - Soll < 1.2 : Q.Y - Q.By < Q.Stufe && Q.Y - Soll < .7)) { Yy = Q.Y; Bs = Q.S; if (Q.Rampe >= 0) Ra = Q.Rampe; } else if (St && Yy < My + Lz * Tp0 + Lx * Tr0 - .4) bFrei = true;
		Ec[i] = Yy; Frei[i] = bFrei; if (Bs && !bFrei) { Of++; if (Bs == 2) Sd++; else if (Bs == 3) Of--; }
	}
	if (St) for (int32 i = 0; i < 4; i++) if (Frei[i]) { const int32 a = i ^ 1, b = i ^ 2, c = i ^ 3; if (!Frei[a] && !Frei[b] && !Frei[c]) Ec[i] = Ec[a] + Ec[b] - Ec[c]; else Ec[i] = My + (i < 2 ? Hb : -Hb) * Tp0 + (i % 2 ? -Ht : Ht) * Tr0; Frei[i] = false; }
	Auf = St; const double a = Ec[0], b = Ec[1], c = Ec[2], d = Ec[3], Gy = (a + b + c + d) / 4, Tp = atan2((a + b - c - d) / 2, 2 * Hb), Tr = Klemm(atan2((a + c - b - d) / 2, 2 * Ht), -.6, .6);
	double F = Vx * Sf + Vz * Cf, L = Vx * Cf - Vz * Sf;

	// hoch und runter: Boden, Kuppen, Sprünge
	const bool bWar = bBoden; const double Hang = F * tan(Tp) + L * tan(Tr), Rate = (Gy - GA) / Dt; GA = Gy;
	double Gv = Klemm(Hang > 1 ? FMath::Min(Hang, Rate > Hang * 1.6 + 4 ? 1.5 : FMath::Max(0., Rate) + 1) : Hang, -32, 32);
	if (Ra < 0) GB = Gv; else if (Gv > 1)
	{
		const FKzRampe& R = Welt->Rampen[Ra]; const double U = (X1 - R.X) * R.S + (Z1 - R.Z) * R.C, Vu = Vx * R.S + Vz * R.C, Ws = Vorz(Vu); double M = 0; for (const double e : { 0., .7, 1.4, 2. }) M = FMath::Max(M, (R.Hoehe(U + Ws * (e + .3)) - R.Hoehe(U + Ws * (e - .3))) / .6); Gv = FMath::Min(Gv, FMath::Max(M * FMath::Abs(Vu), GB) + 1);
	}
	Vy -= GRAV * Dt; Y += Vy * Dt; const double Gap = Y - Gy; E *= exp(-20 * Dt);
	if (bWar && Gap > 0 && Gap < .7 && Vy - Gv < 6) { E = Klemm(E + Gap, -.12, .2); Y = Gy; Vy = Gv; }
	else if (Gap <= 0)
	{
		E = Klemm(E + Gap, -.12, .2); const double Hit = Gv - Vy; Y = Gy; if (Vy < Gv) Vy = Gv; bBoden = true; if (!bWar) { Bvh -= FMath::Min(Hit, 16.) * .16; LandV = Hit; LandLuft = Luft; Weit = Laenge(X - AbX, Z - AbZ); Luft = 0; if (Hit > 15) F *= .94; }
	}
	else { if (bWar) { AbX = X; AbZ = Z; } bBoden = false; Luft += Dt; }

	Of /= 4; Sd /= 4; Off = bBoden ? Of : 0; SandK = Sd; const double Av = FMath::Abs(F), Sp = Laenge(F, L), Gas = In.Gas, Brk = In.Bremse;
	/* Nitro zündet nur bei vollem Tank. Wer loslässt oder ihn leer fährt, muss warten, bis er wieder voll ist */ bNOn = In.bNitro && Gas > 0 && F > 2 && (bNOn ? Nitro > 0 : Nitro >= 1); if (bNOn) Nitro = FMath::Max(0., Nitro - Dt * P.NVerb * 2.2); else Nitro = FMath::Min(1., Nitro + Dt / 60);
	const double Top = P.Top * (1 - Off * (1 - P.OffTop)) * (bNOn ? 1.2 : 1), R = Av / P.Top; const int32 G = Gang;
	if (Schalt > 0) Schalt -= Dt; else if (G < 6 && R > GAENGE[G] * .99 && Gas > 0) { Gang++; Schalt = .16; } else if (G > 1 && R < GAENGE[G - 1] * .8) { Gang--; Schalt = .09; }
	const double Lo = GAENGE[Gang - 1] * .55, Rt = Klemm((R - Lo) / (GAENGE[Gang] - Lo), 0, 1.06), Fr = !bBoden || Dr > .5 ? .25 * Gas : 0; Rpm = Nach(Rpm, Schalt > 0 ? .38 + Rt * .3 : Klemm(.22 + Rt * .78 + Fr + (Av < 3 ? Gas * .3 : 0), .14, 1.04), Schalt > 0 ? 16 : 10, Dt);

	// Burnout: im Stand Gas und Bremse (oder Handbremse) zusammen
	const bool bBo = bHand && bBoden && Gas > .5 && (Brk > .5 || In.bHand) && !bWasser && Sp < (Bo > .25 ? 7.5 : 3.5); Bo = bBo ? FMath::Min(1., Bo + Dt * 3.2) : FMath::Max(0., Bo - Dt * 2.2); double A = 0;
	if (bBo)
	{
		const double Wz = Steer * 3.4 * Bo; W += (Wz - W) * (1 - exp(-5 * Dt)); Dr = 0; Beta = 0; Gang = 1; bNOn = false; F += (FMath::Abs(Steer) * 1.1 - F) * (1 - exp(-6 * Dt)); L += (-W * S.Zf * .85 - L) * (1 - exp(-9 * Dt)); Ay = W * 5; A = 5 + sin(Spin * 1.7) * 3; Rpm = Nach(Rpm, .9 + FMath::FRand() * .12, 9, Dt);
	}
	else if (bBoden)
	{
		const double Grip = P.Grip * (1 - Of * (1 - (bHand ? FMath::Max(.84, P.OffGrip) : P.OffGrip))) * (1 - Sd * .12) * (1 - Of * Nass * (1.45 - P.OffGrip) * .42), WetGrip = 1 - .38 * Nass; const bool bLeer = Gas == 0 && Brk == 0; const double AbsS = FMath::Abs(Steer);
		if (Gas > 0) { if (F < -1) A += P.Brake; else { const double K = F / Top; if (K < 1) A += P.Acc * Gas * (1 - .35 * Nass * Weich(16, 5, F) * (1 - Of)) * (Schalt > 0 ? .3 : 1) * (1 - pow(FMath::Max(0., K), 2.4)) * (1 - Of * (.25 + .16 * Nass * (1.45 - P.OffGrip))); if (bNOn) A += P.NKraft * Klemm(1.6 - K * 1.5, 0, 1); } }
		if (bSpieler && Gas > 0 && Dr < .3) A -= Misch(8, 9, Nass) * Weich(.6, 1, AbsS) * Weich(18, 34, F); // Kurvenhilfe
		if (F > Top) A -= (F - Top) * .8;
		if (Brk > 0) { if (F > 1) A -= P.Brake * Brk * (1 - Of * (.3 + .2 * Nass)) * (1 - .4 * Nass); else A -= P.Acc * .6 * Brk * Klemm(1 + F / 13, 0, 1); }
		if (In.bHand && Av > .3) A -= Vorz(F) * 6.5;
		A -= F * (.012 + .1 * Of * (1 - P.OffTop) * 1.6) + (bLeer ? Vorz(F) * FMath::Min(1., Av) * 1.6 : 0);
		if (bLeer && Av < .8) F *= exp(-7 * Dt); else A -= GRAV * .6 * sin(Tp);
		F += A * Dt;

		// seitlich: Grip und Drift
		const double Be = atan2(L, FMath::Max(Av, 2.5)); Beta = Be; const bool bHold = Gas > .25 && AbsS > .3 && Sp > 9;
		if (In.bHand && Av > 6) Dr = FMath::Min(1., Dr + Dt * 6);
		else if (bHand && Nass > .4 && Dr < .32 + Of * .16 && F > 12 - Of * 5 && AbsS > .7 - Of * .25 && (Gas > .8 || Brk > .6)) Dr = FMath::Min(.32 + Of * .16, Dr + Dt * (.75 + Of * .9) * Nass);
		else if (bHand && Ueb >= 1 && Dr < Misch(.5, .38, Nass)) Dr = FMath::Min(Misch(.5, .38, Nass), FMath::Max(.12, Dr) + Dt * 2.6);
		else if (bHand && P.bQuer && Gas > .5 && Brk < .5 && F > 8 && Dr < .72 && AbsS > (Dr > .1 ? .4 : .58) && !(Not > 0 && AbsS - Not < .45)) Dr = FMath::Min(.72, Dr + Dt * 1.7);
		else Dr = FMath::Max(0., Dr - Dt * (bHold ? .16 / P.Drift : Ueb > 0 ? 4.5 : 2.6) * (1 - .4 * Nass));
		if (bHand) { const bool bVoll = AbsS > .82 && F > 15 && !(Not > 0 && AbsS - Not < .45); Ueb = bVoll ? FMath::Min(1., Ueb + Dt * (Brk > .5 ? 1.5 : .85)) : FMath::Max(0., Ueb - Dt * 3.5); }
		const double D = Weich(.12, .5, Dr), Gl = Grip * WetGrip * Misch(HAFT * Lage(Av, bHand, Of, Nass), In.bHand ? .56 : bHand ? Misch(1.55 * Lage(Av, true, Of, Nass), 1.75, Nass) : .88, D), Fl = Klemm(-L * Misch(Misch(bHand ? 21 : 17, 5.5, Nass), 11, D), -Gl, Gl);
		const double K = FMath::Min(1 / P.TurnR, Grip * WetGrip * HAFT * Lage(F, bHand, Of, Nass) * 1.05 / (F * F + 1)) * (bSpieler ? 1 + (bHand ? .28 : .14) * Brk + (bHand && Gas == 0 ? .08 : 0) : 1), Al = Weich(3, 12, Sp) * (F >= 0 ? 1 : -1);
		const double Ls = bHand ? Vorz(Steer) * pow(AbsS, 1.2) : Steer, Kk = bHand ? FMath::Min(K, 2.5 / FMath::Max(1., Av)) : K; double Wt = Ls * F * Kk + Be * Al * 1.5 + (FMath::Abs(Be) > .7 ? (Be - Vorz(Be) * .7) * 5 * Al : 0);
		if (D > 0) Wt = Misch(Wt, Fl * cos(Be) / FMath::Max(6., Sp) + (Be + Steer * (.5 + .13 * P.Drift) * (In.bHand ? 1.15 : 1) * Weich(5, 16, Sp)) * 3.4, D);
		W += (Wt - W) * (1 - exp(-(D > .3 ? 8 : bHand ? Misch(22, 16, Nass) : 16) * Dt)); const double S0 = Laenge(F, L); L += Fl * Dt;
		if (D > 0 && !In.bHand) { const double Qk = Misch(1, S0 / FMath::Max(.1, Laenge(F, L)), D * .55); if (Qk > 1 && Qk < 1.05) { F *= Qk; L *= Qk; } } Ay = W * F;
	}
	else { W = W * exp(-.35 * Dt) + Steer * 1.1 * Dt; Ay = 0; }
	if (bWasser) { const double Qk = exp(-3.2 * Dt); F *= Qk; L *= Qk; }
	Ax = Nach(Ax, A, 9, Dt); Vf = F; Vl = L; Vx = Sf * F + Cf * L; Vz = Cf * F - Sf * L; Yaw += W * Dt; X += Vx * Dt; Z += Vz * Dt;
	if (bBoden) { const double K = 1 - exp(-34 * Dt); Pitch += (Tp - Pitch) * K; Roll += (Tr - Roll) * K; }
	else { Pitch += (Klemm(atan2(Vy, FMath::Max(Sp, 9.)) * .6, -.55, .5) - Pitch) * (1 - exp(-1.7 * Dt)); Roll *= exp(-1.4 * Dt); }
	bWasser = Y < -.7; if (TrefferT > 0) TrefferT -= Dt;
}

void FKzAuto::Stoss(double Nx, double Nz, double Pen, double Of)
{
	X += Nx * Pen; Z += Nz * Pen; const double Vn = Vx * Nx + Vz * Nz; if (Vn >= 0) return; Vx -= 1.22 * Vn * Nx; Vz -= 1.22 * Vn * Nz;
	const double Tx = -Nz, Tz = Nx, Vt = Vx * Tx + Vz * Tz, F = Vorz(Vt) * FMath::Min(FMath::Abs(Vt), -Vn * .2); Vx -= F * Tx; Vz -= F * Tz; const double Sq = Nx * cos(Yaw) - Nz * sin(Yaw); W += Klemm(Of * Sq * -Vn * .09, -2.4, 2.4);
	if (Vn < -2.5) { Bvr += Sq * Vn * .02; if (TrefferT <= 0) { TrefferT = .16; StossV = FMath::Max(StossV, -Vn); StossX = X - Nx; StossY = Y + .6; StossZ = Z - Nz; } }
}
void FKzAuto::Hindernisse()
{
	const double Sf = sin(Yaw), Cf = cos(Yaw), L = S.L * .34;
	for (const double Of : { L, 0., -L })
	{
		const double Cx = X + Sf * Of, Cz = Z + Cf * Of; const auto* Li = Welt->Hindernisse(Cx, Cz); if (!Li) continue;
		for (const FKzHindernis* O : *Li)
		{
			if (Y > O->Oben || Y < O->Unten || (O->Gruppe && O->Gruppe != Gruppe)) continue; double Nx, Nz, Pen;
			if (O->T == 0) { Nx = Cx - O->A; Nz = Cz - O->B; const double D = Laenge(Nx, Nz), R = RAD + O->C; if (D >= R || D < 1e-4) continue; Nx /= D; Nz /= D; Pen = R - D; }
			else if (O->T == 1)
			{
				const double C = O->E, Si = O->F, Hx = O->C, Hz = O->D, Dx = Cx - O->A, Dz = Cz - O->B, Lx = Dx * C - Dz * Si, Lz = Dx * Si + Dz * C, Qx = Klemm(Lx, -Hx, Hx), Qz = Klemm(Lz, -Hz, Hz); double Axx = Lx - Qx, Az = Lz - Qz; const double D = Laenge(Axx, Az); if (D >= RAD) continue;
				if (D < 1e-5) { const double Ex = Hx - FMath::Abs(Lx), Ez = Hz - FMath::Abs(Lz); if (Ex < Ez) { Axx = Lx < 0 ? -1 : 1; Az = 0; Pen = Ex + RAD; } else { Axx = 0; Az = Lz < 0 ? -1 : 1; Pen = Ez + RAD; } } else { Axx /= D; Az /= D; Pen = RAD - D; }
				Nx = Axx * C + Az * Si; Nz = -Axx * Si + Az * C;
			}
			else { const double Ex = O->C - O->A, Ez = O->D - O->B, T = Klemm(((Cx - O->A) * Ex + (Cz - O->B) * Ez) / (Ex * Ex + Ez * Ez), 0, 1); Nx = Cx - O->A - Ex * T; Nz = Cz - O->B - Ez * T; const double D = Laenge(Nx, Nz), R = RAD + O->E; if (D >= R || D < 1e-4) continue; Nx /= D; Nz /= D; Pen = R - D; }
			Stoss(Nx, Nz, Pen, Of);
		}
	}
	for (int32 k = 0; k < Welt->Rampen.Num(); k++) // Rampen haben feste Wände: hinauf nur über das flache Ende
	{
		const FKzRampe& R = Welt->Rampen[k]; if (Auf == 10001 + k || FMath::Abs(X - R.X) > R.R + 3 || FMath::Abs(Z - R.Z) > R.R + 3) continue;
		for (const double Of : { L, 0., -L })
		{
			const double Dx = X + Sf * Of - R.X, Dz = Z + Cf * Of - R.Z, U = Dx * R.S + Dz * R.C, V = Dx * R.C - Dz * R.S, Hw = R.W / 2, Hl = R.L / 2, Qu = Klemm(U, -Hl, Hl), Qv = Klemm(V, -Hw, Hw); double Nu = U - Qu, Nv = V - Qv, Pen; const double D = Laenge(Nu, Nv); if (D >= RAD) continue;
			const double H = R.Hoehe(Qu); if (H - Y - Of * tan(Pitch) < R.Stufe(Qu) || H - Welt->Boden(R.X + Qu * R.S + Qv * R.C, R.Z + Qu * R.C - Qv * R.S).By < R.Stufe(Qu)) continue;
			if (D > 1e-4) { Nu /= D; Nv /= D; Pen = RAD - D; } else { const double ES = Hw - FMath::Abs(V), EE = R.Top != 0 ? 1e9 : Hl - U; if (ES < EE) { Nu = 0; Nv = V < 0 ? -1 : 1; Pen = ES + RAD; } else { Nu = 1; Nv = 0; Pen = EE + RAD; } }
			Stoss(Nu * R.S + Nv * R.C, Nu * R.C - Nv * R.S, FMath::Min(Pen, .14), Of);
		}
	}
}

/* Umwerfbares wegschleudern */
static double DingTreffen(FKzWelt& Welt, int32 I, double Vx, double Vz, double Nx, double Nz, TArray<int32>& Wach)
{
	const double Sp = Laenge(Vx, Vz); if (Sp < 1.5) return 0; FKzDing& O = Welt.Dinge[I]; const FKzDingArt& T = Welt.DingArten[O.Art]; const double K = .55 + FMath::FRand() * .5; if (!O.bAn) { O.bAn = true; Wach.Add(I); }
	O.T = 0; O.V = FVector(Vx * K + Nx * Sp * .25, T.Hoch * (.4 + FMath::FRand() * .5) + Sp * T.Flug, Vz * K + Nz * Sp * .25); const double A = FMath::Min(14., Sp * .45) * T.Dreh; O.W = FVector((FMath::FRand() - .5) * A + Vz * .15, (FMath::FRand() - .5) * A, (FMath::FRand() - .5) * A - Vx * .15); return T.Verlust;
}
void FKzAuto::Dinge(FKzWelt& Wl, TArray<int32>& Wach, bool bIch)
{
	const double Sf = sin(Yaw), Cf = cos(Yaw), L = S.L * .34; double Loss = 0;
	auto Test = [&](int32 I, double Cx, double Cz)
	{
		const FKzDing O = Wl.Dinge[I]; const FKzDingArt& T = Wl.DingArten[O.Art]; const double Dx = O.Px - Cx, Dz = O.Pz - Cz, R = RAD + T.R * O.Gr; if (Dx * Dx + Dz * Dz > R * R || FMath::Abs(O.Py - Y - .4) > 1.5) return; double D = Laenge(Dx, Dz); if (D == 0) D = 1;
		const double V = DingTreffen(Wl, I, Vx, Vz, Dx / D, Dz / D, Wach); if (V == 0) return; bDing = true; Loss = FMath::Max(Loss, V);
		if (T.bHaufen) if (const auto* N = Wl.DingeBei(O.X, O.Z)) for (const int32 J : *N) { const FKzDing& E2 = Wl.Dinge[J]; if (!E2.bAn && E2.Art == O.Art && Laenge(E2.Px - O.Px, E2.Pz - O.Pz) < 1.9) DingTreffen(Wl, J, Vx * .3, Vz * .3, Dx / D, Dz / D, Wach); }
	};
	for (const double Of : { L, -L }) { const double Cx = X + Sf * Of, Cz = Z + Cf * Of; if (const auto* N = Wl.DingeBei(Cx, Cz)) for (const int32 I : *N) if (!Wl.Dinge[I].bAn) Test(I, Cx, Cz); if (!bIch) continue; const TArray<int32> W0 = Wach; for (const int32 I : W0) if (Wl.Dinge[I].T > .5) Test(I, Cx, Cz); }
	if (Loss > 0) { Vx *= 1 - Loss; Vz *= 1 - Loss; }
}

double FKzAuto::Kurvenlage(double V, double N) { return Lage(V, true, 0, N); }
double FKzAuto::KurveMax(double V, bool bVonHand) const { return FMath::Min(1 / P.TurnR, P.Grip * (1 - .38 * Nass) * HAFT * Lage(V, bVonHand, 0, Nass) * 1.05 / (V * V + 1)); }
void FKzAuto::Paare(const TArray<FKzAuto*>& L)
{
	for (int32 i = 0; i < L.Num(); i++) for (int32 j = i + 1; j < L.Num(); j++)
	{
		FKzAuto& A = *L[i], & B = *L[j]; const double Dx = B.X - A.X, Dz = B.Z - A.Z; if (Dx * Dx + Dz * Dz > 30 || FMath::Abs(A.Y - B.Y) > 1.5) continue;
		const double La = A.S.L * .33, Lb = B.S.L * .33; double Best = 0, Nx = 0, Nz = 0, Oa = 0, Ob = 0;
		for (const double p : { La, 0., -La }) for (const double q : { Lb, 0., -Lb }) { const double Ex = B.X + sin(B.Yaw) * q - A.X - sin(A.Yaw) * p, Ez = B.Z + cos(B.Yaw) * q - A.Z - cos(A.Yaw) * p, D = Laenge(Ex, Ez), Pen = 2 * RAD - D; if (Pen > Best && D > .01) { Best = Pen; Nx = Ex / D; Nz = Ez / D; Oa = p; Ob = q; } }
		if (Best == 0) continue; const double Ma = A.S.Masse, Mb = B.S.Masse, T = Ma + Mb; A.X -= Nx * Best * Mb / T; A.Z -= Nz * Best * Mb / T; B.X += Nx * Best * Ma / T; B.Z += Nz * Best * Ma / T;
		const double Vn = (B.Vx - A.Vx) * Nx + (B.Vz - A.Vz) * Nz; if (Vn >= 0) continue; const double J = -1.28 * Vn / (1 / Ma + 1 / Mb); A.Vx -= J / Ma * Nx; A.Vz -= J / Ma * Nz; B.Vx += J / Mb * Nx; B.Vz += J / Mb * Nz;
		const double Sa = -(Nx * cos(A.Yaw) - Nz * sin(A.Yaw)), Sb = Nx * cos(B.Yaw) - Nz * sin(B.Yaw); A.W += Klemm(Oa * Sa * J / Ma * .11, -1.6, 1.6); B.W += Klemm(Ob * Sb * J / Mb * .11, -1.6, 1.6);
		if (Vn < -2) for (FKzAuto* C : { &A, &B }) if (C->TrefferT <= 0) { C->TrefferT = .2; C->StossV = FMath::Max(C->StossV, -Vn * .8); C->StossX = (A.X + B.X) / 2; C->StossY = (A.Y + B.Y) / 2 + .6; C->StossZ = (A.Z + B.Z) / 2; }
	}
}

/* Aussehen nachführen: Federung, Räder, Lenkeinschlag */
void FKzAuto::Bild(double Dt)
{
	const double Sy = sin(Yaw), Cy = cos(Yaw), Tp = tan(Pitch), Tr = tan(Roll), Y0 = Y + E; double Rd[4], Need = 0; int32 n = 0;
	auto Tauch = [&](double Lx, double Lz, double Fr) { const FKzBoden Q = Welt->Boden(X + Sy * Lz + Cy * Lx, Z + Cy * Lz - Sy * Lx); return (Q.St && Q.St != Auf && Q.Y - Q.By > .4 ? Q.By : Q.Y) - (Y0 + Lz * Tp + Lx * Tr + Fr); };
	for (const double Lz : { S.Zf, S.Zr }) for (const double Lx : { S.Tr / 2, -S.Tr / 2 }) { const double D = Tauch(Lx, Lz, 0); Rd[n++] = D; Need = FMath::Max(Need, D - .03); }
	Need = FMath::Min(1.2, FMath::Max(Need, FMath::Max(Tauch(0, S.L / 2, .2), Tauch(0, -S.L / 2, .2)))); Hub = Misch(Hub, Need, 1 - exp((Need > Hub ? -32 : -12) * Dt)); Yv = Y0 + Hub;
	const int32 N = FMath::Min(4, FMath::Max(1, (int32)ceil(Dt / .008))); const double h = Dt / N;
	for (int32 i = 0; i < N; i++) { Bvr += ((Klemm(Ay * .0042, -.085, .085) - Br) * 130 - Bvr * 13) * h; Br += Bvr * h; Bvp += ((Klemm(-Ax * .0034, -.05, .085) - Bp) * 120 - Bvp * 12) * h; Bp += Bvp * h; Bvh += (-Bh * 150 - Bvh * 13) * h; Bh = Klemm(Bh + Bvh * h, -.14, .12); }
	const double Fr = S.Arch - S.Rw + .05 - Tief, B = FMath::Max(Bh, -Fr * .6), Ne = FMath::Abs(Br) * S.Tr / 2 + FMath::Abs(Bp) * S.Zf, Q = FMath::Min(1., FMath::Max(0., Fr + B) / FMath::Max(.001, Ne)), Ro = Br * Q, Ni = Bp * Q;
	Karosse = NachUnreal(Ni, 0, Ro, Ro * .6, B - Tief, -Ni * .6);
	Spin = fmod(Spin + (Bo > .05 ? 26 * Bo : In.bHand && bBoden ? 0 : Vf + (Dr > .4 ? In.Gas * 14 : 0)) / S.Rw * Dt, 2 * UE_DOUBLE_PI);
	LenkBild = Steer * Misch(S.Einschlag, .16, Klemm(FMath::Abs(Vf) / 40, 0, 1)) * (S.bQuer ? 1 - .9 * Weich(.12, .4, FMath::Abs(Beta)) : 1) + (FMath::Abs(Beta) > .15 && Vf > 5 ? Klemm(Beta * (S.bQuer ? .8 : .55), S.bQuer ? -.52 : -.3, S.bQuer ? .52 : .3) : 0);
	for (int32 i = 0; i < 4; i++) { if (i < 2) RadX[i] = fmod(RadX[i] + Vf / S.Rw * Dt, 2 * UE_DOUBLE_PI); else RadX[i] = Spin; RadY[i] = Nach(RadY[i], S.Rw + (bBoden ? Klemm(Rd[i] - Hub, -.08, .03) : -.06), 24, Dt); }
}
