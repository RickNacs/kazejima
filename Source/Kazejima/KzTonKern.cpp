#include "KzTonKern.h"
#include "Dom/JsonObject.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonSerializer.h"

static double Linear(double Db) { return FMath::Pow(10., Db / 20); }
static constexpr double SCHWELLE = -14, KNIE = 30, VERH = 5;
static double KnieKurve(double X, double K) { const double T = Linear(SCHWELLE); return X < T ? X : T + (1 - FMath::Exp(-K * (X - T))) / K; }

bool FKzTonKern::Laden(const FString& Ordner)
{
	FString T; TSharedPtr<FJsonObject> J; TArray<uint8> B; if (!FFileHelper::LoadFileToString(T, *(Ordner / TEXT("ton.json"))) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J) || !FFileHelper::LoadFileToArray(B, *(Ordner / TEXT("ton.bin")))) return false;
	for (const auto& P : J->Values)
	{
		const auto O = P.Value->AsObject(); const FString Name(P.Key); FKlang K; K.N = O->GetIntegerField(TEXT("n")); K.Sr = O->GetNumberField(TEXT("sr")); double S; if (O->TryGetNumberField(TEXT("schleife"), S)) K.Schleife = (int32)S; const double V = O->GetNumberField(TEXT("vol")) / 32000; const int16* Q = reinterpret_cast<const int16*>(B.GetData() + (int64)O->GetNumberField(TEXT("off")));
		K.D.SetNumUninitialized(K.N + 1); for (int32 i = 0; i < K.N; i++) K.D[i] = (float)(Q[i] * V); K.D[K.N] = K.Schleife >= 0 ? K.D[K.Schleife] : 0; const int32 I = Klaenge.Add(MoveTemp(K)); Namen.Add(Name, I); if (Name.StartsWith(TEXT("motor"))) Motoren.Add(FCString::Atoi(*Name.Mid(5)), I);
	}
	KMusik = Namen.FindRef(TEXT("musik")); KHupe = Namen.FindRef(TEXT("hupe")); if (const int32* Q = Namen.Find(TEXT("klub"))) KKlub = *Q; if (const int32* Q = Namen.Find(TEXT("sakura"))) KMenue = *Q; FRandomStream R(4711); Rausch.SetNumUninitialized(96001); for (float& F : Rausch) F = R.FRandRange(-1.f, 1.f); Rausch[96000] = Rausch[0];
	// Kompressor wie im Browser: Schwelle -14 dB, weiches Knie 30 dB, Verhältnis 5
	auto Steigung = [](double K) { const double X = Linear(SCHWELLE + KNIE), X2 = X * 1.001; return (20 * log10(KnieKurve(X2, K)) - 20 * log10(KnieKurve(X, K))) / (20 * log10(X2) - 20 * log10(X)); };
	double A = .1, E = 10000; for (int32 i = 0; i < 40; i++) { const double M = sqrt(A * E); if (Steigung(M) < 1 / VERH) E = M; else A = M; } KnieK = sqrt(A * E); Ausgleich = pow(1 / KnieKurve(1, KnieK), .6);
	return Motoren.Num() == 5 && Klaenge.Num() > 12;
}
void FKzTonKern::FFilter::Tief(double F, double Q, double Sr) { const double W = 2 * UE_DOUBLE_PI * FMath::Min(F, Sr * .49) / Sr, A = sin(W) / (2 * pow(10., Q / 20)), C = cos(W), N = 1 / (1 + A); B0 = (1 - C) / 2 * N; B1 = 2 * B0; B2 = B0; A1 = -2 * C * N; A2 = (1 - A) * N; }
void FKzTonKern::FFilter::Hoch(double F, double Q, double Sr) { const double W = 2 * UE_DOUBLE_PI * FMath::Min(F, Sr * .49) / Sr, A = sin(W) / (2 * pow(10., Q / 20)), C = cos(W), N = 1 / (1 + A); B0 = (1 + C) / 2 * N; B1 = -2 * B0; B2 = B0; A1 = -2 * C * N; A2 = (1 - A) * N; }
void FKzTonKern::FFilter::Band(double F, double Q, double Sr) { const double W = 2 * UE_DOUBLE_PI * FMath::Min(F, Sr * .49) / Sr, A = sin(W) / (2 * Q), N = 1 / (1 + A); B0 = A * N; B1 = 0; B2 = -B0; A1 = -2 * cos(W) * N; A2 = (1 - A) * N; }
double FKzTonKern::Rauschen(double& P, double Schritt) { P += Schritt; if (P >= 96000) P -= 96000; const int32 i = (int32)P; const double t = P - i; return Rausch[i] + (Rausch[i + 1] - Rausch[i]) * t; }

