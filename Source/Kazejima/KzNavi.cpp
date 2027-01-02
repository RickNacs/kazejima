#include "KzNavi.h"
#include "Dom/JsonObject.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonSerializer.h"

/* ---------- Straßennetz ---------- */
bool FKzNetz::Laden(const FString& Ordner)
{
	FString T; TSharedPtr<FJsonObject> J; if (!FFileHelper::LoadFileToString(T, *(Ordner / TEXT("auftrag.json"))) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J)) return false; auto Z = [](const TSharedPtr<FJsonValue>& V, int32 i) { return V->AsArray()[i]->AsNumber(); };
	Kx.Reset(); Kz.Reset(); Ke.Reset(); Plaetze.Reset(); Ziele.Reset(); Orte.Reset(); Blitzer.Reset(); Halb = J->GetNumberField(TEXT("half")); const auto N = J->GetObjectField(TEXT("netz")); for (const auto& V : N->GetArrayField(TEXT("x"))) Kx.Add(V->AsNumber()); for (const auto& V : N->GetArrayField(TEXT("z"))) Kz.Add(V->AsNumber()); for (const auto& V : N->GetArrayField(TEXT("e"))) { const auto& L = V->AsArray(); auto& E = Ke.AddDefaulted_GetRef(); for (int32 i = 0; i + 1 < L.Num(); i += 2) E.Add({ (int32)L[i]->AsNumber(), L[i + 1]->AsNumber() }); }
	for (const auto& V : J->GetArrayField(TEXT("plaetze"))) Plaetze.Add({ Z(V, 0), Z(V, 1), Z(V, 2), Z(V, 3), Z(V, 4) }); for (const auto& V : J->GetArrayField(TEXT("ziele"))) Ziele.Add({ V->AsArray()[0]->AsString(), V->AsArray()[3]->AsString(), Z(V, 1), Z(V, 2) });
	for (const auto& V : J->GetArrayField(TEXT("orte"))) { const auto O = V->AsObject(); auto F = [&O](const TCHAR* K) { return O->GetNumberField(K); }; Orte.Add({ O->GetStringField(TEXT("name")), F(TEXT("x")), F(TEXT("z")), F(TEXT("u")), F(TEXT("v")) }); }
	for (const auto& V : J->GetArrayField(TEXT("blitzer"))) { const auto O = V->AsObject(); auto F = [&O](const TCHAR* K) { return O->GetNumberField(K); }; FKzBlitzer B; B.Id = (int32)F(TEXT("id")); B.Name = O->GetStringField(TEXT("name")); B.X = F(TEXT("x")); B.Y = F(TEXT("y")); B.Z = F(TEXT("z")); B.Tx = F(TEXT("tx")); B.Tz = F(TEXT("tz")); B.Dx = F(TEXT("dx")); B.Dz = F(TEXT("dz")); B.W = F(TEXT("w")); B.Limit = (int32)F(TEXT("limit")); Blitzer.Add(B); }
	return Kx.Num() > 0 && Kx.Num() == Ke.Num() && Kx.Num() == Kz.Num();
}
double FKzNetz::Laenge(const TArray<FKzWegPunkt>& W, int32 Ab) { double L = 0; for (int32 i = Ab + 1; i < W.Num(); i++) L += Kz::Laenge(W[i].X - W[i - 1].X, W[i].Z - W[i - 1].Z); return L; }
bool FKzNetz::Nahe(double X, double Z, double& Ax, double& Az) const { double B = 1e9; int32 n = 0; for (int32 k = 0; k < Kx.Num(); k++) { const double D = Kz::Laenge(Kx[k] - X, Kz[k] - Z); if (D < B && FMath::Abs(Kx[k]) < Halb) { B = D; n = k; } } Ax = Kx[n]; Az = Kz[n]; return B < 1e9; }
double FKzNetz::Suche(double X0, double Z0, double X1, double Z1, TArray<FKzWegPunkt>& W) const // Dijkstra vom Ziel aus, mit einfachem Haufen
{
	const int32 n = Kx.Num(); auto Nah = [&](double X, double Z) { double B = 1e9; int32 i = 0; for (int32 k = 0; k < n; k++) { const double D = Kz::Laenge(Kx[k] - X, Kz[k] - Z); if (D < B) { B = D; i = k; } } return i; }; const int32 A = Nah(X1, Z1), B = Nah(X0, Z0); TArray<double> D; D.Init(1e9, n); TArray<int32> V; V.Init(-1, n); typedef TPair<double, int32> P; TArray<P> H; H.Add({ 0, A }); D[A] = 0;
	auto Rein = [&H](const P& Q) { int32 i = H.Add(Q); while (i) { const int32 p = (i - 1) >> 1; if (H[p].Key <= Q.Key) break; H[i] = H[p]; i = p; } H[i] = Q; }; auto Raus = [&H] { const P O = H[0], Q = H.Pop(EAllowShrinking::No); const int32 m = H.Num(); if (m) { int32 i = 0; for (;;) { int32 c = i * 2 + 1; if (c >= m) break; if (c + 1 < m && H[c + 1].Key < H[c].Key) c++; if (H[c].Key >= Q.Key) break; H[i] = H[c]; i = c; } H[i] = Q; } return O; };
	while (H.Num())
	{
		const P O = Raus(); const int32 k = O.Value; if (k == B) break; if (O.Key > D[k]) continue; const int32 v = V[k]; const double Ux = v < 0 ? 0 : Kx[k] - Kx[v], Uz = v < 0 ? 0 : Kz[k] - Kz[v]; double Ul = Kz::Laenge(Ux, Uz); if (Ul == 0) Ul = 1;
		for (const auto& E : Ke[k]) { const int32 q = E.Key; const double L0 = E.Value, L = L0 + (v >= 0 && L0 > .5 && ((Kx[q] - Kx[k]) * Ux + (Kz[q] - Kz[k]) * Uz) / L0 / Ul < .7 ? 14 : 0); if (O.Key + L < D[q]) { D[q] = O.Key + L; V[q] = k; Rein({ D[q], q }); } } // Abbiegen zählt wie 14 m extra
	}
	W.Reset(); if (D[B] < 1e8) for (int32 k = B; k >= 0; k = V[k]) W.Add({ Kx[k], Kz[k], Ke[k].Num() > 2 }); W.Add({ X1, Z1, false }); return Laenge(W) + Kz::Laenge(W[0].X - X0, W[0].Z - Z0);
}

