#include "KzWelt.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/JsonSerializer.h"
#include "Dom/JsonObject.h"
using namespace Kz;

FString FKzKarte::Daten(bool b) { return FPaths::ProjectContentDir() / (b ? TEXT("Daten/miami") : TEXT("Daten")); }
FString FKzKarte::Pfad(bool b, const TCHAR* N) { return FString::Printf(TEXT("/Game/%s/%s.%s"), b ? TEXT("Miami") : TEXT("Insel"), N, N); }
double Kz::WinkelDiff(double A, double B) { double D = FMath::Fmod(A - B, 2 * UE_DOUBLE_PI); if (D > UE_DOUBLE_PI) D -= 2 * UE_DOUBLE_PI; if (D < -UE_DOUBLE_PI) D += 2 * UE_DOUBLE_PI; return D; }

FTransform Kz::MatrixNachUnreal(const float* M)
{
	FMatrix U = FMatrix::Identity;
	U.SetAxis(0, FVector(M[0], M[2], M[1])); U.SetAxis(1, FVector(M[8], M[10], M[9])); U.SetAxis(2, FVector(M[4], M[6], M[5])); U.SetOrigin(FVector(M[12], M[14], M[13]) * 100);
	return FTransform(U);
}
FTransform Kz::NachUnreal(double Rx, double Ry, double Rz, double X, double Y, double Z)
{
	const double a = cos(Rx), b = sin(Rx), c = cos(Ry), d = sin(Ry), e = cos(Rz), f = sin(Rz); // Reihenfolge YXZ
	const float M[16] = { float(c * e + d * f * b), float(a * f), float(c * f * b - d * e), 0, float(d * e * b - c * f), float(a * e), float(d * f + c * e * b), 0, float(a * d), float(-b), float(a * c), 0, float(X), float(Y), float(Z), 1 };
	return MatrixNachUnreal(M);
}

double FKzRampe::Hoehe(double U) const { const double T = Klemm(U / L + .5, 0, 1); return Top != 0 ? Y0 + (Y1 - Y0) * Weich(0, Top, FMath::Min(T, 1 - T)) : Y0 + (Y1 - Y0) * pow(T, P); }

static void Zahlen(const TSharedPtr<FJsonObject>& O, const TCHAR* K, TArray<float>& A) { const auto& L = O->GetArrayField(K); A.Reserve(L.Num()); for (const auto& V : L) A.Add((float)V->AsNumber()); }
static void Werte(const TSharedPtr<FJsonObject>& O, TMap<FString, double>& M) { for (const auto& P : O->Values) M.Add(FString(P.Key), P.Value->AsNumber()); }

