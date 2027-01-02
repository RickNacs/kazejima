#include "KzSpiel.h"
#include "KzStart.h"
#include "KzBahn.h"
#include "KzLebenAktor.h"
#include "KzMenue.h"
#include "KzRauch.h"
#include "KzTon.h"
#include "Dom/JsonObject.h"
#include "Misc/Base64.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/PlayerController.h"
using namespace Kz;

/* ---------- Aufräumen und Wechseln ---------- */
void AKzWagen::Punkte(const FString& T, const FString& U, double Halten, const FString& Ja) { PktT = T; PktU = U; PktJa = Ja; PktZeit = Halten > 0 ? Halten : 1e9; }
void AKzWagen::DriftWeg() { FreiD = FreiDt = FreiB = FreiBt = 0; if (Rennen) Rennen->DriftWeg(); PktZeit = 0; }
void AKzWagen::MausAn(bool b) { if (APlayerController* C = Cast<APlayerController>(GetController())) { if (b) { FInputModeGameAndUI M; M.SetHideCursorDuringCapture(false); C->SetInputMode(M); } else C->SetInputMode(FInputModeGameOnly()); C->bShowMouseCursor = b; } }
void AKzWagen::PauseSetzen(bool b, const FString& Titel)
{
	if (b == bPause || (b && (Lage == 1 || Lage == 3 || (Blendet() && Titel.IsEmpty())))) return; bPause = b; PauseTitel = Titel; if (b) { OrtMerken(); RennMerken(); Stand.Sichern(); } if (Menue) Menue->Auf(b ? SKzMenue::Pause : SKzMenue::Keins); MausAn(b);
}
void AKzWagen::Aufraeumen()
{
	if (Lage == 0) { Heim[0] = Auto.X; Heim[1] = Auto.Z; Heim[2] = Auto.Yaw; Heim[3] = Auto.Y + .1; } AuftragRuhe(); FotoT = 0; PauseTitel.Reset(); Stand.Fahrt.Reset(); Rennen.Reset(); if (Bahn) Bahn->Weg(); Insel->DingeZurueck(); Rauch->Leer(); MeldungT = 0; Ampel = 0; Geist = FKzGeist(); GeistT = 0; Modell.Zeigen(true); DriftWeg(); KreisText.Reset(); NassT = 0;
	Auto.In = FKzEingabe(); Auto.Gruppe = 0; Auto.bHand = true; Auto.Not = 0; if (Leben) Leben->Rennen(true, {}, Auto.X, Auto.Z); GegnerAutos.Reset(); Anziehen();
}
void AKzWagen::StreckenwahlAuf() { Blenden([this] { if (Lage == 4) { bVomMenue = true; Start->Zu(); } else if (Lage == 0) bVomMenue = false; OrtMerken(); Aufraeumen(); Lage = 1; bPause = false; if (Bahn) Bahn->Strecke(Strecken.Nr(Stand.Strecke)); FlugI = Strecken.Liste[Strecken.Nr(Stand.Strecke)].Start; bFlugNeu = true; if (Menue) Menue->Auf(SKzMenue::Strecken); MausAn(true); }); }
void AKzWagen::StreckeWaehlen(const FString& Id) { if (Stand.Strecke == Id) return; Stand.Strecke = Id; Stand.Sichern(); const int32 n = Strecken.Nr(Id); if (Bahn) Bahn->Strecke(n); FlugI = Strecken.Liste[n].Start; bFlugNeu = true; if (Menue) Menue->Auffrischen(); }
void AKzWagen::FreieFahrt()
{
	Blenden([this] { Aufraeumen(); Lage = 0; bPause = bVomMenue = false; if (Menue) Menue->Auf(SKzMenue::Keins); MausAn(false); Auto.Stellen(Heim[0], Heim[1], Heim[2], Heim[3]); Auto.Nitro = 1; if (Leben) Leben->Rennen(false, {}, Auto.X, Auto.Z); Auftrag.Start(); Schnitt(); FreiGruss(); HilfeT = 14; });
}
int32 AKzWagen::RundenZahl(const FKzStrecke& T) const { return T.bDrift ? T.Runden : Stand.Runden.FindRef(T.Id); }

