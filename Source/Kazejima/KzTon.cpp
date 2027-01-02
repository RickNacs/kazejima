#include "KzTon.h"
#include "KzAuto.h"
#include "Misc/CommandLine.h"
#include "Misc/ConfigCacheIni.h"
#include "Misc/Paths.h"
#include "Sound/SoundGenerator.h"
using namespace Kz;

class FKzErzeuger : public ISoundGenerator
{
public:
	FKzErzeuger(TSharedPtr<FKzTonKern, ESPMode::ThreadSafe> K, int32 Ka, double R) : Kern(K), Kanaele(FMath::Max(1, Ka)), Rate(R) {}
	virtual int32 OnGenerateAudio(float* Aus, int32 N) override { Kern->Rechnen(Aus, N / Kanaele, Kanaele, Rate); return N; }
private:
	TSharedPtr<FKzTonKern, ESPMode::ThreadSafe> Kern; int32 Kanaele; double Rate;
};

UKzTon::UKzTon(const FObjectInitializer& I) : Super(I) { NumChannels = 2; bAutoActivate = false; bAllowSpatialization = false; bIsUISound = true; }
bool UKzTon::Bereit()
{
	Kern = MakeShared<FKzTonKern, ESPMode::ThreadSafe>(); if (!Kern->Laden(FPaths::ProjectContentDir() / TEXT("Daten"))) { Kern.Reset(); return false; } if (FParse::Param(FCommandLine::Get(), TEXT("KzLeise"))) Kern->Endlaut = .01f;
	if (GConfig) { GConfig->GetInt(TEXT("Kazejima"), TEXT("Geraeusche"), LautG, GGameUserSettingsIni); GConfig->GetInt(TEXT("Kazejima"), TEXT("Musik"), LautM, GGameUserSettingsIni); GConfig->GetInt(TEXT("Kazejima"), TEXT("MusikAlt"), LautAlt, GGameUserSettingsIni); LautAlt = FMath::Clamp(LautAlt, 10, 100); } LautG = FMath::Clamp(LautG, 0, 100); LautM = FMath::Clamp(LautM, 0, 100); return true;
}
void UKzTon::Merken() { if (GConfig) { GConfig->SetInt(TEXT("Kazejima"), TEXT("Geraeusche"), LautG, GGameUserSettingsIni); if (LautM) LautAlt = LautM; GConfig->SetInt(TEXT("Kazejima"), TEXT("Musik"), LautM, GGameUserSettingsIni); GConfig->SetInt(TEXT("Kazejima"), TEXT("MusikAlt"), LautAlt, GGameUserSettingsIni); GConfig->Flush(false, GGameUserSettingsIni); } }
ISoundGeneratorPtr UKzTon::CreateSoundGenerator(const FSoundGeneratorInitParams& P) { return Kern ? ISoundGeneratorPtr(new FKzErzeuger(Kern, P.NumChannels, P.SampleRate)) : nullptr; }

