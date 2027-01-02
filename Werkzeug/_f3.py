import sys; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug'); from er import er
er('KazejimaEditor/KzVergleich.cpp',('if (Pa.Contains(TEXT("KzAutos"))) return Autos();','if (Pa.Contains(TEXT("KzBewegt"))) return Bewegt(); if (Pa.Contains(TEXT("KzAutos"))) return Autos();'))
# Auto: Reifenbreite und letzte Stelle der Spur
er('Kazejima/KzAuto.h',('bool bQuer; double Ton, Zyl; } S;','bool bQuer; double Ton, Zyl, Tw; } S; struct FSpur { double X = 0, Y = 0, Z = 0, Nx = 0, Nz = 0, A = 0; int32 Da = 0; } Spur[4]; // Spur: letzte Stelle der Reifenspur je Rad'))
er('Kazejima/KzAuto.cpp',('Q(B, TEXT("cyl"), 6) };','Q(B, TEXT("cyl"), 6), Q(B, TEXT("tw"), .28) };'))
# Rauch: Spuren und Blätter
er('Kazejima/KzRauch.h',('AKzRauch(); void Start(UStaticMesh* Wolke);','AKzRauch(); void Start(UStaticMesh* Wolke, UStaticMesh* Spur);'),
('void Auto(const FKzAuto& C, double Dt, const float* Farbe, int32 Knall);','void Auto(FKzAuto& C, double Dt, const float* Farbe, int32 Knall, double Blueten = 0); // Blueten: wie viele Kirschbäume hier stehen'),
('int32 Lebend = 0; void Leer() { for (FTeil& P : Teile) P.R = 0; }','int32 Lebend = 0, Spuren = 0; void Leer();'),
('G = 0, W = 0; FLinearColor F; };','G = 0, W = 0, Blatt = 0; FLinearColor F; }; void Spur(FKzAuto& C, int32 K, double X, double Y, double Z, double A);'),
('UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Netz;','UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> SpurNetz; int32 SpurKopf = 0;\n	UPROPERTY() TObjectPtr<UInstancedStaticMeshComponent> Netz;'))
er('Kazejima/KzRauch.cpp',('void AKzRauch::Start(UStaticMesh* W)\n{\n','''void AKzRauch::Start(UStaticMesh* W, UStaticMesh* Sp)
{
	if (Sp) { SpurNetz = NewObject<UInstancedStaticMeshComponent>(this); SpurNetz->SetMobility(EComponentMobility::Movable); SpurNetz->SetupAttachment(RootComponent); SpurNetz->SetStaticMesh(Sp); SpurNetz->SetNumCustomDataFloats(9); SpurNetz->SetCollisionEnabled(ECollisionEnabled::NoCollision); SpurNetz->SetGenerateOverlapEvents(false); SpurNetz->SetCanEverAffectNavigation(false); SpurNetz->SetCastShadow(false); SpurNetz->SetTranslucentSortPriority(0); TArray<FTransform> T; T.Init(FTransform(FQuat::Identity, FVector(0, 0, -100000)), SPUREN); SpurNetz->AddInstances(T, false); SpurNetz->RegisterComponent(); }
'''),
('static constexpr int32 ZAHL = 1500;','static constexpr int32 ZAHL = 1500, SPUREN = 2600;'),
('T.F = F; T.G = G; T.W = W; }','T.F = F; T.G = G; T.W = W; T.Blatt = 0; }'),
('void AKzRauch::Auto(const FKzAuto& C, double Dt, const float* Fa, int32 Knall)\n','''/* ein Stück Reifenspur anhängen; der Speicher läuft im Kreis */
void AKzRauch::Spur(FKzAuto& C, int32 K, double X, double Y, double Z, double A)
{
	FKzAuto::FSpur& P = C.Spur[K]; if (A <= .02) { P.Da = 0; return; } if (!P.Da) { P = { X, Y, Z, 0, 0, 0, 1 }; return; } const double Dx = X - P.X, Dz = Z - P.Z, D = Laenge(Dx, Dz); if (D < .4) return; if (D > 5) { P.Da = 0; return; }
	const double B = C.S.Tw * .42, Nx = -Dz / D * B, Nz = Dx / D * B; const bool b = P.Da == 2; if (SpurNetz)
	{
		const float V[9] = { (float)(b ? P.Nx : Nx), (float)(b ? P.Nz : Nz), (float)Dx, (float)(Y - P.Y), (float)Dz, (float)Nx, (float)Nz, (float)P.A, (float)A }; SpurNetz->SetCustomData(SpurKopf, TArrayView<const float>(V, 9), false); SpurNetz->UpdateInstanceTransform(SpurKopf, FTransform(FQuat::Identity, Ort(P.X, P.Y, P.Z), FVector(12, 12, 4)), false, true, true); SpurKopf = (SpurKopf + 1) % SPUREN; Spuren++;
	}
	P = { X, Y, Z, Nx, Nz, A, 2 };
}
void AKzRauch::Leer() { for (FTeil& P : Teile) P.R = 0; if (SpurNetz && Spuren) { TArray<FTransform> T; T.Init(FTransform(FQuat::Identity, FVector(0, 0, -100000)), SPUREN); SpurNetz->BatchUpdateInstancesTransforms(0, T, false, true, true); } Spuren = SpurKopf = 0; }
void AKzRauch::Auto(FKzAuto& C, double Dt, const float* Fa, int32 Knall, double Blueten)
'''),
('	for (int32 k = 2; k < 4; k++)\n','''	for (int32 k = 0; k < 4; k++)
	{
		if (k < 2 && (Bo > .2 || (!bBr && Slip < 6))) { C.Spur[k].Da = 0; continue; } const double s = k % 2 ? -1 : 1, z = k < 2 ? C.S.Zf : C.S.Zr;
		Spur(C, k, C.X + Sf * z + Cf * s * C.S.Tr / 2, C.Y + sin(C.Pitch) * z + sin(C.Roll) * s * C.S.Tr / 2 + .035, C.Z + Cf * z - Sf * s * C.S.Tr / 2, bStr ? FMath::Min(.7, A) * (1 - .6 * C.Nass) : FMath::Min(.3 + .3 * C.Nass, A * .5 + (Sp > 8 - 5 * C.Nass ? .12 + .3 * C.Nass : 0)));
	}
	if (C.bBoden && Sp > 9 && Blueten > .1) for (double n = FMath::Min(3., Dt * Sp * 1.5 * Blueten); n > 0; n--) if (n >= 1 || Zu() < n) // unter Kirschbäumen wirbelt das Auto Blütenblätter auf
	{
		static const FLinearColor ROSA[3] = { FLinearColor(1, .56, .71), FLinearColor(1, .44, .61), FLinearColor(1, .7, .81) }; const int32 a = Kopf; Neu(C.X - Sf * L * .5 + R(1.4), C.Y + .1, C.Z - Cf * L * .5 + R(1.4), C.Vx * .42 + R(4), 1.4 + Zu() * 2.6, C.Vz * .42 + R(4), .21, .19, 1 + Zu() * .9, .95, ROSA[FMath::RandHelper(3)], 2.2, 1.2); Teile[a].Blatt = 1;
	}
	for (int32 k = 2; k < 4; k++)
'''),
('(float)(P.A * (1 - t) * FMath::Min(1., t * 9 + .25)) };','(float)(P.Blatt + P.A * (1 - t) * FMath::Min(1., t * 9 + .25)) };'))
# Spielstand: Sterne je Karte
er('Kazejima/KzGarage.h',('int32 Auftraege = 0, Sterne = 0;','int32 Auftraege = 0; TArray<int32> Sterne; int32 SterneMax() const { return FMath::Max(Sterne.Num(), Dort.Sterne.Num()); }'),
('TEXT("mtrack"); double DriftI = 0; } Dort;','TEXT("mtrack"); double DriftI = 0; TArray<int32> Sterne; } Dort;'),('Swap(DriftI, Dort.DriftI);','Swap(DriftI, Dort.DriftI); Swap(Sterne, Dort.Sterne);'),('Sterne >= 30','SterneMax() >= 30'))
er('Kazejima/KzGarage.cpp',('if (Roh->TryGetArrayField(TEXT("stars"), L)) Sterne = L->Num(); if (Roh->TryGetArrayField(TEXT("starsM"), L)) Sterne = FMath::Max(Sterne, L->Num());','{ auto Liste = [&](const TCHAR* N, TArray<int32>& Z) { if (Roh->TryGetArrayField(N, L)) for (const auto& V : *L) { int32 i = -1; if (V->TryGetNumber(i) && i >= 0 && i < 100) Z.AddUnique(i); } }; Liste(TEXT("stars"), Sterne); Liste(TEXT("starsM"), Dort.Sterne); }'),
('Hier.DriftI = DriftI;','Hier.DriftI = DriftI; Hier.Sterne = Sterne;'),('Roh->SetNumberField(TEXT("driftM"), Cb.DriftI);','Roh->SetNumberField(TEXT("driftM"), Cb.DriftI); for (int32 k = 0; k < 2; k++) { L.Reset(); for (const int32 i : (k ? Cb : In).Sterne) L.Add(MakeShared<FJsonValueNumber>(i)); Roh->SetArrayField(k ? TEXT("starsM") : TEXT("stars"), L); }'))
# Spiel
er('Kazejima/KzSpiel.h',('class AKzBahn; class AKzNacht;','class AKzBahn; class AKzBewegt; class AKzNacht;'),('void DingeZurueck();','void DingeZurueck(); void WolkenDrehen(double Dt);'),('double LichtI = 0, HimmelI = 0;','double LichtI = 0, HimmelI = 0, WolkenW = 0;'),
('	UPROPERTY() TObjectPtr<AKzNacht> NachtAkt;\n','	UPROPERTY() TObjectPtr<AKzNacht> NachtAkt;\n	UPROPERTY() TObjectPtr<AKzBewegt> Bewegt;\n	double Wackel = 0; void Wackeln(double V) { Wackel = FMath::Max(Wackel, V); } void SterneUndBall(double Dt); void GipfelKreis();\n'),
('UPROPERTY() TObjectPtr<UKzTon> Ton;','UPROPERTY() TObjectPtr<UKzTon> Ton; int32 SterneAlle() const;'))
er('Kazejima/KzNacht.h',('double Uhr = 0, Ende = 300;','double Ende = 300;'),('FString Lage() const; // für den Prüflauf','FString Lage() const; double Uhr = 0; void RadDrehen(const FTransform& T); // Lage: für den Prüflauf; RadDrehen: Lichter am Riesenrad'))
er('Kazejima/KzNacht.cpp',('FString AKzNacht::Lage() const','void AKzNacht::RadDrehen(const FTransform& T) { if (Rad) Rad->SetWorldTransform(T); }\nFString AKzNacht::Lage() const'))
er('Kazejima/KzSpiel.cpp',('/* ---------- Auto ---------- */\n','void AKzInsel::WolkenDrehen(double Dt) { WolkenW = fmod(WolkenW + Dt * .0016, 2 * UE_DOUBLE_PI); const FQuat Q = NachUnreal(0, WolkenW, 0, 0, 0, 0).GetRotation(); for (UStaticMeshComponent* C : Wolken) if (C->IsVisible()) C->SetWorldRotation(Q); }\n\n/* ---------- Auto ---------- */\n'),
('Fort(TreffAkt); Fort(NachtAkt);','Fort(TreffAkt); Fort(NachtAkt); Fort(Bewegt);'),
('NachtAkt->Start(WegDaten, Insel); }','NachtAkt->Start(WegDaten, Insel); } Bewegt = W->SpawnActor<AKzBewegt>(); Bewegt->Start(Insel->Daten, WegDaten, Insel->Welt); Bewegt->SterneSetzen(Stand.Sterne);'),
('Rauch->Start(D->Wolke);','Rauch->Start(D->Wolke, WegDaten ? WegDaten->Spur.Get() : nullptr);'),
('FKzAuto::Paare(Fest); }\n	}','FKzAuto::Paare(Fest); }\n		if (Bewegt && Bewegt->Ball.bDa && FMath::Abs(Bewegt->Ball.X - Auto.X) < 260 && FMath::Abs(Bewegt->Ball.Z - Auto.Z) < 260) { if (!Leben && GeistT <= 0) Fest = { &Auto }; Bewegt->Ball.Schritt(Insel->Welt, Fest, h); }\n	}'),
('if (Auto.StossV > 6) DriftWeg();','if (Auto.StossV > 6) DriftWeg(); if (Auto.StossV > 0) Wackeln(FMath::Min(1.1, Auto.StossV / 22)); if (Auto.bDing) Wackeln(.18); if (Auto.LandV > 8) Wackeln(FMath::Min(.8, Auto.LandV / 26));'),
('Rauch->Auto(Auto, Dt, Rf, Stand.Ich().Tune[FKzTune::Auspuff]);','Rauch->Auto(Auto, Dt, Rf, Stand.Ich().Tune[FKzTune::Auspuff], Bewegt ? Bewegt->Nahe(Auto.X, Auto.Z) : 0); if (Lage == 0) SterneUndBall(Dt);'),
('	CNeig = Nach(CNeig,','	Wackel = FMath::Max(0., Wackel - Dt * 2.4); if (const double q = Wackel * Wackel * .32 + (c.bBoden && c.Off > .5 ? Klemm(Sp / 60, 0, 1) * .025 : 0) + (c.bNOn ? .012 : 0); q > 0) { Po.X += (FMath::FRand() - .5) * q; Po.Y += (FMath::FRand() - .5) * q; Po.Z += (FMath::FRand() - .5) * q; }\n	CNeig = Nach(CNeig,'),
('	TreffenKreis(); Auftrag.Schritt(Dt);','	GipfelKreis(); TreffenKreis(); Auftrag.Schritt(Dt);'),
('#include "KzSpiel.h"\n','#include "KzSpiel.h"\n#include "KzBewegt.h"\n'))
er('Kazejima/KzSpielWelt.cpp',('Auto, bWerk ? AKzNacht::Halle : Lage == 1 ? AKzNacht::Aus : AKzNacht::Fahrt);','Auto, bWerk ? AKzNacht::Halle : Lage == 1 ? AKzNacht::Aus : AKzNacht::Fahrt); Insel->WolkenDrehen(Dt); if (Bewegt) { Bewegt->Bild(Dt, NachtAkt ? NachtAkt->Uhr : 0, Cam->GetComponentLocation(), Tageszeit); if (NachtAkt && Bewegt->bRadLicht) NachtAkt->RadDrehen(Bewegt->RadLicht); }'),
('/* ---------- Navi und große Karte ---------- */\n','''/* ---------- Sterne, Fußball und die Glocke auf dem Gipfel ---------- */
int32 AKzWagen::SterneAlle() const { return Bewegt ? Bewegt->Sterne.Num() : 30; }
void AKzWagen::SterneUndBall(double Dt)
{
	if (!Bewegt) return; const int32 i = Bewegt->SternBei(Auto.X, Auto.Y, Auto.Z); if (i >= 0)
	{
		const FVector S = Bewegt->Sterne[i].P; Stand.Sterne.AddUnique(i); Bewegt->SterneSetzen(Stand.Sterne); Stand.Sichern(); if (Ton) Ton->Spielen(TEXT("star")); Rauch->Poof(S.X, S.Y, S.Z, 26, FLinearColor(2.2, 1.5, .3)); Auto.Nitro = 1; const int32 n = Stand.Sterne.Num(), N = SterneAlle();
		if (n >= N) { if (Ton) Ton->Spielen(TEXT("win")); Rauch->Konfetti(Auto.X, Auto.Y, Auto.Z); Sagen(TEXT("Alle Sterne gefunden!"), TEXT("Der Goldlack in der Garage ist jetzt frei"), 6); } else Sagen(FString::Printf(TEXT("Stern %d von %d"), n, N), TEXT("Nitro ist wieder voll")); UE_LOG(LogKzW, Display, TEXT("STERN %d: %d von %d"), i, n, N);
	}
	FKzBall& B = Bewegt->Ball; if (!B.bDa) return; if (B.bKick) { B.bKick = false; if (Ton) Ton->Spielen(TEXT("kick")); }
	if (B.Bild(Insel->Welt, Dt) && Laenge(Auto.X - B.X, Auto.Z - B.Z) < 160) { B.Tore++; if (Ton) Ton->Spielen(TEXT("goal")); Rauch->Konfetti(B.X, B.Y, B.Z); Sagen(TEXT("Tor!"), B.Tore > 1 ? FString::Printf(TEXT("Schon %d Tore heute"), B.Tore) : FString(TEXT("Sauber reingeschoben"))); UE_LOG(LogKzW, Display, TEXT("TOR %d"), B.Tore); }
}
void AKzWagen::GipfelKreis()
{
	if (!Bewegt || !Bewegt->GlockeFrei()) return; const double* P = Bewegt->Platz; if (Laenge(Auto.X - P[0], Auto.Z - P[1]) > P[2]) return; const double V = Auto.Tempo();
	if (V < 2.2 && Auto.Bo < .1) { KreisText = TEXT("Glocke läuten"); KreisTun = [this] { if (!Bewegt || !Bewegt->Laeuten()) return; if (Ton) Ton->Spielen(TEXT("glocke")); Punkte(TEXT("Der Wind trägt deinen Wunsch davon"), FString(), 4.2); }; } else if (V < 14) Tipp(TEXT("Anhalten für die Glocke"));
}

/* ---------- Navi und große Karte ---------- */
'''),('#include "KzSpiel.h"\n','#include "KzSpiel.h"\n#include "KzBewegt.h"\n'))
