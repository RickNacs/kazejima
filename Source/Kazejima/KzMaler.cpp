#include "KzMaler.h"
#include "Async/ParallelFor.h"
#include "Dom/JsonObject.h"
#include "KzWelt.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonSerializer.h"
#if PLATFORM_WINDOWS
#include "Windows/AllowWindowsPlatformTypes.h"
#include <windows.h>
#include "Windows/HideWindowsPlatformTypes.h"
#endif
using namespace Kz;

/* ---------- Schrift ---------- */
static uint64 Schluessel(int32 Art, uint32 C) { return ((uint64)Art << 32) | C; }
bool FKzSchrift::Laden(const FString& Ordner)
{
	if (Alle.Num()) return true; FString T; TSharedPtr<FJsonObject> J; TArray<uint8> B; if (!FFileHelper::LoadFileToString(T, *(Ordner / TEXT("schrift.json"))) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J) || !FFileHelper::LoadFileToArray(B, *(Ordner / TEXT("schrift.bin")))) return false;
	for (const auto& V : J->GetArrayField(TEXT("z"))) { const auto& L = V->AsArray(); auto Q = [&L](int32 I) { return L[I]->AsNumber(); }; FZeichen Z; Z.Vor = Q(2); Z.W = Q(4); Z.H = Q(5); Z.X = Q(6); Z.Y = Q(7); if (Z.W * Z.H) Z.D.Append(B.GetData() + (int64)Q(3), Z.W * Z.H); Alle.Add(Schluessel(Q(0), Q(1)), MoveTemp(Z)); }
	return Alle.Num() > 500;
}
TArray<uint32> FKzSchrift::Zerlegen(const FString& T) { TArray<uint32> Z; for (int32 i = 0; i < T.Len(); i++) { uint32 C = (uint16)T[i]; if (C >= 0xD800 && C < 0xDC00 && i + 1 < T.Len()) C = 0x10000 + ((C - 0xD800) << 10) + ((uint16)T[++i] - 0xDC00); Z.Add(C); } return Z; }
double FKzSchrift::Breite(int32 Art, const FString& T) { double B = 0; for (const uint32 C : Zerlegen(T)) B += Hole(Art, C).Vor; return B; }
const FKzSchrift::FZeichen& FKzSchrift::Hole(int32 Art, uint32 C)
{
	const uint64 K = Schluessel(Art, C); if (const FZeichen* Z = Alle.Find(K)) return *Z; FZeichen Z; Z.Vor = 1;
#if PLATFORM_WINDOWS
	HDC Dc = CreateCompatibleDC(nullptr); HFONT Fo = CreateFontW(-(int32)PX, 0, 0, 0, FW_BOLD, Art == 1, 0, 0, DEFAULT_CHARSET, OUT_TT_PRECIS, 0, ANTIALIASED_QUALITY, 0, L"Yu Gothic"); HGDIOBJ Vorher = SelectObject(Dc, Fo); GLYPHMETRICS G; MAT2 M = { { 0, 1 }, { 0, 0 }, { 0, 0 }, { 0, 1 } }; const DWORD N = C < 0x10000 ? GetGlyphOutlineW(Dc, C, GGO_GRAY8_BITMAP, &G, 0, nullptr, &M) : GDI_ERROR;
	if (N != GDI_ERROR)
	{
		Z.Vor = G.gmCellIncX / PX; TArray<uint8> B; B.SetNumZeroed(FMath::Max<int32>(1, N)); if (N && GetGlyphOutlineW(Dc, C, GGO_GRAY8_BITMAP, &G, N, B.GetData(), &M) != GDI_ERROR)
		{
			constexpr int32 R = 12; const int32 Bw = G.gmBlackBoxX, Bh = G.gmBlackBoxY, Zeile = (Bw + 3) & ~3; Z.W = Bw + 2 * R; Z.H = Bh + 2 * R; Z.X = G.gmptGlyphOrigin.x - R; Z.Y = -G.gmptGlyphOrigin.y - R + .36f * PX; Z.D.SetNumUninitialized(Z.W * Z.H); auto Da = [&](int32 X, int32 Y) { return X >= 0 && Y >= 0 && X < Bw && Y < Bh ? B[Y * Zeile + X] / 64. : 0.; };
			for (int32 y = 0; y < Z.H; y++) for (int32 x = 0; x < Z.W; x++) { const double V = Da(x - R, y - R); const bool bIn = V > .5; double D = 13; for (int32 j = -R; j <= R; j++) for (int32 i = -R; i <= R; i++) { const double Q = Da(x - R + i, y - R + j); if ((Q > .5) != bIn) D = FMath::Min(D, sqrt((double)(i * i + j * j)) - .5 + (bIn ? 1 - Q : Q) - .5); } Z.D[y * Z.W + x] = (uint8)Klemm(127 + (bIn ? D : -D) * 10, 0, 255); }
		}
	}
	SelectObject(Dc, Vorher); DeleteObject(Fo); DeleteDC(Dc);
#endif
	return Alle.Add(K, MoveTemp(Z));
}

