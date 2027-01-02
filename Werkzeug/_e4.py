import sys; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug'); from er import er
# Welt: Hindernisse vom Treffen
er('Kazejima/KzWelt.h',('	TArray<FKzDingArt> DingArten; TArray<FKzDing> Dinge;','	TArray<FKzHindernis> Treffen; void TreffenDazu(TArray<FKzHindernis>&& L) { Treffen = MoveTemp(L); for (const FKzHindernis& O : Treffen) Einordnen(O); } // Autos beim Autotreffen, nur nachts da\n	TArray<FKzDingArt> DingArten; TArray<FKzDing> Dinge;'),
 ('	struct FTreffer {','	void Einordnen(const FKzHindernis& O);\n	struct FTreffer {'))
t=open('D:/KazejimaUnreal/Source/Kazejima/KzWelt.cpp',encoding='utf-8').read()
a=t.index('	for (const FKzHindernis& O : Hart)\n	{'); e=t.index('Gitter.FindOrAdd((int64)i * 8192 + (int64)j).Add(&O);\n	}\n',a)+len('Gitter.FindOrAdd((int64)i * 8192 + (int64)j).Add(&O);\n	}\n'); blk=t[a:e]
body=blk.split('\n	{\n',1)[1].rsplit('	}\n',1)[0].replace('\n		','\n	'); body=body[1:] if body.startswith('\t\t') else body
t=t[:a]+'	for (const FKzHindernis& O : Hart) Einordnen(O);\n'+t[e:]
i=t.index('bool FKzWelt::Laden('); t=t[:i]+'/* trägt ein Hindernis in das Suchgitter ein */\nvoid FKzWelt::Einordnen(const FKzHindernis& O)\n{\n'+body+'}\n'+t[i:]
open('D:/KazejimaUnreal/Source/Kazejima/KzWelt.cpp','w',encoding='utf-8',newline='').write(t)
# Leute
er('Kazejima/KzLeute.cpp',('for (int32 k = 0; k < 6; k++) { FKzPerson P; P.Art = k == 2 && Le.bMiami ? 1 : Arten[k];','static const int32 Gaeste[15] = { 0, 1, 0, 2, 0, 1, 0, 1, 0, 2, 0, 1, 0, 0, 1 }; for (int32 k = 0; k < 21; k++) { FKzPerson P; P.Art = k > 5 ? Gaeste[k - 6] : k == 2 && Le.bMiami ? 1 : Arten[k];'))
er('Kazejima/KzLeute.h',('// fünf Kunden und ein Gast für die Aufträge','// fünf Kunden und ein Gast für die Aufträge, dann 15 Leute vom Autotreffen'))
er('Kazejima/KzLebenAktor.cpp',('I->UpdateInstanceTransform(0, NachUnreal(0, P.Yaw, 0, P.X, P.Y + Hub, P.Z), true, true, true); }','FTransform Tr = NachUnreal(0, P.Yaw, 0, P.X, P.Y + Hub, P.Z); Tr.SetScale3D(FVector(P.Gr)); I->UpdateInstanceTransform(0, Tr, true, true, true); }'),
 ('? 2.4 : .3, 18, Dt)','? 2.4 : FKzModell::Ruhe, 18, Dt)'),('#include "KzLebenDaten.h"','#include "KzLebenDaten.h"\n#include "KzModell.h"'))
er('Kazejima/KzModell.cpp',('? 2.4 : .3, 18, Dt)','? 2.4 : Ruhe, 18, Dt)'),('using namespace Kz;\n','using namespace Kz;\ndouble FKzModell::Ruhe = .3;\n'))
er('Kazejima/KzModell.h',('	int32 Nr = -1; double Bremslicht','	KAZEJIMA_API static double Ruhe; // so hell sind Rücklichter ohne Bremse, nachts mehr\n	int32 Nr = -1; double Bremslicht'))
# Rauch
er('Kazejima/KzRauch.cpp',('static FLinearColor Bunt(const float* F) { const float H = Zu() * .2; return FLinearColor(F[0] + (1 - F[0]) * H, F[1] + (1 - F[1]) * H, F[2] + (1 - F[2]) * H); }','double AKzRauch::Nacht = 0;\nstatic FLinearColor Bunt(const float* F) { const float H = Zu() * .2, N = 1 - .5 * AKzRauch::Nacht; return FLinearColor(10 + (F[0] + (1 - F[0]) * H) * N, (F[1] + (1 - F[1]) * H) * N, (F[2] + (1 - F[2]) * H) * N); } // plus 10 heißt: leuchtet auch nachts in der eigenen Farbe;'))
import re
p='D:/KazejimaUnreal/Source/Kazejima/KzRauch.h'; h=open(p,encoding='utf-8').read(); k=h.index('AKzRauch();'); h=h[:k]+'static double Nacht; '+h[k:]; open(p,'w',encoding='utf-8',newline='').write(h)
# Wetterbild
er('Kazejima/KzWetter.h',('double Belichtung() const { return 1 + Blitz * .8; }','double Belichtung(bool bNacht) const { return 1 + Blitz * (bNacht ? 2.2 : .8); }'),
 ('void Bild(double Dt, const FKzWetter& W, const FVector& Kamera, bool bMiami);','void Bild(double Dt, const FKzWetter& W, const class FKzZeit& Z, const FVector& Kamera, bool bMiami);'),
 ('	static FLinearColor Farbe(const TCHAR* Tag, const TCHAR* Grau, double K);\n',''),('double AltR = -1; bool bAltMi = false;','int32 AltNr = -1;'))
