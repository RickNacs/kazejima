#include "KzVerkehr.h"
#include "KzLeute.h"
#include "Dom/JsonObject.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonSerializer.h"
using namespace Kz;

static void Reihe(const TSharedPtr<FJsonObject>& O, const TCHAR* K, TArray<float>& A) { const auto& L = O->GetArrayField(K); A.Reserve(L.Num()); for (const auto& V : L) A.Add((float)V->AsNumber()); }
static void Werte2(const TSharedPtr<FJsonObject>& O, TMap<FString, double>& M) { for (const auto& P : O->Values) M.Add(FString(P.Key), P.Value->AsNumber()); }
bool FKzLeben::Laden(const FString& Ordner)
{
	FString T; TSharedPtr<FJsonObject> J; TArray<uint8> B; if (!FFileHelper::LoadFileToString(T, *(Ordner / TEXT("leben.json"))) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J) || !FFileHelper::LoadFileToArray(B, *(Ordner / TEXT("gras.bin")))) return false;
	const auto G = J->GetObjectField(TEXT("gras")), Ka = J->GetObjectField(TEXT("karte")), Le = J->GetObjectField(TEXT("leute")); GrasCS = G->GetNumberField(TEXT("CS")); Gras.SetNumUninitialized(B.Num() / 4); FMemory::Memcpy(Gras.GetData(), B.GetData(), B.Num());
	for (const auto& V : G->GetArrayField(TEXT("felder"))) { const auto& L = V->AsArray(); Felder.Add(FeldNr((int32)L[0]->AsNumber(), (int32)L[1]->AsNumber()), { (int32)L[2]->AsNumber(), (int32)L[3]->AsNumber() }); }
	for (const auto& V : G->GetArrayField(TEXT("farben"))) { const auto& L = V->AsArray(); GrasFarben.Add(FVector3f(L[0]->AsNumber(), L[1]->AsNumber(), L[2]->AsNumber())); }
	KarteX0 = Ka->GetNumberField(TEXT("x0")); KarteZ0 = Ka->GetNumberField(TEXT("z0")); KarteW = Ka->GetNumberField(TEXT("w")); KarteH = Ka->GetNumberField(TEXT("h"));
	X0 = Le->GetNumberField(TEXT("X0")); Z0 = Le->GetNumberField(TEXT("Z0")); Y = Le->GetNumberField(TEXT("Y")); YS = Le->GetNumberField(TEXT("YS")); I1 = Le->GetIntegerField(TEXT("i1")); J1 = Le->GetIntegerField(TEXT("j1")); { int32 Sp = 0; bMiami = Le->TryGetNumberField(TEXT("sport"), Sp) && Sp; const TArray<TSharedPtr<FJsonValue>>* Tl; if (Le->TryGetArrayField(TEXT("teile"), Tl)) for (const auto& V : *Tl) { const auto O = V->AsObject(); auto Z = [&O](const TCHAR* K) { return (int32)O->GetNumberField(K); }; Teile.Add({ Z(TEXT("i0")), Z(TEXT("j0")), Z(TEXT("i1")), Z(TEXT("j1")), Z(TEXT("g")) }); } else Teile.Add({ 0, 0, I1, J1, 0 }); }
	for (const auto& V : Le->GetArrayField(TEXT("liste"))) { const auto& L = V->AsArray(); Personen.Add({ (int32)L[0]->AsNumber(), (int32)L[1]->AsNumber(), L[2]->AsNumber(), L[3]->AsNumber() }); }
	for (const auto& V : Le->GetArrayField(TEXT("farben"))) { auto& A = PersonFarben.AddDefaulted_GetRef(); for (const auto& P : V->AsArray()) { auto& Q = A.AddDefaulted_GetRef(); for (const auto& Z : P->AsArray()) Q.Add((float)Z->AsNumber()); } }
	for (const auto& V : J->GetArrayField(TEXT("spuren"))) { const auto O = V->AsObject(); FKzSpur& S = Spuren.AddDefaulted_GetRef(); S.V = O->GetNumberField(TEXT("v")); S.Ds = O->GetNumberField(TEXT("ds")); S.bMeer = O->GetIntegerField(TEXT("meer")) != 0; S.Spitze = O->GetIntegerField(TEXT("spitze")); Reihe(O, TEXT("x"), S.X); Reihe(O, TEXT("z"), S.Z); Reihe(O, TEXT("tx"), S.Tx); Reihe(O, TEXT("tz"), S.Tz); Reihe(O, TEXT("k"), S.K); S.N = S.X.Num(); }
	for (const auto& V : J->GetArrayField(TEXT("autos"))) { const auto O = V->AsObject(); FKzAutoArt& A = Autos.AddDefaulted_GetRef(); A.Id = O->GetStringField(TEXT("id")); A.K = O->GetIntegerField(TEXT("k")); A.Tief = O->GetNumberField(TEXT("tief")); A.Ton = O->GetNumberField(TEXT("ton")); Werte2(O->GetObjectField(TEXT("p")), A.P); Werte2(O->GetObjectField(TEXT("S")), A.S); }
	return Spuren.Num() > 6 && Autos.Num() >= 10;
}