/* ---------- Flächen ---------- */
void FKzMaler::Neu(int32 W1, int32 H1) { W = W1; H = H1; Px.Reset(); Px.SetNumZeroed(W * H * 4); Stapel.Reset(); Ist = FIst(); Ist.X1 = W; Ist.Y1 = H; Pfad.Reset(); }
void FKzMaler::Dazu(const FLage& Q) { const FLage L = Ist.L; Ist.L = { L.A * Q.A + L.C * Q.B, L.B * Q.A + L.D * Q.B, L.A * Q.C + L.C * Q.D, L.B * Q.C + L.D * Q.D, L.A * Q.E + L.C * Q.F + L.E, L.B * Q.E + L.D * Q.F + L.F }; }
void FKzMaler::Ausschnitt(double X, double Y, double B, double Ho) { const FVector2D P = Ist.L.P(X, Y), Q = Ist.L.P(X + B, Y + Ho); Ist.X0 = FMath::Max(Ist.X0, FMath::Min(P.X, Q.X)); Ist.X1 = FMath::Min(Ist.X1, FMath::Max(P.X, Q.X)); Ist.Y0 = FMath::Max(Ist.Y0, FMath::Min(P.Y, Q.Y)); Ist.Y1 = FMath::Min(Ist.Y1, FMath::Max(P.Y, Q.Y)); }
void FKzMaler::Hin(double X, double Y) { Ort = FVector2D(X, Y); Pfad.AddDefaulted_GetRef().Add(Ist.L.P(X, Y)); }
void FKzMaler::Linie(double X, double Y) { if (!Pfad.Num()) return Hin(X, Y); Ort = FVector2D(X, Y); Pfad.Last().Add(Ist.L.P(X, Y)); }
void FKzMaler::Kurve(double X1, double Y1, double X2, double Y2, double X, double Y) { const FVector2D A = Ort; for (int32 i = 1; i <= 20; i++) { const double t = i / 20., u = 1 - t; Linie(u * u * u * A.X + 3 * u * u * t * X1 + 3 * u * t * t * X2 + t * t * t * X, u * u * u * A.Y + 3 * u * u * t * Y1 + 3 * u * t * t * Y2 + t * t * t * Y); } }
void FKzMaler::Bogen2(double X1, double Y1, double X, double Y) { const FVector2D A = Ort; for (int32 i = 1; i <= 14; i++) { const double t = i / 14., u = 1 - t; Linie(u * u * A.X + 2 * u * t * X1 + t * t * X, u * u * A.Y + 2 * u * t * Y1 + t * t * Y); } }
void FKzMaler::Kreis(double X, double Y, double R) { for (int32 i = 0; i < 64; i++) { const double A = i * UE_DOUBLE_PI / 32; if (i) Linie(X + cos(A) * R, Y + sin(A) * R); else Hin(X + R, Y); } }
void FKzMaler::Rund(double X, double Y, double B, double Ho, double R)
{
	R = FMath::Min3(R, B / 2, Ho / 2); TArray<FVector2D> P; const double Mx[4] = { X + B - R, X + R, X + R, X + B - R }, My[4] = { Y + Ho - R, Y + Ho - R, Y + R, Y + R }; for (int32 q = 0; q < 4; q++) for (int32 i = 0; i <= 8; i++) { const double A = (q + i / 8.) * UE_DOUBLE_HALF_PI; P.Add({ Mx[q] + cos(A) * R, My[q] + sin(A) * R }); } Zug(P);
}
/* große Flächen in Streifen auf mehrere Kerne verteilen */
template<class F> static void Streifen(int32 A, int32 B, int32 Ab, F&& Tun) { const int32 N = B - A; if (N < Ab) { if (N > 0) Tun(A, B); return; } const int32 T = FMath::Clamp(N / 32, 2, 12); ParallelFor(T, [&](int32 i) { Tun(A + N * i / T, A + N * (i + 1) / T); }); }
void FKzMaler::Mischen(int32 X, int32 Y, double A) { A *= Ist.Dk; uint8* P = Px.GetData() + (Y * W + X) * 4; const FColor& C = Ist.C; if (A > .998) { P[0] = C.B; P[1] = C.G; P[2] = C.R; P[3] = 255; return; } const double N = 1 - A; P[0] = (uint8)(C.B * A + P[0] * N + .5); P[1] = (uint8)(C.G * A + P[1] * N + .5); P[2] = (uint8)(C.R * A + P[2] * N + .5); P[3] = (uint8)(255 * A + P[3] * N + .5); }
void FKzMaler::Fuellen()
{
	struct FKante { double X0, Y0, X1, Y1; int32 R; }; TArray<FKante> K; double Ya = 1e9, Yb = -1e9; for (const auto& L : Pfad) for (int32 i = 0; i < L.Num(); i++) { const FVector2D A = L[i], B = L[(i + 1) % L.Num()]; if (A.Y == B.Y) continue; K.Add(A.Y < B.Y ? FKante{ A.X, A.Y, B.X, B.Y, 1 } : FKante{ B.X, B.Y, A.X, A.Y, -1 }); Ya = FMath::Min(Ya, FMath::Min(A.Y, B.Y)); Yb = FMath::Max(Yb, FMath::Max(A.Y, B.Y)); }
	Ya = FMath::Max(Ya, Ist.Y0); Yb = FMath::Min(Yb, Ist.Y1); if (!K.Num() || Yb <= Ya || Ist.X1 <= Ist.X0) return; constexpr int32 U = 5;
	Streifen(FMath::Max(0, (int32)floor(Ya)), FMath::Min(H, (int32)ceil(Yb)), 96, [&](int32 Von, int32 Bis) { TArray<float> Z; Z.SetNumZeroed(W + 2); TArray<TPair<double, int32>> S; for (int32 y = Von; y < Bis; y++)
	{
		int32 Xa = W, Xb = -1; for (int32 u = 0; u < U; u++)
		{
			const double Yy = y + (u + .5) / U; if (Yy < Ya || Yy > Yb) continue; S.Reset(); for (const FKante& Q : K) if (Yy >= Q.Y0 && Yy < Q.Y1) S.Add({ Q.X0 + (Q.X1 - Q.X0) * (Yy - Q.Y0) / (Q.Y1 - Q.Y0), Q.R }); S.Sort([](const auto& A, const auto& B) { return A.Key < B.Key; });
			int32 n = 0; for (int32 i = 0; i + 1 < S.Num(); i++) { n += S[i].Value; if (!n) continue; const double A = FMath::Max(S[i].Key, Ist.X0), B = FMath::Min(S[i + 1].Key, Ist.X1); if (B <= A) continue; const int32 a = FMath::Max(0, (int32)floor(A)), b = FMath::Min(W - 1, (int32)floor(B)); if (a > b) continue; Xa = FMath::Min(Xa, a); Xb = FMath::Max(Xb, b); if (a == b) Z[a] += (B - A) / U; else { Z[a] += (a + 1 - A) / U; for (int32 x = a + 1; x < b; x++) Z[x] += 1.f / U; Z[b] += (B - b) / U; } }
		}
		for (int32 x = Xa; x <= Xb; x++) { if (Z[x] > .002f) Mischen(x, y, FMath::Min(1.f, Z[x])); Z[x] = 0; }
	} });
}
void FKzMaler::Zug(const TArray<FVector2D>& P) { Beginn(); for (int32 i = 0; i < P.Num(); i++) if (i) Linie(P[i].X, P[i].Y); else Hin(P[i].X, P[i].Y); Fuellen(); }
void FKzMaler::Zug(std::initializer_list<FVector2D> P) { Zug(TArray<FVector2D>(P)); }
void FKzMaler::Kasten(double X, double Y, double B, double Ho) { Zug({ { X, Y }, { X + B, Y }, { X + B, Y + Ho }, { X, Y + Ho } }); }
void FKzMaler::Text(FKzSchrift& S, int32 Art, const FString& T, double X, double Y, double Gr, double Rand)
{
	const FLage L = Ist.L; const double Det = L.A * L.D - L.B * L.C, K = Gr / FKzSchrift::PX, Sc = sqrt(FMath::Abs(Det)) * K; if (Sc < 1e-9) return; double Xx = X - S.Breite(Art, T) * Gr / 2;
	for (const uint32 C : FKzSchrift::Zerlegen(T))
	{
		const FKzSchrift::FZeichen& Z = S.Hole(Art, C); const double Ox = Xx + Z.X * K, Oy = Y + Z.Y * K; Xx += Z.Vor * Gr; if (!Z.W) continue; double Xa = 1e9, Xb = -1e9, Ya = 1e9, Yb = -1e9; for (int32 i = 0; i < 4; i++) { const FVector2D P = L.P(Ox + (i & 1 ? Z.W * K : 0), Oy + (i & 2 ? Z.H * K : 0)); Xa = FMath::Min(Xa, P.X); Xb = FMath::Max(Xb, P.X); Ya = FMath::Min(Ya, P.Y); Yb = FMath::Max(Yb, P.Y); }
		Streifen(FMath::Max(0, (int32)FMath::Max(Ya, Ist.Y0)), (int32)ceil(FMath::Min<double>(H, FMath::Min(Yb + 1, Ist.Y1))), 96, [&](int32 Von, int32 Bis) { for (int32 y = Von; y < Bis; y++) for (int32 x = FMath::Max(0, (int32)FMath::Max(Xa, Ist.X0)); x < FMath::Min<double>(W, FMath::Min(Xb + 1, Ist.X1)); x++)
		{
			const double Dx = x + .5 - L.E, Dy = y + .5 - L.F, U = ((L.D * Dx - L.C * Dy) / Det - Ox) / K - .5, V = ((-L.B * Dx + L.A * Dy) / Det - Oy) / K - .5; const int32 i = (int32)floor(U), j = (int32)floor(V); if (i < -1 || j < -1 || i >= Z.W || j >= Z.H) continue;
			auto P = [&Z](int32 a, int32 b) { return a < 0 || b < 0 || a >= Z.W || b >= Z.H ? 0. : (double)Z.D[b * Z.W + a]; }; const double u = U - i, v = V - j, D = ((P(i, j) * (1 - u) + P(i + 1, j) * u) * (1 - v) + (P(i, j + 1) * (1 - u) + P(i + 1, j + 1) * u) * v - 127) / 10, A = Klemm((D + Rand / 2 * FKzSchrift::PX / Gr) * Sc + .5, 0, 1); if (A > .003) Mischen(x, y, A);
		} });
	}
}

