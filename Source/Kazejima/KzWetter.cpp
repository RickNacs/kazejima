#include "KzWetter.h"
#include "KzWelt.h"
#include "KzZeit.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/GameViewportClient.h"
#include "Engine/LocalPlayer.h"
#include "Engine/StaticMesh.h"
#include "Engine/TextureRenderTarget2D.h"
#include "Engine/World.h"
#include "GenerateMips.h"
#include "Kismet/KismetMaterialLibrary.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Materials/MaterialParameterCollection.h"
#include "PostProcess/PostProcessMaterialInputs.h"
#include "RenderGraphUtils.h"
#include "SceneView.h"
#include "SceneViewExtension.h"
#include "ScreenPass.h"
#include "TextureResource.h"
using namespace Kz;

/* ---------- Ablauf ---------- */
const TCHAR* FKzWetter::NAMEN[3] = { TEXT("Trocken"), TEXT("Regen"), TEXT("Wechselnd") }; const TCHAR* FKzWetter::KURZ[3] = { TEXT("sonne"), TEXT("regen"), TEXT("wechsel") };
static double Zw(double A, double B) { return A + FMath::FRand() * (B - A); }
void FKzWetter::Setzen(int32 W, bool bSofort) { Wahl = W; if (W == Wechsel) Uhr = Regen > .5 ? Zw(70, 130) : Zw(60, 150); Soll = W == Schauer ? 1 : W == Sonne ? 0 : Soll; if (bSofort) Regen = Nass = Soll; }
void FKzWetter::Schritt(double Dt, bool bFest)
{
	Melden = 0; Donner = -1; if (Wahl == Wechsel && !bFest && (Uhr -= Dt) <= 0) { Soll = Soll > 0 ? 0 : 1; Uhr = Soll > 0 ? Zw(80, 150) : Zw(150, 260); Melden = Soll > 0 ? 1 : -1; }
	if (Regen != Soll) Regen = Soll > Regen ? FMath::Min(Soll, Regen + Dt / 5) : FMath::Max(Soll, Regen - Dt / 7); Nass = Klemm(Nass + Dt * (Regen > .15 ? Regen / 6 : -1. / 28), 0, 1);
	if (Regen > .9 && (BlitzT -= Dt) <= 0) { BlitzT = Zw(24, 60); const double Fern = Zw(.4, 2.6); Blitz = 1.15 - Fern * .25; Donner = Fern; } if (Blitz > 0) { Blitz *= exp(-5.5 * Dt); if (Blitz < .01) Blitz = 0; }
}

/* ---------- Spiegelbild: das fertige Bild klein kopieren, damit es sich im nächsten Bild auf der Straße spiegelt ---------- */
class FKzSpiegelBild : public FSceneViewExtensionBase
{
public:
	FKzSpiegelBild(const FAutoRegister& A) : FSceneViewExtensionBase(A) {}
	std::atomic<bool> bAn{ false }; FTextureRenderTargetResource* Ziel = nullptr; // nur im Render-Thread
	virtual void SetupViewFamily(FSceneViewFamily&) override {} virtual void SetupView(FSceneViewFamily&, FSceneView&) override {} virtual void BeginRenderViewFamily(FSceneViewFamily&) override {}
	virtual void SubscribeToPostProcessingPass(EPostProcessingPass P, const FSceneView& V, FPostProcessingPassDelegateArray& L, bool bPass) override { if (P == EPostProcessingPass::Tonemap && bAn && bPass && Ziel && !V.bIsSceneCapture && !V.bIsReflectionCapture) L.Add(FPostProcessingPassDelegate::CreateRaw(this, &FKzSpiegelBild::Kopieren)); }
	FScreenPassTexture Kopieren(FRDGBuilder& G, const FSceneView& V, const FPostProcessMaterialInputs& E)
	{
		const FScreenPassTextureSlice Q = E.GetInput(EPostProcessMaterialInput::SceneColor);
		if (Q.IsValid() && Ziel && Ziel->GetRenderTargetTexture()) { FRDGTextureRef Z = G.RegisterExternalTexture(CreateRenderTarget(Ziel->GetRenderTargetTexture(), TEXT("KzSpiegel"))); AddDrawTexturePass(G, FScreenPassViewInfo(V), FScreenPassTexture::CopyFromSlice(G, Q), FScreenPassRenderTarget(Z, ERenderTargetLoadAction::ENoAction)); FGenerateMips::Execute(G, V.GetFeatureLevel(), Z, TStaticSamplerState<SF_Bilinear, AM_Clamp, AM_Clamp>::GetRHI()); }
		return E.ReturnUntouchedSceneColorForPostProcessing(G);
	}
};