void FKzTonKern::MotorLauf(FMotor& M, const FKzMotorWert& Z, bool bVoll, double* L, double* R, int32 n, double Sr)
{
	if (M.Zyl != Z.Zyl) { if (M.Laut < .002) { M.Zyl = Z.Zyl; M.Pa = M.Pb = 0; M.Rate = Z.Rate; M.Tief = Z.Tief; M.Seite = Z.Seite; M.F = M.Fb = FFilter(); } }
	const double Zl = M.Zyl == Z.Zyl ? Z.Laut : 0, Dt = n / Sr, L0 = M.Laut; auto G = [Dt](double& A, double B, double T) { A += (B - A) * (1 - exp(-Dt / T)); }; G(M.Rate, Z.Rate, .03); G(M.Tief, Z.Tief, .05); G(M.Laut, Zl, .04); M.Seite = Z.Seite;
	const int32* I = Motoren.Find(M.Zyl); if (!I || (L0 < 1e-5 && M.Laut < 1e-5)) return; const FKlang& K = Klaenge[*I]; M.F.Tief(M.Tief, .8, Sr); if (bVoll) M.Fb.Tief(210, .9, Sr); const double Sa = M.Rate * K.Sr / Sr, Sb = Sa * .5, W = (M.Seite + 1) * UE_DOUBLE_PI / 4, Gl = bVoll ? 1 : cos(W), Gr = bVoll ? 1 : sin(W);
	auto Hol = [&K](double& P, double S) { P += S; while (P >= K.N) P -= K.N; const int32 i = (int32)P; return K.D[i] + (K.D[i + 1] - K.D[i]) * (P - i); };
	for (int32 i = 0; i < n; i++) { double V = M.F.Lauf(tanh(Hol(M.Pa, Sa) * 2.4) * .8); if (bVoll) V += .55 * M.Fb.Lauf(Hol(M.Pb, Sb)); V *= L0 + (M.Laut - L0) * (i + 1) / n; L[i] += V * Gl; R[i] += V * Gr; }
}