/* ---------- Aufkleber ---------- */
const TCHAR* FKzKleber::MUSTER[9] = { TEXT("Ohne"), TEXT("Flammen"), TEXT("Blitz"), TEXT("Kirschblüten"), TEXT("Wellen"), TEXT("Rennkaro"), TEXT("Schrägstreifen"), TEXT("Tiger"), TEXT("Selbst gemalt") };
const TCHAR* FKzKleber::SCHRIFT[3] = { TEXT("Kräftig"), TEXT("Schräg"), TEXT("Schmal") };
const FKzKleber::FFarbe FKzKleber::FARBEN[10] = { { TEXT("Weiß"), TEXT("f7f5ee") }, { TEXT("Schwarz"), TEXT("121316") }, { TEXT("Rot"), TEXT("dd2414") }, { TEXT("Orange"), TEXT("ff7a12") }, { TEXT("Gelb"), TEXT("ffcf17") }, { TEXT("Grün"), TEXT("2fbf4a") }, { TEXT("Türkis"), TEXT("12c4c9") }, { TEXT("Blau"), TEXT("1c62e0") }, { TEXT("Lila"), TEXT("8a3fe0") }, { TEXT("Pink"), TEXT("ff4fa3") } };
FString FKzKleber::Text(const FString& S, int32 N)
{
	FString O; for (const TCHAR C0 : S) { const uint32 C = (uint16)C0; const bool b = (C >= 'A' && C <= 'Z') || (C >= 'a' && C <= 'z') || (C >= '0' && C <= '9') || (C && FCString::Strchr(TEXT(" .!?&+#'-"), C0)) || C == 0xAA || C == 0xBA || (C >= 0xC0 && C <= 0x24F && C != 0xD7 && C != 0xF7) || (C >= 0x1E00 && C <= 0x1EFF) || (C >= 0x3041 && C <= 0x3096) || (C >= 0x309D && C <= 0x309F) || (C >= 0x30A1 && C <= 0x30FF && C != 0x30FB) || C == 0x3005 || C == 0x3007 || (C >= 0x3400 && C <= 0x4DBF) || (C >= 0x4E00 && C <= 0x9FFF) || (C >= 0xF900 && C <= 0xFAFF); if (b) O.AppendChar(C0); } return O.Left(N);
}
FString FKzKleber::Ziffern(const FString& S) { FString O; for (const TCHAR C : S) if (C >= '0' && C <= '9') O.AppendChar(C); return O.Left(3); }
void FKzKleber::Pruefen() { auto Z = [](int32& V, int32 N) { if (V < 0 || V >= N) V = 0; }; Z(M, 9); Z(Mf, 10); Z(Tf, 10); Z(S, 3); Nr = Ziffern(Nr); T = Text(T, 16); bool b = Bild.Len() == SX * SY; for (const TCHAR C : Bild) if (C != '.' && (C < '0' || C > '9')) b = false; if (!b) Leeren(); }
bool FKzKleber::Leer() const { bool bLeer = true; for (const TCHAR C : Bild) if (C != '.') bLeer = false; return !(Nr.Len() || T.TrimStartAndEnd().Len() || (M && (M != SELBST || !bLeer))); }

