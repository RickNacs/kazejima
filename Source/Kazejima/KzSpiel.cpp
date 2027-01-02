#include "KzSpiel.h"
#include "KzLeiste.h"
#include "StaticMeshAttributes.h"
#include "MeshDescription.h"
#include "KzBewegt.h"
#include "KzStart.h"
#include "KzAnzeige.h"
#include "KzGrosseKarte.h"
#include "KzWegweiser.h"
#include "KzBahn.h"
#include "KzMenue.h"
#include "KzInselDaten.h"
#include "KzLebenAktor.h"
#include "KzLebenDaten.h"
#include "KzTon.h"
#include "KzAutoDaten.h"
#include "KzRauch.h"
#include "KzScheunen.h"
#include "KzWerkstatt.h"
#include "KzNacht.h"
#include "KzTreffen.h"
#include "KzFoto.h"
#include "HAL/FileManager.h"
#include "Camera/CameraComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "Engine/StaticMesh.h"
#include "Engine/TextureCube.h"
#include "Framework/Application/SlateApplication.h"
#include "GameFramework/PlayerController.h"
#include "HAL/IConsoleManager.h"
#include "Kismet/KismetSystemLibrary.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/CommandLine.h"
#include "Misc/Paths.h"
#include "Dom/JsonObject.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Scalability.h"
#include "UnrealClient.h"
using namespace Kz;
DEFINE_LOG_CATEGORY_STATIC(LogKz, Log, All);

