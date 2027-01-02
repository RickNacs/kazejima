#include "KzRennen.h"
#include "Dom/JsonObject.h"
#include "HAL/FileManager.h"
#include "Misc/Base64.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonWriter.h"
using namespace Kz;

static bool Lies(const FString& D, TSharedPtr<FJsonObject>& J) { FString T; return FFileHelper::LoadFileToString(T, *D) && FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J) && J.IsValid(); }
static int32 Rund(double V) { return (int32)FMath::FloorToDouble(V + .5); }
const TCHAR* FKzRennen::NAMEN[12] = { TEXT("Turbo-Taro"), TEXT("Kurven-Kenji"), TEXT("Drift-Daiki"), TEXT("Vollgas-Vera"), TEXT("Bremsen-Bernd"), TEXT("Raketen-Ryo"), TEXT("Schalt-Sakura"), TEXT("Reifen-Rolf"), TEXT("Auspuff-Akira"), TEXT("Getriebe-Goro"), TEXT("Hupen-Hana"), TEXT("Nitro-Nori") };
const TCHAR* FKzRennen::STUFEN[3] = { TEXT("Gemütlich"), TEXT("Normal"), TEXT("Knallhart") };
FString FKzRennen::Zeittext(double S) { if (S <= 0 || !FMath::IsFinite(S)) return TEXT("–"); const int32 C = Rund(S * 100), R = C % 6000; return FString::Printf(TEXT("%d:%02d,%02d"), C / 6000, R / 100, R % 100); }
FString FKzRennen::Zahl(double V) { FString T = FString::FromInt(FMath::Abs(Rund(V))); for (int32 i = T.Len() - 3; i > 0; i -= 3) T.InsertAt(i, '.'); return Rund(V) < 0 ? TEXT("-") + T : T; }

/* ---------- Strecken ---------- */
bool FKzStrecken::Laden(const FString& O)
{
	TSharedPtr<FJsonObject> J; if (!Lies(O / TEXT("strecken.json"), J)) return false; Liste.Reset();
	for (const auto& V : J->GetArrayField(TEXT("strecken")))
	{
		const auto Q = V->AsObject(); FKzStrecke& T = Liste.AddDefaulted_GetRef(); auto Fe = [&Q](const TCHAR* K, TArray<float>& L) { for (const auto& W : Q->GetArrayField(K)) L.Add((float)W->AsNumber()); };
		T.Id = Q->GetStringField(TEXT("id")); T.Name = Q->GetStringField(TEXT("name")); T.Text = Q->GetStringField(TEXT("text")); T.bDrift = Q->GetNumberField(TEXT("drift")) != 0; T.W = Q->GetNumberField(TEXT("w")); T.Ds = Q->GetNumberField(TEXT("ds")); T.Len = Q->GetNumberField(TEXT("len")); T.Runden = Q->GetIntegerField(TEXT("laps")); T.Start = Q->GetIntegerField(TEXT("start")); T.N = Q->GetIntegerField(TEXT("n"));
		Fe(TEXT("x"), T.X); Fe(TEXT("y"), T.Y); Fe(TEXT("z"), T.Z); Fe(TEXT("tx"), T.Tx); Fe(TEXT("tz"), T.Tz); Fe(TEXT("k"), T.K); Fe(TEXT("off"), T.Off); Fe(TEXT("lk"), T.Lk);
	}
	const auto D = J->GetObjectField(TEXT("drift")), Pl = D->GetObjectField(TEXT("platz")); for (int32 i = 0; i < 4; i++) { Grenzen[i] = (int32)D->GetArrayField(TEXT("grenzen"))[i]->AsNumber(); Teile[i] = D->GetArrayField(TEXT("teile"))[i]->AsString(); } Platz[0] = Pl->GetNumberField(TEXT("x")); Platz[1] = Pl->GetNumberField(TEXT("y")); Platz[2] = Pl->GetNumberField(TEXT("z")); Platz[3] = Pl->GetNumberField(TEXT("r"));
	Medaillen.Reset(); for (const auto& V : D->GetArrayField(TEXT("medaillen"))) { const auto& L = V->AsArray(); Medaillen.Add({ L[0]->AsString(), L[1]->AsNumber() }); } return Liste.Num() > 0;
}
int32 FKzStrecken::Nr(const FString& Id) const { return Liste.IndexOfByPredicate([&Id](const FKzStrecke& T) { return T.Id == Id; }); }
int32 FKzStrecken::Folgen(const FKzStrecke& T, double X, double Z, int32 I0, int32 Zu, int32 Vor)
{
	double B = 1e12; int32 I = I0; for (int32 k = -Zu; k <= Vor; k++) { const int32 i = (I0 + k + T.N * 2) % T.N; const double D = FMath::Square(T.X[i] - X) + FMath::Square(T.Z[i] - Z); if (D < B) { B = D; I = i; } } return I;
}