double KzMal::Zufall(uint32& S) { S += 0x6D2B79F5u; uint32 T = (S ^ (S >> 15)) * (1u | S); T = (T + ((T ^ (T >> 7)) * (61u | T))) ^ T; return (T ^ (T >> 14)) / 4294967296.; }
static FColor Hx(const TCHAR* H) { return FColor::FromHex(H); }
static FColor Zweite(int32 I) { static const TCHAR* Z[10] = { TEXT("cbcccc"), TEXT("4a4e57"), TEXT("ff8a1c"), TEXT("ffd21c"), TEXT("ff8d12"), TEXT("b6ea3c"), TEXT("d5fbff"), TEXT("57c8ff"), TEXT("e09bff"), TEXT("ffd0e6") }; return Hx(Z[I]); }
static void Bluete(FKzMaler& G, double X, double Y, double R, double A, const FColor& C, const FColor& M)
{
	G.Merken(); G.Schieben(X, Y); G.Drehen(A); G.Farbe(C); for (int32 i = 0; i < 5; i++) { G.Drehen(2 * UE_DOUBLE_PI / 5); G.Beginn(); G.Hin(0, 0); G.Kurve(R * .62, -R * .3, R * .52, -R * .95, R * .16, -R); G.Linie(0, -R * .8); G.Linie(-R * .16, -R); G.Kurve(-R * .52, -R * .95, -R * .62, -R * .3, 0, 0); G.Fuellen(); } G.Farbe(M); G.Beginn(); G.Kreis(0, 0, R * .2); G.Fuellen(); G.Zurueck();
}
struct FZunge { double X, Y, Z, W; };
static void Flamme(FKzMaler& G, std::initializer_list<FZunge> Z, double H, double Dick)
{
	G.Beginn(); G.Hin(-.1, Dick * H * .5); double X = -.1, Y = Dick * H * .5; for (const FZunge& Q : Z) { const double Sx = Q.X, Sy = Q.Y, Tx = Q.Z, Ty = Q.W; G.Kurve(X + (Sx - X) * .45, Y - H * .02, Sx - (Sx - X) * .35, Sy + H * .1, Sx, Sy); G.Kurve(Sx - (Sx - Tx) * .5, Sy + H * .1, Tx - (Sx - Tx) * .28, Ty - H * .12, Tx, Ty); X = Tx; Y = Ty; } G.Linie(-.1, H * (1 - Dick * .3)); G.Fuellen();
}
static void Blitz(FKzMaler& G, double L, double H, double Y0, double Y1) { constexpr int32 n = 5; TArray<FVector2D> P, Q; for (int32 i = 0; i <= n; i++) { const double X = L * i / n, D = 1 - (double)i / n * .86, Y = Misch(Y0, Y1, (double)i / n) + (i % 2 ? 1 : -1) * H * .13, V = i % 2 ? .06 : -.06; P.Add({ X - V, Y - H * .15 * D }); Q.Insert(FVector2D(X + V, Y + H * .15 * D), 0); } P.Append(Q); G.Zug(P); }
static void Wellen(FKzMaler& G, double X, double Y, double S, const FColor& C, const FColor& D) { const double R[5] = { .56, .44, .34, .22, .12 }; for (int32 i = 0; i < 5; i++) { G.Farbe(i % 2 ? D : C); G.Beginn(); G.Kreis(X, Y, S * R[i]); G.Fuellen(); } }