/* trägt ein Hindernis in das Suchgitter ein */
void FKzWelt::Einordnen(const FKzHindernis& O)
{
	constexpr double Pad = 1.6; double Xa, Xb, Za, Zb;
	if (O.T == 0) { Xa = O.A - O.C - Pad; Xb = O.A + O.C + Pad; Za = O.B - O.C - Pad; Zb = O.B + O.C + Pad; }
	else if (O.T == 1) { const double Ex = FMath::Abs(O.E) * O.C + FMath::Abs(O.F) * O.D + Pad, Ez = FMath::Abs(O.F) * O.C + FMath::Abs(O.E) * O.D + Pad; Xa = O.A - Ex; Xb = O.A + Ex; Za = O.B - Ez; Zb = O.B + Ez; }
	else { const double P = O.E + Pad; Xa = FMath::Min(O.A, O.C) - P; Xb = FMath::Max(O.A, O.C) + P; Za = FMath::Min(O.B, O.D) - P; Zb = FMath::Max(O.B, O.D) + P; }
	for (double i = floor(Xa / 14); i <= floor(Xb / 14); i++) for (double j = floor(Za / 14); j <= floor(Zb / 14); j++) Gitter.FindOrAdd((int64)i * 8192 + (int64)j).Add(&O);
}
bool FKzWelt::Laden(const FString& Ordner)
{
	FString Text; TSharedPtr<FJsonObject> J; TArray<uint8> B;
	if (!FFileHelper::LoadFileToString(Text, *(Ordner / TEXT("welt.json"))) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), J) || !FFileHelper::LoadFileToArray(B, *(Ordner / TEXT("hoehe.bin")))) return false;
	const TSharedPtr<FJsonObject> W = J->GetObjectField(TEXT("welt")), A = J->GetObjectField(TEXT("auto"));
	N = W->GetIntegerField(TEXT("N")); Zelle = W->GetNumberField(TEXT("CELL")); Halb = W->GetNumberField(TEXT("HALF")); X0 = W->GetNumberField(TEXT("X0")); Z0 = W->GetNumberField(TEXT("Z0")); { int32 Mi = 0; bMiami = W->TryGetNumberField(TEXT("miami"), Mi) && Mi; }
	if (B.Num() != N * N * 4) return false; H.SetNumUninitialized(N * N); FMemory::Memcpy(H.GetData(), B.GetData(), B.Num());
	for (int32 i = 0; i < 3; i++) Start[i] = W->GetArrayField(TEXT("start"))[i]->AsNumber();
	for (const auto& V : W->GetArrayField(TEXT("AREAS"))) { const auto O = V->AsObject(); Flaechen.Add({ O->GetNumberField(TEXT("x")), O->GetNumberField(TEXT("z")), O->GetNumberField(TEXT("hw")), O->GetNumberField(TEXT("hd")), O->GetNumberField(TEXT("h")), O->GetIntegerField(TEXT("gitter")) != 0 }); }
	for (const auto& V : W->GetArrayField(TEXT("roads")))
	{
		const auto O = V->AsObject(); FKzStrasse& R = Strassen.AddDefaulted_GetRef(); R.Name = O->GetStringField(TEXT("name")); R.N = O->GetIntegerField(TEXT("n")); R.bZu = O->GetIntegerField(TEXT("zu")) != 0; R.W = O->GetNumberField(TEXT("w")); R.Prio = O->GetNumberField(TEXT("prio"));
		for (const auto& Q : O->GetArrayField(TEXT("br"))) R.Bruecken.Add(FIntPoint((int32)Q->AsArray()[0]->AsNumber(), (int32)Q->AsArray()[1]->AsNumber()));
		Zahlen(O, TEXT("x"), R.X); Zahlen(O, TEXT("z"), R.Z); Zahlen(O, TEXT("y"), R.Y); Zahlen(O, TEXT("tx"), R.Tx); Zahlen(O, TEXT("tz"), R.Tz);
		const int32 Ri = Strassen.Num() - 1; if (R.Name == TEXT("meer")) Meer = Ri; if (R.Name == TEXT("drift")) Drift = Ri; const double M = R.W / 2 + 2.5;
		for (int32 i = 0; i < (R.bZu ? R.N : R.N - 1); i++)
		{
			const int32 j = (i + 1) % R.N; const double Xa = FMath::Min(R.X[i], R.X[j]) - M, Xb = FMath::Max(R.X[i], R.X[j]) + M, Za = FMath::Min(R.Z[i], R.Z[j]) - M, Zb = FMath::Max(R.Z[i], R.Z[j]) + M;
			for (int64 a = (int64)floor((Xa + Halb) / 10); a <= (int64)floor((Xb + Halb) / 10); a++) for (int64 b = (int64)floor((Za + Halb) / 10); b <= (int64)floor((Zb + Halb) / 10); b++) Segmente.FindOrAdd((b + 4096) * 65536 + a + 4096).Add(FIntPoint(Ri, i));
		}
	}
	/* Flicken: Asphalt zwischen Ringstraße und Stadtplatz, damit dort kein Wiesenhang über der Fahrbahn liegt (Werkzeug/flicken.py) */
	TArray<TSharedPtr<FJsonValue>> Alle = W->GetArrayField(TEXT("trichter")); { FString Tf; TSharedPtr<FJsonObject> Jf; if (FFileHelper::LoadFileToString(Tf, *(Ordner / TEXT("flicken.json"))) && FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Tf), Jf)) Alle.Append(Jf->GetArrayField(TEXT("flicken"))); }
	for (const auto& V : Alle)
	{
		const auto O = V->AsObject(); FKzTrichter& T = Trichter.AddDefaulted_GetRef(); T.X = O->GetNumberField(TEXT("x")); T.Z = O->GetNumberField(TEXT("z")); T.R = O->GetNumberField(TEXT("R")); T.NA = O->GetIntegerField(TEXT("NA")); T.NB = O->GetIntegerField(TEXT("NB")); O->TryGetNumberField(TEXT("u0"), T.U0); O->TryGetNumberField(TEXT("v0"), T.V0); { int32 Gr = 0; T.bGras = O->TryGetNumberField(TEXT("gras"), Gr) && Gr; const TArray<TSharedPtr<FJsonValue>>* Fa; if (O->TryGetArrayField(TEXT("c"), Fa)) for (int32 i = 0; i + 2 < Fa->Num(); i += 3) T.Farbe.Add(FVector((*Fa)[i]->AsNumber(), (*Fa)[i + 1]->AsNumber(), (*Fa)[i + 2]->AsNumber())); }
		const auto& G = O->GetArrayField(TEXT("g")); for (int32 i = 0; i + 2 < G.Num(); i += 3) T.G.Add(FVector(G[i]->AsNumber(), G[i + 1]->AsNumber(), G[i + 2]->AsNumber()));
	}
	for (const auto& V : W->GetArrayField(TEXT("rampen")))
	{
		const auto O = V->AsObject(); auto Z = [&O](const TCHAR* K) { return O->GetNumberField(K); }; FKzRampe R; R.X = Z(TEXT("x")); R.Z = Z(TEXT("z")); R.Yaw = Z(TEXT("yaw")); R.W = Z(TEXT("w")); R.L = Z(TEXT("l")); R.Y0 = Z(TEXT("y0")); R.Y1 = Z(TEXT("y1")); R.P = Z(TEXT("p")); R.Top = Z(TEXT("top")); R.Ab = Z(TEXT("ab")); R.R = Z(TEXT("R")); R.C = cos(R.Yaw); R.S = sin(R.Yaw); R.bHolz = Z(TEXT("holz")) != 0; Rampen.Add(R);
	}
	for (const auto& V : W->GetArrayField(TEXT("col")))
	{
		const auto& L = V->AsArray(); double Q[9]; for (int32 i = 0; i < L.Num() && i < 9; i++) Q[i] = L[i]->AsNumber(); FKzHindernis O; O.T = (int32)Q[0]; O.A = Q[1]; O.B = Q[2]; O.C = Q[3]; O.D = Q[4]; O.E = Q[5]; O.F = Q[6]; O.Oben = O.T == 0 ? Q[4] : O.T == 1 ? Q[7] : Q[6]; O.Unten = L.Last()->AsNumber(); Hart.Add(O);
	}
	{ // Absperrungen, die nur im Rennen stehen
		FString Tx; TSharedPtr<FJsonObject> R; if (FFileHelper::LoadFileToString(Tx, *(Ordner / TEXT("strecken.json"))) && FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Tx), R))
		{
			TArray<FString> Id; for (const auto& V : R->GetArrayField(TEXT("strecken"))) Id.Add(V->AsObject()->GetStringField(TEXT("id")));
			for (const auto& V : R->GetArrayField(TEXT("col"))) { const auto& L = V->AsArray(); double Q[9] = {}; for (int32 i = 1; i < L.Num() && i < 10; i++) Q[i - 1] = L[i]->AsNumber(); FKzHindernis O; O.T = (int32)Q[0]; O.A = Q[1]; O.B = Q[2]; O.C = Q[3]; O.D = Q[4]; O.E = Q[5]; O.F = Q[6]; O.Oben = O.T == 0 ? Q[4] : O.T == 1 ? Q[7] : Q[6]; O.Unten = L.Last()->AsNumber(); O.Gruppe = 1 + Id.IndexOfByKey(L[0]->AsString()); Hart.Add(O); }
		}
	}
	{ const auto O = W->GetObjectField(TEXT("werk")); Werk[0] = O->GetNumberField(TEXT("x")); Werk[1] = O->GetNumberField(TEXT("z")); Werk[2] = O->GetNumberField(TEXT("yaw")); }
	for (const auto& V : W->GetArrayField(TEXT("scheunen"))) { const auto O = V->AsObject(), K = O->GetObjectField(TEXT("kreis")); auto Z = [](const TSharedPtr<FJsonObject>& Q, const TCHAR* N) { return Q->GetNumberField(N); }; Scheunen.Add({ O->GetStringField(TEXT("id")), Z(O, TEXT("x")), Z(O, TEXT("y")), Z(O, TEXT("z")), Z(O, TEXT("yaw")), Z(K, TEXT("x")), Z(K, TEXT("z")), Z(K, TEXT("r")), (int32)Z(O, TEXT("riegel")), (int32)Z(O, TEXT("stand")) }); const TArray<TSharedPtr<FJsonValue>>* To; if (O->TryGetArrayField(TEXT("tor"), To)) for (const auto& Q : *To) { const auto& L = Q->AsArray(); Scheunen.Last().Tor.Add(FVector4d(L[0]->AsNumber(), L[1]->AsNumber(), L[2]->AsNumber(), L[3]->AsNumber())); } }
	for (const FKzHindernis& O : Hart) Einordnen(O);
	for (const auto& V : J->GetArrayField(TEXT("dyn")))
	{
		const auto O = V->AsObject(); const int32 Art = DingArten.Add({ O->GetStringField(TEXT("name")), O->GetNumberField(TEXT("r")), O->GetNumberField(TEXT("loss")), O->GetNumberField(TEXT("up")), O->GetNumberField(TEXT("fly")), O->GetNumberField(TEXT("rest")), O->GetNumberField(TEXT("spin")), O->GetIntegerField(TEXT("hauf")) != 0 }); int32 Nr = 0;
		for (const auto& E : O->GetArrayField(TEXT("o")))
		{
			const auto& L = E->AsArray(); FKzDing D; D.Art = Art; D.Nr = Nr++; D.X = D.Px = L[0]->AsNumber(); D.Y = D.Py = L[1]->AsNumber(); D.Z = D.Pz = L[2]->AsNumber(); D.Yaw = L[3]->AsNumber(); D.Gr = L[4]->AsNumber(); D.Q = D.Q0 = NachUnreal(0, D.Yaw, 0, 0, 0, 0).GetRotation(); const int32 I = Dinge.Add(D);
			for (double i = floor((D.X - 2.6) / 12); i <= floor((D.X + 2.6) / 12); i++) for (double j = floor((D.Z - 2.6) / 12); j <= floor((D.Z + 2.6) / 12); j++) DingGitter.FindOrAdd((int64)i * 8192 + (int64)j).Add(I);
		}
	}
	Werte(A->GetObjectField(TEXT("p")), AutoP); Werte(A->GetObjectField(TEXT("S")), AutoS); Werte(A->GetObjectField(TEXT("haube")), AutoHaube); AutoTief = A->GetNumberField(TEXT("tief"));
	return true;
}