static FString StreifenZu(const FString& F) { const FLinearColor Q(FColor::FromHex(F)); return Q.R * .3 + Q.G * .6 + Q.B * .1 > .3 ? TEXT("#15171b") : TEXT("#f4f2ec"); }
template<class T> static void Mischeln(TArray<T>& L) { for (int32 i = L.Num() - 1; i > 0; i--) L.Swap(i, FMath::RandHelper(i + 1)); }
/* ---------- Angefangenes Rennen: nach dem Schließen geht es genau dort weiter ---------- */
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
	if (!F->TryGetNumberField(TEXT("runden"), V) || V < 1 || V > 9 || !F->TryGetNumberField(TEXT("stufe"), V) || V < 0 || V > 2 || !F->TryGetNumberField(TEXT("zeit"), V) || !FMath::IsFinite(V) || !Werte(F, TEXT("punkte"), 4, W) || !Werte(F, TEXT("heim"), 4, W) || FMath::Max(FMath::Abs(W[0]), FMath::Abs(W[1])) > 9000 || FMath::Abs(W[2]) > 1000 || FMath::Abs(W[3]) > 9000) return false; const TArray<TSharedPtr<FJsonValue>>* A; const int32 n = S->bDrift ? 1 : 6; if (!F->TryGetArrayField(TEXT("autos"), A) || A->Num() != n) return false;
	for (int32 k = 0; k < n; k++) { const TSharedPtr<FJsonObject>* O; if (!(*A)[k]->TryGetObject(O) || !Werte(*O, TEXT("w"), 20, W) || FMath::Max(FMath::Abs(W[0]), FMath::Abs(W[1])) > 9000 || FMath::Abs(W[2]) > 1000 || FMath::Abs(W[3]) > 9000 || FMath::Max(FMath::Abs(W[4]), FMath::Abs(W[5])) > 200 || (k == n - 1 && W[16] != 0)) return false; for (int32 i = 7; i < 11; i++) if (W[i] < 0 || W[i] >= S->N) return false; FString Na, Fa, Id; if (k < n - 1 && (!(*O)->TryGetStringField(TEXT("name"), Na) || !Na.Contains(TEXT("-")) || !(*O)->TryGetStringField(TEXT("farbe"), Fa) || Fa.Len() != 7 || !(*O)->TryGetStringField(TEXT("id"), Id) || Katalog.Nr(Id) < 0)) return false; } return true;
}
void AKzWagen::RennenAuf() { Blenden([this] { RennenStarten(); }); }
void AKzWagen::RennenStarten(TSharedPtr<FJsonObject> Alt)
{
	TArray<TSharedPtr<FJsonObject>> AltA; if (Alt) { for (const auto& V : Alt->GetArrayField(TEXT("autos"))) AltA.Add(V->AsObject()); Stand.Strecke = Alt->GetStringField(TEXT("strecke")); } Aufraeumen(); Auto.Nitro = 1; const int32 Nr = Strecken.Nr(Stand.Strecke); const FKzStrecke& T = Strecken.Liste[Nr]; Rennen = MakeUnique<FKzRennen>(); FKzRennen& R = *Rennen; R.Alle = &Strecken; R.T = &T; R.Runden = Alt ? (int32)Alt->GetNumberField(TEXT("runden")) : RundenZahl(T); R.Stufe = Alt ? (int32)Alt->GetNumberField(TEXT("stufe")) : Stand.Stufe; Schrift = FKzMitschrift(); Auto.Gruppe = Nr + 1; if (Bahn) Bahn->Strecke(Nr);
	if (Geist.Laden(GeistOrdner(), T, R.Runden) && Bahn) Bahn->GeistAnziehen(Katalog, Geist);
	// Gegner richten sich nach deinem Auto und rüsten bei Tuning zur Hälfte mit
	static const double Sk[3] = { .12, .5, .95 }, Wa[3] = { .9, .4, .15 }; const FKzSpec& Sp = Spec(); const FKzBasis B = FKzBasis::Mitte(FKzBasis::Aus(Sp.P), FKzBasis::Aus(Sp.Getunt(Stand.Ich().Tune))); TArray<FString> Na, Fa; for (const TCHAR* Q : FKzRennen::NAMEN) Na.Add(Q); TArray<int32> Id; for (int32 i = 0; i < Katalog.Autos.Num(); i++) { const FKzSpec& S = Katalog.Autos[i]; if (S.Fund.IsEmpty()) Id.Add(i); if (S.Id == TEXT("kitsune") || S.Id == TEXT("tengu")) Id.Add(i); } for (int32 i = 0; i < 11; i++) if (Stand.Ich().Lack != FKzKatalog::LACKE[i].Hex) Fa.Add(FKzKatalog::LACKE[i].Hex); Mischeln(Na); Mischeln(Id); Mischeln(Fa); for (int32 k = 0; k < AltA.Num() - 1; k++) { Na[k] = AltA[k]->GetStringField(TEXT("name")); Id[k] = Katalog.Nr(AltA[k]->GetStringField(TEXT("id"))); Fa[k] = AltA[k]->GetStringField(TEXT("farbe")); }
	const int32 N = T.bDrift ? 1 : 6; TArray<FKzAuto*> Andere; for (int32 k = 0; k < N; k++)
	{
		if (k == N - 1) { FKzTeilnehmer& E = R.Dazu(Auto, k); E.Name = TEXT("Du"); E.Farbe = Stand.Ich().Lack; continue; }
		const FKzSpec& S = Katalog.Autos[Id[k]]; FKzAuto& C = *GegnerAutos.Add_GetRef(MakeUnique<FKzAuto>()); C.Einrichten(Insel->Welt, S.P, S.P, 0, 1); C.Gruppe = Nr + 1; C.bHand = C.bSpieler = false; Andere.Add(&C); FKzTeilnehmer& E = R.Dazu(C, k); E.Name = Na[k]; E.Farbe = Fa[k]; E.Id = S.Id; E.Wait = FMath::FRand() * Wa[R.Stufe]; E.A = MakeUnique<FKzFahrer>(); E.A->Start(C, T, B, Klemm(Sk[R.Stufe] + (2 - k) * .06, 0, 1)); E.A->I = E.I;
		FString Vor, Schild; Na[k].Split(TEXT("-"), &Vor, &Schild); FKzAussehen A; A.Lack = Fa[k]; if (k % 2 || S.Id == TEXT("kitsune")) A.Streifen = StreifenZu(Fa[k]); if (k % 2) A.Neon = FKzKatalog::NEON[1 + k % 5].Hex; A.Schild = Schild; if (Bahn) Bahn->Gegner(Katalog, k, Id[k], A);
	}
	if (Alt)
	{
		TArray<double> W; for (int32 k = 0; k < AltA.Num(); k++) { FKzTeilnehmer& E = *R.Liste[k]; FKzAuto& C = *E.C; Werte(AltA[k], TEXT("w"), 20, W); C.Stellen(W[0], W[1], W[2], W[3] + .1); C.Vx = W[4]; C.Vz = W[5]; C.Nitro = Klemm(W[6], 0, 1); E.I = W[7]; E.Last = W[8]; E.Good = W[9]; E.Cnt = W[11]; E.Done = W[12]; E.Pr = W[13]; E.T0 = W[14]; E.Best = W[15]; E.Fin = W[16]; E.Wait = W[17]; E.Spread = W[18]; if (E.A) { E.A->I = W[10]; E.A->Bias = W[19]; } }
		R.Zeit = Alt->GetNumberField(TEXT("zeit")); double Te = -1; Alt->TryGetNumberField(TEXT("teil"), Te); R.Teil = (int32)Te; Werte(Alt, TEXT("punkte"), 4, W); for (int32 i = 0; i < 4; i++) R.Punkte[i] = W[i]; Werte(Alt, TEXT("heim"), 4, W); for (int32 i = 0; i < 4; i++) Heim[i] = W[i];
		FString G; TArray<uint8> B8; FKzMitschrift& M = Schrift; M.bOk = false; if (Alt->TryGetStringField(TEXT("geist"), G) && Werte(Alt, TEXT("geistW"), 9, W) && FBase64::Decode(G, B8) && W[0] >= 0 && W[0] <= FKzMitschrift::MAX && B8.Num() == (int32)W[0] * FKzMitschrift::FELD * 2) { M.bOk = true; M.N = W[0]; M.bAnfang = W[1] != 0; for (int32 i = 0; i < 3; i++) M.A[i] = W[2 + i]; M.X = W[5]; M.Y = W[6]; M.Z = W[7]; M.P = W[8]; M.D.SetNumUninitialized(B8.Num() / 2); FMemory::Memcpy(M.D.GetData(), B8.GetData(), B8.Num()); }
	}
	if (Leben) Leben->Rennen(true, Andere, Auto.X, Auto.Z); Lage = 2; bPause = false; if (Menue) Menue->Auf(SKzMenue::Keins); MausAn(false); Schnitt(); HilfeT = 11; Sagen(T.Name, T.bDrift ? FString(TEXT("Drifte so viel du kannst! Links und rechts im Wechsel gibt Kombos")) : FString::Printf(TEXT("%d %s, %s"), R.Runden, R.Runden > 1 ? TEXT("Runden") : TEXT("Runde"), FKzRennen::STUFEN[R.Stufe]), 2.3, FString(), true);
}