/* ---------- Navi ---------- */
static constexpr double DA = 14, ABWEG = 40;
static const TCHAR* MARKE = TEXT("Deine Markierung");
FString FKzNavi::Meter(double D) { return D > 950 ? FString::Printf(TEXT("%.1f km"), floor(D / 100 + .5) / 10).Replace(TEXT("."), TEXT(",")) : FString::Printf(TEXT("%d m"), FMath::Max(10, (int32)floor(D / 10 + .5) * 10)); }
bool FKzNavi::Setzen(double X, double Z, const FString& N, double Ax, double Az)
{
	double Qx, Qz; Netz->Nahe(X, Z, Qx, Qz); FString Na = N; if (Na.IsEmpty()) { Na = MARKE; for (const FKzOrt& O : Netz->Orte) if (Kz::Laenge(O.X - Qx, O.Z - Qz) < 45) { Na = O.Name; break; } } bZiel = true; Zx = Qx; Zz = Qz; Name = Na; if (Kz::Laenge(Ax - Zx, Az - Zz) < DA) { Loeschen(); return false; } Suchen(Ax, Az); return true;
}
void FKzNavi::Suchen(double X, double Z)
{
	TArray<FKzWegPunkt> W; Netz->Suche(X, Z, Zx, Zz, W); Weg.Reset(); for (int32 i = 0; i < W.Num(); i++) if (!i || Kz::Laenge(W[i].X - W[i - 1].X, W[i].Z - W[i - 1].Z) > .2) Weg.Add(W[i]); Idx = 0; WegT = 1; Fassung++; S.Reset(); S.Add(0); for (int32 i = 1; i < Weg.Num(); i++) S.Add(S[i - 1] + Kz::Laenge(Weg[i].X - Weg[i - 1].X, Weg[i].Z - Weg[i - 1].Z)); Ecken.Reset();
	for (int32 i = 1; i < Weg.Num() - 1; i++) if (Weg[i].bKreuz) // Abbiegen gibt es nur an Kreuzungen, eine Kurve ist keine Ansage wert
	{
		const double Q = S[i], A = Richtung(Q - 22, Q - 4), B = Richtung(Q + 4, Q + 22), D = Kz::WinkelDiff(B, A); if (FMath::Abs(D) < .7 || Q < 5) continue; if (Ecken.Num() && Q - Ecken.Last().S < 26) { if (FMath::Abs(D) > FMath::Abs(Ecken.Last().D)) Ecken.Last() = { Q, D }; } else Ecken.Add({ Q, D });
	}
}
FVector2D FKzNavi::Bei(double Q) const
{
	const int32 n = Weg.Num(); if (n < 2) return n ? FVector2D(Weg[0].X, Weg[0].Z) : FVector2D(Zx, Zz); Q = Kz::Klemm(Q, 0, S[n - 1]); int32 a = 0, b = n - 2; while (a < b) { const int32 m = (a + b) >> 1; if (S[m + 1] < Q) a = m + 1; else b = m; } const double U = S[a + 1] > S[a] ? (Q - S[a]) / (S[a + 1] - S[a]) : 0; return FVector2D(Kz::Misch(Weg[a].X, Weg[a + 1].X, U), Kz::Misch(Weg[a].Z, Weg[a + 1].Z, U));
}
/* Wo auf dem Weg ist das Auto? Gesucht wird nur in der Nähe der letzten Stelle, sonst springt es in Serpentinen */
double FKzNavi::Stelle(double X, double Z, double& Da)
{
	Da = 0; if (Weg.Num() < 2) return 0; double B = 1e9, Q = 0; const int32 E = FMath::Min(Weg.Num() - 1, Idx + 40); int32 Neu = Idx; for (int32 i = FMath::Max(0, Idx - 6); i < E; i++) { const double Px = Weg[i].X, Pz = Weg[i].Z, Dx = Weg[i + 1].X - Px, Dz = Weg[i + 1].Z - Pz, U = Kz::Klemm(((X - Px) * Dx + (Z - Pz) * Dz) / (Dx * Dx + Dz * Dz), 0, 1), D = Kz::Laenge(Px + Dx * U - X, Pz + Dz * U - Z); if (D < B) { B = D; Neu = i; Q = S[i] + U * (S[i + 1] - S[i]); } } Idx = Neu; Da = B; return Q;
}
FString FKzNavi::Info(double X, double Z) { if (!bZiel) return TEXT("Klick auf die Karte, um ein Ziel zu setzen"); double D; return FString::Printf(TEXT("%s, noch %s"), *Name, *Meter(Weg.Num() > 1 ? Lang() - Stelle(X, Z, D) : Kz::Laenge(X - Zx, Z - Zz))); }
FKzNavi::EErg FKzNavi::Schritt(double Dt, double X, double Z, double Yaw, double Blick)
{
	if (!bZiel) return Ruht; const double Luft = Kz::Laenge(X - Zx, Z - Zz); if (Luft < DA) { Loeschen(); return Da; } double D; Stand = Stelle(X, Z, D); if ((WegT -= Dt) <= 0 && (D > ABWEG || Weg.Num() < 2)) { Suchen(X, Z); Stand = Stelle(X, Z, D); }
	Nr = (Nr + 1) % 4; const FVector2D Vor = Weg.Num() > 1 ? Bei(Stand + 26) : FVector2D(Zx, Zz); const double A = atan2(Vor.X - X, Vor.Y - Z); Pfeil = -Kz::WinkelDiff(A, Blick); if (Nr) return Faehrt;
	const FEcke* E = Ecken.FindByPredicate([this](const FEcke& O) { return O.S > Stand + 3; }); const double R = Weg.Num() < 2 ? Luft : Lang() - Stand, De = E ? E->S - Stand : 1e9; Text = TEXT("Geradeaus");
	if (D < 25 && FMath::Abs(Kz::WinkelDiff(A, Yaw)) > 2.1) Text = TEXT("Bitte wenden"); else if (De < 260) Text = (De < 22 ? FString(TEXT("Jetzt ")) : FString::Printf(TEXT("In %s "), *Meter(De))) + (E->D > 0 ? TEXT("links") : TEXT("rechts")); else if (R < 260) Text = TEXT("Gleich am Ziel"); else if (De > 260) Text = TEXT("Der Straße folgen"); Weit = Meter(R); return Faehrt;
}