FKzMotorWert UKzTon::Motor(const FKzAuto& C, double Laut, double Pan) { const double R = C.Rpm, T = C.In.Gas; FKzMotorWert W; W.Zyl = (int32)C.S.Zyl; W.Rate = Misch(.34, 2.75, R) * C.S.Ton * Pan; W.Tief = 380 + 4600 * R * (.3 + .7 * T) + 300; W.Laut = Laut * (.34 + .3 * R + .36 * T * (C.Schalt > 0 ? .4 : 1)); return W; }
void UKzTon::Stellwerte(FKzTonStand& S, const FKzAuto& P)
{
	const double Sp = P.Tempo(), Sl = P.bBoden ? Klemm((FMath::Abs(P.Vl) - 2.6) / 9, 0, 1) + (P.In.Bremse > .6 && P.Vf > 10 ? .25 : 0) + (P.In.bHand && Sp > 5 ? .3 : 0) + P.Bo * .85 : 0; const bool bStr = P.Off < .5; S.Ich = Motor(P, .3, 1); S.Reifen = bStr ? FMath::Min(1., Sl) * .55 : 0; S.Rf0 = 900 + Sp * 5 + FMath::FRand() * 60; S.Rf1 = 1420 + Sp * 6 + FMath::FRand() * 90;
	S.Wind = pow(Klemm(Sp / 75, 0, 1.2), 2) * .2; S.WindF = 300 + Sp * 14; S.Rollen = P.bBoden ? (bStr ? .1 : .8) * Klemm(Sp / 28, 0, 1) : 0; S.Nitro = P.bNOn ? .17 : 0;
}
void UKzTon::Bild(double Dt, const FKzAuto& P, const TArray<const FKzAuto*>& An, double Kx, double Kz_, double Krx, double Krz, bool bAn, bool bHupe)
{
	if (!Kern) return; FKzTonStand S; S.Geraeusche = pow(LautG / 70., 1.6); S.Musik = pow(LautM / 70., 1.6); S.bKlub = bKlub; S.bMenue = !bAn || bWerk; Stellwerte(S, P); S.Hupe = bHupe && bAn ? 1 : 0; S.Regen = Regen * (bAn ? 1 : .55) * (.1 + .05 * FMath::Min(1., bAn ? P.Tempo() / 40 : 0));
	if (!bAn) { S.Ich.Laut = S.Reifen = S.Wind = S.Rollen = S.Nitro = 0; }
	TArray<TPair<double, const FKzAuto*>> L; if (bAn) for (const FKzAuto* C : An) { const double D = Laenge(C->X - Kx, C->Z - Kz_); if (D < 90) L.Add({ D, C }); } L.Sort([](const auto& A, const auto& B) { return A.Key < B.Key; }); if (L.Num() > 3) L.SetNum(3);
	for (FPlatz& Q : Plaetze) if (Q.C && !L.ContainsByPredicate([&](const auto& E) { return E.Value == Q.C; })) { Q.C = nullptr; Q.Pause = .25; } else if (!Q.C) Q.Pause -= Dt; // alter Motor klingt erst aus
	for (const auto& E : L)
	{
		FPlatz* Q = nullptr; for (FPlatz& O : Plaetze) if (O.C == E.Value) Q = &O; if (!Q) { for (FPlatz& O : Plaetze) if (!O.C && O.Pause <= 0) { Q = &O; break; } if (!Q) continue; Q->C = E.Value; Q->D = E.Key; }
		const double Dop = Klemm(1 - (E.Key - Q->D) * .02 * (1 / 60. / FMath::Max(Dt, 1e-3)), .85, 1.18); Q->D = E.Key; Q->W = Motor(*Q->C, .2 * FMath::Square(1 - E.Key / 90), Dop); Q->W.Seite = Klemm(((Q->C->X - Kx) * Krx + (Q->C->Z - Kz_) * Krz) / FMath::Max(6., E.Key), -.8, .8);
	}
	for (int32 k = 0; k < 4; k++) { S.Andere[k] = Plaetze[k].W; if (!Plaetze[k].C) S.Andere[k].Laut = 0; } Kern->Stand(S);
}
void UKzTon::Stoss(double V) { const double A = V < 8 ? 5 : V < 17 ? 12 : 22; auto K = [](double Q) { return .5 * Klemm(Q / 22, .15, 1) + .1; }; Spielen(V < 8 ? TEXT("crash0") : V < 17 ? TEXT("crash1") : TEXT("crash2"), K(V) / K(A)); }
void UKzTon::Landen(double V) { Spielen(TEXT("land"), Klemm(V / 14, .1, 1)); }
void UKzTon::Ruf() { const TCHAR* N[4] = { TEXT("hui0"), TEXT("hui1"), TEXT("hui2"), TEXT("hui3") }; Spielen(N[FMath::RandHelper(4)]); }