int32 FKzVerkehr::AufMeer() const { int32 n = 0; for (const auto& O : Liste) if (Leben->Spuren[O->L].bMeer) n++; return n; }
void FKzVerkehr::Setzen(FKzVerkehrsauto& O, int32 I) { const FKzSpur& P = Leben->Spuren[O.L]; O.I = I; O.C.Stellen(P.X[I], P.Z[I], atan2(P.Tx[I], P.Tz[I])); O.C.Vx = P.Tx[I] * P.V * .7; O.C.Vz = P.Tz[I] * P.V * .7; O.Stuck = 0; }
/* Wer auf der Meeresbrücke fährt, bekommt dort bis zu neun Autos. Danach fahren sie wieder auf ihrer alten Spur */
bool FKzVerkehr::Nahe(double Px, double Pz, double Min, double Max, const FKzVerkehrsauto& O, int32& L, int32& I) const
{
	if (Leben->bMiami) // Costa Brisa: irgendeine Spur in der Nähe, am Strand von Osten her die Brücke
	{
		const int32 Mn = Leben->Spuren.Num() - 1; const bool bVoll = AufMeer() >= 9; for (int32 v = 0; v < 60; v++) { L = Px > 1330 && !bVoll ? Mn : FMath::RandHelper(Mn + 1); if (L == Mn && bVoll) continue; const FKzSpur& P = Leben->Spuren[L]; I = FMath::RandHelper(P.N); const double D = Laenge(P.X[I] - Px, P.Z[I] - Pz); if (D > Min && D < Max && !Liste.ContainsByPredicate([&](const auto& Q) { return Laenge(Q->C.X - P.X[I], Q->C.Z - P.Z[I]) < 16; })) return true; } return false;
	}
	const bool bAuf = Px < -780, bO = Leben->Spuren[O.L].bMeer; L = bAuf ? Leben->Spuren.Num() - 1 : O.Heim; if (L < 0 || (bAuf && (bO || AufMeer() >= 9) && !(bO && AufMeer() <= 9))) return false; const FKzSpur& P = Leben->Spuren[L];
	for (int32 v = 0; v < 60; v++) { I = FMath::RandHelper(P.N); const double D = Laenge(P.X[I] - Px, P.Z[I] - Pz); if (D > (bAuf ? Min : 150) && (!bAuf || D < Max) && !Liste.ContainsByPredicate([&](const auto& Q) { return Laenge(Q->C.X - P.X[I], Q->C.Z - P.Z[I]) < 16; })) return true; } return false;
}
void FKzVerkehr::Start(const FKzLeben& Le, const FKzWelt& Welt, int32 Zahl, double Px, double Pz)
{
	Leben = &Le; Liste.Reset(); const int32 M = Le.Autos.Num() / 10;
	for (int32 k = 0; k < Zahl; k++)
	{
		auto O = MakeUnique<FKzVerkehrsauto>(); O->L = k % 2 ? 2 + (k >> 1) % 4 : (k >> 1) % 2; O->Art = k % 10 + 10 * FMath::RandHelper(M); const FKzAutoArt& A = Le.Autos[O->Art]; O->C.Einrichten(Welt, A.P, A.S, A.Tief, A.Ton); O->C.bHand = O->C.bSpieler = false; const FKzSpur& P = Le.Spuren[O->L]; int32 i = 0, Tr = 0;
		do i = FMath::RandHelper(P.N); while (Tr++ < 20 && (Laenge(P.X[i] - Px, P.Z[i] - Pz) < 60 || Liste.ContainsByPredicate([&](const auto& Q) { return Laenge(Q->C.X - P.X[i], Q->C.Z - P.Z[i]) < 14; })));
		int32 L = 0, I = 0; bool bNah = false; for (int32 v = 0; v < (Le.bMiami ? 12 : 1) && !bNah; v++) bNah = Nahe(Px, Pz, 45, 420, *O, L, I); if (bNah) { if (Le.Spuren[L].bMeer && !P.bMeer) O->Heim = O->L; O->L = L; i = I; } Setzen(*O, i); Liste.Add(MoveTemp(O));
	}
}
void FKzVerkehr::Schritt(double Dt, const TArray<FKzAuto*>& Autos, const FKzAuto* Spieler, double Sx, double Sz, const FKzLeute* Leute)
{
	for (auto& Op : Liste)
	{
		FKzVerkehrsauto& O = *Op; FKzAuto& C = O.C; const FKzSpur& P = Leben->Spuren[O.L]; const double Sf = sin(C.Yaw), Cf = cos(C.Yaw), Sp = FMath::Max(0., C.Vf); const int32 n = P.N;
		{ double B = 1e12; int32 I = O.I; for (int32 k = -8; k <= 18; k++) { const int32 i = (O.I + k + n * 2) % n; const double D = FMath::Square(P.X[i] - C.X) + FMath::Square(P.Z[i] - C.Z); if (D < B) { B = D; I = i; } } O.I = I; }
		double V = FMath::Min(P.V, sqrt(7 / FMath::Max(.001, (double)FMath::Abs(P.K[(O.I + 4) % n])))); O.Ign -= Dt; bool bBlock = false;
		for (const FKzAuto* Q : Autos) if (Q != &C) { const double Dx = Q->X - C.X, Dz = Q->Z - C.Z, F = Dx * Sf + Dz * Cf, L = Dx * Cf - Dz * Sf; if (F > 1 && F < 7 + Sp * 1.05 && FMath::Abs(L) < 2.1 && (Q == Spieler || O.Ign < 0)) { V = FMath::Min(V, FMath::Max(0., (F - 6.5) * 1.1 + FMath::Max(0., Q->Vx * Sf + Q->Vz * Cf) * .6)); bBlock = true; } }
		if (Leute) { const double F = Leute->Voraus(C, Sf, Cf, 7 + Sp * 1.2); if (F < 1e8) { V = FMath::Min(V, FMath::Max(0., (F - 5.5) * 1.1)); bBlock = true; } } // Fußgänger auf dem Zebrastreifen: anhalten
		const double La = 5 + Sp * .5; const int32 j = (O.I + (int32)floor(La / P.Ds + .5)) % n; const double Tx = P.X[j], Tz = P.Z[j], D = Laenge(Tx - C.X, Tz - C.Z), A = WinkelDiff(atan2(Tx - C.X, Tz - C.Z), C.Yaw); C.Steer = C.In.Lenk = Klemm(2 * sin(Klemm(A, -1.5, 1.5)) / FMath::Max(4., D) / C.KurveMax(C.Vf), -1, 1);
		C.In.Gas = Sp < V ? Klemm((V - Sp) * .35, 0, .6) : 0; C.In.Bremse = Sp > V + .8 ? Klemm((Sp - V) * .25, 0, 1) : 0; if (FMath::Abs(A) > 1.3 && Sp > 6) { C.In.Gas = 0; C.In.Bremse = .5; }
		O.Stuck = Sp < 1 ? O.Stuck + Dt : 0; if (bBlock && O.Stuck > 5) O.Ign = 2.5; const double Weg = Laenge(C.X - P.X[O.I], C.Z - P.Z[O.I]), Fern = Laenge(C.X - Sx, C.Z - Sz);
		if (P.Spitze >= 0) { const int32 k = (O.I - P.Spitze + n) % n; if (k > n - 14 || k < 10) { Setzen(O, (P.Spitze + 14) % n); continue; } } // Ende der Brücke, weit hinter dem Tor: drüben zurück
		if (Fern > 460 && (O.Such -= Dt) <= 0)
		{
			O.Such = .25; int32 L, I; const double Vx = Spieler ? Spieler->Vx : 0, Vz = Spieler ? Spieler->Vz : 0; if (Nahe(Sx + Vx * 5, Sz + Vz * 5, 170, 400, O, L, I) && Laenge(Leben->Spuren[L].X[I] - Sx, Leben->Spuren[L].Z[I] - Sz) > 150) { if (Leben->Spuren[L].bMeer && !P.bMeer) O.Heim = O.L; else if (!Leben->Spuren[L].bMeer) O.Heim = -1; O.L = L; Setzen(O, I); continue; }
		}
		if ((C.bWasser || (O.Stuck > 9 && !bBlock) || O.Stuck > 25 || Weg > 40) && Fern > 70) Setzen(O, (O.I + 30) % n);
	}
}
void FKzVerkehr::Verteilen(double Px, double Pz)
{
	for (auto& O : Liste)
	{
		if (Leben->Spuren[O->L].bMeer && O->Heim >= 0) { O->L = O->Heim; O->Heim = -1; } const FKzSpur& P = Leben->Spuren[O->L]; int32 i = 0, Tr = 0, L, I; do i = FMath::RandHelper(P.N); while (Tr++ < 20 && (Laenge(P.X[i] - Px, P.Z[i] - Pz) < 60 || Liste.ContainsByPredicate([&](const auto& Q) { return Q != O && Laenge(Q->C.X - P.X[i], Q->C.Z - P.Z[i]) < 14; })));
		if (Nahe(Px, Pz, 45, 420, *O, L, I)) { if (Leben->Spuren[L].bMeer && !P.bMeer) O->Heim = O->L; O->L = L; i = I; } O->Ign = O->Such = 0; Setzen(*O, i);
	}
}