/* ---------- Insel ---------- */
AKzInsel::AKzInsel() { PrimaryActorTick.bCanEverTick = false; RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Wurzel")); RootComponent->SetMobility(EComponentMobility::Movable); }

template<class T> static T* Dazu(AActor* A, EComponentMobility::Type M = EComponentMobility::Movable) { T* C = NewObject<T>(A); C->SetMobility(M); C->SetupAttachment(A->GetRootComponent()); return C; }
static void OhneStoss(UPrimitiveComponent* C) { C->SetCollisionEnabled(ECollisionEnabled::NoCollision); C->SetGenerateOverlapEvents(false); C->SetCanEverAffectNavigation(false); }

static FVector Ort3(const FVector& P) { return FVector(P.X, P.Z, P.Y); }
bool AKzInsel::Aufbauen(bool bMiami)
{
	if (!Welt.Laden(FKzKarte::Daten(bMiami))) { UE_LOG(LogKz, Error, TEXT("Fahrdaten fehlen")); return false; }
	Daten = LoadObject<UKzInselDaten>(nullptr, *FKzKarte::Pfad(bMiami, TEXT("InselDaten"))); if (!Daten) { UE_LOG(LogKz, Error, TEXT("InselDaten fehlen")); return false; }
	DingNetze.SetNum(Welt.DingArten.Num());
	TMap<FString, UMaterialInstanceDynamic*> AutoFarben; for (const FKzTeil& T : Daten->Teile)
	{
		if (T.bAuto)
		{
			for (int32 k = 0; k < T.Orte.Num(); k++)
			{
				UStaticMeshComponent* C = Dazu<UStaticMeshComponent>(this); C->SetStaticMesh(T.Netz); C->SetRelativeTransform(T.Orte[k]); if (T.Stoff) C->SetMaterial(0, T.Stoff); OhneStoss(C); C->SetCastShadow(T.bSchatten); C->LDMaxDrawDistance = T.Weit * 100;
				if (T.Stoff && T.Farben.IsValidIndex(k * 3 + 2)) { const FLinearColor F(T.Farben[k * 3], T.Farben[k * 3 + 1], T.Farben[k * 3 + 2]); UMaterialInstanceDynamic*& M = AutoFarben.FindOrAdd(F.ToString()); if (!M) { M = UMaterialInstanceDynamic::Create(T.Stoff, this); M->SetVectorParameterValue(TEXT("Farbe"), F); } C->SetMaterial(0, M); }
				C->RegisterComponent();
			}
			continue;
		}
		UStaticMeshComponent* C;
		if (T.Orte.Num())
		{
			UInstancedStaticMeshComponent* I = Dazu<UInstancedStaticMeshComponent>(this); C = I; I->SetStaticMesh(T.Netz); if (T.Farben.Num()) I->SetNumCustomDataFloats(3); I->AddInstances(T.Orte, false);
			for (int32 k = 0; k * 3 + 2 < T.Farben.Num(); k++) I->SetCustomData(k, TArrayView<const float>(&T.Farben[k * 3], 3));
			if (!T.Ding.IsEmpty()) for (int32 a = 0; a < Welt.DingArten.Num(); a++) if (Welt.DingArten[a].Name == T.Ding) DingNetze[a] = I;
		}
		else { C = Dazu<UStaticMeshComponent>(this); C->SetStaticMesh(T.Netz); }
		OhneStoss(C); C->SetCastShadow(T.bSchatten); if (T.Weit > 0) C->LDMaxDrawDistance = T.Weit * 100; if (T.bWolke) Wolken.Add(C); C->RegisterComponent();
	}
	if (bMiami) for (const FKzTrichter& F : Welt.Trichter) if (F.U0 > 0)
	{
		UMaterialInterface* As = LoadObject<UMaterialInterface>(nullptr, F.bGras ? TEXT("/Game/Miami/MI_1.MI_1") : TEXT("/Game/Miami/MI_11.MI_11")); /* Stoff und Muster wie die Flächen daneben */
		auto Kachel = [&F](const FVector& P) { return F.bGras ? FVector2f(P.X / 6 - floor(F.X / 6), floor(F.Z / 6) - P.Z / 6) : FVector2f((P.X + F.U0) / 8 - floor((F.X + F.U0) / 8), floor((F.Z + F.V0) / 8) - (P.Z + F.V0) / 8); }; FMeshDescription D; FStaticMeshAttributes At(D); At.Register(); auto Vp = At.GetVertexPositions(); auto In = At.GetVertexInstanceNormals(); auto Ta = At.GetVertexInstanceTangents(); auto Bi = At.GetVertexInstanceBinormalSigns(); auto Ic = At.GetVertexInstanceColors(); auto Iu = At.GetVertexInstanceUVs(); const FPolygonGroupID Gr = D.CreatePolygonGroup(); At.GetPolygonGroupMaterialSlotNames()[Gr] = TEXT("Stoff"); TArray<FVertexInstanceID> E;
		for (int32 a = 0; a <= F.NA; a++) for (int32 b = 0; b <= F.NB; b++) { const FVector& P = F.At(a, b); FVector Nn = FVector::CrossProduct(Ort3(F.At(FMath::Min(a + 1, F.NA), b) - F.At(FMath::Max(a - 1, 0), b)), Ort3(F.At(a, FMath::Min(b + 1, F.NB)) - F.At(a, FMath::Max(b - 1, 0)))).GetSafeNormal(); if (Nn.Z < 0) Nn = -Nn; if (Nn.Z < .1) Nn = FVector(0, 0, 1); const FVertexID V = D.CreateVertex(); Vp[V] = FVector3f(Ort3(P) * 100); const FVertexInstanceID Q = D.CreateVertexInstance(V); E.Add(Q); In[Q] = FVector3f(Nn); Ta[Q] = FVector3f(1, 0, 0); Bi[Q] = 1; const int32 Nv = a * (F.NB + 1) + b; Ic[Q] = F.Farbe.IsValidIndex(Nv) ? FVector4f(F.Farbe[Nv].X, F.Farbe[Nv].Y, F.Farbe[Nv].Z, 1) : FVector4f(1, 1, 1, 1); Iu.Set(Q, 0, Kachel(P)); }
		for (int32 a = 0; a < F.NA; a++) for (int32 b = 0; b < F.NB; b++) { const int32 k = a * (F.NB + 1) + b, l = k + F.NB + 1; auto Drei = [&](int32 p, int32 q, int32 r) { const FVector Kr = FVector::CrossProduct(Ort3(F.G[q] - F.G[p]), Ort3(F.G[r] - F.G[p])); if (Kr.Z > 0) Swap(q, r); D.CreateTriangle(Gr, { E[p], E[q], E[r] }); }; Drei(k, k + 1, l); Drei(l + 1, l, k + 1); }
		/* Zur Straße hin 80 cm unter den Asphalt schieben, sonst sieht man durch den feinen Spalt */
		auto Ecke = [&](const FVector& P, int32 a) { const int32 Nv = a * (F.NB + 1); const FVertexID V = D.CreateVertex(); Vp[V] = FVector3f(Ort3(P) * 100); const FVertexInstanceID Q = D.CreateVertexInstance(V); In[Q] = FVector3f(0, 0, 1); Ta[Q] = FVector3f(1, 0, 0); Bi[Q] = 1; Ic[Q] = F.Farbe.IsValidIndex(Nv) ? FVector4f(F.Farbe[Nv].X, F.Farbe[Nv].Y, F.Farbe[Nv].Z, 1) : FVector4f(1, 1, 1, 1); Iu.Set(Q, 0, Kachel(P)); return Q; };
		auto Innen = [&](int32 a) { const FVector P = F.At(a, 0), R = P - F.At(a, F.NB); const double L2 = Laenge(R.X, R.Z); return FVector(P.X + R.X / L2 * .8, P.Y - .03, P.Z + R.Z / L2 * .8); }; auto Breit = [&](int32 a) { const FVector R = F.At(a, 0) - F.At(a, F.NB); return Laenge(R.X, R.Z) > .05; };
		for (int32 a = 0; a < F.NA; a++) if (Breit(a) && Breit(a + 1)) for (const bool bUm : { false, true }) { const FVertexInstanceID V[4] = { Ecke(F.At(a, 0), a), Ecke(F.At(a + 1, 0), a + 1), Ecke(Innen(a), a), Ecke(Innen(a + 1), a + 1) }; if (bUm) { D.CreateTriangle(Gr, { V[0], V[1], V[2] }); D.CreateTriangle(Gr, { V[1], V[3], V[2] }); } else { D.CreateTriangle(Gr, { V[1], V[0], V[2] }); D.CreateTriangle(Gr, { V[3], V[1], V[2] }); } }
		UStaticMesh* Nz = NewObject<UStaticMesh>(this); { FStaticMaterial Sm(As, TEXT("Stoff")); Sm.UVChannelData = FMeshUVChannelInfo(1.f); Nz->GetStaticMaterials().Add(Sm); } UStaticMesh::FBuildMeshDescriptionsParams Pa; Pa.bBuildSimpleCollision = false; Pa.bFastBuild = true; Nz->BuildFromMeshDescriptions({ &D }, Pa);
		UStaticMeshComponent* C = Dazu<UStaticMeshComponent>(this); C->SetStaticMesh(Nz); OhneStoss(C); C->SetCastShadow(false); C->RegisterComponent();
	}
	auto Gross = [this](const TCHAR* N, UMaterialInterface* M, const FVector& G) { UStaticMeshComponent* C = Dazu<UStaticMeshComponent>(this); C->SetStaticMesh(LoadObject<UStaticMesh>(nullptr, N)); C->SetMaterial(0, M); C->SetRelativeScale3D(G); C->SetCastShadow(false); OhneStoss(C); C->RegisterComponent(); Weite.Add(C); };
	Gross(TEXT("/Engine/BasicShapes/Sphere.Sphere"), Daten->Himmel, FVector(bMiami ? 7600 : 6800)); Gross(TEXT("/Engine/BasicShapes/Plane.Plane"), Daten->Wasser, FVector(9000, 9000, 1));

	// Licht wie am Tag im bisherigen Spiel
	const FVector Sonne = FVector(.46, .4, .7).GetSafeNormal();
	UDirectionalLightComponent* L = Dazu<UDirectionalLightComponent>(this); L->SetWorldRotation((-Sonne).Rotation()); L->SetLightColor(FLinearColor(FColor::FromHex(TEXT("fff0d6")))); L->SetIntensity(1.5 * UE_PI); L->DynamicShadowDistanceMovableLight = 22000; L->DynamicShadowCascades = 3; L->CascadeDistributionExponent = 2.6; L->SetCastShadows(true); L->RegisterComponent();
	UExponentialHeightFogComponent* N = Dazu<UExponentialHeightFogComponent>(this); N->SetFogDensity(.009); N->SetFogHeightFalloff(.002); N->SetFogInscatteringColor(FLinearColor(FColor::FromHex(bMiami ? TEXT("c4ecf5") : TEXT("bfe1f2"))) * .9f); N->SetStartDistance(bMiami ? 28000 : 20000); N->SetFogCutoffDistance(260000); N->SetFogMaxOpacity(.85); N->RegisterComponent();
	float Ls = 1.15f, Lh = 1.25f; FParse::Value(FCommandLine::Get(), TEXT("KzSonne="), Ls); FParse::Value(FCommandLine::Get(), TEXT("KzHimmel="), Lh); L->SetIntensity((bMiami ? 1.6f : 1.5f) * UE_PI * Ls);
	USkyLightComponent* H = Dazu<USkyLightComponent>(this); H->SourceType = SLS_SpecifiedCubemap; H->Cubemap = Daten->Umgebung; H->bLowerHemisphereIsBlack = false; H->SetIntensity(.74f * Lh); H->SetCastShadows(false); H->RegisterComponent();
	Licht = L; Nebel = N; Himmelslicht = H; LichtI = L->Intensity; HimmelI = H->Intensity; bMiamiK = bMiami; AltNr = -1;
	UE_LOG(LogKz, Display, TEXT("Karte steht: %d Teile, %d Hindernisse, %d Dinge"), Daten->Teile.Num(), Welt.Hart.Num(), Welt.Dinge.Num()); return true;
}
void AKzInsel::Folgen(const FVector& Ka) { for (UStaticMeshComponent* C : Weite) C->SetWorldLocation(FVector(Ka.X, Ka.Y, 0)); }
void AKzInsel::DingZeigen(const FKzDing& O) { if (UInstancedStaticMeshComponent* I = DingNetze[O.Art]) I->UpdateInstanceTransform(O.Nr, FTransform(O.Q, Ort(O.Px, O.Py, O.Pz), FVector(O.Gr)), true, true, true); }
void AKzInsel::DingeBewegen(double Dt, double Px, double Pz)
{
	for (int32 k = Wach.Num() - 1; k >= 0; k--)
	{
		FKzDing& O = Welt.Dinge[Wach[k]]; const FKzDingArt& T = Welt.DingArten[O.Art]; O.T += Dt;
		if (O.T > 25 && Laenge(O.Px - Px, O.Pz - Pz) > 130) { O.bAn = false; O.Px = O.X; O.Py = O.Y; O.Pz = O.Z; O.Q = O.Q0; DingZeigen(O); Wach.RemoveAt(k); continue; }
		if (O.T > 1 && FMath::Abs(O.V.X) + FMath::Abs(O.V.Y) + FMath::Abs(O.V.Z) < .25) continue;
		O.V.Y -= 16 * Dt; O.Px += O.V.X * Dt; O.Py += O.V.Y * Dt; O.Pz += O.V.Z * Dt; const double W = O.W.Size(); if (W > .01) O.Q = FQuat(FVector(O.W.X, O.W.Z, O.W.Y) / W, -W * Dt) * O.Q;
		const double G = Welt.Boden(O.Px, O.Pz).Y + T.Ruhe * O.Gr; if (O.Py < G) { O.Py = G; O.V.Y = O.V.Y < -1.5 ? -O.V.Y * .32 : 0; const double F = exp(-3.2 * Dt * (O.V.Y != 0 ? 3 : 1)); O.V.X *= F; O.V.Z *= F; O.W *= exp(-4 * Dt); }
		O.Q.Normalize(); DingZeigen(O);
	}
}

void AKzInsel::DingeZurueck() { for (const int32 k : Wach) { FKzDing& O = Welt.Dinge[k]; O.bAn = false; O.Px = O.X; O.Py = O.Y; O.Pz = O.Z; O.Q = O.Q0; DingZeigen(O); } Wach.Reset(); }

void AKzInsel::WolkenDrehen(double Dt) { WolkenW = fmod(WolkenW + Dt * .0016, 2 * UE_DOUBLE_PI); const FQuat Q = NachUnreal(0, WolkenW, 0, 0, 0, 0).GetRotation(); for (UStaticMeshComponent* C : Wolken) if (C->IsVisible()) C->SetWorldRotation(Q); }

/* ---------- Auto ---------- */
AKzWagen::AKzWagen()
{
	PrimaryActorTick.bCanEverTick = true; Wurzel = CreateDefaultSubobject<USceneComponent>(TEXT("Wurzel")); RootComponent = Wurzel;
	Cam = CreateDefaultSubobject<UCameraComponent>(TEXT("Kamera")); Cam->SetupAttachment(Wurzel); Cam->SetUsingAbsoluteLocation(true); Cam->SetUsingAbsoluteRotation(true); Cam->SetConstraintAspectRatio(false);
	FPostProcessSettings& P = Cam->PostProcessSettings; P.bOverride_AutoExposureMethod = true; P.AutoExposureMethod = AEM_Manual; P.bOverride_AutoExposureApplyPhysicalCameraExposure = true; P.AutoExposureApplyPhysicalCameraExposure = 0; P.bOverride_AutoExposureBias = true; P.AutoExposureBias = 0; P.bOverride_MotionBlurAmount = true; P.MotionBlurAmount = 0; P.bOverride_BloomIntensity = true; P.BloomIntensity = .25; P.bOverride_VignetteIntensity = true; P.VignetteIntensity = .15;
}
/* Baut die Karte aus dem Spielstand auf; was von der alten Karte da ist, verschwindet vorher */
bool AKzWagen::KarteLaden()
{
	const bool bMi = Stand.bMiami; const double T0 = FPlatformTime::Seconds(); UWorld* W = GetWorld(); if (Insel) Behalten.AddUnique(Insel->Daten); if (Leben) Behalten.AddUnique(Leben->Daten); auto Fort = [](auto& A) { if (A) A->Destroy(); A = nullptr; }; Fort(Scheunen); Fort(Bahn); Fort(TreffAkt); Fort(NachtAkt); Fort(Bewegt); Fort(Leben); Fort(Insel); KreisTun = nullptr;
	Insel = W->SpawnActor<AKzInsel>(); if (!Insel->Aufbauen(bMi)) return false; Tageszeit.Start(bMi); ZeitZeigen(); if (!WegDaten) WegDaten = LoadObject<UKzWegDaten>(nullptr, TEXT("/Game/Insel/WegDaten.WegDaten")); if (WegDaten) { NachtAkt = W->SpawnActor<AKzNacht>(); NachtAkt->Start(WegDaten, Insel); } Bewegt = W->SpawnActor<AKzBewegt>(); Bewegt->Start(Insel->Daten, WegDaten, Insel->Welt); Bewegt->SterneSetzen(Stand.Sterne); UKzAutoDaten* To = bMi ? LoadObject<UKzAutoDaten>(nullptr, *FKzKarte::Pfad(true, TEXT("AutoDaten"))) : AutoDaten.Get(); if (!To) { UE_LOG(LogKz, Error, TEXT("Garagen fehlen")); return false; } Behalten.AddUnique(To);
	Scheunen = W->SpawnActor<AKzScheunen>(); Scheunen->Start(Insel->Welt, AutoDaten, To, Katalog, Stand); if (!Strecken.Laden(FKzKarte::Daten(bMi))) UE_LOG(LogKz, Error, TEXT("Strecken fehlen")); if (Strecken.Nr(Stand.Strecke) < 0) Stand.Strecke = Strecken.Liste[0].Id;
	Bahn = W->SpawnActor<AKzBahn>(); if (!Bahn->Start(AutoDaten, bMi)) { UE_LOG(LogKz, Error, TEXT("RennDaten fehlen")); Bahn->Destroy(); Bahn = nullptr; } Anziehen(); UE_LOG(LogKz, Display, TEXT("KARTE %s in %.2f s"), bMi ? TEXT("Costa Brisa") : TEXT("Kazejima"), FPlatformTime::Seconds() - T0); return true;
}
void AKzWagen::Einrichten()
{
	FParse::Value(FCommandLine::Get(), TEXT("KzStarter="), Starter);
	bTest = FParse::Param(FCommandLine::Get(), TEXT("KzTest")); if (!Katalog.Laden(FPaths::ProjectContentDir() / TEXT("Daten"))) { UE_LOG(LogKz, Error, TEXT("Autodaten fehlen")); return; }
	int32 Teil = 0; FParse::Value(FCommandLine::Get(), TEXT("KzTeil="), Teil); if (bTest) GeistName = FString::Printf(TEXT("Geister_test%d"), Teil); const FString St = FPaths::ProjectSavedDir() / (bTest ? FString::Printf(TEXT("Spielstand_test%d.json"), Teil) : FString(TEXT("Spielstand.json"))); if (bTest) for (const TCHAR* E : { TEXT(""), TEXT(".alt") }) IFileManager::Get().Delete(*(St + E), false, false, true); Stand.Laden(Katalog, St); if (bTest) { Stand.Wetter = FKzWetter::Sonne; Stand.Zeit = FKzZeit::Tag; FParse::Value(FCommandLine::Get(), TEXT("KzZeit="), Stand.Zeit); } Wetter.Setzen(Stand.Wetter, true); if (bTest && FParse::Param(FCommandLine::Get(), TEXT("KzMiami")) && !Stand.bMiami) Stand.Wechseln(); LadeListe = { { TEXT("Motor wird warm gefahren"), .05, Vorladen(Stand.bMiami, .05, .62) }, { Stand.bMiami ? TEXT("Hochhäuser wachsen in den Himmel") : TEXT("Häuser werden gebaut"), .7, [this] { return Bauen(); } }, { TEXT("Tank wird gefüllt"), .88, [this] { Loslegen(); return true; } }, { TEXT("Los geht’s"), 1, [this] { return ++LadeWarte > 16; } } };
}
bool AKzWagen::Bauen() { AutoDaten = LoadObject<UKzAutoDaten>(nullptr, TEXT("/Game/Insel/AutoDaten.AutoDaten")); if (AutoDaten) Modell.Bauen(this, Wurzel, AutoDaten); if (AutoDaten && KarteLaden()) return true; UE_LOG(LogKz, Error, TEXT("Karte laesst sich nicht laden")); LadeListe[LadeN].Tun = [] { return false; }; if (Lade) Lade->Stand(TEXT("Da ist beim Laden etwas schiefgegangen. Bitte starte das Spiel neu."), .7); return false; }
void AKzWagen::Loslegen()
{
	UKzAutoDaten* D = AutoDaten; AKzInsel* I = Insel;
	Rauch = GetWorld()->SpawnActor<AKzRauch>(); Rauch->Start(D->Wolke, WegDaten ? WegDaten->Spur.Get() : nullptr); if (WegDaten) { WetterAkt = GetWorld()->SpawnActor<AKzWetterBild>(); WetterAkt->Start(WegDaten); Weiser = GetWorld()->SpawnActor<AKzWegweiser>(); Weiser->Start(WegDaten, Katalog.Schrift); } else UE_LOG(LogKz, Error, TEXT("WegDaten fehlen"));
	if (bTest) IFileManager::Get().DeleteDirectory(*GeistOrdner(), false, true); IFileManager::Get().MakeDirectory(*GeistOrdner(), true);
	Ton = NewObject<UKzTon>(this); if (Ton->Bereit()) { { int32 V = 0; if (GConfig && !GConfig->GetInt(TEXT("Kazejima"), TEXT("Geraeusche"), V, GGameUserSettingsIni) && Stand.Zahl(TEXT("umzug"), V)) { Stand.Zahl(TEXT("lautT"), Ton->LautG); Stand.Zahl(TEXT("lautM"), Ton->LautM); Ton->LautG = FMath::Clamp(Ton->LautG, 0, 100); Ton->LautM = FMath::Clamp(Ton->LautM, 0, 100); Ton->Merken(); } } /* Lautstärke aus dem bisherigen Spiel */ Ton->SetupAttachment(Wurzel); Ton->RegisterComponent(); Ton->Start(); } else UE_LOG(LogKz, Error, TEXT("Tondaten fehlen"));
	if (Stand.bOrt && !bTest) Auto.Stellen(Stand.Ort[0], Stand.Ort[1], Stand.Ort[2], Stand.Ort[3] + .1); else Auto.Stellen(I->Welt.Start[0], I->Welt.Start[1], I->Welt.Start[2]); LebenLaden(); bTestMiami = bTest && FParse::Param(FCommandLine::Get(), TEXT("KzBrisa")); bTestWerk = bTest && FParse::Param(FCommandLine::Get(), TEXT("KzWerk")); bTestRennen = bTest && FParse::Param(FCommandLine::Get(), TEXT("KzRace")); bKurz = bTest && FParse::Param(FCommandLine::Get(), TEXT("KzKurz")); if (bKurz) { TestT = 26; TestBilder = 1; } if (IConsoleVariable* V = IConsoleManager::Get().FindConsoleVariable(TEXT("r.VSync"))) V->Set(bTest ? 0 : 1, ECVF_SetByCode); bFertig = true; Schnitt(); KameraArt = bTest ? 0 : Stand.Kam; GrafikWaehlen(Stand.Grafik, false); MeldungT = 0; const bool bStart = bTest && FParse::Param(FCommandLine::Get(), TEXT("KzStart")); if (bStart || (!bTest && !Stand.bOrt)) MenueZeigen(); Zeigen(.016); Kamera(.016); WetterBild(0); if (Lage != 4) { const auto Alt = Stand.Fahrt; Auftrag.Start(); if (!bTest && RennGut(Alt)) { RennenStarten(Alt); Zeigen(.016); Kamera(.016); } else { Stand.Fahrt.Reset(); FreiGruss(); } if (!bTest) PauseSetzen(true, TEXT("Willkommen zurück")); } NeuesZeigen();
}
void AKzWagen::LebenLaden()
{
	Leben = GetWorld()->SpawnActor<AKzLebenAktor>(); if (Leben->Aufbauen(Insel->Welt, Auto.X, Auto.Z)) { Leben->Autos[0] = &Auto; KartenStoff = UMaterialInstanceDynamic::Create(Leben->Daten->Karte, this); Leben->GrasZeigen(bGras); if (WegDaten) Leben->SchirmLaden(WegDaten->Schirm); } else { Leben->Destroy(); Leben = nullptr; } if (WegDaten) { TreffAkt = GetWorld()->SpawnActor<AKzTreffen>(); TreffAkt->Start(Insel->Welt, WegDaten, AutoDaten, Katalog, Leben); } AuftragEinrichten();
}
/* Auf die andere Karte: erst dunkel, dann ein paar Bilder den Ladetext zeigen, dann umbauen. Über die Brücke geht es mit gleichem Tempo weiter */
void AKzWagen::KarteWechseln(bool bBruecke)
{
	if (Blendet() || (Lage != 0 && Lage != 4)) return; const bool bMenue = Lage == 4; if (Auftrag.Laeuft()) Auftrag.Abbruch(TEXT("Auftrag abgebrochen"), TEXT("Du hast die Karte verlassen")); const bool bVon = Stand.bMiami, bNach = !bVon; const double Yw = Auto.Yaw, Vx = Auto.Vx, Vz = Auto.Vz, Ni = Auto.Nitro, Quer = Klemm(Auto.Z - FKzKarte::TorZ(bVon), -5, 5);
	if (bBruecke) { DriftWeg(); const double R = FKzKarte::Raus(bVon), X = FKzKarte::TorX(bVon) - R * 60, Z = FKzKarte::TorZ(bVon) - R * 3.2; Stand.bOrt = true; Stand.Ort[0] = X; Stand.Ort[1] = Z; Stand.Ort[2] = atan2(-R, 0); Stand.Ort[3] = Insel->Welt.Boden(X, Z).Y; } else OrtMerken();
	Blenden([=, this]
	{
		LadeText = bBruecke ? (bNach ? TEXT("Über das Meer nach Costa Brisa") : TEXT("Über das Meer nach Kazejima")) : bNach ? TEXT("Auf nach Costa Brisa") : TEXT("Zurück nach Kazejima"); if (Lade) Lade->Auf(LadeText, bNach); if (Start) Start->Zu(); if (Menue) Menue->Auf(SKzMenue::Keins); MausAn(false); bPause = false; MeldungT = PktZeit = 0; KreisText.Reset();
		const TFunction<void()> LadeTun = [=, this]
		{
			Lage = 0; Stand.Wechseln(); if (!KarteLaden()) { UE_LOG(LogKz, Error, TEXT("Karte laesst sich nicht laden")); return; } Rauch->Leer(); NassT = GeistT = 0; FotoT = 0; Modell.Zeigen(true); PauseTitel.Reset();
			if (bBruecke) { Auto.Stellen(FKzKarte::TorX(bNach) - FKzKarte::Raus(bNach) * 34, FKzKarte::TorZ(bNach) + Quer, Yw); Auto.Vx = Vx; Auto.Vz = Vz; Auto.Nitro = Ni; } else { const double* S = Insel->Welt.Start; if (Stand.bOrt) Auto.Stellen(Stand.Ort[0], Stand.Ort[1], Stand.Ort[2], Stand.Ort[3] + .1); else Auto.Stellen(S[0], S[1], S[2]); Auto.Nitro = 1; }
			LebenLaden(); Schnitt(); MerkT = 0; if (bMenue && !Stand.bOrt) { MenueZeigen(); return; } OrtMerken(); Stand.Sichern(); Auftrag.Start(); if (bMenue) { PauseSetzen(true, TEXT("Willkommen zurück")); return; } Sagen(bNach ? TEXT("Willkommen in Costa Brisa") : TEXT("Willkommen auf Kazejima"), bBruecke ? FString(TEXT("Die Brücke führt dich bis an Land")) : FString(), 3.6, bNach ? FString() : FString(TEXT("風島")));
		};
		LadeListe = { { LadeText, .05, Vorladen(bNach, .05, .6) }, { LadeText, .75, [LadeTun] { LadeTun(); return true; } }, { LadeText, 1, [this] { return ++LadeWarte > 14; } } }; LadeN = LadeWarte = 0;
	});
}
void AKzWagen::MeeresTor() { const bool b = Stand.bMiami; const double D = (Auto.X - FKzKarte::TorX(b)) * FKzKarte::Raus(b); if (D >= 0 && D <= 400 && FMath::Abs(Auto.Z - FKzKarte::TorZ(b)) <= 12) KarteWechseln(true); }
static APlayerController* Pc(const APawn* P) { return Cast<APlayerController>(P->GetController()); }
bool AKzWagen::Taste(const FKey& K) const { return TasteRoh(Stand.Tasten.Um(K, false)); }
bool AKzWagen::Neu(const FKey& K) const { return NeuRoh(Stand.Tasten.Um(K, true)); }
bool AKzWagen::TasteRoh(const FKey& K) const { if (!K.IsValid()) return false; const APlayerController* C = Pc(this); return C && C->IsInputKeyDown(K); }
bool AKzWagen::NeuRoh(const FKey& K) const { if (!K.IsValid()) return false; const APlayerController* C = Pc(this); return C && C->WasInputKeyJustPressed(K); }

void AKzWagen::Eingabe(double Dt)
{
	APlayerController* C = Pc(this); FKzEingabe& I = Auto.In; if (!C) return; bAnalog = false;
	const bool bL = Taste(EKeys::A) || Taste(EKeys::Left), bR = Taste(EKeys::D) || Taste(EKeys::Right); Ziel = (bL ? 1 : 0) - (bR ? 1 : 0); I.Gas = Taste(EKeys::W) || Taste(EKeys::Up) ? 1 : 0; I.Bremse = Taste(EKeys::S) || Taste(EKeys::Down) ? 1 : 0;
	I.bHand = Taste(EKeys::SpaceBar) || Taste(EKeys::Gamepad_FaceButton_Right) || Taste(EKeys::Gamepad_RightShoulder) || Taste(EKeys::Gamepad_FaceButton_Left); I.bNitro = Taste(EKeys::LeftShift) || Taste(EKeys::RightShift) || Taste(EKeys::N) || Taste(EKeys::Gamepad_FaceButton_Bottom); bZurueck = Taste(EKeys::V) || Taste(EKeys::Gamepad_LeftShoulder);
	const double X = C->GetInputAnalogKeyState(EKeys::Gamepad_LeftX); if (FMath::Abs(X) > .1) { Ziel = -Vorz(X) * pow((FMath::Abs(X) - .1) / .9, 1.4); bAnalog = true; }
	if (Taste(EKeys::Gamepad_DPad_Left)) Ziel = 1; if (Taste(EKeys::Gamepad_DPad_Right)) Ziel = -1;
	const double Rt = C->GetInputAnalogKeyState(EKeys::Gamepad_RightTriggerAxis), Lt = C->GetInputAnalogKeyState(EKeys::Gamepad_LeftTriggerAxis); if (Rt > .04) I.Gas = Rt; if (Lt > .04) I.Bremse = Lt;
	if (Neu(EKeys::C) || Neu(EKeys::Gamepad_FaceButton_Top)) { KameraArt = (KameraArt + 1) % 4; Stand.Kam = KameraArt; Stand.Sichern(); if (KameraArt < 2) { const FVector Q = Cam->GetComponentLocation() / 100; const double Gl[8] = { atan2(Auto.X - Q.X, Auto.Z - Q.Y), Laenge(Auto.X - Q.X, Auto.Z - Q.Y), Q.Z - CY, LetztY, LetztF, 0, 0, LetztLa }; for (int32 i = 0; i < 8; i++) Gleit[i] = Gl[i]; GleitT = 0; GleitD = .6; } else { GleitT = 1; Schnitt(); } const TCHAR* Na[4] = { TEXT("nah"), TEXT("fern"), TEXT("Motorhaube"), TEXT("von oben") }; Punkte(FString(TEXT("Kamera: ")) + Na[KameraArt], FString(), 1.2); }
	if (Neu(EKeys::R) || Neu(EKeys::Gamepad_Special_Left)) Zuruecksetzen(); if (Neu(EKeys::X) && Lage == 0) Auftrag.Abbruch(); Schnelltasten(true); if (Neu(EKeys::G) && Lage == 0) WerkstattAuf(); if (Neu(EKeys::B) && !Blendet()) { FotoAuf(); return; } if (Neu(EKeys::K) || Neu(EKeys::Gamepad_DPad_Up)) KarteAuf();
	bHupe = Taste(EKeys::H) || Taste(EKeys::Gamepad_RightThumbstick);
	// Umsehen: rechte Maustaste halten
	float Mx = 0, My = 0; C->GetInputMouseDelta(Mx, My); if (Taste(EKeys::RightMouseButton)) { BlickZa -= Mx * .1; BlickZp = Klemm(BlickZp - My * .0714, -.3, 1.15); BlickA = Nach(BlickA, BlickZa, 22, Dt); BlickP = Nach(BlickP, BlickZp, 22, Dt); } else { BlickA = Nach(WinkelDiff(BlickA, 0), 0, 4.5, Dt); BlickP = Nach(BlickP, 0, 4.5, Dt); BlickZa = BlickA; BlickZp = BlickP; }
}
/* Tasten, die überall gelten: in der Fahrt, in der Pause, in der Werkstatt und in den Menüs */
void AKzWagen::Schnelltasten(bool bFahrt)
{
	if (Neu(EKeys::M)) MusikAnAus(); if (Neu(EKeys::F) || Neu(EKeys::F11)) Vollbild(); if (Neu(EKeys::T)) { ZeitWaehlen((Stand.Zeit + 1) % 4); if (bFahrt) Punkte(FKzZeit::NAMEN[Stand.Zeit], FString(), 1.1); }
	if (Neu(EKeys::Z)) { const int32 W = (Stand.Wetter + 1) % 3; if (bFahrt) { Stand.Wetter = W; Stand.Sichern(); Wetter.Setzen(W, false); Punkte(FKzWetter::NAMEN[W], FString(), 1.3); } else WetterWaehlen(W); } if (!bFahrt && (Neu(EKeys::M) || Neu(EKeys::T) || Neu(EKeys::Z))) { if (Menue) Menue->Auffrischen(); if (Start) Start->Auffrischen(); }
}
/* Grafik „Auto“: bleibt das Bild lange unter 45 Bildern in der Sekunde, geht es eine Stufe herunter */
void AKzWagen::GrafikAuto(double Dt)
{
	if (bTest || Stand.Grafik != 3 || GrafikStufe <= 0 || Dt > .5) return; AutoS += Dt; AutoN++; if (AutoS < 6) return; const bool b = AutoN / AutoS < 45; AutoS = 0; AutoN = 0; AutoZu = b ? AutoZu + 1 : 0; if (AutoZu < 3) return; AutoZu = 0; Stand.GrafikA = GrafikStufe - 1; Stand.Sichern(); Grafik(Stand.GrafikA);
}
FString AKzWagen::GeistOrdner() const { return FPaths::ProjectSavedDir() / GeistName; }
void AKzWagen::Lauter(int32 G, int32 M) { if (!Ton || !(G || M)) return; Ton->LautG = FMath::Clamp(Ton->LautG + G, 0, 100); Ton->LautM = FMath::Clamp(Ton->LautM + M, 0, 100); Ton->Merken(); if (G) Ton->Spielen(TEXT("prop")); if (Menue) Menue->Auffrischen(); }
void AKzWagen::Zuruecksetzen()
{
	GeistT = 2; NassT = 0; DriftWeg(); if (Rennen) { if (Rennen->Zeit < 0 || Rennen->Over != 0) { GeistT = 0; return; } FKzTeilnehmer& M = Rennen->Ich(); const FKzStrecke& T = *Rennen->T; const int32 i = M.Good; Auto.Stellen(T.X[i], T.Z[i], atan2(T.Tx[i], T.Tz[i]), T.Y[i] + .25); M.I = i; M.Lost = 0; Schnitt(); return; }
	double X, Z, Y, Yw; if (Insel->Welt.NaechsteStrasse(Auto.X, Auto.Z, Auto.Yaw, X, Z, Y, Yw)) Auto.Stellen(X - cos(Yw) * 2.6, Z + sin(Yw) * 2.6, Yw, Y + .25); Schnitt();
}

void AKzWagen::Tick(float Dt0)
{
	Super::Tick(Dt0); if (!bFertig) { if (LadeListe.Num()) LadeLauf(); return; } if (!bLeiste) bLeiste = KzLeisteSetzen(Starter); Fps = Fps <= 0 ? 60 : Misch(Fps, 1 / FMath::Max(1e-4f, Dt0), .06); const double Dt = FMath::Min(.05, (double)Dt0);
	if (Ton) Ton->bWerk = bWerk; if (bTestMiami) TestMiami(Dt0); else if (bTest && !bTestRennen) TestTasten(Dt0); if (bTestRennen) TestRennen(Dt0);
	if (BlendArt == 1) { Blende = FMath::Min(1., Blende + Dt0 * 5); if (Blende >= 1) { BlendArt = 2; if (BlendTun) BlendTun(); BlendTun = nullptr; } } else if (LadeListe.Num()) { Blende = 0; BlendArt = 2; LadeLauf(); if (Ton) Ton->Bild(Dt, Auto, {}, 0, 0, 1, 0, false, false); return; } else if (BlendArt == 2) { Blende = FMath::Max(0., Blende - Dt0 * 3.5); if (Blende <= 0) BlendArt = 0; }
	if (GrosseKarte && GrosseKarte->bOffen) { GrosseKarte->Lauf(Dt); if (Ton) Ton->Bild(Dt, Auto, {}, 0, 0, 1, 0, false, false); return; }
	if (bFoto) { FotoLauf(Dt); return; }
	if (!bPause) { MeldungT -= Dt; PktZeit -= Dt; FotoT -= Dt; BlitzWeiss = FMath::Max(0., BlitzWeiss - Dt * .8 / .45); WetterSchritt(Dt); } if (bWerk) { if (bTestWerk) TestWerk(Dt0); WerkBild(Dt); return; }
	const bool bDialog = Dialog && Dialog->Art() != SKzDialog::Keins; if (bDialog && (Neu(EKeys::Escape) || Neu(EKeys::Gamepad_FaceButton_Right) || Neu(EKeys::Gamepad_FaceButton_Bottom))) { Dialog->Zu(); return; } if (Lage == 4) { MenueBild(Dt); return; } if (bDialog) return; if (!bTest && !bPause && (Lage == 0 || Lage == 2) && !FSlateApplication::Get().IsActive()) PauseSetzen(true); /* anderes Fenster vorn: anhalten */
	const bool bEsc = Neu(EKeys::Escape) || Neu(EKeys::P) || Neu(EKeys::Gamepad_Special_Right), bJa = Neu(EKeys::Enter) || Neu(EKeys::Gamepad_FaceButton_Bottom), bNein = bEsc || Neu(EKeys::Gamepad_FaceButton_Right);
	if (Lage == 1 || Lage == 3) { if (!Blendet()) { if (bNein) { if (Lage == 1) StreckenZurueck(); else FreieFahrt(); } else if (bJa) RennenAuf(); else if (Lage == 1) { const int32 d = (Neu(EKeys::Down) || Neu(EKeys::Gamepad_DPad_Down) ? 1 : 0) - (Neu(EKeys::Up) || Neu(EKeys::Gamepad_DPad_Up) ? 1 : 0), n = Strecken.Liste.Num(); if (d) StreckeWaehlen(Strecken.Liste[(Strecken.Nr(Stand.Strecke) + d + n) % n].Id); } } }
	else if (bEsc) PauseSetzen(!bPause);
	if (Lage == 1 || Lage == 3 || bPause) Schnelltasten(false);
	for (int32 k = 0; k < 3; k++) { const FKey F[3] = { EKeys::F1, EKeys::F2, EKeys::F3 }; if (Neu(F[k])) GrafikWaehlen(k); }
	if (bPause)
	{
		if (Ton)
		{
			const int32 M = (Neu(EKeys::Up) ? 10 : 0) - (Neu(EKeys::Down) ? 10 : 0), Ge = (Neu(EKeys::Right) ? 10 : 0) - (Neu(EKeys::Left) ? 10 : 0); Lauter(Ge, M);
			Ton->Bild(Dt, Auto, {}, 0, 0, 1, 0, false, false);
		}
		if (Neu(EKeys::G) && Lage == 0) WerkstattAuf(); if (Neu(EKeys::B) && Lage != 3) FotoAuf(); if (Neu(EKeys::K)) KarteAuf(); if (Neu(EKeys::X) && Lage == 0 && Auftrag.Laeuft()) { PauseSetzen(false); Auftrag.Abbruch(); } return;
	}
	if (Lage == 1) // Streckenwahl: nur die Kamera fliegt
	{
		Zeigen(Dt); Kamera(Dt); WetterBild(Dt); TreffenSchritt(Dt); const FVector Ka = Cam->GetComponentLocation(); Rauch->Bild(Dt, Ka); if (Leben) Leben->Bild(Dt, Auto, Ka, false); if (Ton) Ton->Bild(Dt, Auto, {}, 0, 0, 1, 0, false, false); return;
	}
	HilfeT -= Dt * (Auto.Tempo() > 3 ? 1.4 : .6); if (bTestWerk) TestWerk(Dt0); else if (bTest && !bTestRennen && !bTestMiami) Testlauf(Dt0); else if (Lage != 3) { Eingabe(Dt); if ((bTestRennen || bTestMiami) && TestFahrt) TestFahrt(); GrafikAuto(Dt0); } else bHupe = false; if (GeistT > 0) { GeistT -= Dt; Modell.Zeigen(GeistT <= 0 || (int32)floor(GeistT * 9) % 2 == 0); }
	if (Rennen) { if (Rennen->Zeit < 0) Countdown(Dt); else RennSchritt(Dt); } const int32 n = FMath::Max(1, (int32)ceil(Dt * 120 - .01)); const double h = Dt / n; TArray<FKzAuto*> Fest; if (Leben) { Fest = Leben->Autos; if (GeistT > 0) Fest.RemoveAt(0); } if (!Rennen) for (int32 q = 0; q < n; q++)
	{
		Auto.Lenken(Ziel, h, bAnalog); if (Leben) Leben->Verkehr.Schritt(h, Leben->Autos, &Auto, Auto.X, Auto.Z, &Leben->Leute); Auto.Schritt(h); Auto.Hindernisse(); Auto.Dinge(Insel->Welt, Insel->Wach);
		if (Leben) { for (int32 k = 1; k < Leben->Autos.Num(); k++) { FKzAuto& C = *Leben->Autos[k]; C.Schritt(h); C.Hindernisse(); C.Dinge(Insel->Welt, Insel->Wach, false); } FKzAuto::Paare(Fest); }
		if (Bewegt && Bewegt->Ball.bDa && FMath::Abs(Bewegt->Ball.X - Auto.X) < 260 && FMath::Abs(Bewegt->Ball.Z - Auto.Z) < 260) { if (!Leben && GeistT <= 0) Fest = { &Auto }; Bewegt->Ball.Schritt(Insel->Welt, Fest, h); }
	}
	if (Auto.StossV > 6) DriftWeg(); if (Auto.StossV > 0) Wackeln(FMath::Min(1.1, Auto.StossV / 22)); if (Auto.bDing) Wackeln(.18); if (Auto.LandV > 8) Wackeln(FMath::Min(.8, Auto.LandV / 26)); if (Ton) { if (Auto.StossV > 0) Ton->Stoss(Auto.StossV); if (Auto.bDing) Ton->Spielen(TEXT("prop")); if (Auto.LandV > 0 && Auto.LandLuft > .12) Ton->Landen(Auto.LandV); } const float* Rf = Stand.RauchNr(Stand.Auto) ? FKzKatalog::RAUCH[Stand.RauchNr(Stand.Auto)].F : nullptr; if (Auto.LandV > 0 && Auto.LandLuft > .4) Rauch->Landen(Auto, Rf); if (Auto.StossV > 4) Rauch->Funken(Auto.StossX, Auto.StossY, Auto.StossZ, FMath::Min(34, 4 + (int32)(Auto.StossV * 1.1))); Rauch->Auto(Auto, Dt, Rf, Stand.Ich().Tune[FKzTune::Auspuff], Bewegt ? Bewegt->Nahe(Auto.X, Auto.Z) : 0);
	if (Leben && !Rennen) { const FVector Ko = Cam->GetComponentLocation() / 100; for (int32 k = 1; k < Leben->Autos.Num(); k++) { FKzAuto& C = *Leben->Autos[k]; if (C.StossV > 5 && Laenge(C.X - Auto.X, C.Z - Auto.Z) < 60) Rauch->Funken(C.StossX, C.StossY, C.StossZ, 8); C.StossV = C.LandV = 0; if (Laenge(C.X - Ko.X, C.Z - Ko.Y) < 130) Rauch->Auto(C, Dt, nullptr, 0); else for (auto& Sp : C.Spur) Sp.Da = 0; } } // Verkehr: Qualm, Gischt und Spuren wie beim eigenen Auto
	if (Lage == 0) SterneUndBall(Dt); if (Lage == 0) { Auftrag.Stoss(Auto.StossV); if (Auto.LandV > 0 && Auto.LandLuft > .3) Auftrag.Stoss(Auto.LandV); Auftrag.Show(FreiPunkte(Dt)); Radar(Dt); Kreise(Dt); NaviSchritt(Dt); } if (Lage == 2 && Rennen->Zeit >= 0) RennBild(Dt); Auto.StossV = Auto.LandV = 0; Auto.bDing = false;
	if (Auto.bWasser) { if (NassT <= 0) { Rauch->Platsch(Auto.X, Auto.Z); if (Lage == 0) Punkte(TEXT("Platsch!"), FString(), 1.3); if (Ton) Ton->Spielen(TEXT("splash")); } NassT += Dt; if (NassT > .35 && !Blendet() && !(Rennen && (Rennen->Zeit < 0 || Rennen->Over != 0))) Blenden([this] { Zuruecksetzen(); }); } else NassT = 0;
	TagLauf(Dt); Insel->DingeBewegen(Dt, Auto.X, Auto.Z); Zeigen(Dt); Kamera(Dt); if (bTestKam) Cam->SetWorldLocationAndRotation(Ort(TestPo.X, TestPo.Y, TestPo.Z), (Ort(TestBl.X, TestBl.Y, TestBl.Z) - Ort(TestPo.X, TestPo.Y, TestPo.Z)).Rotation()); WetterBild(Dt); if (Lage == 0 && Weiser) Weiser->Auftraege(Auftrag, Cam->GetComponentLocation());
	TreffenSchritt(Dt); Rauch->Bild(Dt, Cam->GetComponentLocation()); const FVector Ka = Cam->GetComponentLocation(), Re = Cam->GetRightVector(); if (Leben) { const int32 H0 = Leben->Leute.Hui; Leben->Bild(Dt, Auto, Ka, bHupe); if (Ton && Leben->Leute.Hui != H0) Ton->Ruf(); }
	if (Ton) { TArray<const FKzAuto*> An; if (Leben) for (int32 k = 1; k < Leben->Autos.Num(); k++) An.Add(Leben->Autos[k]); Ton->Bild(Dt, Auto, An, Ka.X / 100, Ka.Y / 100, Re.X, Re.Y, true, bHupe); }
}
void AKzWagen::Grafik(int32 k) { Scalability::FQualityLevels Q; Q.SetFromSingleQualityLevel(k == 0 ? 0 : k == 1 ? 2 : 3); Scalability::SetQualityLevels(Q); bGras = k > 0; GrafikStufe = k; if (WetterAkt) WetterAkt->bSpiegel = k > 0; if (Leben) Leben->GrasZeigen(bGras); const TCHAR* Na[3] = { TEXT("Niedrig"), TEXT("Mittel"), TEXT("Hoch") }; Sagen(FString(TEXT("Grafik: ")) + Na[k]); }
void AKzWagen::Zeigen(double Dt)
{
	Auto.Bild(Dt); Modell.Stellen(Auto, Dt); if (!Rennen || !Bahn) return; const FVector Ka = Cam->GetComponentLocation() / 100;
	for (int32 k = 0; k < GegnerAutos.Num(); k++) { FKzAuto& C = *GegnerAutos[k]; const bool b = Laenge(C.X - Ka.X, C.Z - Ka.Y) < 520; if (b) { C.Bild(Dt); Bahn->Autos[k].Stellen(C, Dt); } Bahn->Autos[k].Zeigen(b); }
	Geist.Stellen(FMath::Max(0., Rennen->Zeit), Auto.X, Auto.Z, Stand.bGeist && Lage == 2, Auto.S); Bahn->GeistStellen(Geist, true);
}

/* ---------- Kamera ---------- */
void AKzWagen::Schnitt() { CYaw = Auto.Yaw; CY = Auto.Yv; CP = Auto.Pitch; CNah = 1; CHeb = 0; }
bool AKzWagen::Verdeckt(double X, double Y, double Z) const
{
	if (const auto* L = Insel->Welt.Hindernisse(X, Z)) for (const FKzHindernis* O : *L) { if (O->T != 1 || O->Oben < Y || FMath::Min(O->C, O->D) < 2.6) continue; const double Dx = X - O->A, Dz = Z - O->B; if (FMath::Abs(Dx * O->E - Dz * O->F) < O->C + .4 && FMath::Abs(Dx * O->F + Dz * O->E) < O->D + .4) return true; } return false;
}
void AKzWagen::Kamera(double Dt)
{
	const FKzAuto& c = Auto; const double Sp = c.Tempo(); FVector Po, Bl; double F; FVector2D V(1920, 1080); if (GEngine && GEngine->GameViewport) GEngine->GameViewport->GetViewportSize(V); const double As = V.Y > 1 ? V.X / V.Y : 1.78; Versatz = VersatzY = 0; if (Lage == 4) { MenueKamera(Dt, V); return; }
	if (bWerk) // Drehkamera: das Auto steht in der freien Fläche neben dem Bedienfeld
	{
		const double Rx = (SKzWerkstatt::RAND + SKzWerkstatt::BREIT) * V.Y / 1080, Fw = FMath::Max(80., V.X - Rx), Zi = FMath::Min(Fw * .66, V.Y * 1.75), D = Klemm(4.7 * V.Y / (2 * tan(FMath::DegreesToRadians(19.)) * FMath::Max(60., Zi)), 6.5, 22); Versatz = ((Rx + V.X) / 2) / V.X - .5;
		CY = Nach(CY, c.Yv, 9, Dt); if (FMath::Abs(CY - c.Yv) > 3) CY = c.Yv; Cam->SetWorldLocationAndRotation(Ort(c.X - sin(Orb) * D, CY + 1.45, c.Z - cos(Orb) * D), (Ort(c.X, CY + .62, c.Z) - Ort(c.X - sin(Orb) * D, CY + 1.45, c.Z - cos(Orb) * D)).Rotation()); Cam->SetFieldOfView(FMath::RadiansToDegrees(2 * atan(tan(FMath::DegreesToRadians(19.)) * As))); return;
	}
	if (KameraRennen(Dt, V)) return;
	if (KameraArt == 2)
	{
		const auto& M = Spec().Haube; const double Bk = bZurueck ? -1 : 1, Top = bZurueck ? M[TEXT("up")] : M[TEXT("y")], U = bZurueck ? -M[TEXT("back")] : M[TEXT("z")], Sn = sin(c.Pitch), Yy = c.Yv + Top + c.Bh, G = c.Yaw + BlickA; CF = Nach(CF, Sp * .16 + (c.bNOn ? 6 : 0), 4, Dt);
		Po = FVector(c.X + sin(c.Yaw) * U, Yy + Sn * U, c.Z + cos(c.Yaw) * U); Bl = FVector(Po.X + sin(G) * 20 * Bk, Yy - 1.3 + Sn * 20 * Bk * cos(BlickA) - sin(BlickP) * 20, Po.Z + cos(G) * 20 * Bk); F = 62 + CF; CYaw = c.Yaw; CY = c.Yv;
	}
	else
	{
		const double B = c.Vf > 4 ? Klemm(c.Beta, -.9, .9) * .62 : 0; CYaw += WinkelDiff(c.Yaw + B + (c.Dr < .3 ? Klemm(c.W * .13, -.2, .2) : 0), CYaw) * (1 - exp(-(KameraArt == 3 ? 2 : 7.5) * Dt)); CYaw = WinkelDiff(CYaw, 0);
		CD = Nach(CD, 1 + Sp * .003 + (c.bNOn ? .14 : 0) - (c.In.Bremse > .5 && c.Vf > 8 ? .07 : 0), 3.5, Dt); CP = Nach(CP, c.bBoden ? c.Pitch : c.Pitch * .3, 5, Dt); CF = Nach(CF, Sp * .19 + (c.bNOn ? 7 : 0), 4, Dt);
		double A = CYaw + (bZurueck ? UE_DOUBLE_PI : 0), D, H, La, Ly; const double Big = c.S.Lift > 0 ? .35 : 0;
		if (KameraArt == 3) { D = 15 + Sp * .1; H = 34 + Sp * .2; La = 7 + Sp * .12; Ly = 0; F = 48; } else { const double D0 = (KameraArt == 1 ? 8.8 : 6) + (c.S.L - 4.4) * .7; D = D0 * CD; H = (KameraArt == 1 ? 3.3 : 2.05) + Big - sin(CP) * D0 * .72; La = 3.2; Ly = 1.02 + Big + sin(CP) * 2.2; F = 58 + CF; }
		{ const double K = FMath::Min(1., (FMath::Abs(BlickA) + FMath::Abs(BlickP)) * 1.6); if (K >= .001) { const double Hv = H - Ly, L = Laenge(D, Hv), E = Klemm(atan2(Hv, D) + BlickP, -.08, 1.5); A += BlickA; D = cos(E) * L; H = Ly + sin(E) * L; La *= 1 - K; } }
		if (KameraArt != 3) { double N = 1; const double S = sin(A), K = cos(A), Lo = FMath::Min(1., 3.6 / D); for (double q = .3; q <= 1.01; q += .1) if (Verdeckt(c.X - S * D * q, c.Yv + 1.4, c.Z - K * D * q)) { N = FMath::Max(Lo, q - .15); break; } CNah = Nach(CNah, N, N < CNah ? 16 : 3, Dt); D *= CNah; H += (1 - CNah) * 2.6; }
		CY = FMath::Abs(c.Yv - CY) > 12 ? c.Yv : Nach(CY, c.Yv, c.bBoden ? 14 : 8, Dt); const double S = sin(A), K = cos(A); Po = FVector(c.X - S * D, CY + H, c.Z - K * D); Bl = FVector(c.X + S * La, CY + Ly, c.Z + K * La);
		const FKzBoden Bo = Insel->Welt.Boden(Po.X, Po.Z); const double G = FMath::Max(Bo.St && Bo.Rampe < 0 && c.Y < Bo.Y - 1.5 ? Bo.By : Bo.Y, 0.) + .7, Need = FMath::Max(0., G - Po.Y); CHeb = Need > CHeb ? Need : Nach(CHeb, Need, 4, Dt); Po.Y += CHeb;
	}
	{ const double Aw = atan2(c.X - Po.X, c.Z - Po.Z); LetztLa = (Bl.X - c.X) * sin(Aw) + (Bl.Z - c.Z) * cos(Aw); LetztY = Bl.Y - CY; LetztF = F; } if (GleitT < 1) Gleiten(Dt, Po, Bl, F);
	Wackel = FMath::Max(0., Wackel - Dt * 2.4); if (const double q = Wackel * Wackel * .32 + (c.bBoden && c.Off > .5 ? Klemm(Sp / 60, 0, 1) * .025 : 0) + (c.bNOn ? .012 : 0); q > 0) { Po.X += (FMath::FRand() - .5) * q; Po.Y += (FMath::FRand() - .5) * q; Po.Z += (FMath::FRand() - .5) * q; }
	CNeig = Nach(CNeig, c.bBoden ? Klemm(c.Ay * .0011, -.055, .055) * Weich(12, 35, Sp) : 0, 5, Dt); FRotator R = (Ort(Bl.X, Bl.Y, Bl.Z) - Ort(Po.X, Po.Y, Po.Z)).Rotation(); R.Roll = -FMath::RadiansToDegrees(CNeig); Cam->SetWorldLocationAndRotation(Ort(Po.X, Po.Y, Po.Z), R);
	Cam->SetFieldOfView(FMath::RadiansToDegrees(2 * atan(tan(FMath::DegreesToRadians(F) / 2) * As)));
}

void AKzWagen::CalcCamera(float Dt, FMinimalViewInfo& A) { Super::CalcCamera(Dt, A); if (Insel) Insel->Folgen(A.Location); A.OffCenterProjectionOffset = FVector2D(-2 * Versatz, 2 * VersatzY); }

/* ---------- Werkstatt, eigene Autos und Scheunen ---------- */
void AKzWagen::EndPlay(const EEndPlayReason::Type G) { if (bFertig) { OrtMerken(); RennMerken(); Stand.Sichern(); } Super::EndPlay(G); }
void AKzWagen::OrtMerken() { if (Lage == 4) return; if (Lage != 0) { if (Stand.bOrt || Lage != 1) { for (int32 i = 0; i < 4; i++) Stand.Ort[i] = Heim[i]; Stand.bOrt = true; } return; } if (bWerk) { if (!bWoher) return; for (int32 i = 0; i < 4; i++) Stand.Ort[i] = Woher[i]; Stand.bOrt = true; return; } if (!Auto.bBoden || Auto.bWasser) return; Stand.bOrt = true; Stand.Ort[0] = Auto.X; Stand.Ort[1] = Auto.Z; Stand.Ort[2] = Auto.Yaw; Stand.Ort[3] = Auto.Y; }
void AKzWagen::Anziehen()
{
	const FKzSpec& S = Spec(); const FKzEigen& E = Stand.Ich(); FKzAussehen A; A.Lack = E.Lack; A.Streifen = E.bStreifen ? S.HatStreif(E.Lack) : FString(); A.Neon = E.Neon; A.Schild = Stand.SchildText(S); A.Tune = E.Tune; A.Kleber = E.Kleber; Modell.Anziehen(Katalog, Katalog.Nr(S.Id), A);
	static const double To[3] = { 1, .88, .76 }; Auto.Einrichten(Insel->Welt, S.Getunt(E.Tune), S.P, E.Tune[FKzTune::Tief] * .027, To[E.Tune[FKzTune::Auspuff]]);
}
void AKzWagen::Neubau() { Stand.Sichern(); Anziehen(); if (Scheunen) for (int32 i = 0; i < Scheunen->Zahl(); i++) if (Insel->Welt.Scheunen[i].Id == Stand.Auto) Scheunen->Anziehen(i); if (Werkstatt) Werkstatt->Auffrischen(); }
void AKzWagen::Kleben() { Stand.Sichern(); Modell.Kleben(Katalog, Stand.Ich().Kleber, Stand.Ich().Tune[FKzTune::Kit]); if (Werkstatt) Werkstatt->Auffrischen(); }
void AKzWagen::AutoWaehlen(const FString& Id, double Fall) { Stand.Auto = Id; Neubau(); const double Yw = Auto.Yaw; Auto.Stellen(Auto.X, Auto.Z, Yw); Auto.Y = Auto.Yv = Auto.Y + Fall; Auto.Bvh = -1.4; if (Werkstatt) Werkstatt->ZumAuto(); }
void AKzWagen::Umbauen(int32 T, int32 W, bool bLaut) { Stand.Ich().Tune.W[T] = W; Neubau(); if (bLaut) { Auto.Bvh = -1.1; if (Ton) Ton->Spielen(TEXT("prop")); } }
void AKzWagen::Weiterreisen(int32 R) { TArray<FString> L; for (const FKzSpec& S : Katalog.Autos) if (Stand.Meins(S)) L.Add(S.Id); const int32 n = L.Num(), i = L.IndexOfByKey(Stand.Auto); AutoWaehlen(L[(i + R + n) % n], .55); }
void AKzWagen::WerkstattAuf()
{
	Blenden([this]
	{
		const double* Q = Insel->Welt.Werk; bWoher = Laenge(Auto.X - Q[0], Auto.Z - Q[1]) > 8; Woher[0] = Auto.X; Woher[1] = Auto.Z; Woher[2] = Auto.Yaw; Woher[3] = Auto.Y + .1; bVomMenue = Lage == 4; if (bVomMenue) { bWoher = false; Lage = 0; Start->Zu(); } bPause = false; PauseTitel.Reset(); GeistT = 0; Modell.Zeigen(true); bWerk = true; bProbe = false; ProbeT = 0; KreisText.Reset(); MeldungT = PktZeit = 0; DriftWeg(); AuftragRuhe(); if (Menue) Menue->Auf(SKzMenue::Keins); Auto.Stellen(Q[0], Q[1], Q[2]); Orb = -.75 - UE_DOUBLE_HALF_PI; CY = Auto.Yv;
		if (Werkstatt) { Werkstatt->Aufmachen(); Werkstatt->SetVisibility(EVisibility::Visible); } if (APlayerController* C = Pc(this)) { FInputModeGameAndUI M; M.SetHideCursorDuringCapture(false); C->SetInputMode(M); C->bShowMouseCursor = true; }
	});
}
void AKzWagen::WerkstattEnde()
{
	Blenden([this]
	{
		bWerk = bProbe = false; Stand.Sichern(); if (Werkstatt) Werkstatt->SetVisibility(EVisibility::Collapsed); if (bVomMenue) { MenueZeigen(); return; } if (APlayerController* C = Pc(this)) { C->SetInputMode(FInputModeGameOnly()); C->bShowMouseCursor = false; } if (bWoher) { Auto.Stellen(Woher[0], Woher[1], Woher[2], Woher[3]); GeistT = 1.5; } else Auto.Stellen(Auto.X, Auto.Z, Auto.Yaw); Auto.Nitro = 1; Auftrag.Start(); Schnitt(); Sagen(TEXT("Gute Fahrt"), Spec().Name, 1.9, TEXT("出発"));
	});
}
/* Ein Bild in der Werkstatt: das Auto steht auf der Hebebühne-Fläche, nur der Burnout-Test dreht die Räder */
void AKzWagen::WerkBild(double Dt)
{
	if (!Blendet()) { Schnelltasten(false); if (Neu(EKeys::Escape) || Neu(EKeys::Gamepad_FaceButton_Right)) WerkstattEnde(); if (Neu(EKeys::Left) || Neu(EKeys::Gamepad_DPad_Left)) Weiterreisen(-1); if (Neu(EKeys::Right) || Neu(EKeys::Gamepad_DPad_Right)) Weiterreisen(1); }
	const bool bAn = !Blendet() && (bProbe || (Taste(EKeys::W) && (Taste(EKeys::SpaceBar) || Taste(EKeys::S)))); ProbeT = FMath::Max(0., ProbeT - Dt); const double Z = bAn ? 1 : ProbeT > 0 ? .8 : 0; const int32 Rn = Stand.RauchNr(Stand.Auto); Auto.In = FKzEingabe();
	if (Z > 0 || Auto.Bo > 0) { Auto.Bo = Z > 0 ? FMath::Min(Z, Auto.Bo + Dt * 3.2) : FMath::Max(0., Auto.Bo - Dt * 2.2); Auto.In.Gas = Z > 0 ? 1 : 0; Auto.Rpm = Nach(Auto.Rpm, Z > 0 ? .9 + FMath::FRand() * .12 : .2, 9, Dt); Auto.Bvh += (FMath::FRand() - .5) * .3 * Auto.Bo; Rauch->Auto(Auto, Dt, Rn ? FKzKatalog::RAUCH[Rn].F : nullptr, 0); }
	else { const int32 n = FMath::Max(1, (int32)ceil(Dt * 120 - .01)); for (int32 q = 0; q < n; q++) { Auto.Lenken(0, Dt / n, false); Auto.Schritt(Dt / n); } Auto.LandV = Auto.StossV = 0; }
	if (Leben) { const int32 n = FMath::Max(1, (int32)ceil(Dt * 120 - .01)); const double h = Dt / n; for (int32 q = 0; q < n; q++) { Leben->Verkehr.Schritt(h, Leben->Autos, &Auto, Auto.X, Auto.Z, &Leben->Leute); for (int32 k = 1; k < Leben->Autos.Num(); k++) { FKzAuto& C = *Leben->Autos[k]; C.Schritt(h); C.Hindernisse(); } } }
	Scheunen->Schritt(Dt, false); Insel->DingeBewegen(Dt, Auto.X, Auto.Z); Zeigen(Dt); Kamera(Dt); WetterBild(Dt); TreffenSchritt(Dt); const FVector Ka = Cam->GetComponentLocation(), Re = Cam->GetRightVector(); Rauch->Bild(Dt, Ka); if (Leben) Leben->Bild(Dt, Auto, Ka, false);
	if (Ton) { TArray<const FKzAuto*> An; if (Leben) for (int32 k = 1; k < Leben->Autos.Num(); k++) An.Add(Leben->Autos[k]); Ton->Bild(Dt, Auto, An, Ka.X / 100, Ka.Y / 100, Re.X, Re.Y, Z > 0 || Auto.Bo > 0, false); }
}
/* Kreise: wer darin anhält, bestätigt mit E */
void AKzWagen::Kreise(double Dt)
{
	KreisText.Reset(); KreisTun = nullptr; MerkT += Dt; if (MerkT > 10) { MerkT = 0; OrtMerken(); Stand.Sichern(); }
	const int32 Neues = Scheunen->Schritt(Dt, true); if (Neues >= 0) { const auto& H = Insel->Welt.Scheunen[Neues]; const FKzSpec& S = Katalog.Autos[Katalog.Nr(H.Id)]; Stand.Sichern(); const FVector2D P = AKzScheunen::Hof(H, 0, -.6); Rauch->Poof(P.X, H.Y + 1, P.Y, 30, FLinearColor(.9, .8, .62)); Rauch->Konfetti(Auto.X, Auto.Y, Auto.Z); if (Ton) Ton->Spielen(TEXT("win")); const int32 Rest = 4 - Stand.Fund.Num(); Sagen(S.Name + TEXT(" gefunden!"), Rest <= 0 ? FString(TEXT("Das war der letzte. Alle versteckten Autos gehören dir")) : FString::Printf(TEXT("%s. Noch %d versteckt"), *S.Info, Rest), 5.6, S.Kanji); }
	if (Blendet()) return; MeeresTor(); if (Blendet()) return; const double V = Auto.Tempo(); const bool bSteht = V < 2.2 && Auto.Bo < .1; const double* Q = Insel->Welt.Werk;
	if (Laenge(Auto.X - Q[0], Auto.Z - Q[1]) <= 4.2) { if (bSteht) { KreisText = TEXT("In die Werkstatt fahren"); KreisTun = [this] { WerkstattAuf(); }; } else if (V < 14) Tipp(TEXT("Anhalten für die Werkstatt")); }
	if (const FKzStrecke* Dr = Auftrag.Laeuft() ? nullptr : Strecken.Drift()) { const double* P = Strecken.Platz; if (Laenge(Auto.X - P[0], Auto.Z - P[2]) <= P[3]) { if (bSteht) { KreisText = Dr->Name + TEXT(" starten"); KreisTun = [this, Id = Dr->Id] { Stand.Strecke = Id; Stand.Sichern(); RennenAuf(); }; } else if (V < 14) Tipp(Stand.bMiami ? TEXT("Anhalten für die Drift-Runde") : TEXT("Anhalten für den Momiji-Pass")); } }
	if (!Auftrag.Laeuft()) for (int32 i = 0; i < Scheunen->Zahl(); i++)
	{
		const auto& H = Insel->Welt.Scheunen[i]; const double D = Laenge(Auto.X - H.Kx, Auto.Z - H.Kz); const bool bDa = Scheunen->Gefunden(i); if (D < 75 && !bDa && Scheunen->Tipp(i)) Tipp(TEXT("Hier riecht es nach altem Motoröl. Schau dich mal um"), 3.2); if (D > H.Kr) continue; if ((!bDa && Scheunen->Offen(i)) || (bDa && Stand.Auto == H.Id)) continue;
		if (bSteht) { if (!bDa) { KreisText = TEXT("Tor öffnen"); KreisTun = [this, i] { if (Scheunen->Oeffnen(i) && Ton) Ton->Spielen(TEXT("tor")); }; } else { KreisText = FString::Printf(TEXT("In den %s umsteigen"), *Katalog.Autos[Katalog.Nr(H.Id)].Name); KreisTun = [this, i] { Blenden([this, i] { const auto& O = Insel->Welt.Scheunen[i]; Stand.Auto = O.Id; Neubau(); for (int32 k = 0; k < Scheunen->Zahl(); k++) Scheunen->Anziehen(k); Auto.Stellen(O.Kx, O.Kz, O.Yaw); Auto.Nitro = 1; Schnitt(); if (Ton) Ton->Spielen(TEXT("lap")); }); }; } } else if (V < 14 && !bDa) Tipp(TEXT("Anhalten vor dem Tor"));
	}
	GipfelKreis(); TreffenKreis(); Auftrag.Schritt(Dt);
	if (KreisTun && (Neu(EKeys::E) || Neu(EKeys::Gamepad_FaceButton_Bottom))) { const TFunction<void()> F = MoveTemp(KreisTun); KreisTun = nullptr; F(); }
}
void AKzWagen::TasteDruecken(const FKey& K, bool b) { const uint32* Kc = nullptr, * Cc = nullptr; FInputKeyManager::Get().GetCodesFromKey(K, Kc, Cc); const FKeyEvent E(K, FModifierKeysState(), 0, false, Cc ? *Cc : 0, Kc ? *Kc : 0); if (b) FSlateApplication::Get().ProcessKeyDownEvent(E); else FSlateApplication::Get().ProcessKeyUpEvent(E); }
#include "KzTestWerk.inl"
#include "KzTestRennen.inl"
#include "KzTestMiami.inl"

/* Prüflauf für mich: fährt selbst, macht Bilder und misst die Bilder pro Sekunde (-KzTest). Zuerst 26 Sekunden echte Tastendrücke */
static constexpr double T0 = 26;
void AKzWagen::TestTasten(double Dt)
{
	if (TestT >= T0) return; TestT += Dt;
	struct FDruck { double Von, Bis; FKey K; }; static const FDruck L[] = { { 1, 4, EKeys::W }, { 2.5, 3.2, EKeys::A }, { 4.2, 5, EKeys::SpaceBar }, { 5.2, 5.4, EKeys::C }, { 5.8, 6, EKeys::R }, { 6.2, 8.5, EKeys::Up }, { 6.2, 7, EKeys::LeftShift }, { 7.4, 8, EKeys::D }, { 8.6, 10.5, EKeys::S }, { 11, 11.8, EKeys::H }, { 12, 12.2, EKeys::M }, { 12.6, 12.8, EKeys::M }, { 13, 13.2, EKeys::Escape }, { 13.4, 13.6, EKeys::Up }, { 13.8, 14, EKeys::Down }, { 14.2, 14.4, EKeys::Right }, { 14.6, 14.8, EKeys::Left }, { 15.6, 15.8, EKeys::P }, { 16, 16.2, EKeys::F1 }, { 18.5, 18.7, EKeys::F2 }, { 21, 21.2, EKeys::F3 }, { 23, 23.2, EKeys::R }, { 23.4, 23.6, EKeys::C }, { 24, 24.2, EKeys::C }, { 24.6, 24.8, EKeys::C } };
	static bool An[UE_ARRAY_COUNT(L)] = {}; static double Vor[UE_ARRAY_COUNT(L)] = {};
	for (int32 i = 0; i < (int32)UE_ARRAY_COUNT(L); i++)
	{
		const bool b = TestT >= L[i].Von && TestT < L[i].Bis; if (b == An[i]) continue; An[i] = b; const uint32* Kc = nullptr, * Cc = nullptr; FInputKeyManager::Get().GetCodesFromKey(L[i].K, Kc, Cc); const FKeyEvent E(L[i].K, FModifierKeysState(), 0, false, Cc ? *Cc : 0, Kc ? *Kc : 0); if (b) FSlateApplication::Get().ProcessKeyDownEvent(E); else FSlateApplication::Get().ProcessKeyUpEvent(E);
		UE_LOG(LogKz, Display, TEXT("TASTE %4.1f %s %s: vorwaerts %.1f, Richtung %.2f, Kamera %d, Nitro %.2f, Pause %d, Geraeusche %d, Musik %d, Hupe %d, Meldung %s"), TestT, *L[i].K.ToString(), b ? TEXT("gedrueckt") : TEXT("los"), Auto.Vf * 3.6, Auto.Yaw, KameraArt, Auto.Nitro, bPause, Ton ? Ton->LautG : -1, Ton ? Ton->LautM : -1, bHupe, MeldungT > 0 ? *Meldung : TEXT("-"));
	}
	auto Knips = [this](int32 N, double T, const TCHAR* Name) { if (TestT > T && TestBilder == N) { FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / FString::Printf(TEXT("Bilder/%s.png"), Name), true, false); TestBilder++; } }; Knips(0, 8, TEXT("test0")); Knips(1, 15.2, TEXT("pause")); Knips(2, 18, TEXT("niedrig")); if (TestT >= T0) TestBilder = 1;
}
void AKzWagen::Testlauf(double Dt)
{
	HilfeT = 0; if (TestT < T0) { Eingabe(FMath::Min(.05, Dt)); if (TestT > 2.5 && TestT < 8) TestZeiten.Add(Dt * 1000); return; } TestT += Dt;
	const TArray<FKzStrasse>& St = Insel->Welt.Strassen; static const TCHAR* Orte[11] = { TEXT(""), TEXT("ring"), TEXT("stadt"), TEXT("wiese"), TEXT("verkehr"), TEXT("berg"), TEXT("track"), TEXT("leute"), TEXT("meer"), TEXT("stadt2"), TEXT("sprung") }; constexpr int32 ENDE = 11;
	const double Je = bKurz ? 4 : 6; const int32 n = 1 + (int32)((TestT - T0) / Je); FKzEingabe& I = Auto.In;
	I = FKzEingabe(); const bool bStadt = n == 2 || n == 9; I.Gas = Auto.Vf < (bStadt ? 11 : 24) ? 1 : 0; bHupe = n == 9; if (n == 9 || n == 3 || n == 7) { I.Gas = 0; I.Bremse = Auto.Vf > .5 ? 1 : 0; } if (n == 10) I.Gas = 1;
	{ double X, Z, Y, Yw; const double Vo = 7 + Auto.Tempo() * .35; if (Insel->Welt.NaechsteStrasse(Auto.X + sin(Auto.Yaw) * Vo, Auto.Z + cos(Auto.Yaw) * Vo, Auto.Yaw, X, Z, Y, Yw)) Ziel = Klemm(WinkelDiff(atan2(X - cos(Yw) * 2.6 - Auto.X, Z + sin(Yw) * 2.6 - Auto.Z), Auto.Yaw) * 2.5, -1, 1); if (bStadt || n == 10) Ziel = 0; bAnalog = true; }
	const double Im = TestT - T0 - (n - 1) * Je; if (Im > 1.5) TestZeiten.Add(Dt * 1000);
	if (n == 4 && Leben && Im < Je - .5) { const FKzAuto& C = *Leben->Autos[3]; TestPo = FVector(C.X - sin(C.Yaw) * 7 + cos(C.Yaw) * 4, C.Y + 2.4, C.Z - cos(C.Yaw) * 7 - sin(C.Yaw) * 4); TestBl = FVector(C.X, C.Y + .7, C.Z); }
	if (Im > (n == 10 ? .75 : Je - 1) && TestBilder == n) { FScreenshotRequest::RequestScreenshot(FPaths::ProjectSavedDir() / FString::Printf(TEXT("Bilder/%s.png"), Orte[FMath::Min(n, ENDE - 1)]), true, false); TestBilder++; }
	if (n > TestN)
	{
		TestZeiten.Sort(); double Su = 0; for (float T : TestZeiten) Su += T; const int32 Z = TestZeiten.Num(); if (Z) UE_LOG(LogKz, Display, TEXT("FPS %s: Schnitt %.0f, schlechteste 1%% %.0f"), TestN ? Orte[TestN] : TEXT("start"), 1000.0 * Z / Su, 1000.0 / TestZeiten[FMath::Min(Z - 1, Z * 99 / 100)]); TestZeiten.Reset(); TestN = n;
		if (Leben) { int32 Nah = 0, Wink = 0; double V = 0; for (int32 k = 1; k < Leben->Autos.Num(); k++) { const FKzAuto& C = *Leben->Autos[k]; if (Laenge(C.X - Auto.X, C.Z - Auto.Z) < 300) Nah++; V += C.Tempo() * 3.6 / (Leben->Autos.Num() - 1); } for (const FKzPerson& P : Leben->Leute.Liste) if (P.Wink > 0) Wink++; UE_LOG(LogKz, Display, TEXT("LEBEN: %d Autos unter 300 m, Verkehr im Schnitt %.0f km/h, Leute da %d, winken %d, weggesprungen %d"), Nah, V, Leben->Leute.bDa, Wink, Leben->Leute.Hui); }
		if (n >= ENDE) { if (Ton && Ton->Kern) UE_LOG(LogKz, Display, TEXT("TON: %lld Abtastwerte gerechnet, Spitze %.2f, spielt %d"), Ton->Kern->Gerechnet.load(), Ton->Kern->Spitze.load(), Ton->IsPlaying()); UE_LOG(LogKz, Display, TEXT("Prueflauf fertig")); FPlatformMisc::RequestExit(false); return; }
		if (n == 2) Auto.Stellen(1.4, 220, 0); else if (n == 3) { const FKzStrasse& R = St[2]; Auto.Stellen(R.X[90] + 9, R.Z[90], atan2(R.Tx[90], R.Tz[90])); } else if (n == 9) Auto.Stellen(73.4, 300, 0);
		else if (n == 4) Auto.Stellen(1.4, 300, 0);
		else if (n == 7 && Leben) { Auto.Stellen(1.4, 300, 0); for (int32 k = 0; k < 40; k++) { const FKzPerson& P = Leben->Leute.Liste[k % 20], & Q = Leben->Leute.Liste[60 + k % 20]; const double Dx = Q.X - P.X, Dz = Q.Z - P.Z, L = FMath::Max(.1, Laenge(Dx, Dz)), V = k < 20 ? 3.4 : -3.4, Mx = (P.X + Q.X) / 2, Mz = (P.Z + Q.Z) / 2; if (L > 1.5 || Leben->Leute.Frei(Mx + Dz / L * V, Mz - Dx / L * V) < 1.2 || Leben->Leute.Frei(Mx + Dz / L * V / 2, Mz - Dx / L * V / 2) < 1.2) continue; TestPo = FVector(Mx + Dz / L * V, P.Y + 1.7, Mz - Dx / L * V); TestBl = FVector(Mx, P.Y + .95, Mz); break; } }
		else if (n == 10 && Leben) { for (const FKzPerson& P : Leben->Leute.Liste) if (!P.bFest && !P.bZebra && P.H <= 0) { const double Yw = P.Yaw, Sx = sin(Yw), Cz = cos(Yw); bool bFrei = true; for (double q = 2; q < 17; q += 1) if (Leben->Leute.Frei(P.X - Sx * q, P.Z - Cz * q) < 1.3) bFrei = false; if (!bFrei) continue; Auto.Stellen(P.X - Sx * 16, P.Z - Cz * 16, Yw); Auto.Vx = Sx * 13; Auto.Vz = Cz * 13; break; } }
		else for (const FKzStrasse& R : St) if (R.Name == Orte[n]) { const int32 k = R.N * 2 / 5; Auto.Stellen(R.X[k], R.Z[k], atan2(R.Tx[k], R.Tz[k]), R.Y[k] + .1); }
		bTestKam = n == 4 || n == 7; KameraArt = n == 6 ? 1 : 0; Schnitt();
	}
}