double FKzWelt::Gelaende(double X, double Z) const
{
	const double Gx = (X + Halb) / Zelle, Gz = (Z + Halb) / Zelle; const int64 i = (int64)floor(Gx), j = (int64)floor(Gz); if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return -14;
	const double Fx = Gx - i, Fz = Gz - j; const int64 K = j * N + i; const double B = H[K + 1], C = H[K + N];
	if (Fx + Fz < 1) { const double A = H[K]; return A + (B - A) * Fx + (C - A) * Fz; } const double D = H[K + N + 1]; return D + (C - D) * (1 - Fx) + (B - D) * (1 - Fz);
}

bool FKzWelt::StrasseBei(double X, double Z, FTreffer& O, int32 Nur) const
{
	const TArray<FIntPoint>* L = Segmente.Find(((int64)floor((Z + Halb) / 10) + 4096) * 65536 + (int64)floor((X + Halb) / 10) + 4096); O.R = -1; if (!L) return false; double Best = 1e9;
	for (const FIntPoint& P : *L)
	{
		if (Nur >= 0 && P.X != Nur) continue; const FKzStrasse& R = Strassen[P.X]; const int32 i = P.Y, j = (i + 1) % R.N; const double Ax = R.X[i], Az = R.Z[i], Dx = R.X[j] - Ax, Dz = R.Z[j] - Az, T = Klemm(((X - Ax) * Dx + (Z - Az) * Dz) / (Dx * Dx + Dz * Dz), 0, 1);
		const double D = Laenge(X - Ax - Dx * T, Z - Az - Dz * T), E = D - R.W / 2, S = E < 0 ? -100 - R.Prio * 10 + D * .01 : E; if (S < Best) { Best = S; O.R = P.X; O.I = i; O.T = T; O.E = E; O.Y = R.Y[i] + ((double)R.Y[j] - R.Y[i]) * T; }
	}
	return O.R >= 0;
}
bool FKzWelt::AufBruecke(const FKzStrasse& R, int32 I, int32 M, FIntPoint& Aus) const { for (const FIntPoint& B : R.Bruecken) if (I >= B.X + M && I <= B.Y - M) { Aus = B; return true; } return false; }