/* ---------- Computerfahrer ---------- */
FKzBasis FKzBasis::Aus(const TMap<FString, double>& P) { FKzBasis B; auto Q = [&P](const TCHAR* K, double& V) { if (const double* W = P.Find(K)) V = *W; }; Q(TEXT("top"), B.Top); Q(TEXT("acc"), B.Acc); Q(TEXT("grip"), B.Grip); Q(TEXT("brake"), B.Brake); Q(TEXT("turnR"), B.TurnR); return B; }
FKzBasis FKzBasis::Mitte(const FKzBasis& A, const FKzBasis& B) { return { (A.Top + B.Top) / 2, (A.Acc + B.Acc) / 2, (A.Grip + B.Grip) / 2, (A.Brake + B.Brake) / 2, (A.TurnR + B.TurnR) / 2 }; }
void FKzFahrer::Start(FKzAuto& Auto, const FKzStrecke& S, const FKzBasis& B, double Sk)
{
	C = &Auto; T = &S; Wob = FMath::FRand() * 9; auto& P = C->P; P.Top = B.Top * Misch(.9, 1, Sk); P.Acc = B.Acc * Misch(.8, .98, Sk); P.Grip = B.Grip * Misch(.9, 1.1, Sk); P.Brake = B.Brake; P.TurnR = FMath::Min(5.6, B.TurnR);
	// höchstes Tempo je Punkt: erst aus der Krümmung, dann rückwärts so, dass das Bremsen reicht
	const int32 n = S.N; const double Gr = P.Grip * Misch(.74, .96, Sk), Br = P.Brake * .62, VM = P.Top * 1.02; V.SetNum(n); for (int32 i = 0; i < n; i++) V[i] = FMath::Min(VM, sqrt(Gr / FMath::Max(1e-4, (double)FMath::Abs(S.Lk[i])))); for (int32 i = 2 * n - 1; i >= 0; i--) { const double W = V[(i + 1) % n]; V[i % n] = FMath::Min((double)V[i % n], sqrt(W * W + 2 * Br * S.Ds)); }
}
void FKzFahrer::Schritt(double Dt, const TArray<FKzAuto*>& Autos, bool bLos)
{
	FKzAuto& c = *C; const FKzStrecke& t = *T; const int32 n = t.N; FKzEingabe& E = c.In; const double Sf = sin(c.Yaw), Cf = cos(c.Yaw), Sp = FMath::Max(0., c.Vf); I = FKzStrecken::Folgen(t, c.X, c.Z, I);
	if (!bLos) { E.Gas = 0; E.Bremse = c.Vf < .5 ? 0 : 1; E.Lenk = c.Steer = 0; return; }
	double Want = 0, Langsam = 1; for (const FKzAuto* O : Autos) if (O != C) // Überholen: neben langsameren Autos vorbeiziehen
	{
		const double Dx = O->X - c.X, Dz = O->Z - c.Z, Fo = Dx * Sf + Dz * Cf; if (Fo < -3 || Fo > 9 + Sp * .55) continue; const double L = Dx * Cf - Dz * Sf; if (FMath::Abs(L) > 3.4) continue; const double Cl = Sp - (O->Vx * Sf + O->Vz * Cf); if (Fo > 3.5 && Cl < -1.5) continue;
		const double Lat = t.Off[I] + Bias, Raum = Lat > 0 ? -1 : 1, s = FMath::Abs(L) < .5 ? Raum : -Vorz(L); Want += s * (3.3 - FMath::Abs(L)) * 1.15; if (Fo < 6.5 && Fo > 2 && FMath::Abs(L) < 1.6 && Cl > 1) Langsam = .86;
	}
	Bias = Nach(Bias, Klemm(Want, -5, 5), Want != 0 ? 3 : .9, Dt); Wob += Dt;
	const double La = 6 + Sp * .36, Lim = t.W / 2 - 1.7; const int32 j = (I + Rund(La / t.Ds)) % n; const double Lat = Klemm(t.Off[j] + Bias + sin(Wob * .5) * .35, -Lim, Lim), Tx = t.X[j] + t.Tz[j] * Lat, Tz = t.Z[j] - t.Tx[j] * Lat;
	const double A = WinkelDiff(atan2(Tx - c.X, Tz - c.Z), c.Yaw), Kap = 2 * sin(Klemm(A, -1.5, 1.5)) / FMath::Max(4., Laenge(Tx - c.X, Tz - c.Z)), Km = c.KurveMax(c.Vf); E.Lenk = c.Steer = Klemm(Kap / Km, -1, 1);
	const double Vt = FMath::Min((double)V[(I + 1) % n], (double)V[(I + 1 + Rund(Sp * .1 / t.Ds)) % n]) * FMath::Min(F, 1.08) * Langsam * sqrt(1 - .38 * c.Nass); E.Gas = Sp < Vt ? Klemm((Vt - Sp) * .6, .15, 1) : 0; E.Bremse = Sp > Vt + .7 ? Klemm((Sp - Vt) * .3, .1, 1) : 0;
	const double Need = FMath::Abs(Kap / Km); if (Need > .98 && Sp > 9) { E.Gas *= Klemm(1 - (Need - .98) * 6, 0, 1); if (Need > 1.3) E.Bremse = FMath::Max(E.Bremse, .4); } // schiebt nach außen: Fuß vom Gas
	E.bNitro = (c.Nitro >= 1 && Need < .5 && FMath::Abs(t.Lk[(I + 12) % n]) < .003 && FMath::Abs(t.Lk[(I + 24) % n]) < .004 && Sp > 20 && F >= 1) || (E.bNitro && c.bNOn && E.Gas > .9 && F >= 1);
	Stuck = Sp < 2.5 ? Stuck + Dt : FMath::Max(0., Stuck - Dt * 2); if (Stuck > 1.3 && Stuck < 2.6) { E.Gas = 0; E.Bremse = 1; E.Lenk = c.Steer = -E.Lenk; } // festgefahren: erst zurücksetzen, sonst neu auf die Strecke
	const double Ab = Laenge(c.X - t.X[I], c.Z - t.Z[I]) - t.W / 2; Lost = Ab > 2.5 ? Lost + Dt * (Ab > 14 ? 2.5 : 1) : 0; if (Stuck > 4 || Lost > 3.2 || c.bWasser) { Stuck = Lost = 0; Neu(); }
}
void FKzFahrer::Neu() { const FKzStrecke& t = *T; C->Stellen(t.X[I], t.Z[I], atan2(t.Tx[I], t.Tz[I]), t.Y[I] + .3); C->Vx = t.Tx[I] * 8; C->Vz = t.Tz[I] * 8; }