/* ---------- Bild ---------- */
AKzWetterBild::AKzWetterBild() { PrimaryActorTick.bCanEverTick = false; RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Wurzel")); RootComponent->SetMobility(EComponentMobility::Movable); }
void AKzWetterBild::Start(UKzWegDaten* D)
{
	Daten = D; Netz = NewObject<UStaticMeshComponent>(this); Netz->SetMobility(EComponentMobility::Movable); Netz->SetupAttachment(RootComponent); Netz->SetUsingAbsoluteLocation(true); Netz->SetStaticMesh(D->Tropfen); Netz->SetCollisionEnabled(ECollisionEnabled::NoCollision); Netz->SetGenerateOverlapEvents(false); Netz->SetCastShadow(false); Netz->SetBoundsScale(60); Netz->SetTranslucentSortPriority(9); Netz->RegisterComponent(); Netz->SetVisibility(false); Stoff = Netz->CreateDynamicMaterialInstance(0);
	Kopie = FSceneViewExtensions::NewExtension<FKzSpiegelBild>(); if (D->Spiegel) { FTextureRenderTargetResource* R = D->Spiegel->GameThread_GetRenderTargetResource(); ENQUEUE_RENDER_COMMAND(KzSpiegelZiel)([K = Kopie, R](FRHICommandListImmediate&) { K->Ziel = R; }); }
}
void AKzWetterBild::EndPlay(const EEndPlayReason::Type G) { if (Kopie) { Kopie->bAn = false; ENQUEUE_RENDER_COMMAND(KzSpiegelWeg)([K = Kopie](FRHICommandListImmediate&) { K->Ziel = nullptr; }); FlushRenderingCommands(); Kopie.Reset(); } Super::EndPlay(G); }
void AKzWetterBild::Bild(double Dt, const FKzWetter& W, const FKzZeit& Z, const FVector& Ka, bool bMi)
{
	if (!Daten || !Daten->Sammlung) return; UWorld* We = GetWorld(); auto V = [this, We](const TCHAR* N, const FLinearColor& F) { UKismetMaterialLibrary::SetVectorParameterValue(We, Daten->Sammlung, N, F); }; const double K = W.Regen; bool bSp = bSpiegel && W.Nass >= .02;
	if (bSp) // Matrix vom vorigen Bild: das ist die, mit der das Spiegelbild gezeichnet wurde
	{
		ULocalPlayer* P = We->GetFirstLocalPlayerFromController(); FSceneViewProjectionData Pd; bSp = P && P->ViewportClient && P->ViewportClient->Viewport && P->GetProjectionData(P->ViewportClient->Viewport, Pd);
		if (bSp) { const FMatrix M = Pd.ComputeViewProjectionMatrix(); const TCHAR* N[4] = { TEXT("PV0"), TEXT("PV1"), TEXT("PV2"), TEXT("PV3") }; for (int32 i = 0; i < 4; i++) V(N[i], FLinearColor(M.M[i][0], M.M[i][1], M.M[i][2], M.M[i][3])); }
	}
	if (Kopie) Kopie->bAn = bSpiegel && W.Nass > .005; V(TEXT("Wetter"), FLinearColor(K, W.Nass, bSp ? 1 : 0, 0));
	if (Z.Nr != AltNr)
	{
		AltNr = Z.Nr; const double N = Z.Nacht; const float E = Z.Exp; V(TEXT("Zen"), Z.Zen); V(TEXT("Hor"), Z.Hor); V(TEXT("Deep"), Z.Deep); V(TEXT("Shal"), Z.Shal); V(TEXT("Glow"), Z.Glow * (1 - K)); FLinearColor S = Z.Scheibe; S.A = 1 - Weich(.1, .7, K); V(TEXT("Scheibe"), S); V(TEXT("MSonne"), Z.MSonne); V(TEXT("Wolke"), Z.Wolke); V(TEXT("WolkeL"), Z.WolkeL * (Z.WolkeI * E));
		V(TEXT("Sonne"), FLinearColor(Z.Dir.X, Z.Dir.Y, Z.Dir.Z, N)); V(TEXT("Disc"), FLinearColor(Z.DiscA, Z.DiscB, Z.N, N)); V(TEXT("Berg"), Z.Berg); V(TEXT("Schnee"), Z.Schnee); const bool bN = N > .8, bA = N > .2;
		V(TEXT("Licht1"), FLinearColor((bN ? 1 : N * .7) * E, N * .3 * E, (bN ? 1 : bA ? .55 : .12) * E, (.55 + N * 1.8) * E)); V(TEXT("Licht2"), FLinearColor(bN ? 1.15 : .82, (bA ? 1 : .84) * E, (bN ? .75 : bA ? .4 : .12) * E, Misch(.34, 1, FMath::Min(1., N * 1.15)))); V(TEXT("Lampe"), FLinearColor((bN ? 1.25 : bA ? .8 : .16) * E, 0, 0, 1));
		V(TEXT("RegenF"), Z.Misch3(TEXT("e3ecf4"), TEXT("d9ccd8"), TEXT("8fa0c8"))); V(TEXT("RauchF"), Z.Misch3(TEXT("ffffff"), TEXT("ffd9bb"), TEXT("56648c")));
		// Spiegelung im Lack: so viel dunkler oder bunter wie der Himmel gerade gegenüber dem Tag ist
		auto Teil = [&](int32 Was, const FLinearColor& T) { const FLinearColor A = Z.Trocken(Was), B = FKzZeit::Tagwert(Was, bMi); return FLinearColor(T.R * A.R / B.R, T.G * A.G / B.G, T.B * A.B / B.B); }; V(TEXT("SpZ"), Teil(0, { .03f, .17f, .7f })); V(TEXT("SpH"), Teil(1, { .49f, .72f, .96f })); V(TEXT("SpB"), Teil(2, { .17f, .17f, .15f }));
	}
	const FVector C(Ka.X / 100, Ka.Z / 100, Ka.Y / 100), Fall(2.2, -13, 1.1), Kasten(38, 24, 38); FVector Vk = Dt > 1e-4 ? (C - AltK) / Dt : FVector::ZeroVector; if (Vk.Size() > 140) Vk = FVector::ZeroVector; AltK = C; Weg += Fall * Dt; for (int32 i = 0; i < 3; i++) Weg[i] = fmod(fmod(Weg[i], Kasten[i]) + Kasten[i], Kasten[i]);
	const bool bDa = K > .01; if (Netz->IsVisible() != bDa) Netz->SetVisibility(bDa); if (!bDa) return; FVector Re = Fall - Vk; const double L = Re.Size(); Re *= FMath::Min(L * .035, 1.5) / FMath::Max(L, .001); Netz->SetWorldLocation(Ka);
	auto M = [&](double Q, double B) { return fmod(fmod(Q, B) + B, B); }; Stoff->SetVectorParameterValue(TEXT("Weg"), FLinearColor(M(Weg.X - C.X, 38), M(Weg.Y - C.Y, 24), M(Weg.Z - C.Z, 38), K)); Stoff->SetVectorParameterValue(TEXT("Rel"), FLinearColor(Re.X, Re.Y, Re.Z, 0));
}
