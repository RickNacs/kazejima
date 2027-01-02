#include "KzModell.h"
#include "KzAutoDaten.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/Texture2D.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "TextureResource.h"
using namespace Kz;
double FKzModell::Ruhe = .3;

/* Bild aus dem Maler, mit verkleinerten Stufen, damit Aufkleber von weitem nicht flimmern */
UTexture2D* KzBild::Machen(const FKzMaler& G, bool bSrgb, bool bStufen)
{
	UTexture2D* T = UTexture2D::CreateTransient(G.W, G.H, PF_B8G8R8A8); if (!T) return nullptr; T->SRGB = bSrgb; T->AddressX = T->AddressY = TA_Clamp; T->NeverStream = true; T->LODGroup = TEXTUREGROUP_World; FTexturePlatformData* D = T->GetPlatformData(); { void* Z = D->Mips[0].BulkData.Lock(LOCK_READ_WRITE); FMemory::Memcpy(Z, G.Px.GetData(), G.Px.Num()); D->Mips[0].BulkData.Unlock(); }
	if (bStufen)
	{
		TArray<uint8> A = G.Px; int32 W = G.W, H = G.H; while (W > 8 && H > 8) { const int32 w = W / 2, h = H / 2; TArray<uint8> B; B.SetNumUninitialized(w * h * 4); for (int32 y = 0; y < h; y++) for (int32 x = 0; x < w; x++) for (int32 k = 0; k < 4; k++) B[(y * w + x) * 4 + k] = (uint8)((A[(y * 2 * W + x * 2) * 4 + k] + A[(y * 2 * W + x * 2 + 1) * 4 + k] + A[((y * 2 + 1) * W + x * 2) * 4 + k] + A[((y * 2 + 1) * W + x * 2 + 1) * 4 + k] + 2) / 4);
			FTexture2DMipMap* M = new FTexture2DMipMap(w, h); D->Mips.Add(M); M->BulkData.Lock(LOCK_READ_WRITE); void* Z = M->BulkData.Realloc(B.Num()); FMemory::Memcpy(Z, B.GetData(), B.Num()); M->BulkData.Unlock(); A = MoveTemp(B); W = w; H = h; }
	}
	T->UpdateResource(); return T;
}