/* Seite: x = 0 ist die Nase, y = 0 die Fensterkante */
static void Seite(FKzMaler& G, const FKzKleber& K, double L, double H)
{
	const FColor C = Hx(FKzKleber::FARBEN[K.Mf].Hex), D = Zweite(K.Mf); uint32 Sa = 17; auto R = [&Sa] { return KzMal::Zufall(Sa); }; G.Farbe(C);
	if (K.M == 1) { Flamme(G, { { L * .5, H * .1, L * .24, H * .33 }, { L * .72, H * .36, L * .3, H * .53 }, { L * .56, H * .62, L * .22, H * .74 }, { L * .42, H * .88, L * .1, H * .95 } }, H, .12); G.Farbe(D); Flamme(G, { { L * .36, H * .2, L * .17, H * .38 }, { L * .52, H * .42, L * .2, H * .56 }, { L * .38, H * .66, L * .13, H * .78 } }, H, .5); }
	if (K.M == 2) { G.Farbe(D); G.Merken(); G.Schieben(.03, H * .07); Blitz(G, L, H, H * .42, H * .6); G.Zurueck(); G.Farbe(C); Blitz(G, L, H, H * .42, H * .6); }
	if (K.M == 3) for (int32 i = 0; i < 46; i++) { const double Q = sqrt(R()), X = L * Misch(.12, 1, Q), Y = H * R(), S = Misch(.035, .13, R() * Q), A = R() * 2 * UE_DOUBLE_PI; Bluete(G, X, Y, S, A, i % 3 ? C : D, i % 3 ? D : C); }
	if (K.M == 4) { const double S = .13; for (int32 j = 0; j < 9; j++) for (int32 i = -1; i < L / S + 1; i++) { const double X = i * S + (j % 2 ? S / 2 : 0), Y = H * (.56 + .13 * sin(X * 2.1 + .6)) + j * S * .36; if (Y <= H + S) Wellen(G, X, Y + S * .4, S, C, D); } }
	if (K.M == 5) { const double S = H / 6; for (int32 i = 0; i < L / S; i++) for (int32 j = 0; j < 6; j++) if ((i + j) % 2) { const double X = i * S, T = Klemm((X / L - .38) / .4, 0, 1); if (T <= 0) continue; const double Q = S * (.15 + .87 * T); G.Kasten(X + (S - Q) / 2, j * S + (S - Q) / 2, Q, Q); } }
	if (K.M == 6) { const double Z[5][2] = { { .3, .05 }, { .36, .1 }, { .45, .24 }, { .63, .1 }, { .71, .05 } }; for (int32 i = 0; i < 5; i++) { G.Farbe(i % 2 ? D : C); const double A = Z[i][0] * L, W = Z[i][1] * L * .8; G.Zug({ { A + .32, -.05 }, { A + W + .32, -.05 }, { A + W - .22, H + .05 }, { A - .22, H + .05 } }); } }
	if (K.M == 7) for (int32 i = 0; i < 17; i++)
	{
		const double X = L * (i + .5) / 17, W = .05 + R() * .05, h = H * (.5 + R() * .32), B = (R() - .5) * .3; G.Beginn(); if (i % 2) { G.Hin(X - W, -.02); G.Bogen2(X + B * .2 - W * .5, h * .5, X + B, h); G.Bogen2(X + B * .3 + W * 1.4, h * .5, X + W, -.02); } else { G.Hin(X - W, H + .02); G.Bogen2(X + B * .2 - W * .5, H - h * .5, X + B, H - h); G.Bogen2(X + B * .3 + W * 1.4, H - h * .5, X + W, H + .02); } G.Fuellen();
	}
	if (K.M == FKzKleber::SELBST) for (int32 i = 0; i < FKzKleber::SX * FKzKleber::SY; i++) if (K.Bild[i] != '.') { G.Farbe(Hx(FKzKleber::FARBEN[K.Bild[i] - '0'].Hex)); G.Kasten((i % FKzKleber::SX) * L / FKzKleber::SX - .002, (i / FKzKleber::SX) * H / FKzKleber::SY - .002, L / FKzKleber::SX + .004, H / FKzKleber::SY + .004); }
}
/* Oben: x = 0 ist die Nase, y quer übers Auto */
static void Oben(FKzMaler& G, const FKzKleber& K, const FKzFolie& F, double L, double W)
{
	const FColor C = Hx(FKzKleber::FARBEN[K.Mf].Hex), D = Zweite(K.Mf); uint32 Sa = 23; auto R = [&Sa] { return KzMal::Zufall(Sa); }; const double M = W / 2; G.Farbe(C);
	auto Feld = [&](double A, double B, TFunctionRef<void(double)> Fn) { if (B - A < .15) return; G.Merken(); G.Ausschnitt(A, 0, B - A, W); G.Schieben(A, 0); Fn(B - A); G.Zurueck(); }; auto Haube = [&](TFunctionRef<void(double)> Fn) { Feld(0, F.Z1 - F.Haube[1], Fn); }; auto Dach = [&](TFunctionRef<void(double)> Fn) { Feld(F.Z1 - F.Dach[0], F.Z1 - F.Dach[1], Fn); };
	if (K.M == 1) Haube([&](double l) { for (int32 n = 0; n < 2; n++) { const double S = n ? .68 : 1; G.Farbe(n ? D : C); for (const double q : { 1., -1. }) { G.Merken(); G.Schieben(0, M); G.Strecken(1, q); G.Beginn(); G.Hin(-.1, 0); G.Linie(l * .4 * S, 0); G.Bogen2(l * .5 * S, M * .06, l * .95 * S, M * .12); G.Bogen2(l * .55 * S, M * .2, l * .38 * S, M * .34); G.Bogen2(l * .55 * S, M * .36, l * .84 * S, M * .5); G.Bogen2(l * .5 * S, M * .5, l * .32 * S, M * .66); G.Bogen2(l * .5 * S, M * .7, l * .66 * S, M * .86); G.Bogen2(l * .3 * S, M * .8, l * .2 * S, M); G.Linie(-.1, M); G.Fuellen(); G.Zurueck(); } } });
	if (K.M == 2) Haube([&](double l) { TArray<FVector2D> P; for (const FVector2D& Q : { FVector2D(0, .3), FVector2D(.52, .06), FVector2D(.46, .2), FVector2D(1, -.1), FVector2D(.38, .02), FVector2D(.46, -.14), FVector2D(0, .04) }) P.Add({ Q.X * l, M + (Q.Y - .06) * W }); G.Farbe(D); G.Merken(); G.Schieben(.02, .035); G.Zug(P); G.Zurueck(); G.Farbe(C); G.Zug(P); });
	if (K.M == 3) for (int32 i = 0; i < 60; i++) { const double X = L * R(), Y = W * R(), S = Misch(.04, .12, R()), A = R() * 2 * UE_DOUBLE_PI; Bluete(G, X, Y, S, A, i % 3 ? C : D, i % 3 ? D : C); }
	if (K.M == 4) Haube([&](double l) { const double S = .17; for (int32 i = (int32)ceil(l * .55 / (S * .36)); i >= 0; i--) for (int32 j = -1; j < W / S + 1; j++) { const double Y = j * S + (i % 2 ? S / 2 : 0), X = i * S * .36 - .02; if (X <= l * (.34 + .1 * cos((Y - M) * 5))) Wellen(G, X, Y, S, C, D); } });
	if (K.M == 5) Dach([&](double l) { const double S = l / FMath::Max(4., floor(l / .15 + .5)); for (int32 i = 0; i * S < l - .01; i++) for (int32 j = 0; j < W / S; j++) if ((i + j) % 2) G.Kasten(i * S, j * S, S, S); });
	if (K.M == 6) { auto Fn = [&](double l) { const double Z[3][2] = { { .08, .06 }, { .2, .2 }, { .5, .08 } }; for (int32 i = 0; i < 3; i++) { G.Farbe(i % 2 ? D : C); const double A = Z[i][0] * l, B = Z[i][1] * l; G.Zug({ { A - .1, 0 }, { A + B - .1, 0 }, { A + B + .5, W }, { A + .5, W } }); } }; Haube(Fn); Dach(Fn); }
	if (K.M == 7) for (int32 q = 0; q < 2; q++) for (int32 i = 0; i < 15; i++) { const double X = L * (i + .3 + q * .4) / 15, w = .04 + R() * .05, h = W * (.24 + R() * .2), B = (R() - .5) * .3; auto Y = [&](double V) { return q ? W - V : V; }; G.Beginn(); G.Hin(X - w, Y(0)); G.Bogen2(X - w * .4, Y(h * .5), X + B, Y(h)); G.Bogen2(X + w * 1.4, Y(h * .5), X + w, Y(0)); G.Fuellen(); }
}
static void Wort(FKzMaler& G, FKzSchrift& S, const FString& T, double X, double Y, double B, double H, int32 Art, const FColor& F, const FColor* Rand)
{
	const double W = S.Breite(Art, T) * 100 + (Art == 1 ? 14 : 0), Q = FMath::Min(B / FMath::Max(1., W), H / 78); G.Merken(); G.Schieben(X, Y); G.Strecken(Q, Q); if (Rand) { G.Farbe(*Rand); G.Text(S, Art, T, 0, 4, 100, 13); } G.Farbe(F); G.Text(S, Art, T, 0, 4, 100); G.Zurueck();
}
static void Nummer(FKzMaler& G, FKzSchrift& S, const FString& Nr, double X, double Y, double R, int32 F)
{
	const FColor Du = Hx(TEXT("121316")), He = Hx(TEXT("f7f5ee")); const bool b = F != 1; G.Farbe(b ? Du : He); G.Beginn(); G.Kreis(X, Y, R); G.Fuellen(); G.Farbe(b ? He : Du); G.Beginn(); G.Kreis(X, Y, R * .93); G.Fuellen(); Wort(G, S, Nr, X, Y, R * 1.5, R * 1.12, 2, b ? (F ? Hx(FKzKleber::FARBEN[F].Hex) : Du) : He, nullptr);
}
void KzMal::Folie(FKzMaler& G, FKzSchrift& Sc, const FKzKleber& K, const FKzFolie& F)
{
	constexpr int32 BREIT = 2048; const double L = F.Z1 - F.Z0, H = F.Y1 - F.Y0, W = F.W, Q = BREIT / L; G.Neu(BREIT, (int32)ceil((2 * H + W) * Q - 1e-6)); const double Tu = F.Z1 - F.Tuer, M = (F.Oben + F.Unten) / 2, Ym = F.Y1 - M, Hoch = F.Oben - F.Unten, Lang = F.Zf - F.Zr - 2 * F.Arch - .16, Vorn = F.Z1 - F.Zf + F.Arch + .08; const FString T = K.T.TrimStartAndEnd();
	const FColor Rand = K.Tf == 1 || K.Tf == 7 || K.Tf == 8 || K.Tf == 2 ? Hx(TEXT("f7f5ee")) : Hx(TEXT("121316")), Tf = Hx(FKzKleber::FARBEN[K.Tf].Hex);
	for (int32 s = 0; s < 2; s++)
	{
		G.Merken(); G.Setzen({ Q, 0, 0, Q, 0, s * H * Q }); G.Ausschnitt(0, 0, L, H); G.Merken(); if (s) { G.Schieben(L, 0); G.Strecken(-1, 1); } Seite(G, K, L, H); G.Zurueck();
		auto X = [&](double A) { return s ? L - A : A; }; const double R = FMath::Min(.29, Hoch * .47); if (K.Nr.Len()) Nummer(G, Sc, K.Nr, X(T.Len() ? Vorn + R + .04 : Tu), Ym, R, K.Tf); if (T.Len()) { const double A = K.Nr.Len() ? Vorn + 2 * R + .12 : Vorn, B = Vorn + Lang; Wort(G, Sc, T, X((A + B) / 2), Ym, B - A - .04, FMath::Min(.36, Hoch * .66), K.S, Tf, &Rand); } G.Zurueck();
	}
	G.Merken(); G.Setzen({ Q, 0, 0, Q, 0, 2 * H * Q }); G.Ausschnitt(0, 0, L, W); Oben(G, K, F, L, W);
	if (K.Nr.Len()) { const double l = F.Haube[0] - F.Haube[1], d = F.Dach[0] - F.Dach[1]; if (l > .5) { G.Merken(); G.Schieben(F.Z1 - (F.Haube[0] + F.Haube[1]) / 2, W / 2); G.Drehen(UE_DOUBLE_HALF_PI); Nummer(G, Sc, K.Nr, 0, 0, FMath::Min(.27, l * .3), K.Tf); G.Zurueck(); } if (d > .45) { G.Merken(); G.Schieben(F.Z1 - (F.Dach[0] + F.Dach[1]) / 2, W / 2); G.Drehen(-UE_DOUBLE_HALF_PI); Nummer(G, Sc, K.Nr, 0, 0, FMath::Min3(.4, d * .36, W * .24), K.Tf); G.Zurueck(); } }
	G.Zurueck();
}
void KzMal::Schild(FKzMaler& G, FKzSchrift& S, const TArray<uint8>& Leer, const FString& T)
{
	G.Neu(512, 256); if (Leer.Num() >= G.Px.Num()) for (int32 i = 0; i < 512 * 256; i++) { G.Px[i * 4] = Leer[i * 4 + 2]; G.Px[i * 4 + 1] = Leer[i * 4 + 1]; G.Px[i * 4 + 2] = Leer[i * 4]; G.Px[i * 4 + 3] = Leer[i * 4 + 3]; }
	const double B = S.Breite(2, T) * 148; G.Farbe(Hx(TEXT("0b5a3a"))); G.Text(S, 2, T, 290, 174, B > 376 ? 148 * 376 / B : 148);
}