bool FKzWelt::TrichterHoehe(double X, double Z, double Y, double& Hoehe, bool& bGras) const
{
	for (const bool bRand : { false, true }) for (const FKzTrichter& M : Trichter) // erst wer wirklich drinliegt, dann die weichen Ränder
	{
		if (FMath::Square(X - M.X) + FMath::Square(Z - M.Z) > FMath::Square(M.R + .9)) continue;
		bGras = M.bGras; if (!bRand) for (int32 a = 0; a < M.NA; a++) for (int32 b = 0; b < M.NB; b++) for (int32 t = 0; t < 2; t++)
		{
			const FVector& P = t ? M.At(a + 1, b + 1) : M.At(a, b); const FVector& Q = t ? M.At(a + 1, b) : M.At(a, b + 1); const FVector& W = t ? M.At(a, b + 1) : M.At(a + 1, b);
			const double E = (Q.X - P.X) * (W.Z - P.Z) - (W.X - P.X) * (Q.Z - P.Z); if (FMath::Abs(E) < 1e-6) continue; const double U = ((X - P.X) * (W.Z - P.Z) - (W.X - P.X) * (Z - P.Z)) / E, V = ((Q.X - P.X) * (Z - P.Z) - (X - P.X) * (Q.Z - P.Z)) / E;
			if (U >= -.001 && V >= -.001 && U + V <= 1.001) { Hoehe = P.Y + (Q.Y - P.Y) * U + (W.Y - P.Y) * V - .03; return true; }
		}
		if (!bRand) continue; double D = .9, Ho = 0;
		for (const int32 b : { 0, M.NB }) for (int32 a = 0; a < M.NA; a++) { const FVector& P = M.At(a, b); const FVector& Q = M.At(a + 1, b); const double Ux = Q.X - P.X, Uz = Q.Z - P.Z, Q2 = Ux * Ux + Uz * Uz, T = Klemm(((X - P.X) * Ux + (Z - P.Z) * Uz) / (Q2 != 0 ? Q2 : 1), 0, 1), E = Laenge(P.X + Ux * T - X, P.Z + Uz * T - Z); if (E < D) { D = E; Ho = P.Y + (Q.Y - P.Y) * T - .03; } }
		if (D < .9) { Hoehe = Misch(Ho, Y, D / .9); return true; }
	}
	return false;
}

