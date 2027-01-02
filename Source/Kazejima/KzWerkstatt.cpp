#include "KzWerkstatt.h"
#include "KzModell.h"
#include "KzSpiel.h"
#include "KzTon.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "Engine/Texture2D.h"
#include "Framework/Application/SlateApplication.h"
#include "HAL/PlatformApplicationMisc.h"
#include "Rendering/DrawElements.h"
#include "RHI.h"
#include "TextureResource.h"
using namespace Kz;

static const TCHAR* ROT = TEXT("d92f17"), * BLAU = TEXT("1d2f5e"), * SCHWARZ = TEXT("1a1512"), * PAPIER = TEXT("fbf4e4"), * FELD = TEXT("e9dfc9"), * HELL = TEXT("ffffff");
static FColor Hx(const TCHAR* H) { return FColor::FromHex(H); }
static int32 Rund(int32 V, int32 D, int32 N) { return ((V + D) % N + N) % N; }
void SKzWerkstatt::Construct(const FArguments&, AKzWagen* W) { Wagen = W; SetCanTick(true); SetVisibility(EVisibility::Collapsed); ForceVolatile(true); }

/* ---------- Bausteine ---------- */
void SKzWerkstatt::Mitte(const FString& T, double X, double Y, double Gr, int32 Art) { Maler.Text(Wagen->Katalog.Schrift, Art, T, X, Y, Gr); }
void SKzWerkstatt::Links(const FString& T, double X, double Y, double Gr, int32 Art) { Mitte(T, X + Wagen->Katalog.Schrift.Breite(Art, T) * Gr / 2, Y, Gr, Art); }
void SKzWerkstatt::Rahmen(double X, double Y, double B, double H, double R, double D, const TCHAR* A, const TCHAR* I) { Maler.Farbe(Hx(A)); Maler.Rund(X, Y, B, H, R); Maler.Farbe(Hx(I)); Maler.Rund(X + D, Y + D, B - 2 * D, H - 2 * D, R - D); }
bool SKzWerkstatt::Knopf(double X, double Y, double B, double H, const FString& N, TFunction<void()> Tun, bool bHalten)
{
	Knoepfe.Add({ X, Y, B, H, N, MoveTemp(Tun), bInhalt, bHalten }); return Maus.X >= X && Maus.X < X + B && Maus.Y >= Y && Maus.Y < Y + H && (!bInhalt || (Maus.Y >= InhaltY && Maus.Y < InhaltY + InhaltH));
}
void SKzWerkstatt::Chip(double X, double Y, double B, const FString& N, TFunction<void()> Tun) { const bool b = Knopf(X, Y, B, 44, N, MoveTemp(Tun)); Rahmen(X, Y, B, 44, 9, 2, SCHWARZ, b ? TEXT("eeeeee") : HELL); Maler.Farbe(Hx(SCHWARZ)); Mitte(N, X + B / 2, Y + 23, 17); }
void SKzWerkstatt::Waehler(double X, double& Y, double B, const FString& Name, const FString& Wert, const TCHAR* Fa, TFunction<void(int32)> Tun)
{
	Maler.Farbe(Hx(SCHWARZ)); Links(Name, X, Y + 23, 18); const double W = 236, Wx = X + B - W; Maler.Farbe(Hx(FELD)); Maler.Rund(Wx, Y, W, 44, 10);
	for (int32 i = 0; i < 2; i++) { const double Kx = i ? Wx + W - 46 : Wx, Mx = Kx + 23, My = Y + 22, q = i ? 1 : -1; const bool b = Knopf(Kx, Y, 46, 44, Name + (i ? TEXT(" >") : TEXT(" <")), [Tun, i] { Tun(i ? 1 : -1); }); Maler.Farbe(Hx(b ? TEXT("2b4488") : BLAU)); Maler.Rund(Kx, Y, 46, 44, 10); Maler.Farbe(Hx(HELL)); Maler.Zug({ { Mx - 3.5 * q, My - 7 }, { Mx - .5 * q, My - 7 }, { Mx + 4 * q, My }, { Mx - .5 * q, My + 7 }, { Mx - 3.5 * q, My + 7 }, { Mx + .8 * q, My } }); }
	double Mx = Wx + W / 2; if (Fa) { const double Tb = Wagen->Katalog.Schrift.Breite(2, Wert) * 17, Px = Mx - Tb / 2 - 4; Mx += 12; Maler.Farbe(Hx(SCHWARZ)); Maler.Beginn(); Maler.Kreis(Px, Y + 22, 10); Maler.Fuellen(); Maler.Farbe(Hx(Fa)); Maler.Beginn(); Maler.Kreis(Px, Y + 22, 8); Maler.Fuellen(); } Maler.Farbe(Hx(SCHWARZ)); Mitte(Wert, Mx, Y + 23, 17); Y += 53;
}
void SKzWerkstatt::Tippfeld(double X, double& Y, double B, const FString& Name, int32 N, const TCHAR* Tipp)
{
	Maler.Farbe(Hx(SCHWARZ)); Links(Name, X, Y + 23, 18); const double W = 236, Wx = X + B - W; Knopf(Wx, Y, W, 44, Name, [this, N] { Feld = N; bLeer = N == 3 && Wagen->Stand.Schild.IsEmpty(); FeldZeit = 0; bFeldNeu = true; }); if (Feld == N) { Maler.Farbe(Hx(TEXT("ffcf5c"))); Maler.Rund(Wx - 3, Y - 3, W + 6, 50, 13); } Rahmen(Wx, Y, W, 44, 10, 2, SCHWARZ, HELL);
	const int32 Al = Feld; Feld = N; const bool bMerk = bLeer; if (Al != N) bLeer = false; const FString T = FeldText(); Feld = Al; bLeer = bMerk; const double Tb = Wagen->Katalog.Schrift.Breite(2, T) * 18; if (T.IsEmpty() && Al != N) { Maler.Farbe(Hx(TEXT("6f665a"))); Mitte(Tipp, Wx + W / 2, Y + 23, 17); } else { Maler.Farbe(Hx(SCHWARZ)); Mitte(T, Wx + W / 2, Y + 23, 18); if (Al == N && fmod(FeldZeit, 1.) < .5) Maler.Kasten(Wx + W / 2 + Tb / 2 + 2, Y + 11, 2, 22); } Y += 53;
}
FString SKzWerkstatt::FeldText() const { AKzWagen* W = Wagen.Get(); const FKzEigen& E = W->Stand.Ich(); return Feld == 1 ? E.Kleber.Nr : Feld == 2 ? E.Kleber.T : Feld == 3 && !bLeer ? W->Stand.SchildText(W->Spec()) : FString(); }
void SKzWerkstatt::FeldSetzen(FString T)
{
	AKzWagen* W = Wagen.Get(); FKzEigen& E = W->Stand.Ich(); if (Feld == 1) E.Kleber.Nr = FKzKleber::Ziffern(T); if (Feld == 2) E.Kleber.T = FKzKleber::Text(T, 16); if (Feld == 3) { T = FKzStand::SchildSauber(T); bLeer = T.IsEmpty(); W->Stand.Schild = T.TrimStartAndEnd() == W->Spec().Name ? FString() : T; } FeldZeit = 0; KlebT = .12; bNeu = true;
}