/* ---------- Rennen ---------- */
void FKzRennen::Aufstellen(FKzAuto& C, const FKzStrecke& t, int32 k, int32& I)
{
	const double F = fmod(t.Start - (5 + k * 7) / t.Ds + t.N, t.N); I = (int32)floor(F); const double U = F - I, L = k % 2 ? -2.9 : 2.9; const int32 j = (I + 1) % t.N; C.Stellen(Misch(t.X[I], t.X[j], U) + t.Tz[I] * L, Misch(t.Z[I], t.Z[j], U) - t.Tx[I] * L, atan2(t.Tx[I], t.Tz[I]));
}
FKzTeilnehmer& FKzRennen::Dazu(FKzAuto& C, int32 k)
{
	FKzTeilnehmer& E = *Liste.Add_GetRef(MakeUnique<FKzTeilnehmer>()); E.C = &C; Aufstellen(C, *T, k, E.I); E.Last = E.Good = E.I; E.Cnt = E.I - T->Start; if (E.Cnt > T->N / 2) E.Cnt -= T->N; E.Pr = E.Cnt; E.Spread = (k - 2) * 9; Folge.Add(&E); return E;
}
void FKzRennen::Zaehlen(double H, TFunctionRef<void(FKzTeilnehmer&, double)> Runde)
{
	const FKzStrecke& t = *T; const int32 n = t.N; Zeit += H;
	for (auto& Q : Liste)
	{
		FKzTeilnehmer& E = *Q; const FKzAuto& C = *E.C; const int32 i = E.I = E.A ? E.A->I : FKzStrecken::Folgen(t, C.X, C.Z, E.I); int32 d = i - E.Last; if (d > n / 2) d -= n; else if (d < -n / 2) d += n; E.Cnt += d; E.Last = i; E.Pr = E.Cnt + ((C.X - t.X[i]) * t.Tx[i] + (C.Z - t.Z[i]) * t.Tz[i]) / t.Ds;
		if (E.Fin != 0 || E.Pr < (double)(E.Done + 1) * n) continue; const double V = Zeit - E.T0; E.T0 = Zeit; E.Done++; if (E.Best == 0 || V < E.Best) E.Best = V; if (E.Done >= Runden) E.Fin = Zeit; Runde(E, V);
	}
}
void FKzRennen::Tempo()
{
	static const double L[3][4] = { { .67, .0022, .52, .88 }, { .9, .0017, .75, 1.02 }, { 1.025, .0011, .955, 1.085 } }; const double* Q = L[Stufe]; const FKzTeilnehmer& M = Ich(); // Grundtempo, Anpassung je Meter, kleinstes, größtes
	for (auto& E : Liste) if (E->A && E.Get() != &M) { E->A->F = M.Fin != 0 ? Q[0] : Klemm(Q[0] + ((M.Pr - E->Pr) * T->Ds + E->Spread) * Q[1], Q[2], Q[3]); if (E->Fin != 0) E->A->F = .8; }
}
int32 FKzRennen::Rang() { Folge.StableSort([](const FKzTeilnehmer& A, const FKzTeilnehmer& B) { return A.Fin != 0 && B.Fin != 0 ? A.Fin < B.Fin : A.Fin != 0 ? true : B.Fin != 0 ? false : A.Pr > B.Pr; }); return Folge.IndexOfByKey(&Ich()) + 1; }
void FKzRennen::Hilfe(const FKzAuto& C, bool bAn, double& Need, double& VMax) const
{
	Need = 0; VMax = 999; if (T->bDrift || !bAn || !C.bBoden || C.Vf < 4 || C.Dr > .36 || C.In.bHand) return; const FKzStrecke& t = *T; const int32 n = t.N, i = Ich().I; const double Sp = C.Vf, Dx = C.X - t.X[i], Dz = C.Z - t.Z[i], Lat = Dx * t.Tz[i] - Dz * t.Tx[i], W2 = t.W / 2; if (FMath::Abs(Lat) > W2 + 7) return;
	const double G = C.P.Grip * (1 - .38 * C.Nass) * 1.75 * Misch(.9, .74, C.Nass) * FKzAuto::Kurvenlage(Sp, C.Nass); const int32 Weit = FMath::Min(n >> 1, Rund((6 + Sp * 1.7) / t.Ds)); for (int32 e = 0; e < Weit; e += 2) { const double Kr = FMath::Abs(t.K[(i + e) % n]); if (Kr > .004) VMax = FMath::Min(VMax, sqrt(G / Kr + 2 * C.P.Brake * .6 * FMath::Max(0., e * t.Ds - 3))); }
	const double La = 6 + Sp * .42; const int32 j = (i + Rund(La / t.Ds)) % n; const double L = Klemm(Lat, -(W2 - 2.4), W2 - 2.4), Tx = t.X[j] + t.Tz[j] * L, Tz = t.Z[j] - t.Tx[j] * L, A = WinkelDiff(atan2(Tx - C.X, Tz - C.Z), C.Yaw); if (FMath::Abs(A) > 1.2) return;
	Need = Klemm(2 * sin(A) / FMath::Max(5., Laenge(Tx - C.X, Tz - C.Z)) / C.KurveMax(Sp, true), -1, 1);
}
FKzRennen::EDrift FKzRennen::Driften(FKzAuto& C, double Dt, double& Wert, TFunctionRef<void(int32, int32)> Abschnitt)
{
	const FKzTeilnehmer& M = Ich(); const FKzStrecke& t = *T; const double b = C.Beta, a = FMath::Abs(b); int32 j = 3; for (int32 i = 0; i < 4; i++) if (M.Cnt < Alle->Grenzen[i]) { j = i; break; }
	if (j != Teil) { if (Teil >= 0 && j > Teil) Abschnitt(Teil, j); Teil = j; }
	if (C.bBoden && Laenge(C.X - t.X[M.I], C.Z - t.Z[M.I]) < t.W / 2 + .6 && C.Vx * t.Tx[M.I] + C.Vz * t.Tz[M.I] > 3 && a > .2 && C.Vf > 5 && C.Tempo() > 9)
	{
		const double s = Vorz(b); if (s != Ks) { if (Ks != 0 && Kq > .4) K = FMath::Min(5., K + 1); Ks = s; Kq = 0; } Kq += Dt; Kt = 1.3; const double V = C.Tempo() * a * Dt * 14; D += V * K; Punkte[j] += V * K; if (!C.bNOn) C.Nitro = FMath::Min(1., C.Nitro + Dt * a * .05); Wert = D; return Laeuft;
	}
	if (Kt > 0 && (Kt -= Dt) <= 0) { Wert = D; DriftWeg(); return Fertig; } return Nichts;
}