FKzBoden FKzWelt::Boden(double X, double Z) const
{
	FKzBoden Q; double Y = Gelaende(X, Z); int32 S = (bMiami ? X > 1100 ? Y < 4.2 && X > 1126 : Y < 2.6 && X > -1035 : Y < 3.1) ? Sand : Gras;
	for (const FKzFlaeche& A : Flaechen)
	{
		if (X < A.X - A.Hw || X > A.X + A.Hw || Z < A.Z - A.Hd || Z > A.Z + A.Hd) continue; Y = A.H; S = Asphalt;
		if (A.bGitter) { const double U = fmod(X - X0 + 8, 72), V = fmod(Z - Z0 + 8, 72); if (U > 16 && V > 16) Y += .14 * FMath::Min(1., FMath::Min(FMath::Min(U - 16, 72 - U), FMath::Min(V - 16, 72 - V)) / .35); }
		break;
	}
	FTreffer T; bool bQ = false, bUnten = false; double Unten = 0; FIntPoint Br;
	if (bMiami && X > 1230 && X < 1400 && Z > -75 && Z < 0) { FTreffer U; if (StrasseBei(X, Z, T, Meer) && T.E < .9) { bQ = true; if (StrasseBei(X, Z, U, Drift) && U.E < .9) { bUnten = true; Unten = U.Y; } } } // hier fährt die Drift-Runde unter der Meeresbrücke durch
	if (!bQ) bQ = StrasseBei(X, Z, T);
	if (bQ && T.E < .9 && AufBruecke(Strassen[T.R], T.I, 3, Br)) { Q.By = bUnten ? Unten : Y; Q.Bs = bUnten ? (int32)Asphalt : S; Q.St = T.R + 1; Q.Stufe = T.E < 0 && (T.I < Br.X + 7 || T.I > Br.Y - 7) ? 2 : .3; Y = T.Y; S = Asphalt; }
	else if (bQ && T.E < .9) { Y = T.E < 0 ? T.Y : Misch(T.Y, Y, T.E / .9); if (T.E < .3) S = Asphalt; }
	if (!Q.St && !(bQ && T.E < 0)) { double Ho; bool bGr = false; if (TrichterHoehe(X, Z, Y, Ho, bGr)) { Y = Ho; S = bGr ? Gras : Asphalt; } }
	for (int32 k = 0; k < Rampen.Num(); k++)
	{
		const FKzRampe& R = Rampen[k]; const double Dx = X - R.X, Dz = Z - R.Z; if (Dx > R.R || Dx < -R.R || Dz > R.R || Dz < -R.R) continue; const double U = Dx * R.S + Dz * R.C, V = Dx * R.C - Dz * R.S; if (FMath::Abs(V) > R.W / 2 || FMath::Abs(U) > R.L / 2) continue;
		const double Ho = R.Hoehe(U); if (Ho > Y) { if (!Q.St) { Q.By = Y; Q.Bs = S; } Y = Ho; S = R.bHolz ? Holz : Asphalt; Q.Rampe = k; Q.St = 10001 + k; Q.Stufe = R.Stufe(U); }
	}
	if (!Q.St) { Q.By = Y; Q.Bs = S; } Q.Y = Y; Q.S = S; return Q;
}