static UMaterialInstanceDynamic* Stoff(UMaterialInterface* M, AActor* A) { return UMaterialInstanceDynamic::Create(M, A); }
void FKzModell::Bauen(AActor* A, USceneComponent* An, UKzAutoDaten* D)
{
	Daten = D; auto Halter = [A](USceneComponent* E) { USceneComponent* C = NewObject<USceneComponent>(A); C->SetMobility(EComponentMobility::Movable); C->SetupAttachment(E); C->RegisterComponent(); return C; }; Wurzel = Halter(An); Karosse = Halter(Wurzel);
	auto Teil = [A](USceneComponent* E, UStaticMesh* M, bool bSchatten) { UStaticMeshComponent* C = NewObject<UStaticMeshComponent>(A); C->SetMobility(EComponentMobility::Movable); C->SetupAttachment(E); if (M) C->SetStaticMesh(M); C->SetCollisionEnabled(ECollisionEnabled::NoCollision); C->SetGenerateOverlapEvents(false); C->SetCanEverAffectNavigation(false); C->SetCastShadow(bSchatten); C->RegisterComponent(); return C; };
	for (int32 i = 0; i < 12; i++) Teile.Add(Teil(Karosse, i == 8 || i == 9 ? D->Schild : i > 9 ? D->Kasten : nullptr, i < 8 && i != 3 && i != 4)); for (int32 i = 0; i < 4; i++) Raeder.Add(Teil(Wurzel, nullptr, true)); Schein = Teil(Wurzel, D->Schein, false); Schein->SetTranslucentSortPriority(2);
	Stoffe = { Stoff(D->MLack, A), Stoff(D->MLack, A), nullptr, Stoff(D->MRad, A), Stoff(D->MSchild, A), Stoff(D->MSchein, A), Stoff(D->MRohr, A) }; Teile[0]->SetMaterial(0, Stoffe[0]); Teile[1]->SetMaterial(0, Stoffe[1]); Teile[6]->SetMaterial(0, Stoffe[0]); Teile[8]->SetMaterial(0, Stoffe[4]); Teile[9]->SetMaterial(0, Stoffe[4]); Teile[10]->SetMaterial(0, Stoffe[6]); Teile[11]->SetMaterial(0, Stoffe[6]); Schein->SetMaterial(0, Stoffe[5]); for (UStaticMeshComponent* R : Raeder) R->SetMaterial(0, Stoffe[3]);
}
static void Lackieren(UMaterialInstanceDynamic* M, const FString& F, int32 Art)
{
	static const float L[5][4] = { { .2f, .42f, 1, 0 }, { .72f, .34f, 1, 0 }, { .1f, .82f, 0, 0 }, { .45f, .3f, 1, 1 }, { 1, .07f, 1, 0 } }; static const float G[4] = { .95f, .24f, 1, 0 }; const float* W = F == FKzKatalog::LACKE[FKzKatalog::GOLD].Hex || F == FKzKatalog::LACKE[FKzKatalog::ROSE].Hex ? G : L[FMath::Clamp(Art, 0, 4)];
	M->SetVectorParameterValue(TEXT("Farbe"), FLinearColor(FColor::FromHex(F))); M->SetScalarParameterValue(TEXT("Metall"), W[0]); M->SetScalarParameterValue(TEXT("Rau"), W[1]); M->SetScalarParameterValue(TEXT("Klar"), W[2]); M->SetScalarParameterValue(TEXT("Wechsel"), W[3]);
}
void FKzModell::Anziehen(FKzKatalog& K, int32 N, const FKzAussehen& A)
{
	typedef FKzTune E; const FKzSpec& S = K.Autos[N]; const FKzAutoSatz& Q = Daten->Autos[N]; const int32 k = A.Tune[E::Kit], Sp = A.Tune[E::Spoiler], Fe = A.Tune[E::Felge], Ff = A.Tune[E::FelgF]; const FKzKit& Ki = S.Kits[k]; Nr = N;
	auto Netz = [this](int32 I, UStaticMesh* M) { Teile[I]->SetStaticMesh(M); Teile[I]->SetVisibility(M != nullptr); }; for (int32 i = 0; i < 5; i++) Netz(i, Q.Kit[k * 8 + i]); Netz(5, Q.Kit[k * 8 + 5 + A.Tune[E::Auspuff]]); Netz(6, Q.Spoiler[Sp * 2]); Netz(7, Q.Spoiler[Sp * 2 + 1]); if (!Stoffe[2]) { Stoffe[2] = Teile[4]->CreateDynamicMaterialInstance(0); } Teile[4]->SetMaterial(0, Stoffe[2]);
	Lackieren(Stoffe[0], A.Lack, A.Tune[E::Lack]); Lackieren(Stoffe[1], A.Streifen.IsEmpty() ? A.Lack : A.Streifen, A.Tune[E::Lack]);
	static const FLinearColor RF[7] = { FLinearColor::Black, { .62f, .64f, .67f }, { .02f, .021f, .024f }, { .62f, .38f, .07f }, { .85f, .85f, .83f }, { .62f, .03f, .02f }, { .3f, .16f, .07f } }; const FLinearColor Rm = Ff ? RF[Ff] : S.Felge, Lp = Ff || Fe ? (Ff == 2 ? Rm : FLinearColor(.62f, .64f, .67f)) : S.Lippe; Stoffe[3]->SetVectorParameterValue(TEXT("Felge"), Rm); Stoffe[3]->SetVectorParameterValue(TEXT("Lippe"), Lp);
	const double Zf = S.Zahl(TEXT("zf")), Zr = S.Zahl(TEXT("zr")), Rw = S.Zahl(TEXT("rw")), St = S.Zahl(TEXT("sturz")); for (int32 i = 0; i < 4; i++) { const double s = i % 2 ? -1 : 1; RadOrt[i] = FVector(s * Ki.Rad[i / 2], Rw, i < 2 ? Zf : Zr); Sturz[i] = s * St * (i < 2 ? 1 : .6); Raeder[i]->SetStaticMesh(Q.Felgen[Fe]); }
	const bool bS = !A.Schild.IsEmpty(); Teile[8]->SetVisibility(bS); Teile[9]->SetVisibility(bS); if (bS) { Teile[8]->SetRelativeTransform(NachUnreal(0, 0, 0, Ki.SchildV.X, Ki.SchildV.Y, Ki.SchildV.Z)); Teile[9]->SetRelativeTransform(NachUnreal(0, UE_DOUBLE_PI, 0, Ki.SchildH.X + Ki.Rx, Ki.SchildH.Y, Ki.SchildH.Z)); if (SchildText != A.Schild) { SchildText = A.Schild; FKzMaler G; KzMal::Schild(G, K.Schrift, K.LeeresSchild, SchildText); SchildBild = KzBild::Machen(G, true, true); Stoffe[4]->SetTextureParameterValue(TEXT("Bild"), SchildBild); } }
	const bool bN = !A.Neon.IsEmpty(); Schein->SetVisibility(bN); for (int32 i = 0; i < 2; i++) { UStaticMeshComponent* R = Teile[10 + i]; R->SetVisibility(bN); FTransform T = NachUnreal(0, 0, 0, (i ? -1 : 1) * S.Rohr[0], S.Rohr[1], S.Rohr[2]); T.SetScale3D(FVector(.03, S.Rohr[3], .03)); R->SetRelativeTransform(T); }
	if (bN) { const FLinearColor F(FColor::FromHex(A.Neon)); Stoffe[5]->SetVectorParameterValue(TEXT("Farbe"), F); Stoffe[5]->SetScalarParameterValue(TEXT("Deckung"), .34f); Stoffe[6]->SetVectorParameterValue(TEXT("Farbe"), F); FTransform T = NachUnreal(0, 0, 0, 0, .07, 0); T.SetScale3D(FVector(S.Zahl(TEXT("tr")) + 2.5, S.Zahl(TEXT("L")) + 2.1, 1)); Schein->SetRelativeTransform(T); }
	Kleben(K, A.Kleber, k);
}
void FKzModell::Kleben(FKzKatalog& K, const FKzKleber& Q, int32 Kit)
{
	const bool b = !Q.Leer(); for (int32 i = 0; i < 2; i++) Stoffe[i]->SetScalarParameterValue(TEXT("Hat"), b); if (!b) { Folie = nullptr; return; } const double T0 = FPlatformTime::Seconds(); FKzMaler G; KzMal::Folie(G, K.Schrift, Q, K.Autos[Nr].Kits[Kit].Folie); Folie = KzBild::Machen(G, false, true); for (int32 i = 0; i < 2; i++) Stoffe[i]->SetTextureParameterValue(TEXT("Folie"), Folie); MalZeit = FPlatformTime::Seconds() - T0;
}
void FKzModell::Zeigen(bool b) { Wurzel->SetVisibility(b, false); auto Setz = [b](UPrimitiveComponent* C) { C->SetHiddenInGame(!b); }; for (UStaticMeshComponent* C : Teile) Setz(C); for (UStaticMeshComponent* C : Raeder) Setz(C); Setz(Schein); }
void FKzModell::Hinstellen(const FTransform& T, const FKzSpec& S) { Wurzel->SetRelativeTransform(T); Karosse->SetRelativeTransform(FTransform::Identity); for (int32 i = 0; i < 4; i++) Raeder[i]->SetRelativeTransform(NachUnreal(0, 0, Sturz[i], RadOrt[i].X, RadOrt[i].Y, RadOrt[i].Z)); }
void FKzModell::Stellen(const FKzAuto& C, double Dt)
{
	Wurzel->SetWorldTransform(NachUnreal(-C.Pitch, C.Yaw, C.Roll, C.X, C.Yv, C.Z)); Karosse->SetRelativeTransform(C.Karosse); for (int32 i = 0; i < 4; i++) Raeder[i]->SetRelativeTransform(NachUnreal(C.RadX[i], 0, 0, 0, 0, 0) * NachUnreal(0, i < 2 ? C.LenkBild : 0, Sturz[i], RadOrt[i].X, C.RadY[i], RadOrt[i].Z));
	Bremslicht = Nach(Bremslicht, (C.In.Bremse > 0 && C.Vf > .5) || C.In.bHand ? 2.4 : Ruhe, 18, Dt); if (Stoffe[2]) Stoffe[2]->SetVectorParameterValue(TEXT("Leucht"), FLinearColor(1, .006, .002) * Bremslicht);
	if (Schein->IsVisible()) // Schein bleibt beim Springen am Boden
	{
		double H = 0; if (!C.bBoden) { const FKzBoden B = C.Welt->Boden(C.X, C.Z); H = FMath::Max(0., C.Yv - (B.Y > C.Yv + .6 ? B.By : B.Y)); } Stoffe[5]->SetScalarParameterValue(TEXT("Deckung"), .34 * Klemm(1 - H / 3.5, 0, 1)); FTransform T = H < .12 ? NachUnreal(-C.Pitch, C.Yaw, C.Roll, C.X, C.Yv + .07, C.Z) : NachUnreal(0, C.Yaw, 0, C.X, C.Yv + .08 - H, C.Z); T.SetScale3D(Schein->GetComponentScale()); Schein->SetWorldTransform(T);
	}
}