/* ---------- Ablauf ---------- */
void AKzWagen::Countdown(double Dt)
{
	FKzRennen& R = *Rennen; const double A = R.Zeit, B = R.Zeit += Dt; auto Ab = [A, B](double V) { return A < V && B >= V; }; auto Klang = [this](const TCHAR* N) { if (Ton) Ton->Spielen(N); }; if (Ab(-1.7)) { Ampel = 1; Klang(TEXT("beep")); } if (Ab(-.8)) { Ampel = 2; Klang(TEXT("beep")); }
	const bool bGas = Auto.In.Gas > 0; Auto.Rpm = Nach(Auto.Rpm, bGas ? .72 + sin(FPlatformTime::Seconds() * 34) * .04 : .17, 7, Dt); if (bGas && R.Gas == 0) R.Gas = B; if (!bGas) R.Gas = 0; if (B < 0) return;
	R.Zeit = 0; Ampel = 3; Klang(TEXT("go")); if (R.Gas != 0 && R.Gas > -.38) { Auto.Vx += sin(Auto.Yaw) * 7; Auto.Vz += cos(Auto.Yaw) * 7; Auto.Nitro = 1; Sagen(TEXT("Perfekter Start"), FString(), 1.4, TEXT("完璧")); }
}
bool AKzWagen::RundeMerken(double V) { double* O = Stand.Runde.Find(Rennen->T->Id); if (O && V >= *O) return false; const bool b = O != nullptr; Stand.Runde.Add(Rennen->T->Id, V); return b; }
/* Fahrschritte im Rennen; auch nach dem Ziel rollen alle weiter */
void AKzWagen::RennSchritt(double Dt)
{
	FKzRennen& R = *Rennen; FKzTeilnehmer& M = R.Ich(); const bool bSelbst = M.A.IsValid(); Auto.bHand = !bSelbst; const FKzEingabe E = Auto.In; double Need = 0, VMax = 999; if (!bSelbst) R.Hilfe(Auto, Stand.bHilfe, Need, VMax); Auto.Not = FMath::Abs(Need); const double Zi = Ziel != 0 ? Klemm(Ziel * (Need != 0 ? .85 : 1) + Need * .5, -1, 1) : Need * .4, Br = Auto.Vf > VMax ? Klemm((Auto.Vf - VMax) * .22, 0, .9) : 0;
	TArray<FKzAuto*> Alle = { &Auto }; for (auto& C : GegnerAutos) Alle.Add(C.Get()); TArray<FKzAuto*> Fest = Alle; if (GeistT > 0) Fest.RemoveAt(0); const int32 n = FMath::Max(1, (int32)ceil(Dt * 120 - .01)); const double h = Dt / n;
	for (int32 q = 0; q < n; q++)
	{
		if (!R.Ich().A) { Auto.Lenken(Zi, h, bAnalog); Auto.In.Gas = Br > 0 ? 0 : E.Gas; Auto.In.Bremse = FMath::Max(E.Bremse, Br); Auto.In.bHand = E.bHand; Auto.In.bNitro = E.bNitro; } for (auto& T : R.Liste) if (T->A) T->A->Schritt(h, Alle, R.Zeit > T->Wait);
		for (FKzAuto* C : Alle) { C->Schritt(h); C->Hindernisse(); C->Dinge(Insel->Welt, Insel->Wach, C == &Auto); } FKzAuto::Paare(Fest);
		R.Zaehlen(h, [this, &R](FKzTeilnehmer& T, double V)
		{
			if (&T != &R.Ich()) return; if (T.Fin != 0) { ImZiel(V); return; } const bool b = RundeMerken(V); if (R.T->bDrift) return; if (Ton) Ton->Spielen(TEXT("lap")); const bool bL = T.Done == R.Runden - 1; Sagen(bL ? FString(TEXT("Letzte Runde")) : FString::Printf(TEXT("Runde %d"), T.Done + 1), FKzRennen::Zeittext(V) + (b ? TEXT(", neue Bestzeit") : TEXT("")), 2, bL ? TEXT("最終周") : TEXT(""), true);
		}); if (R.Over == 0) Schrift.Schreiben(R.Zeit, Auto, R.T->bDrift ? R.Summe() : 0);
	}
	const FVector Ka = Cam->GetComponentLocation() / 100; for (auto& C : GegnerAutos) { if (C->StossV > 5 && Laenge(C->X - Auto.X, C->Z - Auto.Z) < 60) Rauch->Funken(C->StossX, C->StossY, C->StossZ, 8); if (Laenge(C->X - Ka.X, C->Z - Ka.Y) < 130) Rauch->Auto(*C, Dt, nullptr, 0); C->StossV = C->LandV = 0; C->bDing = false; }
}
void AKzWagen::ImZiel(double V)
{
	FKzRennen& R = *Rennen; const FKzStrecke& T = *R.T; FKzTeilnehmer& M = R.Ich(); R.Over = R.Zeit; Ampel = 0; R.Falsch = 0; auto Klang = [this](const TCHAR* N) { if (Ton) Ton->Spielen(N); }; auto Merk = [&](double P) { Schrift.Schreiben(R.Zeit, Auto, P); R.GeistNeu = FKzGeist::Fertig(Schrift, GeistOrdner(), T, R.Runden, R.Zeit, P, Stand.Auto, Stand.Ich().Lack, Stand.Ich().Tune); };
	if (T.bDrift)
	{
		const double P = floor(R.Summe() + .5), Alt = Stand.DriftI; const int32 m = Strecken.Medaille(P); RundeMerken(V); R.bRekord = P > Alt && Alt > 0; if (P > Alt) Stand.DriftI = P; Merk(P); Sagen(m < 0 ? FString(TEXT("Im Ziel!")) : FString::Printf(TEXT("Medaille in %s!"), *Strecken.Medaillen[m].Name), FKzRennen::Zahl(P) + TEXT(" Punkte"), 3.3, m == 2 ? TEXT("優勝") : TEXT("")); if (m == 2) { Klang(TEXT("win")); Rauch->Konfetti(Auto.X, Auto.Y, Auto.Z); } else Klang(TEXT("lap"));
	}
	else
	{
		const int32 r = R.Rang(); const FString Id = FString::Printf(TEXT("%s%d"), *T.Id, R.Runden); const double Alt = Stand.Beste.FindRef(Id); R.bRunde = RundeMerken(V); if (Alt <= 0 || R.Zeit < Alt) { Stand.Beste.Add(Id, R.Zeit); R.bRekord = Alt > 0; } Merk(0);
		Sagen(r == 1 ? FString(TEXT("Gewonnen!")) : FString::Printf(TEXT("%d. Platz"), r), TEXT("Zeit ") + FKzRennen::Zeittext(R.Zeit), 3.3, r == 1 ? TEXT("優勝") : TEXT("")); if (r == 1) { Klang(TEXT("win")); Rauch->Konfetti(Auto.X, Auto.Y, Auto.Z); } else Klang(r <= 3 ? TEXT("lap") : TEXT("lose"));
	}
	Stand.Fahrt.Reset(); Stand.Sichern(); Auto.In = FKzEingabe(); M.A = MakeUnique<FKzFahrer>(); M.A->Start(Auto, T, FKzBasis::Aus(Spec().P), .3); M.A->I = M.I; M.A->F = .8; Auto.Nitro = 0;
}
/* Einmal pro Bild: Gegnertempo, zurück auf die Strecke, falsche Richtung, Driftpunkte */
void AKzWagen::RennBild(double Dt)
{
	FKzRennen& R = *Rennen; FKzTeilnehmer& M = R.Ich(); const FKzStrecke& T = *R.T; if (R.Zeit > 1.65 && R.Zeit < 2.4) Ampel = 0; R.Tempo(); if (R.Over != 0) { if (R.Zeit > R.Over + 3.6 && Lage == 2 && !Blendet()) Blenden([this] { Lage = 3; MeldungT = PktZeit = 0; Orb = Auto.Yaw + 2.6; Schnitt(); if (Menue) Menue->Auf(SKzMenue::Ergebnis); MausAn(true); }); return; }
	const int32 i = M.I; const double Dx = Auto.X - T.X[i], Dz = Auto.Z - T.Z[i], Off = Laenge(Dx, Dz), Vor = Auto.Vx * T.Tx[i] + Auto.Vz * T.Tz[i]; if (Off < T.W / 2 + .5 && Auto.bBoden) { M.Good = i; M.Lost = 0; } else if (Off > T.W / 2 + 5) M.Lost += Dt; if ((Off > 38 || M.Lost > 7) && !Blendet()) { Punkte(TEXT("Zurück auf die Strecke"), FString(), 1.5); Blenden([this] { Zuruecksetzen(); Punkte(TEXT("Zurück auf die Strecke"), FString(), 1.2); }); } R.Falsch = Vor < -4 ? R.Falsch + Dt : 0;
	if (!T.bDrift) { FreiDrift(Dt); return; }
	double W = 0; const auto E = R.Driften(Auto, Dt, W, [&](int32 a, int32 b) { Sagen(Strecken.Teile[a] + TEXT(" geschafft"), FKzRennen::Zahl(R.Punkte[a]) + TEXT(" Punkte. Jetzt: ") + Strecken.Teile[b], 2.4, FString(), true); if (Ton) Ton->Spielen(TEXT("lap")); });
	if (E == FKzRennen::Laeuft && W > 40) Punkte(TEXT("Drift ") + FKzRennen::Zahl(W), R.K > 1 ? FString::Printf(TEXT("Kombo ×%d"), (int32)R.K) : FString(), 0, TEXT("ドリフト")); if (E == FKzRennen::Fertig) { PktZeit = 0; if (W > 40) Punkte(TEXT("+") + FKzRennen::Zahl(W), FString(), 1.1, TEXT("ドリフト")); }
}