/* ---------- eine Seite des Menüs ---------- */
void SKzWerkstatt::Seite(double X, double& Y, double B)
{
	AKzWagen* W = Wagen.Get(); FKzStand& S = W->Stand; FKzEigen& E = S.Ich(); const FKzSpec& Sp = W->Spec(); const FColor Tu = Hx(SCHWARZ);
	if (Reiter == 0)
	{
		auto Zeile = [&](const FKzSpec& Q) { const bool b = S.Auto == Q.Id, m = Knopf(X, Y, B, 55, Q.Name, [W, Id = Q.Id] { W->AutoWaehlen(Id, .4); }); if (b && bZeigAuto) { bZeigAuto = false; const double O = Y - InhaltY; if (O < 0 || O + 55 > InhaltH) { Rolle = FMath::Max(0., Rolle + (O < 0 ? O : O + 55 - InhaltH)); bNeu = true; } } Maler.Farbe(Hx(b ? BLAU : m ? TEXT("e8d9ba") : TEXT("f1e7d2"))); Maler.Rund(X, Y, B, 55, 11);
			Maler.Farbe(Hx(TEXT("8d8a84"))); Maler.Beginn(); Maler.Kreis(X + 26, Y + 27.5, 16); Maler.Fuellen(); Maler.Farbe(Hx(HELL)); Maler.Beginn(); Maler.Kreis(X + 26, Y + 27.5, 15); Maler.Fuellen(); Maler.Farbe(Hx(*S.Autos[Q.Id].Lack)); Maler.Beginn(); Maler.Kreis(X + 26, Y + 27.5, 13); Maler.Fuellen(); Maler.Farbe(b ? Hx(HELL) : Tu); Links(Q.Name, X + 52, Y + 19, 20); Links(Q.Info, X + 52, Y + 40, 14.5); Y += 62; };
		for (const FKzSpec& Q : W->Katalog.Autos) if (S.Meins(Q)) Zeile(Q);
		for (const FKzSpec& Q : W->Katalog.Autos) if (!S.Meins(Q)) { Rahmen(X, Y, B, 55, 11, 2, TEXT("b9a67f"), PAPIER); Maler.Farbe(Hx(TEXT("cdbb95"))); Maler.Beginn(); Maler.Kreis(X + 26, Y + 27.5, 14); Maler.Fuellen(); Maler.Farbe(Hx(TEXT("6d5c3e"))); Mitte(TEXT("?"), X + 26, Y + 29, 18); Links(TEXT("Verstecktes Auto"), X + 52, Y + 19, 20); Links(Q.Fund == TEXT("miami") ? TEXT("Steht in einer alten Garage in Costa Brisa") : TEXT("Steht in einer alten Scheune auf Kazejima"), X + 52, Y + 40, 14.5); Y += 62; }
	}
	if (Reiter == 1)
	{
		for (int32 i = 0; i < 6; i++)
		{
			const FKzLeistung& L = FKzKatalog::LEISTUNG[i]; Maler.Farbe(Tu); Links(L.Name, X, Y + 15, 18); Links(L.Info, X, Y + 37, 14.5); const double Br[4] = { 58, 44, 44, 44 }; double Kx = X + B - 196; Maler.Farbe(Hx(FELD)); Maler.Rund(Kx, Y, 196, 50, 10); Kx += 3; static const TCHAR* T[4] = { TEXT("Serie"), TEXT("1"), TEXT("2"), TEXT("3") };
			for (int32 v = 0; v < 4; v++) { const bool b = E.Tune[i] == v, m = Knopf(Kx, Y + 3, Br[v], 44, FString(L.Name) + TEXT(" ") + T[v], [W, i, v] { W->Umbauen(i, v, true); }); if (b || m) { Maler.Farbe(Hx(b ? SCHWARZ : TEXT("f5f0e6"))); Maler.Rund(Kx, Y + 3, Br[v], 44, 8); } Maler.Farbe(b ? Hx(HELL) : Tu); Mitte(T[v], Kx + Br[v] / 2, Y + 26, 17); Kx += Br[v]; } Y += 59;
		}
		auto Alle = [W](int32 V) { return [W, V] { for (int32 i = 0; i < 6; i++) W->Stand.Ich().Tune.W[i] = V; W->Umbauen(0, V, true); }; }; Chip(X, Y, B / 2 - 5, TEXT("Alles auf Serie"), Alle(0)); Chip(X + B / 2 + 5, Y, B / 2 - 5, TEXT("Alles auf Stufe 3"), Alle(3)); Y += 53;
	}
	if (Reiter == 2)
	{
		const double Sch = B / 6; for (int32 i = 0; i < 13; i++)
		{
			const FKzWahl& F = FKzKatalog::LACKE[i]; const double Cx = X + Sch * (i % 6 + .5), Cy = Y + 25 + (i / 6) * 45; const bool bFrei = S.LackFrei(i), bIst = E.Lack == F.Hex; if (bFrei) Knopf(Cx - 21, Cy - 21, 42, 42, F.Name, [W, i] { W->Stand.Ich().Lack = FKzKatalog::LACKE[i].Hex; W->Neubau(); }); if (bIst) { Maler.Farbe(Tu); Maler.Beginn(); Maler.Kreis(Cx, Cy, 22); Maler.Fuellen(); Maler.Farbe(Hx(PAPIER)); Maler.Beginn(); Maler.Kreis(Cx, Cy, 20); Maler.Fuellen(); }
			if (!bFrei) Maler.Deckung(.35); Maler.Farbe(Hx(TEXT("6a6258"))); Maler.Beginn(); Maler.Kreis(Cx, Cy, 18); Maler.Fuellen(); Maler.Farbe(Hx(F.Hex)); Maler.Beginn(); Maler.Kreis(Cx, Cy, 17); Maler.Fuellen(); Maler.Deckung(1);
			if (!bFrei && Maus.X > Cx - 21 && Maus.X < Cx + 21 && Maus.Y > Cy - 21 && Maus.Y < Cy + 21) Hinweis = i == FKzKatalog::GOLD ? TEXT("Gold: finde alle 30 Sterne auf einer Karte") : TEXT("Rosé-Gold: erledige 10 Aufträge in der Stadt");
		}
		Y += 145; auto Opt = [&](int32 k) { const auto& L = FKzKatalog::Optik(k); const int32 I = FKzTune::Kit + k; Waehler(X, Y, B, FKzKatalog::OPTIK[k], L[E.Tune[I]], nullptr, [W, I, n = L.Num(), k](int32 d) { W->Umbauen(I, Rund(W->Stand.Ich().Tune[I], d, n), k != 6 && k != 3); }); }; Opt(6);
		Waehler(X, Y, B, Sp.bPanda ? TEXT("Zweifarbig") : TEXT("Streifen"), E.bStreifen ? TEXT("An") : TEXT("Aus"), nullptr, [W](int32) { bool& b = W->Stand.Ich().bStreifen; b = !b; W->Neubau(); }); for (int32 k = 0; k < 6; k++) Opt(k);
		int32 Ne = 0; for (int32 i = 0; i < 6; i++) if (E.Neon == FKzKatalog::NEON[i].Hex) Ne = i; Waehler(X, Y, B, TEXT("Neonlicht"), FKzKatalog::NEON[Ne].Name, nullptr, [W, Ne](int32 d) { W->Stand.Ich().Neon = FKzKatalog::NEON[Rund(Ne, d, 6)].Hex; W->Neubau(); });
		const int32 Ra = S.RauchNr(S.Auto); Waehler(X, Y, B, TEXT("Reifenrauch"), FKzKatalog::RAUCH[Ra].Name, FKzKatalog::RAUCH[Ra].Hex, [W, Ra](int32 d) { W->Stand.Ich().Rauch = FKzKatalog::RAUCH[Rund(Ra, d, 4)].Id; W->Stand.Sichern(); W->ProbeRauch(2.2); });
	}
	if (Reiter == 3)
	{
		FKzKleber& K = E.Kleber; auto Kl = [W](int32 FKzKleber::* F, int32 N) { return [W, F, N](int32 d) { int32& V = W->Stand.Ich().Kleber.*F; V = Rund(V, d, N); W->Kleben(); }; }; Waehler(X, Y, B, TEXT("Muster"), FKzKleber::MUSTER[K.M], nullptr, Kl(&FKzKleber::M, 9)); if (K.M == FKzKleber::SELBST) Malfeld(X, Y, B); else if (K.M) Waehler(X, Y, B, TEXT("Farbe vom Muster"), FKzKleber::FARBEN[K.Mf].Name, FKzKleber::FARBEN[K.Mf].Hex, Kl(&FKzKleber::Mf, 10));
		Tippfeld(X, Y, B, TEXT("Nummer"), 1, TEXT("keine")); Tippfeld(X, Y, B, TEXT("Schriftzug"), 2, TEXT("Dein Text")); Waehler(X, Y, B, TEXT("Farbe der Schrift"), FKzKleber::FARBEN[K.Tf].Name, FKzKleber::FARBEN[K.Tf].Hex, Kl(&FKzKleber::Tf, 10)); Waehler(X, Y, B, TEXT("Schriftart"), FKzKleber::SCHRIFT[K.S], nullptr, Kl(&FKzKleber::S, 3));
		Tippfeld(X, Y, B, TEXT("Kennzeichen"), 3, *Sp.Name); Chip(X, Y, B, TEXT("Alle Aufkleber abziehen"), [W] { FKzKleber& Q = W->Stand.Ich().Kleber; Q.M = 0; Q.Nr.Reset(); Q.T.Reset(); W->Kleben(); }); Y += 53;
	}
}
/* Selbst malen: eine Autoseite von links, Kästchen für Kästchen */
void SKzWerkstatt::Malfeld(double X, double& Y, double B)
{
	AKzWagen* W = Wagen.Get(); FKzEigen& E = W->Stand.Ich(); const FKzFolie& F = W->Spec().Kits[E.Tune[FKzTune::Kit]].Folie; const double L = F.Z1 - F.Z0, Ho = F.Y1 - F.Y0; if (Stift < -1) Stift = E.Kleber.Mf; FeldMX = X + 10; FeldMY = Y + 10; FeldMB = B - 20; FeldMH = FeldMB * Ho / L; const double Hh = FeldMH + 10 + 10 + 36 + 10 + 44 + 10; Maler.Farbe(Hx(FELD)); Maler.Rund(X, Y, B, Hh, 12);
	TArray<FVector2D> P; for (const FVector& U : F.Umriss) P.Add({ FeldMX + (F.Z1 - U.X) / L * FeldMB, FeldMY + (F.Y1 - U.Z) / Ho * FeldMH }); for (int32 i = F.Umriss.Num() - 1; i >= 0; i--) { const FVector& U = F.Umriss[i]; P.Add({ FeldMX + (F.Z1 - U.X) / L * FeldMB, FeldMY + (F.Y1 - U.Y) / Ho * FeldMH }); } Maler.Farbe(Hx(*E.Lack)); Maler.Zug(P);
	auto Grenze = [&](double Xx, double& Oben, double& Unten) { const double z = F.Z1 - (Xx - FeldMX) / FeldMB * L; Oben = 1e9; Unten = -1e9; for (int32 i = 0; i + 1 < F.Umriss.Num(); i++) { const FVector& A = F.Umriss[i], & C = F.Umriss[i + 1]; if (z < FMath::Min(A.X, C.X) - 1e-6 || z > FMath::Max(A.X, C.X) + 1e-6) continue; const double t = FMath::Abs(C.X - A.X) < 1e-9 ? 0 : (z - A.X) / (C.X - A.X); Oben = FMath::Min(Oben, FeldMY + (F.Y1 - Misch(A.Z, C.Z, t)) / Ho * FeldMH); Unten = FMath::Max(Unten, FeldMY + (F.Y1 - Misch(A.Y, C.Y, t)) / Ho * FeldMH); } };
	const double a = FeldMB / 48, h = FeldMH / 8; for (int32 i = 0; i < 48; i++) for (int32 q = 0; q < 4; q++) { double O, U; Grenze(FeldMX + (i + (q + .5) / 4) * a, O, U); for (int32 j = 0; j < 8; j++) { const TCHAR C = E.Kleber.Bild[j * 48 + i]; if (C == '.') continue; const double Y0 = FMath::Max(O, FeldMY + j * h), Y1 = FMath::Min(U, FeldMY + (j + 1) * h); if (Y1 > Y0) { Maler.Farbe(Hx(FKzKleber::FARBEN[C - '0'].Hex)); Maler.Kasten(FeldMX + (i + q / 4.) * a, Y0, a / 4 + .3, Y1 - Y0); } } }
	Maler.Farbe(FColor::Black); Maler.Deckung(.2); for (int32 i = 1; i < 48; i++) { double O, U; Grenze(FeldMX + i * a, O, U); if (U > O) Maler.Kasten(FeldMX + i * a - .25, O, .5, U - O); } for (int32 j = 1; j < 8; j++) for (int32 i = 0; i < 48; i++) { double O, U; Grenze(FeldMX + (i + .5) * a, O, U); const double Yy = FeldMY + j * h; if (Yy > O && Yy < U) Maler.Kasten(FeldMX + i * a, Yy - .25, a, .5); } Maler.Deckung(1);
	Y += 10 + FeldMH + 10; const double Sc = (B - 20) / 11; for (int32 i = 0; i < 11; i++) { const int32 V = i == 10 ? -1 : i; const double Cx = X + 10 + Sc * (i + .5), Cy = Y + 18; Knopf(Cx - Sc / 2, Y, Sc, 36, i == 10 ? TEXT("Radierer") : FString(TEXT("Stift ")) + FKzKleber::FARBEN[i].Name, [this, V] { Stift = V; }); if (Stift == V) { Maler.Farbe(Hx(SCHWARZ)); Maler.Beginn(); Maler.Kreis(Cx, Cy, 18); Maler.Fuellen(); Maler.Farbe(Hx(FELD)); Maler.Beginn(); Maler.Kreis(Cx, Cy, 15.5); Maler.Fuellen(); } Maler.Farbe(Hx(TEXT("6a6258"))); Maler.Beginn(); Maler.Kreis(Cx, Cy, 14); Maler.Fuellen(); Maler.Farbe(Hx(i == 10 ? HELL : FKzKleber::FARBEN[i].Hex)); Maler.Beginn(); Maler.Kreis(Cx, Cy, 13); Maler.Fuellen(); if (i == 10) { Maler.Farbe(Hx(ROT)); Maler.Zug({ { Cx - 10, Cy + 7 }, { Cx + 7, Cy - 10 }, { Cx + 10, Cy - 7 }, { Cx - 7, Cy + 10 } }); } }
	Y += 46; Chip(X + 10, Y, B / 2 - 15, TEXT("Schritt zurück"), [this, W] { if (Alt.Num()) { W->Stand.Ich().Kleber.Bild = Alt.Pop(); W->Kleben(); } }); Chip(X + B / 2 + 5, Y, B / 2 - 15, TEXT("Leer machen"), [this, W] { FKzKleber& K = W->Stand.Ich().Kleber; Alt.Add(K.Bild); K.Leeren(); W->Kleben(); }); Y += 54 + 9;
}
void SKzWerkstatt::Pinsel(const FVector2D& P)
{
	const FIntPoint N((int32)floor((P.X - FeldMX) / FeldMB * 48), (int32)floor((P.Y - FeldMY) / FeldMH * 8)); FString& B = Wagen->Stand.Ich().Kleber.Bild; const int32 n = FMath::Max3(1, FMath::Abs(N.X - Strich.X), FMath::Abs(N.Y - Strich.Y)); for (int32 i = 0; i <= n; i++) { const int32 x = FMath::RoundToInt32(Misch(Strich.X, N.X, (double)i / n)), y = FMath::RoundToInt32(Misch(Strich.Y, N.Y, (double)i / n)); if (x >= 0 && y >= 0 && x < 48 && y < 8) B[y * 48 + x] = Stift < 0 ? '.' : (TCHAR)('0' + Stift); } Strich = N; bNeu = true;
}