t=open('D:/KazejimaUnreal/Source/Kazejima/KzWetter.cpp',encoding='utf-8').read()
i=t.index('FLinearColor AKzWetterBild::Farbe('); j=t.index('\n',i)+1; t=t[:i]+t[j:]
i=t.index('	if (K != AltR || bMi != bAltMi)'); j=t.index('	const FVector C(Ka.X / 100',i)
t=t[:i]+'''	if (Z.Nr != AltNr)
	{
		AltNr = Z.Nr; const double N = Z.Nacht; const float E = Z.Exp; V(TEXT("Zen"), Z.Zen); V(TEXT("Hor"), Z.Hor); V(TEXT("Deep"), Z.Deep); V(TEXT("Shal"), Z.Shal); V(TEXT("Glow"), Z.Glow * (1 - K)); FLinearColor S = Z.Scheibe; S.A = 1 - Weich(.1, .7, K); V(TEXT("Scheibe"), S); V(TEXT("MSonne"), Z.MSonne); V(TEXT("Wolke"), Z.Wolke); V(TEXT("WolkeL"), Z.WolkeL * (Z.WolkeI * E));
		V(TEXT("Sonne"), FLinearColor(Z.Dir.X, Z.Dir.Y, Z.Dir.Z, N)); V(TEXT("Disc"), FLinearColor(Z.DiscA, Z.DiscB, Z.N, N)); V(TEXT("Berg"), Z.Berg); V(TEXT("Schnee"), Z.Schnee); const bool bN = N > .8, bA = N > .2;
		V(TEXT("Licht1"), FLinearColor((bN ? 1 : N * .7) * E, N * .3 * E, (bN ? 1 : bA ? .55 : .12) * E, (.55 + N * 1.8) * E)); V(TEXT("Licht2"), FLinearColor(bN ? 1.15 : .82, (bA ? 1 : .84) * E, (bN ? .75 : bA ? .4 : .12) * E, Misch(.34, 1, FMath::Min(1., N * 1.15)))); V(TEXT("Lampe"), FLinearColor((bN ? 1.25 : bA ? .8 : .16) * E, 0, 0, 1));
		V(TEXT("RegenF"), Z.Misch3(TEXT("e3ecf4"), TEXT("d9ccd8"), TEXT("8fa0c8"))); V(TEXT("RauchF"), Z.Misch3(TEXT("ffffff"), TEXT("ffd9bb"), TEXT("56648c")));
		// Spiegelung im Lack: so viel dunkler oder bunter wie der Himmel gerade gegenüber dem Tag ist
		auto Teil = [&](int32 Was, const FLinearColor& T) { const FLinearColor A = Z.Trocken(Was), B = FKzZeit::Tagwert(Was, bMi); return FLinearColor(T.R * A.R / B.R, T.G * A.G / B.G, T.B * A.B / B.B); }; V(TEXT("SpZ"), Teil(0, { .03f, .17f, .7f })); V(TEXT("SpH"), Teil(1, { .49f, .72f, .96f })); V(TEXT("SpB"), Teil(2, { .17f, .17f, .15f }));
	}
'''+t[j:]
t=t.replace('void AKzWetterBild::Bild(double Dt, const FKzWetter& W, const FVector& Ka, bool bMi)','void AKzWetterBild::Bild(double Dt, const FKzWetter& W, const FKzZeit& Z, const FVector& Ka, bool bMi)').replace('#include "KzWelt.h"\n','#include "KzWelt.h"\n#include "KzZeit.h"\n',1)
open('D:/KazejimaUnreal/Source/Kazejima/KzWetter.cpp','w',encoding='utf-8',newline='').write(t)
# Stand
er('Kazejima/KzGarage.h',('int32 Herzen = 0, Wetter = 2;','int32 Herzen = 0, Wetter = 2, Zeit = 3, Treffen = 0; double Uhr = 10;'),('// Wetter: 0 = Trocken, 1 = Regen, 2 = Wechselnd','// Wetter: 0 = Trocken, 1 = Regen, 2 = Wechselnd; Zeit: 0 = Tag, 1 = Abend, 2 = Nacht, 3 = im Wechsel; Treffen: beste Punkte beim Autotreffen'))
er('Kazejima/KzGarage.cpp',('Wetter = T == TEXT("sonne") ? 0 : T == TEXT("regen") ? 1 : 2;','Wetter = T == TEXT("sonne") ? 0 : T == TEXT("regen") ? 1 : 2; if (Roh->TryGetStringField(TEXT("zeit"), T)) Zeit = T == TEXT("tag") ? 0 : T == TEXT("abend") ? 1 : T == TEXT("nacht") ? 2 : 3; { double H = 0; if (Roh->TryGetNumberField(TEXT("uhr"), H) && H >= 0 && H < 24) Uhr = H; if (Roh->TryGetNumberField(TEXT("treffen"), H) && H >= 0 && H <= 100) Treffen = (int32)H; }'),
 ('Roh->SetStringField(TEXT("wetter"),','Roh->SetStringField(TEXT("zeit"), Zeit == 0 ? TEXT("tag") : Zeit == 1 ? TEXT("abend") : Zeit == 2 ? TEXT("nacht") : TEXT("wechsel")); Roh->SetNumberField(TEXT("uhr"), Uhr); Roh->SetNumberField(TEXT("treffen"), Treffen); Roh->SetStringField(TEXT("wetter"),'))
