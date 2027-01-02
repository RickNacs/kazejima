import sys; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug'); from er import er
G='Kazejima/KzGarage.cpp'
er(G,('if (!D.bOrt) return; L.Reset(); for (const double V : D.Ort)','if (!D.bOrt) { Roh->RemoveField(N); return; } L.Reset(); for (const double V : D.Ort)'),
 ('\tif (Roh->TryGetStringField(TEXT("car"), T)) {','\t{ const TSharedPtr<FJsonObject>* O; if (Roh->TryGetObjectField(TEXT("fahrt"), O)) Fahrt = *O; }\n\tif (Roh->TryGetStringField(TEXT("car"), T)) {'),
 ('Roh->SetNumberField(TEXT("neu"), NeuV); Roh->SetStringField(TEXT("grafik")','Roh->SetNumberField(TEXT("neu"), NeuV); if (Fahrt) Roh->SetObjectField(TEXT("fahrt"), Fahrt); else Roh->RemoveField(TEXT("fahrt")); Roh->SetStringField(TEXT("grafik")'))
er('Kazejima/KzGarage.h',('\t FString Datei; bool bOrt = false;','\t FString Datei; TSharedPtr<class FJsonObject> Fahrt; /* angefangenes Rennen */ bool bOrt = false;'))
er('Kazejima/KzSpiel.h',('void PauseSetzen(bool b);','void PauseSetzen(bool b, const FString& Titel = FString());'),('RennenStarten();','RennenStarten(TSharedPtr<class FJsonObject> Alt = nullptr); void RennMerken(); bool RennGut(const TSharedPtr<class FJsonObject>& F) const;'))
er('Kazejima/KzSpiel.cpp',
 ('PauseTitel = TEXT("Willkommen zurück"); PauseSetzen(true); return; } Sagen(bNach','PauseSetzen(true, TEXT("Willkommen zurück")); return; } Sagen(bNach'),
 ('Rauch->Leer(); NassT = GeistT = 0; FotoT = 0;\n','Rauch->Leer(); NassT = GeistT = 0; FotoT = 0; Modell.Zeigen(true); PauseTitel.Reset();\n'),
 ('if (Lage != 4) { Auftrag.Start(); FreiGruss(); if (!bTest) { PauseTitel = TEXT("Willkommen zurück"); PauseSetzen(true); } } NeuesZeigen();','if (Lage != 4) { const auto Alt = Stand.Fahrt; Auftrag.Start(); if (!bTest && RennGut(Alt)) { RennenStarten(Alt); Zeigen(.016); Kamera(.016); } else { Stand.Fahrt.Reset(); FreiGruss(); } if (!bTest) PauseSetzen(true, TEXT("Willkommen zurück")); } NeuesZeigen();'),
 ('if (Lage == 4) { MenueBild(Dt); return; } if (bDialog) return;','if (Lage == 4) { MenueBild(Dt); return; } if (bDialog) return; if (!bTest && !bPause && (Lage == 0 || Lage == 2) && !FSlateApplication::Get().IsActive()) PauseSetzen(true); /* anderes Fenster vorn: anhalten */'),
 ('if ((Neu(EKeys::T) || Neu(EKeys::G)) && Lage == 0) WerkstattAuf();','if (Neu(EKeys::T)) ZeitWaehlen((Stand.Zeit + 1) % 4); if (Neu(EKeys::G) && Lage == 0) WerkstattAuf();'),
 ('{ if (bFertig) { OrtMerken(); Stand.Sichern(); } Super::EndPlay(G); }','{ if (bFertig) { OrtMerken(); RennMerken(); Stand.Sichern(); } Super::EndPlay(G); }'),
 ('bPause = false; bWerk = true; bProbe = false;','bPause = false; PauseTitel.Reset(); GeistT = 0; Modell.Zeigen(true); bWerk = true; bProbe = false;'),
 ('Ton->Bild(Dt, Auto, An, Ka.X / 100, Ka.Y / 100, Re.X, Re.Y, true, false); }\n}\n/* Kreise','Ton->Bild(Dt, Auto, An, Ka.X / 100, Ka.Y / 100, Re.X, Re.Y, Z > 0 || Auto.Bo > 0, false); }\n}\n/* Kreise'))
