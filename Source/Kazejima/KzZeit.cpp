#include "KzZeit.h"
#include "KzWelt.h"
using namespace Kz;

const TCHAR* FKzZeit::NAMEN[4] = { TEXT("Tag"), TEXT("Abend"), TEXT("Nacht"), TEXT("Tag und Nacht im Wechsel") }; const TCHAR* FKzZeit::KURZ[4] = { TEXT("tag"), TEXT("abend"), TEXT("nacht"), TEXT("wechsel") };
struct FZeit { double Dir[3]; const TCHAR* Sun; double Si; const TCHAR* Sky, * Gnd; double Hi; const TCHAR* Zen, * Hor, * Glow; double F0, F1, Exp; const TCHAR* Deep, * Shal, * Cloud, * Cs; double Night, D0, D1; const TCHAR* Sc, * Berg, * Schnee; };
#define T_(X) TEXT(X)
static const FZeit INSEL[3] = {
	{ { .46, .7, .4 }, T_("fff0d6"), 1.5, T_("cfe4ff"), T_("8c8f62"), .74, T_("2478d4"), T_("bfe1f2"), T_("fff3d0"), 230, 1900, 1, T_("0c5f8a"), T_("43c4c0"), T_("ffffff"), T_("aebfd2"), 0, .9991, .9995, T_("fffbe8"), T_("6f93bd"), T_("ffffff") },
	{ { -.74, .27, .5 }, T_("ffac5e"), 1.75, T_("b7b2e4"), T_("8a6547"), .66, T_("3b63b8"), T_("ffcb96"), T_("ffd68a"), 190, 1700, 1.04, T_("275a80"), T_("79b4ae"), T_("ffd9b8"), T_("a884a8"), .4, .9966, .9969, T_("ff4a26"), T_("94617c"), T_("ffd9cb") },
	{ { .36, .6, -.52 }, T_("a9c0ff"), .55, T_("5068a6"), T_("2a3348"), .72, T_("050b20"), T_("1f3460"), T_("34528e"), 130, 1500, 1.2, T_("081c36"), T_("14465c"), T_("33436a"), T_("141d38"), 1, .9985, .9988, T_("eef3ff"), T_("1a2b52"), T_("7f95c8") } };
static const FZeit MIAMI[3] = {
	{ { .46, .7, .4 }, T_("fff0d6"), 1.6, T_("cfe4ff"), T_("8c8f62"), .74, T_("1c7fe0"), T_("c4ecf5"), T_("fff3d0"), 280, 2500, 1, T_("0a6e9c"), T_("3fd6cb"), T_("ffffff"), T_("aebfd2"), 0, .9991, .9995, T_("fffbe8"), T_("6f93bd"), T_("ffffff") },
	{ { -.74, .27, .5 }, T_("ff9d6e"), 1.75, T_("d3a8e6"), T_("8a5560"), .66, T_("4a4fb0"), T_("ff9fb0"), T_("ffc37a"), 220, 2100, 1.04, T_("3a5590"), T_("c78fb4"), T_("ffb6c4"), T_("a773b4"), .4, .9966, .9971, T_("ffd25a"), T_("94617c"), T_("ffd9cb") },
	{ { .36, .6, -.52 }, T_("a9c0ff"), .55, T_("5068a6"), T_("33304a"), .72, T_("080a24"), T_("33305f"), T_("5a3f86"), 150, 1900, 1.2, T_("0a1c3a"), T_("1b4f6a"), T_("33436a"), T_("141d38"), 1, .9985, .9988, T_("eef3ff"), T_("1a2b52"), T_("7f95c8") } };