void FKzTonKern::Rechnen(float* Aus, int32 Rahmen, int32 Kanaele, double Sr)
{
	{ FScopeLock Lo(&Schloss); Ziel = Neu; for (const auto& A : Auftraege) if (Stimmen.Num() < 24) Stimmen.Add({ A.Key, 0, A.Value }); Auftraege.Reset(); }
	constexpr int32 BL = 64; double L[BL], R[BL], S[BL]; float Hoch = 0;
	for (int32 a = 0; a < Rahmen; a += BL)
	{
		const int32 n = FMath::Min(BL, Rahmen - a); const double Dt = n / Sr; auto G = [Dt](double& A, double B, double T) { const double V = A; A += (B - A) * (1 - exp(-Dt / T)); return V; }; FMemory::Memzero(L); FMemory::Memzero(R); FMemory::Memzero(S);
		MotorLauf(Ich, Ziel.Ich, true, L, R, n, Sr); for (int32 k = 0; k < 4; k++) MotorLauf(Andere[k], Ziel.Andere[k], false, L, R, n, Sr);
		// Rauschen für Reifen, Wind, Rollen und Nitro
		const double Re0 = G(Reifen, Ziel.Reifen, .05), Wi0 = G(Wind, Ziel.Wind, .1), Ro0 = G(Rollen, Ziel.Rollen, .06), Ni0 = G(Nitro, Ziel.Nitro, .07), Hu0 = G(Hupe, Ziel.Hupe, .012), Rg0 = G(Regen, Ziel.Regen, .25), Ge0 = G(Ger, Ziel.Geraeusche, .03), Mu0 = G(Mus, Ziel.Musik, .08); const double Q = 48000 / Sr; Fr0.Band(Ziel.Rf0, 7, Sr); Fr1.Band(Ziel.Rf1, 9, Sr); Fw.Tief(Ziel.WindF, .4, Sr); Fro.Tief(130, 1.2, Sr); Fn.Band(2300, .7, Sr); Fh.Hoch(2600, .3, Sr); Fb.Band(620, .5, Sr); const FKlang& H = Klaenge[KHupe];
		for (int32 i = 0; i < n; i++)
		{
			const double t = (i + 1.) / n; auto M = [t](double A, double B) { return A + (B - A) * t; }; const double A = Rauschen(Pr[0], .9 * Q), B = Rauschen(Pr[1], .9 * Q); S[i] += (Fr0.Lauf(A) + Fr1.Lauf(B)) * M(Re0, Reifen) + Fw.Lauf(Rauschen(Pr[2], .8 * Q)) * M(Wi0, Wind) + Fro.Lauf(Rauschen(Pr[3], .5 * Q)) * M(Ro0, Rollen) + Fn.Lauf(Rauschen(Pr[4], 1.1 * Q)) * M(Ni0, Nitro);
			if (Regen > 1e-4) S[i] += (Fh.Lauf(Rauschen(Pr[5], .95 * Q)) * .5 + Fb.Lauf(Rauschen(Pr[6], .6 * Q))) * M(Rg0, Regen);
			if (Hupe > 1e-4) { PHupe += H.Sr / Sr; while (PHupe >= H.N) PHupe -= H.N; const int32 q = (int32)PHupe; S[i] += (H.D[q] + (H.D[q + 1] - H.D[q]) * (PHupe - q)) * M(Hu0, Hupe); }
		}
		for (int32 k = Stimmen.Num() - 1; k >= 0; k--) { FStimme& V = Stimmen[k]; const FKlang& K = Klaenge[V.K]; const double Sc = K.Sr / Sr; for (int32 i = 0; i < n && V.P < K.N - 1; i++) { const int32 q = (int32)V.P; S[i] += (K.D[q] + (K.D[q + 1] - K.D[q]) * (V.P - q)) * V.Laut; V.P += Sc; } if (V.P >= K.N - 1) Stimmen.RemoveAtSwap(k); }
		const int32 Mk[3] = { KMusik, KKlub, KMenue }, Nr = Ziel.bMenue && KMenue >= 0 ? 2 : Ziel.bKlub && KKlub >= 0 ? 1 : 0; double Wm0[3]; for (int32 k = 0; k < 3; k++) { if (k == Nr && WMu[k] < 1e-4) PMu[k] = 0; Wm0[k] = G(WMu[k], k == Nr ? 1 : 0, .15); } // drei Stücke, weich überblendet; jedes fängt vorn an
		for (int32 i = 0; i < n; i++)
		{
			const double t = (i + 1.) / n, Ge = Ge0 + (Ger - Ge0) * t; double Mw = 0; if (Mus > 1e-4) for (int32 k = 0; k < 3; k++) if (Mk[k] >= 0 && WMu[k] > 1e-4) { const FKlang& M = Klaenge[Mk[k]]; double& P = PMu[k]; const int32 q = (int32)P; Mw += (M.D[q] + (M.D[q + 1] - M.D[q]) * (P - q)) * (Mu0 + (Mus - Mu0) * t) * (Wm0[k] + (WMu[k] - Wm0[k]) * t); P += M.Sr / Sr; if (P >= M.N) P -= M.N - FMath::Max(0, M.Schleife); }
			double Vl = ((L[i] + S[i]) * Ge + Mw) * .9, Vr = ((R[i] + S[i]) * Ge + Mw) * .9; const double Pe = FMath::Max(FMath::Abs(Vl), FMath::Abs(Vr)); Druck = Pe > Druck ? Druck + (Pe - Druck) * (1 - exp(-1 / (.003 * Sr))) : Druck * exp(-1 / (.25 * Sr)) ; const double X = Druck, Y = X <= Linear(SCHWELLE) ? 1 : (X < Linear(SCHWELLE + KNIE) ? KnieKurve(X, KnieK) / X : KnieKurve(Linear(SCHWELLE + KNIE), KnieK) * pow(X / Linear(SCHWELLE + KNIE), 1 / VERH) / X), Ga = Y * Ausgleich;
			Vl = FMath::Clamp(Vl * Ga, -1., 1.); Vr = FMath::Clamp(Vr * Ga, -1., 1.); Hoch = FMath::Max3(Hoch, (float)FMath::Abs(Vl), (float)FMath::Abs(Vr)); float* O = Aus + (a + i) * Kanaele; if (Kanaele == 1) O[0] = (float)((Vl + Vr) / 2) * Endlaut; else { O[0] = (float)Vl * Endlaut; O[1] = (float)Vr * Endlaut; for (int32 c = 2; c < Kanaele; c++) O[c] = 0; }
		}
	}
	Schlag = Ziel.bKlub && Mus > 1e-3 && WMu[1] > .5 ? PMu[1] / 32000 * 126 / 60 : -1; Spitze = FMath::Max(Spitze.load(), Hoch); Gerechnet += Rahmen;
}