# Ton
er('Kazejima/KzTonKern.h',('Musik = 1, Regen = 0;','Musik = 1, Regen = 0; bool bKlub = false; // bKlub: Musik vom Autotreffen'),('std::atomic<float> Spitze{ 0 };','std::atomic<double> Schlag{ -1 }; // Taktschlag der Klubmusik, -1 = läuft nicht\n	std::atomic<float> Spitze{ 0 };'),('KMusik = -1, KHupe = -1;','KMusik = -1, KHupe = -1, KKlub = -1;'),('PMusik = 0,','PMusik = 0, PKlub = 0, Klub = 0,'))
er('Kazejima/KzTonKern.cpp',('KHupe = Namen.FindRef(TEXT("hupe"));','KHupe = Namen.FindRef(TEXT("hupe")); if (const int32* Q = Namen.Find(TEXT("klub"))) KKlub = *Q;'),
 ('const FKlang& M = Klaenge[KMusik]; const double Sm = M.Sr / Sr;','const FKlang& M = Klaenge[KMusik]; const double Sm = M.Sr / Sr; const bool bKl = Ziel.bKlub && KKlub >= 0; if (bKl && Klub < 1e-4) PKlub = 0; const FKlang& Kk = Klaenge[KKlub >= 0 ? KKlub : KMusik]; const double Kb0 = G(Klub, bKl ? 1 : 0, .15), Sk = Kk.Sr / Sr;'),
 ('PMusik -= M.N - M.Schleife; }','PMusik -= M.N - M.Schleife; if (Klub > 1e-4) { const double Kw = Kb0 + (Klub - Kb0) * t; const int32 k = (int32)PKlub; Mw = Mw * (1 - Kw) + (Kk.D[k] + (Kk.D[k + 1] - Kk.D[k]) * (PKlub - k)) * (Mu0 + (Mus - Mu0) * t) * Kw; PKlub += Sk; if (PKlub >= Kk.N) PKlub -= Kk.N - FMath::Max(0, Kk.Schleife); } }'),
 ('	Spitze = FMath::Max(','	Schlag = Ziel.bKlub && Mus > 1e-3 && Klub > .5 ? PKlub / 32000 * 126 / 60 : -1; Spitze = FMath::Max('))
er('Kazejima/KzTon.cpp',('S.Musik = pow(LautM / 70., 1.6);','S.Musik = pow(LautM / 70., 1.6); S.bKlub = bKlub;'))