/* ---------- Punkte in der freien Fahrt ---------- */
void AKzWagen::FreiDrift(double Dt)
{
	const double A = FMath::Abs(Auto.Beta); const bool bFrei = Lage == 0; const FString Ja = TEXT("ドリフト"); if (Auto.bBoden && A > .2 && Auto.Vf > 5 && Auto.Tempo() > 9) { FreiD += Auto.Tempo() * A * Dt * 14; FreiDt = .75; if (!Auto.bNOn) Auto.Nitro = FMath::Min(1., Auto.Nitro + Dt * A * .05); if (FreiD > 40 && bFrei) Punkte(TEXT("Drift ") + FKzRennen::Zahl(FreiD), FString(), 0, Ja); return; }
	if (FreiDt <= 0 || (FreiDt -= Dt) > 0) return; const double V = FreiD; FreiD = 0; if (!bFrei) return; const FString T = TEXT("Drift ") + FKzRennen::Zahl(V); if (V > 120 && V > Stand.Drift) { Stand.Drift = V; Stand.Sichern(); Punkte(T, TEXT("Neuer Rekord"), 1.9, Ja); } else if (V > 40) Punkte(T, V > 120 ? TEXT("Rekord ") + FKzRennen::Zahl(Stand.Drift) : FString(), 1.1, Ja);
}
double AKzWagen::FreiPunkte(double Dt)
{
	FreiDrift(Dt); const FString Ja = TEXT("全開"); double Neues = 0; if (Auto.Bo > .4) { FreiB += Neues = Dt * 420 * Auto.Bo * (Auto.Off > .5 ? .5 : 1) * (1 + FMath::Min(1.4, FMath::Abs(Auto.W) * .6)); FreiBt = .8; if (FreiB > 60) Punkte(TEXT("Burnout ") + FKzRennen::Zahl(FreiB), FString(), 0, Ja); }
	else if (FreiBt > 0 && (FreiBt -= Dt) <= 0) { const double V = FreiB; FreiB = 0; const FString T = TEXT("Burnout ") + FKzRennen::Zahl(V); if (V > 300 && V > Stand.Burnout) { Stand.Burnout = V; Stand.Sichern(); Punkte(T, TEXT("Neuer Rekord"), 1.9, Ja); } else if (V > 60) Punkte(T, V > 300 ? TEXT("Rekord ") + FKzRennen::Zahl(Stand.Burnout) : FString(), 1.1, Ja); }
	if (Auto.LandV > 0 && Auto.LandLuft > .85 && Auto.Weit >= 14) { const double D = Auto.Weit; const bool b = D > Stand.Sprung + .5; const FString Alt = FString::Printf(TEXT("Rekord: %d m"), FMath::RoundToInt32(Stand.Sprung)); if (b) { Stand.Sprung = D; Stand.Sichern(); } Sagen(FString::Printf(TEXT("%d m weit gesprungen"), FMath::RoundToInt32(D)), b ? FString(TEXT("Neuer Rekord")) : Alt, 2); }
	return Neues;
}