bool FKzWelt::NaechsteStrasse(double X, double Z, double Yaw, double& Ox, double& Oz, double& Oy, double& OYaw) const
{
	for (const FKzFlaeche& A : Flaechen) // in der Stadt: auf die nächste Straße im Raster
	{
		if (!A.bGitter || Laenge(FMath::Max(FMath::Abs(X - A.X) - A.Hw, 0.), FMath::Max(FMath::Abs(Z - A.Z) - A.Hd, 0.)) >= 4) continue; const double Xa = A.X - A.Hw + 8, Xb = A.X + A.Hw - 8, Za = A.Z - A.Hd + 8, Zb = A.Z + A.Hd - 8, Xs = Klemm(X0 + floor((X - X0) / 72 + .5) * 72, Xa, Xb), Zs = Klemm(Z0 + floor((Z - Z0) / 72 + .5) * 72, Za, Zb); Oy = A.H;
		if (FMath::Abs(X - Xs) < FMath::Abs(Z - Zs)) { Ox = Xs; Oz = Klemm(Z, Za, Zb); OYaw = cos(Yaw) > 0 ? 0 : UE_DOUBLE_PI; } else { Ox = Klemm(X, Xa, Xb); Oz = Zs; OYaw = sin(Yaw) > 0 ? UE_DOUBLE_HALF_PI : -UE_DOUBLE_HALF_PI; } return true;
	}
	double B = 1e12; const FKzStrasse* R = nullptr; int32 I = 0; for (const FKzStrasse& Q : Strassen) for (int32 i = 0; i < Q.N; i++) { const double D = FMath::Square(Q.X[i] - X) + FMath::Square(Q.Z[i] - Z); if (D < B) { B = D; R = &Q; I = i; } }
	if (!R) return false; OYaw = atan2(R->Tx[I], R->Tz[I]); if (cos(OYaw - Yaw) < 0) OYaw += UE_DOUBLE_PI; Ox = R->X[I]; Oz = R->Z[I]; Oy = R->Y[I]; return true;
}