er('Kazejima/KzSpielNacht.cpp',('if (Menue) Menue->Auf(SKzMenue::Keins); MausAn(true); F.Vor =','GeistT = 0; Modell.Zeigen(true); if (Menue) Menue->Auf(SKzMenue::Keins); MausAn(true); F.Vor ='))
er('Kazejima/KzSpielStart.cpp',('Re.X, Re.Y, true, false);\n}\n/* Das Auto steht in der freien','Re.X, Re.Y, false, false);\n}\n/* Das Auto steht in der freien'),
 ('\t\tif (!Dialog) return; if (!bOk)','\t\tif (!Dialog || Lage != 4 || Blendet() || bWerk) return; /* schon losgefahren: nicht stören */ if (!bOk)'))
L='''/* ---------- Angefangenes Rennen: nach dem Schließen geht es genau dort weiter ---------- */
void AKzWagen::RennMerken()
{
	Stand.Fahrt.Reset(); if (Lage != 2 || !Rennen || Rennen->Over != 0 || Rennen->Ich().Fin != 0) return; const FKzRennen& R = *Rennen; const auto F = MakeShared<FJsonObject>(); auto Liste = [](const TArray<double>& Q) { TArray<TSharedPtr<FJsonValue>> L; for (const double V : Q) L.Add(MakeShared<FJsonValueNumber>(V)); return L; };
	F->SetStringField(TEXT("karte"), Stand.bMiami ? TEXT("miami") : TEXT("insel")); F->SetStringField(TEXT("strecke"), R.T->Id); F->SetStringField(TEXT("auto"), Stand.Auto); F->SetNumberField(TEXT("runden"), R.Runden); F->SetNumberField(TEXT("stufe"), R.Stufe); F->SetNumberField(TEXT("zeit"), R.Zeit); F->SetNumberField(TEXT("teil"), R.Teil); F->SetArrayField(TEXT("punkte"), Liste({ R.Punkte[0], R.Punkte[1], R.Punkte[2], R.Punkte[3] })); F->SetArrayField(TEXT("heim"), Liste({ Heim[0], Heim[1], Heim[2], Heim[3] }));
	TArray<TSharedPtr<FJsonValue>> A; for (const auto& Q : R.Liste)
	{
		const FKzTeilnehmer& E = *Q; const FKzAuto& C = *E.C; const auto O = MakeShared<FJsonObject>(); O->SetStringField(TEXT("name"), E.Name); O->SetStringField(TEXT("farbe"), E.Farbe); O->SetStringField(TEXT("id"), E.Id);
		O->SetArrayField(TEXT("w"), Liste({ C.X, C.Z, C.Yaw, C.Y, C.Vx, C.Vz, C.Nitro, (double)E.I, (double)E.Last, (double)E.Good, (double)(E.A ? E.A->I : E.I), (double)E.Cnt, (double)E.Done, E.Pr, E.T0, E.Best, E.Fin, E.Wait, E.Spread, E.A ? E.A->Bias : 0. })); A.Add(MakeShared<FJsonValueObject>(O));
	}
	F->SetArrayField(TEXT("autos"), A); if (Schrift.bOk) { const FKzMitschrift& M = Schrift; F->SetArrayField(TEXT("geistW"), Liste({ (double)M.N, M.bAnfang ? 1. : 0., M.A[0], M.A[1], M.A[2], M.X, M.Y, M.Z, M.P })); F->SetStringField(TEXT("geist"), FBase64::Encode((const uint8*)M.D.GetData(), M.D.Num() * sizeof(int16))); } Stand.Fahrt = F;
}
static bool Werte(const TSharedPtr<FJsonObject>& O, const TCHAR* N, int32 n, TArray<double>& W) { const TArray<TSharedPtr<FJsonValue>>* L; W.Reset(); if (!O || !O->TryGetArrayField(N, L) || L->Num() != n) return false; for (const auto& V : *L) { double D = 0; if (!V->TryGetNumber(D) || !FMath::IsFinite(D)) return false; W.Add(D); } return true; }
bool AKzWagen::RennGut(const TSharedPtr<FJsonObject>& F) const
{
	FString T; double V = 0; TArray<double> W; if (!F || !F->TryGetStringField(TEXT("karte"), T) || (T == TEXT("miami")) != Stand.bMiami || !F->TryGetStringField(TEXT("auto"), T) || T != Stand.Auto || !F->TryGetStringField(TEXT("strecke"), T)) return false; const FKzStrecke* S = Strecken.Liste.FindByPredicate([&T](const FKzStrecke& Q) { return Q.Id == T; }); if (!S) return false;
	if (!F->TryGetNumberField(TEXT("runden"), V) || V < 1 || V > 9 || !F->TryGetNumberField(TEXT("stufe"), V) || V < 0 || V > 2 || !F->TryGetNumberField(TEXT("zeit"), V) || !FMath::IsFinite(V) || !Werte(F, TEXT("punkte"), 4, W) || !Werte(F, TEXT("heim"), 4, W)) return false; const TArray<TSharedPtr<FJsonValue>>* A; const int32 n = S->bDrift ? 1 : 6; if (!F->TryGetArrayField(TEXT("autos"), A) || A->Num() != n) return false;
	for (int32 k = 0; k < n; k++) { const TSharedPtr<FJsonObject>* O; if (!(*A)[k]->TryGetObject(O) || !Werte(*O, TEXT("w"), 20, W) || FMath::Max(FMath::Abs(W[0]), FMath::Abs(W[1])) > 9000) return false; for (int32 i = 7; i < 11; i++) if (W[i] < 0 || W[i] >= S->N) return false; FString Na, Fa, Id; if (k < n - 1 && (!(*O)->TryGetStringField(TEXT("name"), Na) || !Na.Contains(TEXT("-")) || !(*O)->TryGetStringField(TEXT("farbe"), Fa) || Fa.Len() != 7 || !(*O)->TryGetStringField(TEXT("id"), Id) || Katalog.Nr(Id) < 0)) return false; } return true;
}
'''
er('Kazejima/KzSpielRennen.cpp',
 ('#include "KzTon.h"\n','#include "KzTon.h"\n#include "Dom/JsonObject.h"\n#include "Misc/Base64.h"\n'),
 ('void AKzWagen::PauseSetzen(bool b)\n','void AKzWagen::PauseSetzen(bool b, const FString& Titel)\n'),
 ('Lage == 3 || Blendet()))) return; bPause = b; if (b) { OrtMerken(); Stand.Sichern(); } else PauseTitel.Reset();','Lage == 3 || (Blendet() && Titel.IsEmpty())))) return; bPause = b; PauseTitel = Titel; if (b) { OrtMerken(); RennMerken(); Stand.Sichern(); }'),
 ('AuftragRuhe(); FotoT = 0; Rennen.Reset();','AuftragRuhe(); FotoT = 0; PauseTitel.Reset(); Stand.Fahrt.Reset(); Rennen.Reset();'),
 ('void AKzWagen::RennenAuf() {',L+'void AKzWagen::RennenAuf() {'),
 ('void AKzWagen::RennenStarten()\n{\n\tAufraeumen();','void AKzWagen::RennenStarten(TSharedPtr<FJsonObject> Alt)\n{\n\tTArray<TSharedPtr<FJsonObject>> AltA; if (Alt) { for (const auto& V : Alt->GetArrayField(TEXT("autos"))) AltA.Add(V->AsObject()); Stand.Strecke = Alt->GetStringField(TEXT("strecke")); } Aufraeumen();'),
 ('R.Runden = RundenZahl(T); R.Stufe = Stand.Stufe;','R.Runden = Alt ? (int32)Alt->GetNumberField(TEXT("runden")) : RundenZahl(T); R.Stufe = Alt ? (int32)Alt->GetNumberField(TEXT("stufe")) : Stand.Stufe;'),
 ('Mischeln(Na); Mischeln(Id); Mischeln(Fa);\n','Mischeln(Na); Mischeln(Id); Mischeln(Fa); for (int32 k = 0; k < AltA.Num() - 1; k++) { Na[k] = AltA[k]->GetStringField(TEXT("name")); Id[k] = Katalog.Nr(AltA[k]->GetStringField(TEXT("id"))); Fa[k] = AltA[k]->GetStringField(TEXT("farbe")); }\n'),
 ('E.Name = Na[k]; E.Farbe = Fa[k];','E.Name = Na[k]; E.Farbe = Fa[k]; E.Id = S.Id;'),
 ('\tif (Leben) Leben->Rennen(true, Andere, Auto.X, Auto.Z); Lage = 2;','''	if (Alt)
	{
		TArray<double> W; for (int32 k = 0; k < AltA.Num(); k++) { FKzTeilnehmer& E = *R.Liste[k]; FKzAuto& C = *E.C; Werte(AltA[k], TEXT("w"), 20, W); C.Stellen(W[0], W[1], W[2], W[3] + .1); C.Vx = W[4]; C.Vz = W[5]; C.Nitro = Klemm(W[6], 0, 1); E.I = W[7]; E.Last = W[8]; E.Good = W[9]; E.Cnt = W[11]; E.Done = W[12]; E.Pr = W[13]; E.T0 = W[14]; E.Best = W[15]; E.Fin = W[16]; E.Wait = W[17]; E.Spread = W[18]; if (E.A) { E.A->I = W[10]; E.A->Bias = W[19]; } }
		R.Zeit = Alt->GetNumberField(TEXT("zeit")); double Te = -1; Alt->TryGetNumberField(TEXT("teil"), Te); R.Teil = (int32)Te; Werte(Alt, TEXT("punkte"), 4, W); for (int32 i = 0; i < 4; i++) R.Punkte[i] = W[i]; Werte(Alt, TEXT("heim"), 4, W); for (int32 i = 0; i < 4; i++) Heim[i] = W[i];
		FString G; TArray<uint8> B8; FKzMitschrift& M = Schrift; M.bOk = false; if (Alt->TryGetStringField(TEXT("geist"), G) && Werte(Alt, TEXT("geistW"), 9, W) && FBase64::Decode(G, B8) && W[0] >= 0 && W[0] <= FKzMitschrift::MAX && B8.Num() == (int32)W[0] * FKzMitschrift::FELD * 2) { M.bOk = true; M.N = W[0]; M.bAnfang = W[1] != 0; for (int32 i = 0; i < 3; i++) M.A[i] = W[2 + i]; M.X = W[5]; M.Y = W[6]; M.Z = W[7]; M.P = W[8]; M.D.SetNumUninitialized(B8.Num() / 2); FMemory::Memcpy(M.D.GetData(), B8.GetData(), B8.Num()); }
	}
	if (Leben) Leben->Rennen(true, Andere, Auto.X, Auto.Z); Lage = 2;'''))