/* so grau wird der Himmel im Regen */
struct FGrau { const TCHAR* Sun, * Sky, * Gnd, * Zen, * Hor, * Deep, * Shal, * Cloud, * Cs, * Berg, * Schnee; double Night; };
static const FGrau GRAU[3] = {
	{ T_("dde5ec"), T_("c2cdd8"), T_("77786a"), T_("6f7c88"), T_("a3aeb7"), T_("2f5663"), T_("5b8382"), T_("87919b"), T_("6b747e"), T_("98a4ae"), T_("a9b4bc"), .3 },
	{ T_("d8b8a8"), T_("a7a3c0"), T_("6d5a55"), T_("50566c"), T_("998a93"), T_("2f4558"), T_("5f7a80"), T_("7a7284"), T_("5c566a"), T_("8d8089"), T_("998a93"), .55 },
	{ T_("8fa2d0"), T_("46557f"), T_("252c3a"), T_("070b17"), T_("182032"), T_("07141f"), T_("0f2f3c"), T_("1c2436"), T_("10151f"), T_("161d2e"), T_("1c2436"), 1 } };
#undef T_
/* Tageslauf: wie viel Tag, Abend und Nacht gerade im Bild steckt. Morgens gelten die Abendfarben rückwärts */
static const double LAUF[11][4] = { { 0, 0, 0, 1 }, { 4.4, 0, 0, 1 }, { 5.7, 0, .55, .45 }, { 6.7, .15, .85, 0 }, { 8.6, 1, 0, 0 }, { 15.4, 1, 0, 0 }, { 17.8, 0, 1, 0 }, { 18.6, 0, .9, .1 }, { 19.2, 0, .5, .5 }, { 20.4, 0, 0, 1 }, { 24, 0, 0, 1 } };
static const double SONNE[8][4] = { { 5.4, .88, -.09, .3 }, { 6.7, .82, .22, .38 }, { 8.8, .66, .5, .42 }, { 10.8, .46, .7, .4 }, { 13.2, 0, .84, .48 }, { 15.6, -.44, .64, .52 }, { 17.8, -.74, .27, .5 }, { 19.2, -.86, -.09, .42 } };
static const double MOND[5][4] = { { 19.2, .84, -.09, -.24 }, { 20.8, .64, .34, -.42 }, { 24, .36, .6, -.52 }, { 27, -.24, .56, -.58 }, { 29.4, -.78, -.09, -.5 } };
static int32 Weg(const double (*L)[4], int32 n, double H, double& T) { int32 i = 0; while (i < n - 2 && H > L[i + 1][0]) i++; T = Klemm((H - L[i][0]) / (L[i + 1][0] - L[i][0]), 0, 1); return i; }
static FVector Bahn(const double (*L)[4], int32 n, double H) // weiche Kurve durch die Punkte
{
	double t; const int32 i = Weg(L, n, H, t); const double* p = L[FMath::Max(0, i - 1)], * a = L[i], * b = L[i + 1], * q = L[FMath::Min(n - 1, i + 2)]; auto K = [&](int32 k) { return .5 * (2 * a[k] + (b[k] - p[k]) * t + (2 * p[k] - 5 * a[k] + 4 * b[k] - q[k]) * t * t + (3 * a[k] - p[k] - 3 * b[k] + q[k]) * t * t * t); }; return FVector(K(1), K(2), K(3)).GetSafeNormal();
}
static FLinearColor Lin(const TCHAR* H) { return FLinearColor(FColor::FromHex(H)); }
FLinearColor FKzZeit::Misch3(const TCHAR* T, const TCHAR* A, const TCHAR* Na) const { FLinearColor F = Lin(T) * W[0] + Lin(A) * W[1] + Lin(Na) * W[2]; F.A = 1; return F; }
FLinearColor FKzZeit::Trocken(int32 Was) const { const FZeit* Q = bMi ? MIAMI : INSEL; return Was == 0 ? Misch3(Q[0].Zen, Q[1].Zen, Q[2].Zen) : Was == 1 ? Misch3(Q[0].Hor, Q[1].Hor, Q[2].Hor) : Misch3(Q[0].Gnd, Q[1].Gnd, Q[2].Gnd); }
FLinearColor FKzZeit::Tagwert(int32 Was, bool bM) { const FZeit& Q = bM ? MIAMI[0] : INSEL[0]; return Lin(Was == 0 ? Q.Zen : Was == 1 ? Q.Hor : Q.Gnd); }
void FKzZeit::Fest(int32 K) { Name = K; bLauf = false; Hell = 1; for (int32 i = 0; i < 3; i++) W[i] = i == K; const double* D = (bMi ? MIAMI : INSEL)[K].Dir; Dir = FVector(D[0], D[1], D[2]).GetSafeNormal(); Licht = Dir; bNeu = true; }
void FKzZeit::Uhrzeit(double H, bool bSofort)
{
	H = fmod(fmod(H, 24) + 24, 24); bLauf = true; double t; const int32 i = Weg(LAUF, 11, H, t); const double e = t * t * (3 - 2 * t); for (int32 j = 0; j < 3; j++) W[j] = Misch(LAUF[i][j + 1], LAUF[i + 1][j + 1], e);
	const bool bN = H < 5.4 || H >= 19.2; Dir = bN ? Bahn(MOND, 5, H < 12 ? H + 24 : H) : Bahn(SONNE, 8, H); Name = 0; for (int32 j = 1; j < 3; j++) if (W[j] > W[Name]) Name = j; Hell = Weich(0, .2, Dir.Y);
	FVector Z = Dir; Z.Y = FMath::Max(Z.Y, .16); Z.Normalize(); if (bSofort || (Licht | Z) < .99998) Licht = Z; bNeu = true; // Schatten wandern in winzigen Schritten, ganz flach fällt das Licht nie ein
}
void FKzZeit::Rechnen(double K)
{
	if (!bNeu && K == Regen) return; bNeu = false; Regen = K; Nr++; const FZeit* Q = bMi ? MIAMI : INSEL; auto Z = [&](auto F) { return W[0] * F(Q[0]) + W[1] * F(Q[1]) + W[2] * F(Q[2]); };
	auto Mi = [&](const TCHAR* FZeit::* A, const TCHAR* FGrau::* B) { FLinearColor F = FMath::Lerp(Misch3(Q[0].*A, Q[1].*A, Q[2].*A), Misch3(GRAU[0].*B, GRAU[1].*B, GRAU[2].*B), (float)K); F.A = 1; return F; }; auto Au = [&](const TCHAR* FZeit::* A) { return Misch3(Q[0].*A, Q[1].*A, Q[2].*A); };
	N = Z([](const FZeit& T) { return T.Night; }); Nacht = Misch(N, GRAU[0].Night * W[0] + GRAU[1].Night * W[1] + GRAU[2].Night * W[2], K);
	Sonne = Mi(&FZeit::Sun, &FGrau::Sun); SonneI = Z([](const FZeit& T) { return T.Si; }) * Misch(1, .3, K) * Hell; Himmel = Mi(&FZeit::Sky, &FGrau::Sky); Boden = Mi(&FZeit::Gnd, &FGrau::Gnd); HimmelI = Z([](const FZeit& T) { return T.Hi; }) * Misch(1, .92, K) * (1 + .22 * (1 - Hell));
	Zen = Mi(&FZeit::Zen, &FGrau::Zen); Hor = Mi(&FZeit::Hor, &FGrau::Hor); Glow = Au(&FZeit::Glow) * (float)(bLauf ? Weich(-.09, .08, Dir.Y) : 1); Scheibe = Au(&FZeit::Sc); DiscA = Z([](const FZeit& T) { return T.D0; }); DiscB = Z([](const FZeit& T) { return T.D1; }); Berg = Mi(&FZeit::Berg, &FGrau::Berg); Schnee = Mi(&FZeit::Schnee, &FGrau::Schnee);
	NahT = Z([](const FZeit& T) { return T.F0; }); FernT = Z([](const FZeit& T) { return T.F1; }); Nah = Misch(NahT, 35, K); Fern = FernT * Misch(1, .42, K); Exp = Z([](const FZeit& T) { return T.Exp; });
	Deep = Mi(&FZeit::Deep, &FGrau::Deep); Shal = Mi(&FZeit::Shal, &FGrau::Shal); MSonne = Au(&FZeit::Sun) * (float)(Misch(1, .35, W[2]) * (1 - K * .95) * Hell); Wolke = Mi(&FZeit::Cloud, &FGrau::Cloud); WolkeL = Mi(&FZeit::Cs, &FGrau::Cs); WolkeI = Misch(.62, .5, W[2]);
}