/* ---------- Start ---------- */
AKzSpielModus::AKzSpielModus() { DefaultPawnClass = nullptr; HUDClass = nullptr; }
void AKzSpielModus::StartPlay()
{
	Super::StartPlay(); UWorld* W = GetWorld(); AKzWagen* A = W->SpawnActor<AKzWagen>(); A->Einrichten(); if (UGameViewportClient* V = W->GetGameViewport()) { A->Lade = SNew(SKzLaden, A); V->AddViewportWidgetContent(A->Lade.ToSharedRef(), 20); A->Lade->Auf(TEXT("Motor wird warm gefahren"), A->Stand.bMiami); A->Start = SNew(SKzStart, A); V->AddViewportWidgetContent(A->Start.ToSharedRef(), 11); A->Dialog = SNew(SKzDialog, A); V->AddViewportWidgetContent(A->Dialog.ToSharedRef(), 15); V->AddViewportWidgetContent(SNew(SKzAnzeige, A), 10); A->Werkstatt = SNew(SKzWerkstatt, A); V->AddViewportWidgetContent(A->Werkstatt.ToSharedRef(), 5); A->Menue = SNew(SKzMenue, A); V->AddViewportWidgetContent(A->Menue.ToSharedRef(), 12); A->GrosseKarte = SNew(SKzGrosseKarte, A); V->AddViewportWidgetContent(A->GrosseKarte.ToSharedRef(), 13); A->FotoFeld = SNew(SKzFoto, A); V->AddViewportWidgetContent(A->FotoFeld.ToSharedRef(), 14); }
	if (APlayerController* C = W->GetFirstPlayerController()) { C->Possess(A); C->SetInputMode(FInputModeGameOnly()); C->bShowMouseCursor = false; }
}