er('Kazejima/KzStart.h',('virtual FString FeldText() const override; virtual void FeldSetzen(const FString& T) override;','virtual FString FeldText() const override; virtual void FeldSetzen(const FString& T) override; bool bLeer = false;'))
er('Kazejima/KzStart.cpp',('FString SKzStart::FeldText() const { return','FString SKzStart::FeldText() const { if (Feld == 1 && bLeer) return FString(); return'),
 ('{ const FString T = FKzStand::SchildSauber(T0); Wagen','{ const FString T = FKzStand::SchildSauber(T0); bLeer = T.IsEmpty(); Wagen'),('TEXT("Kennzeichen"), [this] { Feld = 1; })','TEXT("Kennzeichen"), [this] { Feld = 1; bLeer = false; })'))
er('Kazejima/KzWerkstatt.h',('FString Hinweis;','FString Hinweis; bool bLeer = false;'))
er('Kazejima/KzWerkstatt.cpp',('[this, N] { Feld = N; FeldZeit = 0;','[this, N] { Feld = N; bLeer = false; FeldZeit = 0;'),('const int32 Al = Feld; Feld = N; const FString T = FeldText(); Feld = Al;','const int32 Al = Feld; Feld = N; const FString T = Al == N && N == 3 && bLeer ? FString() : FeldText(); Feld = Al;'),
 ('T = FKzStand::SchildSauber(T); W->Stand.Schild','T = FKzStand::SchildSauber(T); bLeer = T.IsEmpty(); W->Stand.Schild'))