void SKzWerkstatt::Malen(double M)
{
	AKzWagen* W = Wagen.Get(); const double T0 = FPlatformTime::Seconds(); Masse = M; Knoepfe.Reset(); Hinweis.Reset(); FeldMB = 0; Maler.Neu((int32)ceil((BREIT + 8) * M), (int32)ceil((HOCH + 16) * M)); Maler.Setzen({ M, 0, 0, M, 4 * M, 4 * M }); bInhalt = false;
	const FKzSpec& Sp = W->Spec(); Maler.Farbe(FColor::Black); Maler.Deckung(.13); Maler.Rund(0, 10, BREIT, HOCH, 18); Maler.Deckung(1); Maler.Farbe(Hx(PAPIER)); Maler.Rund(0, 0, BREIT, HOCH, 18); Maler.Farbe(Hx(SCHWARZ)); Maler.Rund(3, 3, BREIT - 6, HOCH - 6, 15); Maler.Farbe(Hx(PAPIER)); Maler.Rund(6, 6, BREIT - 12, HOCH - 12, 12); const double X = 24, B = BREIT - 48;
	Maler.Farbe(Hx(SCHWARZ)); Links(Sp.Name, X, 38, 25, 0); Maler.Farbe(Hx(ROT)); Mitte(TEXT("改造"), X + B - 21, 38, 21, 0);
	{ static const TCHAR* N[4] = { TEXT("Autos"), TEXT("Leistung"), TEXT("Optik"), TEXT("Aufkleber") }; const double Y = 63, Br = (B - 6) / 4; Maler.Farbe(Hx(FELD)); Maler.Rund(X, Y, B, 50, 10); for (int32 i = 0; i < 4; i++) { const double Kx = X + 3 + i * Br; const bool b = Reiter == i, m = Knopf(Kx, Y + 3, Br, 44, N[i], [this, i] { Reiter = i; Rolle = 0; bZeigAuto = i == 0; }); if (b || m) { Maler.Farbe(Hx(b ? SCHWARZ : TEXT("f5f0e6"))); Maler.Rund(Kx, Y + 3, Br, 44, 8); } Maler.Farbe(Hx(b ? HELL : SCHWARZ)); Mitte(N[i], Kx + Br / 2, Y + 26, 17); } }
	{ static const TCHAR* N[4] = { TEXT("Tempo"), TEXT("Anzug"), TEXT("Kurven"), TEXT("Gelände") }; double V[4]; Sp.Werte(W->Stand.Ich().Tune, V); for (int32 i = 0; i < 4; i++) { const double Kx = X + (i % 2 ? 219 : 0), Ky = 136 + (i / 2) * 24; Maler.Farbe(Hx(SCHWARZ)); Links(N[i], Kx, Ky + 1, 15); const double Bx = Kx + (i % 2 ? 60 : 54); Maler.Farbe(Hx(TEXT("e3d8c0"))); Maler.Rund(Bx, Ky - 4.5, 153, 9, 4.5); Maler.Farbe(Hx(ROT)); Maler.Rund(Bx, Ky - 4.5, 153 * V[i] / 100, 9, 4.5); } }
	InhaltY = 176; InhaltH = 424; bInhalt = true; Maler.Merken(); Maler.Ausschnitt(X - 4, InhaltY, B + 8, InhaltH); double Y = InhaltY + 6 - Rolle; const double Y0 = Y; const double Br = B - 12; Seite(X, Y, Br); Maler.Zurueck(); bInhalt = false; RolleMax = FMath::Max(0., Y - Y0 + 3 - InhaltH); if (Rolle > RolleMax) { Rolle = RolleMax; bNeu = true; }
	if (RolleMax > 0) { const double Gz = InhaltH + RolleMax; Maler.Farbe(Hx(TEXT("ddd2ba"))); Maler.Rund(X + B - 5, InhaltY, 6, InhaltH, 3); Maler.Farbe(Hx(TEXT("8a8175"))); Maler.Rund(X + B - 5, InhaltY + InhaltH * Rolle / Gz, 6, InhaltH * InhaltH / Gz, 3); }
	{ const double Ky = 606, Kb = (B - 10) / 2; const bool m = Knopf(X, Ky, Kb, 48, TEXT("Burnout testen"), [] {}, true); Maler.Farbe(Hx(bBurnout ? BLAU : m ? TEXT("3a3230") : SCHWARZ)); Maler.Rund(X, Ky, Kb, 48, 12); Maler.Farbe(Hx(HELL)); Mitte(TEXT("Burnout testen"), X + Kb / 2, Ky + 17, 18); Mitte(TEXT("Halten oder ") + Wagen->Stand.Tasten.Name(EKeys::W) + TEXT(" + ") + Wagen->Stand.Tasten.Name(EKeys::SpaceBar), X + Kb / 2, Ky + 35, 13.5);
	const double Fx = X + Kb + 10; const bool f = Knopf(Fx, Ky, Kb, 48, TEXT("Fertig"), [W] { W->WerkstattEnde(); }); const TCHAR* Fa = f ? TEXT("ee3f24") : ROT; Maler.Farbe(Hx(Fa)); Maler.Rund(Fx, Ky, Kb, 48, 11); Maler.Farbe(Hx(HELL)); Maler.Rund(Fx + 2, Ky + 2, Kb - 4, 44, 9); Maler.Farbe(Hx(Fa)); Maler.Rund(Fx + 4, Ky + 4, Kb - 8, 40, 7); Maler.Farbe(Hx(HELL)); Mitte(TEXT("Fertig"), Fx + Kb / 2, Ky + 25, 18, 0); }
	if (!Hinweis.IsEmpty()) { const double Tb = W->Katalog.Schrift.Breite(2, Hinweis) * 16 + 24, Hx0 = FMath::Clamp(Maus.X - Tb / 2, 10., BREIT - Tb - 10), Hy = Maus.Y + 24; Maler.Farbe(Hx(SCHWARZ)); Maler.Rund(Hx0, Hy, Tb, 34, 8); Maler.Farbe(Hx(HELL)); Mitte(Hinweis, Hx0 + Tb / 2, Hy + 18, 16); }
	MalZeit = FPlatformTime::Seconds() - T0;
}