/* ---------- Kamera ---------- */
/* Kreist ums Auto; Rx = so viele Bildpunkte links gehören dem Menü */
void AKzWagen::Kreisen(double Hoch, double Gross, double Rx, const FVector2D& V, double& D, double& H) const { const double Zi = FMath::Min((V.X - Rx) * .66, V.Y * 1.75) * Gross; D = Klemm(4.7 * V.Y / (2 * tan(FMath::DegreesToRadians(19.)) * FMath::Max(60., Zi)), 6.5, 22); H = Hoch; }
bool AKzWagen::KameraRennen(double Dt, const FVector2D& V)
{
	const FKzAuto& c = Auto; const double As = V.Y > 1 ? V.X / V.Y : 1.78, Rx = Menue ? Menue->Rand() * V.Y / 1080 : 0; double A, D, H, La = 0, Ly = .62, F = 38; auto Setz = [&](const FVector& Po, const FVector& Bl, double Fo) { Cam->SetWorldLocationAndRotation(Ort(Po.X, Po.Y, Po.Z), (Ort(Bl.X, Bl.Y, Bl.Z) - Ort(Po.X, Po.Y, Po.Z)).Rotation()); Cam->SetFieldOfView(FMath::RadiansToDegrees(2 * atan(tan(FMath::DegreesToRadians(Fo) / 2) * As))); };
	if (Lage == 1) // Flug über die gewählte Strecke
	{
		const FKzStrecke& T = Strecken.Liste[Strecken.Nr(Stand.Strecke)]; FlugI = fmod(FlugI + Dt * 46 / T.Ds, T.N); auto An = [&T](double I, double Hy) { const int32 a = (int32)floor(I) % T.N, b = (a + 1) % T.N; const double u = I - floor(I); return FVector(Misch(T.X[a], T.X[b], u), Misch(T.Y[a], T.Y[b], u) + Hy, Misch(T.Z[a], T.Z[b], u)); }; const FVector Po = An(FlugI, 15), Bl = An(FlugI + 17, 0);
		if (bFlugNeu) { bFlugNeu = false; FlugPo = Po; FlugBl = Bl; } const double K = 1 - exp(-3 * Dt); FlugPo += (Po - FlugPo) * K; FlugBl += (Bl - FlugBl) * K; Versatz = ((Rx + V.X) / 2) / V.X - .5; Setz(FlugPo, FlugBl, 60); return true;
	}
	if (!Rennen) return false; const double Z = Rennen->Zeit; if (Lage == 3) { Orb += Dt * .16; A = Orb; Kreisen(2.2, .95, Rx, V, D, H); Versatz = ((Rx + V.X) / 2) / V.X - .5; }
	else if (Z < -1.6) { const double K = Weich(-4.4, -1.6, Z); A = c.Yaw + Misch(2.5, 2 * UE_DOUBLE_PI, K); D = Misch(7.5, 6, K); H = Misch(1.1, 2.05, K); La = Misch(0, 3.2, K); Ly = Misch(.7, 1.02, K); F = Misch(44, 58, K); CYaw = c.Yaw; }
	else if (Rennen->Over != 0) { A = Orb = WinkelDiff(CYaw, 0) + (Z - Rennen->Over) * .5; Kreisen(2, .7, 0, V, D, H); } else return false;
	if (Z >= 0) { double N = 1; const double Lo = FMath::Min(1., 3.6 / D); for (double q = .3; q <= 1.01; q += .1) if (Verdeckt(c.X - sin(A) * D * q, c.Yv + 1.4, c.Z - cos(A) * D * q)) { N = FMath::Max(Lo, q - .15); break; } CNah = Nach(CNah, N, N < CNah ? 16 : 3, Dt); D *= CNah; H += (1 - CNah) * 2.6; }
	CY = FMath::Abs(c.Yv - CY) > 12 ? c.Yv : Nach(CY, c.Yv, c.bBoden ? 14 : 8, Dt); FVector Po(c.X - sin(A) * D, CY + H, c.Z - cos(A) * D); const FKzBoden Bo = Insel->Welt.Boden(Po.X, Po.Z); const double Need = FMath::Max(0., FMath::Max(Bo.Y, 0.) + .7 - Po.Y); CHeb = Need > CHeb ? Need : Nach(CHeb, Need, 4, Dt); Po.Y += CHeb; Setz(Po, FVector(c.X + sin(A) * La, CY + Ly, c.Z + cos(A) * La), F); return true;
}