/* ---------- Geister-Auto ---------- */
static constexpr double WINKEL = 32767 / UE_DOUBLE_PI;
void FKzMitschrift::Schreiben(double Zeit, const FKzAuto& C, double Pk)
{
	auto I16 = [](double V) { return (int16)Klemm(FMath::FloorToDouble(V + .5), -32767, 32767); }; if (!bOk) return;
	while (N <= Zeit * HZ)
	{
		if (N >= MAX) { bOk = false; return; } const double Q[3] = { FMath::FloorToDouble(C.X * 100 + .5), FMath::FloorToDouble(C.Yv * 100 + .5), FMath::FloorToDouble(C.Z * 100 + .5) }; if (!bAnfang) { bAnfang = true; X = A[0] = Q[0]; Y = A[1] = Q[1]; Z = A[2] = Q[2]; }
		const int16 E[FELD] = { I16(Q[0] - X), I16(Q[1] - Y), I16(Q[2] - Z), I16(atan2(sin(C.Yaw), cos(C.Yaw)) * WINKEL), I16(C.Pitch * WINKEL), I16(C.Roll * WINKEL), I16(Pk - P) }; D.Append(E, FELD); N++; X += E[0]; Y += E[1]; Z += E[2]; P += E[6];
	}
}
FString FKzGeist::Datei(const FString& O, const FKzStrecke& T, int32 R) { return O / FString::Printf(TEXT("%s-%d.json"), *T.Id, R); }
static bool Lesen(const FString& D, TSharedPtr<FJsonObject>& J, double& Zeit, double& Punkte) { double V = 0; const TArray<TSharedPtr<FJsonValue>>* A; FString T; return Lies(D, J) && J->TryGetNumberField(TEXT("v"), V) && V == 1 && J->TryGetArrayField(TEXT("a"), A) && A->Num() == 3 && J->TryGetNumberField(TEXT("zeit"), Zeit) && J->TryGetNumberField(TEXT("punkte"), Punkte) && J->TryGetStringField(TEXT("d"), T); }
FString FKzGeist::Fertig(const FKzMitschrift& M, const FString& O, const FKzStrecke& T, int32 R, double Zeit, double Punkte, const FString& Auto, const FString& Farbe, const FKzTune& Tune)
{
	if (!M.bOk || M.N < 20) return FString(); TSharedPtr<FJsonObject> Alt; double Az = 0, Ap = 0; const FString Da = Datei(O, T, R); const bool bAlt = Lesen(Da, Alt, Az, Ap); if (bAlt && (T.bDrift ? Punkte <= Ap : Zeit >= Az)) return FString();
	const auto J = MakeShared<FJsonObject>(), Au = MakeShared<FJsonObject>(), Tu = MakeShared<FJsonObject>(); for (int32 i = 0; i < FKzTune::Zahl; i++) Tu->SetNumberField(FKzTune::Schluessel[i], Tune[i]); Au->SetStringField(TEXT("id"), Auto); Au->SetStringField(TEXT("farbe"), Farbe); Au->SetObjectField(TEXT("tune"), Tu);
	J->SetNumberField(TEXT("v"), 1); J->SetNumberField(TEXT("zeit"), Zeit); J->SetNumberField(TEXT("punkte"), Punkte); J->SetObjectField(TEXT("auto"), Au); TArray<TSharedPtr<FJsonValue>> L; for (const double V : M.A) L.Add(MakeShared<FJsonValueNumber>(V)); J->SetArrayField(TEXT("a"), L); J->SetStringField(TEXT("d"), FBase64::Encode((const uint8*)M.D.GetData(), M.D.Num() * 2));
	FString Tx; FJsonSerializer::Serialize(J, TJsonWriterFactory<>::Create(&Tx)); const FString Neu = Da + TEXT(".neu"); if (!FFileHelper::SaveStringToFile(Tx, *Neu, FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM) || !IFileManager::Get().Move(*Da, *Neu, true)) return FString(); return bAlt ? TEXT("besser") : TEXT("erster");
}
bool FKzGeist::Kopf(const FString& O, const FKzStrecke& T, int32 R, double& Zeit, double& Punkte, FString& Auto) { TSharedPtr<FJsonObject> J; if (!Lesen(Datei(O, T, R), J, Zeit, Punkte)) return false; const TSharedPtr<FJsonObject>* A; if (J->TryGetObjectField(TEXT("auto"), A)) (*A)->TryGetStringField(TEXT("id"), Auto); return true; }
bool FKzGeist::Laden(const FString& O, const FKzStrecke& T, int32 R)
{
	TSharedPtr<FJsonObject> J; *this = FKzGeist(); if (!Lesen(Datei(O, T, R), J, Zeit, Punkte)) return false; TArray<uint8> B; if (!FBase64::Decode(J->GetStringField(TEXT("d")), B) || B.Num() < 2 * FKzMitschrift::FELD * 2 || B.Num() % (FKzMitschrift::FELD * 2)) return false;
	double A[3]; for (int32 i = 0; i < 3; i++) if (!J->GetArrayField(TEXT("a"))[i]->TryGetNumber(A[i])) return false; const TSharedPtr<FJsonObject>* Au, * Tu; if (J->TryGetObjectField(TEXT("auto"), Au)) { (*Au)->TryGetStringField(TEXT("id"), Auto); (*Au)->TryGetStringField(TEXT("farbe"), Farbe); if ((*Au)->TryGetObjectField(TEXT("tune"), Tu)) for (int32 i = 0; i < FKzTune::Zahl; i++) { int32 V = 0; if ((*Tu)->TryGetNumberField(FKzTune::Schluessel[i], V) && V >= 0 && V < FKzTune::Stufen(i)) Tune.W[i] = V; } }
	TArray<int16> D; D.SetNumUninitialized(B.Num() / 2); FMemory::Memcpy(D.GetData(), B.GetData(), B.Num()); Setzen(D, A, T); return true;
}
void FKzGeist::Setzen(const TArray<int16>& D, const double A[3], const FKzStrecke& T)
{
	N = D.Num() / FKzMitschrift::FELD; for (TArray<float>* L : { &Px, &Py, &Pz, &Pa, &Pn, &Pr, &Pp, &Pf }) L->SetNum(N); double Qx = A[0], Qy = A[1], Qz = A[2], Q = 0;
	for (int32 i = 0; i < N; i++) { const int16* E = &D[i * FKzMitschrift::FELD]; Qx += E[0]; Qy += E[1]; Qz += E[2]; Q += E[6]; Px[i] = Qx / 100; Py[i] = Qy / 100; Pz[i] = Qz / 100; Pa[i] = E[3] / WINKEL; Pn[i] = E[4] / WINKEL; Pr[i] = E[5] / WINKEL; Pp[i] = Q; }
	// Fortschritt auf der Strecke: daraus wird der Vorsprung in Sekunden
	int32 I = 0; double B = 1e18; for (int32 k = 0; k < T.N; k++) { const double E = FMath::Square(T.X[k] - Px[0]) + FMath::Square(T.Z[k] - Pz[0]); if (E < B) { B = E; I = k; } } int32 C = I - T.Start; if (C > T.N / 2) C -= T.N; if (C < -T.N / 2) C += T.N; double Hoch = -1e9;
	for (int32 k = 0; k < N; k++) { const int32 j = FKzStrecken::Folgen(T, Px[k], Pz[k], I); int32 d = j - I; if (d > T.N / 2) d -= T.N; else if (d < -T.N / 2) d += T.N; C += d; I = j; Hoch = FMath::Max(Hoch, C + ((Px[k] - T.X[I]) * T.Tx[I] + (Pz[k] - T.Z[I]) * T.Tz[I]) / T.Ds); Pf[k] = Hoch; } Zeiger = 0; Vor = -1; Spin = 0;
}
void FKzGeist::Stellen(double T, double Mx, double Mz, bool bAn, const FKzAuto::FMasse& S)
{
	bSichtbar = false; if (N < 2) return; const double s = Klemm(T * FKzMitschrift::HZ, 0, N - 1); const int32 i = FMath::Min(N - 2, (int32)floor(s)); const double u = s - i; const bool bSp = Sprung(i), bHart = bSp || (i > 0 && Sprung(i - 1)) || (i < N - 2 && Sprung(i + 1));
	auto Nimm = [&](const TArray<float>& Q) -> double { if (bSp) return Q[u < .5 ? i : i + 1]; const double b = Q[i], c = Q[i + 1]; if (bHart) return Misch(b, c, u); const double a = Q[FMath::Max(0, i - 1)], d = Q[FMath::Min(N - 1, i + 2)]; return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); };
	X = Nimm(Px); Y = Nimm(Py); Z = Nimm(Pz); const double Da = WinkelDiff(Pa[i + 1], Pa[i]); Yaw = Pa[i] + Da * u; Pitch = Misch(Pn[i], Pn[i + 1], u); Roll = Misch(Pr[i], Pr[i + 1], u);
	const double V = ((Px[i + 1] - Px[i]) * sin(Yaw) + (Pz[i + 1] - Pz[i]) * cos(Yaw)) * FKzMitschrift::HZ, Dz = Vor < 0 ? 0 : Klemm(T - Vor, 0, .1); Vor = T; if (!bSp) Spin = fmod(Spin + V / S.Rw * Dz, 2 * UE_DOUBLE_PI); Lenk = FMath::Abs(V) > 3 ? Klemm(atan(Da * FKzMitschrift::HZ * (S.Zf - S.Zr) / V), -.45, .45) : 0;
	const double D = Laenge(X - Mx, Z - Mz); K = Weich(2.2, 9, D) * (1 - Weich(0, 1.2, T - Zeit)); bSichtbar = bAn && K > .02 && D < 600;
}
bool FKzGeist::Stand(double Wo, double T, double& Sek, double& Pkt)
{
	if (N < 2 || Wo < Pf[0]) return false; while (Zeiger > 0 && Pf[Zeiger] > Wo) Zeiger--; while (Zeiger < N - 1 && Pf[Zeiger + 1] <= Wo) Zeiger++; const int32 j = FMath::Min(N - 1, Zeiger + 1); const double U = Pf[j] > Pf[Zeiger] ? Klemm((Wo - Pf[Zeiger]) / (Pf[j] - Pf[Zeiger]), 0, 1) : 0; Sek = T - (Zeiger + U) / FKzMitschrift::HZ; Pkt = Misch(Pp[Zeiger], Pp[j], U); return true;
}