/* ---------- Bild und Eingaben ---------- */
void SKzWerkstatt::Tick(const FGeometry& Ge, const double, const float Dt)
{
	AKzWagen* W = Wagen.Get(); if (!W) return; const double S = Ge.GetLocalSize().Y / 1080. * Ge.Scale; if (S <= .1) return; if (Feld) { const bool a = fmod(FeldZeit, 1.) < .5; FeldZeit += Dt; if (a != (fmod(FeldZeit, 1.) < .5)) bNeu = true; } if (KlebT > 0) { KlebT -= Dt; if (KlebT <= 0) { if (Feld == 3) W->Neubau(); else W->Kleben(); } }
	for (int32 n = 0; n < 3 && (bNeu || S != Masse); n++) { bNeu = false; Malen(S); if (n == 0 || bNeu || true) { if (bNeu) continue; }
		if (!Bild || Bild->GetSizeX() != Maler.W || Bild->GetSizeY() != Maler.H) { Bild.Reset(UTexture2D::CreateTransient(Maler.W, Maler.H, PF_B8G8R8A8)); Bild->SRGB = true; Bild->Filter = TF_Bilinear; Bild->NeverStream = true; Bild->AddressX = Bild->AddressY = TA_Clamp; Bild->UpdateResource(); Pinselbild.SetResourceObject(Bild.Get()); Pinselbild.ImageSize = FVector2D(Maler.W, Maler.H); }
		uint8* D = (uint8*)FMemory::Malloc(Maler.Px.Num()); FMemory::Memcpy(D, Maler.Px.GetData(), Maler.Px.Num()); auto* R = new FUpdateTextureRegion2D(0, 0, 0, 0, Maler.W, Maler.H); Bild->UpdateTextureRegions(0, 1, R, Maler.W * 4, 4, D, [](uint8* Q, const FUpdateTextureRegion2D* P) { FMemory::Free(Q); delete P; }); break; }
}
int32 SKzWerkstatt::OnPaint(const FPaintArgs& A, const FGeometry& Ge, const FSlateRect& R, FSlateWindowElementList& L, int32 Lage, const FWidgetStyle& St, bool bAn) const
{
	if (!Bild) return Lage; const float S = Ge.GetLocalSize().Y / 1080; const FVector2f Gr(Maler.W / Ge.Scale, Maler.H / Ge.Scale), Po((RAND - 4) * S, (Ge.GetLocalSize().Y - HOCH * S) / 2 - 4 * S); FSlateDrawElement::MakeBox(L, ++Lage, Ge.ToPaintGeometry(Gr, FSlateLayoutTransform(Po)), &Pinselbild, ESlateDrawEffect::PreMultipliedAlpha, FLinearColor::White); return Lage;
}
FVector2D SKzWerkstatt::Punkt(const FGeometry& Ge, const FPointerEvent& E) const { const FVector2D P(Ge.AbsoluteToLocal(E.GetScreenSpacePosition())); const double S = Ge.GetLocalSize().Y / 1080; return FVector2D(P.X / S - RAND, (P.Y - Ge.GetLocalSize().Y / 2) / S + HOCH / 2); }
static FReply Fokus(FReply R) { if (GEngine && GEngine->GameViewport) if (TSharedPtr<SViewport> V = GEngine->GameViewport->GetGameViewportWidget()) R.SetUserFocus(V.ToSharedRef(), EFocusCause::SetDirectly); return R; }
FReply SKzWerkstatt::OnMouseButtonDown(const FGeometry& Ge, const FPointerEvent& E)
{
	AKzWagen* W = Wagen.Get(); if (!W || W->Blendet()) return FReply::Handled(); Maus = Punkt(Ge, E); bNeu = true; const bool bL = E.GetEffectingButton() == EKeys::LeftMouseButton; if (Maus.X < 0 || Maus.X > BREIT || Maus.Y < 0 || Maus.Y > HOCH) { bZug = true; Letzt = FVector2D(E.GetScreenSpacePosition()); return Fokus(FReply::Handled().CaptureMouse(AsShared())); } if (!bL) return FReply::Handled(); const int32 F0 = Feld; Feld = 0;
	if (RolleMax > 0 && Maus.X > BREIT - 34 && Maus.X < BREIT - 16 && Maus.Y > InhaltY && Maus.Y < InhaltY + InhaltH) { bBalken = true; Rolle = Klemm((Maus.Y - InhaltY) / InhaltH * (InhaltH + RolleMax) - InhaltH / 2, 0, RolleMax); return Fokus(FReply::Handled().CaptureMouse(AsShared())); }
	if (Reiter == 3 && FeldMB > 0 && Maus.Y > InhaltY && Maus.Y < InhaltY + InhaltH && Maus.X >= FeldMX && Maus.X < FeldMX + FeldMB && Maus.Y >= FeldMY && Maus.Y < FeldMY + FeldMH) { Alt.Add(W->Stand.Ich().Kleber.Bild); if (Alt.Num() > 40) Alt.RemoveAt(0); bMalt = true; Strich = FIntPoint((int32)floor((Maus.X - FeldMX) / FeldMB * 48), (int32)floor((Maus.Y - FeldMY) / FeldMH * 8)); Pinsel(Maus); return Fokus(FReply::Handled().CaptureMouse(AsShared())); }
	const TArray<FKnopf> L = Knoepfe; for (const FKnopf& K : L) if (Maus.X >= K.X && Maus.X < K.X + K.B && Maus.Y >= K.Y && Maus.Y < K.Y + K.H && (!K.bInhalt || (Maus.Y >= InhaltY && Maus.Y < InhaltY + InhaltH))) { if (W->Ton) W->Ton->Spielen(TEXT("click")); if (K.bHalten) { bBurnout = true; W->bProbe = true; return Fokus(FReply::Handled().CaptureMouse(AsShared())); } bFeldNeu = false; K.Tun(); if (bFeldNeu) return FReply::Handled().SetUserFocus(AsShared(), EFocusCause::Mouse); break; } return Fokus(FReply::Handled());
}
void SKzWerkstatt::Testmaus(const FVector2D& P, int32 Art)
{
	const FGeometry& Ge = GetTickSpaceGeometry(); const double S = Ge.GetLocalSize().Y / 1080; const FVector2D Q(Ge.LocalToAbsolute(FVector2D((P.X + RAND) * S, Ge.GetLocalSize().Y / 2 + (P.Y - HOCH / 2) * S))); static FVector2D Vor = Q; FSlateApplication& A = FSlateApplication::Get(); static TSet<FKey> Ge0, An = { EKeys::LeftMouseButton }; const FPointerEvent E(0, 0, Q, Vor, Art == 2 ? Ge0 : An, Art ? EKeys::LeftMouseButton : EKeys::Invalid, 0, FModifierKeysState()); Vor = Q;
	if (Art == 0) A.ProcessMouseMoveEvent(E); else if (Art == 1) A.ProcessMouseButtonDownEvent(nullptr, E); else A.ProcessMouseButtonUpEvent(E);
}
bool SKzWerkstatt::Klicken(const FString& N) { const TArray<FKnopf> L = Knoepfe; for (const FKnopf& K : L) if (K.Name == N) { K.Tun(); bNeu = true; return true; } return false; }
void SKzWerkstatt::Loslassen() { if (bMalt) { bMalt = false; if (Wagen.IsValid()) Wagen->Kleben(); } if (bBurnout) { bBurnout = false; if (Wagen.IsValid()) Wagen->bProbe = false; } bZug = bBalken = false; bNeu = true; }
FReply SKzWerkstatt::OnMouseButtonUp(const FGeometry& Ge, const FPointerEvent& E) { Loslassen(); return FReply::Handled().ReleaseMouseCapture(); }
/* Worauf die Maus steht: neu gemalt wird nur, wenn sich das ändert */
int32 SKzWerkstatt::Drueber() const { for (int32 i = 0; i < Knoepfe.Num(); i++) { const FKnopf& K = Knoepfe[i]; if (Maus.X >= K.X && Maus.X < K.X + K.B && Maus.Y >= K.Y && Maus.Y < K.Y + K.H && (!K.bInhalt || (Maus.Y >= InhaltY && Maus.Y < InhaltY + InhaltH))) return i; } if (Reiter == 2 && Maus.Y > InhaltY && Maus.Y < InhaltY + InhaltH && Maus.Y < InhaltY + 160 - Rolle && Maus.X > 0 && Maus.X < BREIT) return 1000 + (int32)(Maus.X / 23) + 100 * (int32)((Maus.Y + Rolle) / 22); return -1; }
FReply SKzWerkstatt::OnMouseMove(const FGeometry& Ge, const FPointerEvent& E)
{
	Maus = Punkt(Ge, E); if (bZug) { const FVector2D P(E.GetScreenSpacePosition()); if (Wagen.IsValid()) Wagen->Drehen(-(P.X - Letzt.X) * .009 / FMath::Max(.2, Ge.GetLocalSize().Y * Ge.Scale / 1080.)); Letzt = P; } else { if (bMalt) Pinsel(Maus); if (bBalken) Rolle = Klemm((Maus.Y - InhaltY) / InhaltH * (InhaltH + RolleMax) - InhaltH / 2, 0, RolleMax); const int32 D = Drueber(); if (bMalt || bBalken || D != Ueber) bNeu = true; Ueber = D; } return FReply::Handled();
}
FReply SKzWerkstatt::OnMouseWheel(const FGeometry& Ge, const FPointerEvent& E) { Rolle = Klemm(Rolle - E.GetWheelDelta() * 62, 0, RolleMax); bNeu = true; return FReply::Handled(); }
FReply SKzWerkstatt::OnKeyDown(const FGeometry& Ge, const FKeyEvent& E)
{
	if (!Feld) return FReply::Unhandled(); const FKey K = E.GetKey(); if (K == EKeys::Escape || K == EKeys::Enter || K == EKeys::Tab) { Feld = 0; bNeu = true; return Fokus(FReply::Handled()); } if (K == EKeys::V && E.IsControlDown()) { FString T; FPlatformApplicationMisc::ClipboardPaste(T); FeldSetzen(FeldText() + T.Left(40)); } return FReply::Handled();
}
FReply SKzWerkstatt::OnKeyChar(const FGeometry& Ge, const FCharacterEvent& E) { if (!Feld) return FReply::Unhandled(); if (E.IsControlDown() && !E.IsAltDown()) return FReply::Handled(); const TCHAR C = E.GetCharacter(); FString T = FeldText(); if (C == 8) { if (T.Len()) FeldSetzen(T.LeftChop(1)); } else if (C >= 32 && C != 127) FeldSetzen(T + C); return FReply::Handled(); }
