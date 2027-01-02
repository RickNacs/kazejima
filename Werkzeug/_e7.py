import sys; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug'); from er import er
er('KazejimaEditor/KzVergleich.cpp',('#include "KzWetter.h"\n','#include "KzWetter.h"\n#include "KzZeit.h"\n#include "KzTreffen.h"\n'),
('	if (Pa.Contains(TEXT("KzSechs"))) return Sechs();' if False else 'if (Pa.Contains(TEXT("KzSechs"))) return Sechs();','if (Pa.Contains(TEXT("KzSechs"))) return Sechs(); if (Pa.Contains(TEXT("KzNacht"))) return Nacht();'),
('int32 UKzVergleichCommandlet::Main(','''/* Tageszeiten: alle Farben und Werte zu jeder halben Stunde, trocken und bei Regen, dazu die Punkte vom Autotreffen */
static int32 Nacht()
{
	FString T; TArray<TSharedPtr<FJsonValue>> L; FFileHelper::LoadFileToString(T, *Alt(TEXT("testnacht.json"))); if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), L)) return 2; FKzZeit Z; Z.Start(bMi); TMap<FString, double> Gr; TMap<FString, FString> Wo; int32 n = 0;
	for (const auto& V : L)
	{
		const auto O = V->AsObject(); const double H = O->GetNumberField(TEXT("h")), K = O->GetNumberField(TEXT("k")); const FString Na = O->GetStringField(TEXT("n")); if (H < 0) Z.Fest(Na == TEXT("tag") ? 0 : Na == TEXT("abend") ? 1 : 2); else Z.Uhrzeit(H, true); Z.Rechnen(K); n++;
		auto Mess = [&](const TCHAR* F, double A, double B) { const double D = FMath::Abs(A - B); if (D > Gr.FindOrAdd(F)) { Gr[F] = D; Wo.Add(F, FString::Printf(TEXT("%s h %.1f k %.1f: %.4f statt %.4f"), *Na, H, K, A, B)); } }; auto Zahl = [&](const TCHAR* F, double A) { double B = 0; if (O->TryGetNumberField(F, B)) Mess(F, A, B); else Mess(F, 1e9, 0); }; auto Drei = [&](const TCHAR* F, double A, double B, double C) { const auto& Q = O->GetArrayField(F); Mess(F, A, Q[0]->AsNumber()); Mess(F, B, Q[1]->AsNumber()); Mess(F, C, Q[2]->AsNumber()); }; auto Fa = [&](const TCHAR* F, const FLinearColor& C) { Drei(F, C.R, C.G, C.B); };
		Zahl(TEXT("night"), Z.Nacht); Zahl(TEXT("si"), Z.SonneI); Zahl(TEXT("hi"), Z.HimmelI); Zahl(TEXT("csi"), Z.WolkeI); Zahl(TEXT("N"), Z.N); Zahl(TEXT("near"), Z.Nah); Zahl(TEXT("far"), Z.Fern); Zahl(TEXT("exp"), Z.Exp); Drei(TEXT("dir"), Z.Dir.X, Z.Dir.Y, Z.Dir.Z); Drei(TEXT("licht"), Z.Licht.X, Z.Licht.Y, Z.Licht.Z); { const auto& Q = O->GetArrayField(TEXT("disc")); Mess(TEXT("disc"), Z.DiscA, Q[0]->AsNumber()); Mess(TEXT("disc"), Z.DiscB, Q[1]->AsNumber()); }
		Fa(TEXT("sun"), Z.Sonne); Fa(TEXT("sky"), Z.Himmel); Fa(TEXT("gnd"), Z.Boden); Fa(TEXT("zen"), Z.Zen); Fa(TEXT("hor"), Z.Hor); Fa(TEXT("glow"), Z.Glow); Fa(TEXT("sunc"), Z.Scheibe); Fa(TEXT("berg"), Z.Berg); Fa(TEXT("schnee"), Z.Schnee); Fa(TEXT("deep"), Z.Deep); Fa(TEXT("shal"), Z.Shal); Fa(TEXT("wsun"), Z.MSonne); Fa(TEXT("cloud"), Z.Wolke); Fa(TEXT("cs"), Z.WolkeL);
	}
	double Al = 0; for (const auto& P : Gr) { Al = FMath::Max(Al, P.Value); if (P.Value > .002) UE_LOG(LogKzV, Display, TEXT("ANDERS %s: %s"), *P.Key, *Wo[P.Key]); } UE_LOG(LogKzV, Display, TEXT("TAGESZEIT: %d Zeitpunkte, %d Werte, groesste Abweichung %.6f"), n, Gr.Num(), Al);
	TSharedPtr<FJsonObject> J; T.Reset(); FFileHelper::LoadFileToString(T, *Alt(TEXT("nacht.json"))); if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J)) return 3; static const TCHAR* Na[13] = { TEXT("motor"), TEXT("turbo"), TEXT("reifen"), TEXT("fahrwerk"), TEXT("bremsen"), TEXT("nitro"), TEXT("kit"), TEXT("spoiler"), TEXT("felge"), TEXT("felgf"), TEXT("tief"), TEXT("auspuff"), TEXT("lack") };
	for (const auto& V : J->GetArrayField(TEXT("wert"))) { const auto& A = V->AsArray(); FKzEigen E; const auto U = A[0]->AsObject(); for (int32 k = 0; k < 13; k++) { double Q = 0; if (U->TryGetNumberField(Na[k], Q)) E.Tune.W[k] = (int32)Q; } if (A[1]->AsNumber() != 0) E.Neon = TEXT("#10d8ff"); E.bStreifen = A[2]->AsNumber() != 0; const int32 P = AKzTreffen::Wert(E); UE_LOG(LogKzV, Display, TEXT("TREFFEN Punkte %d, alt %d%s"), P, (int32)A[3]->AsNumber(), P == (int32)A[3]->AsNumber() ? TEXT("") : TEXT("  ANDERS")); }
	return 0;
}
int32 UKzVergleichCommandlet::Main('''))
