#include "KzTreffen.h"
#include "KzAutoDaten.h"
#include "KzLebenAktor.h"
#include "KzWetter.h"
#include "KzZeit.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInstanceDynamic.h"
using namespace Kz;
DEFINE_LOG_CATEGORY_STATIC(LogKzT, Log, All);

#define PK TEXT("ff2f8e")
#define TK TEXT("10d8ff")
#define LI TEXT("9a40ff")
struct FGastAuto { const TCHAR* Id, * Lack, * Streif, * Neon; int32 T[7]; int32 P; }; // T: Bodykit, Spoiler, Felge, Felgenfarbe, Tief, Auspuff, Lack
static const FGastAuto AUTOS[14] = {
	{ TEXT("skyline"), TEXT("5a1fb0"), nullptr, TK, { 2, 5, 2, 3, 3, 2, 3 }, 94 }, { TEXT("kitsune"), TEXT("eef0ee"), TEXT("15171b"), PK, { 1, 2, 1, 1, 2, 1, 0 }, 71 }, { TEXT("tengu"), TEXT("ff6a10"), nullptr, TEXT("ff6a10"), { 2, 4, 3, 2, 2, 2, 1 }, 86 }, { TEXT("blitz"), TEXT("15171b"), nullptr, LI, { 1, 3, 5, 6, 3, 1, 2 }, 76 }, { TEXT("flitzer"), TEXT("f59dbd"), nullptr, PK, { 1, 1, 4, 4, 3, 1, 3 }, 68 }, { TEXT("donner"), TEXT("0b5fc4"), TEXT("eef0ee"), TK, { 1, 2, 1, 1, 1, 2, 1 }, 62 }, { TEXT("skyline"), TEXT("c9ccd2"), nullptr, LI, { 1, 4, 3, 5, 2, 1, 4 }, 82 },
	{ TEXT("tengu"), TEXT("d11f1a"), nullptr, PK, { 1, 5, 2, 4, 3, 1, 0 }, 79 }, { TEXT("brocken"), TEXT("35c98a"), nullptr, TEXT("35ff58"), { 1, 0, 4, 2, 0, 2, 2 }, 55 }, { TEXT("kitsune"), TEXT("0f9f9a"), TEXT("eef0ee"), TK, { 2, 4, 2, 3, 3, 2, 1 }, 89 }, { TEXT("flitzer"), TEXT("ffbe00"), nullptr, TEXT("ff6a10"), { 2, 3, 5, 2, 2, 2, 0 }, 73 }, { TEXT("skyline"), TEXT("15171b"), nullptr, PK, { 2, 5, 3, 5, 3, 2, 2 }, 91 }, { TEXT("blitz"), TEXT("eef0ee"), TEXT("d11f1a"), TEXT("35ff58"), { 2, 4, 1, 6, 2, 1, 1 }, 84 }, { TEXT("donner"), TEXT("6a2fb0"), nullptr, LI, { 1, 3, 4, 3, 2, 2, 3 }, 65 } };
/* Leute: vor der Bühne, zwischen den Autos und am Imbiss; einer legt auf. Art, Platz, Blick; Art 1 = tanzt, 2 = legt auf */
struct FGast { int32 Art; double U, V, Zu, Zv; int32 Tut; };
static const FGast GAESTE[15] = { { 0, 29.6, 0, 0, 0, 2 }, { 1, 21.6, -4.4, 28, 0, 1 }, { 0, 22.4, -2.3, 28, 0, 1 }, { 2, 21.2, 2.6, 28, 0, 1 }, { 0, 22.6, 4.6, 28, 0, 1 }, { 1, 23.6, .6, 28, 0, 1 }, { 0, -20.8, -8.4, -20.8, -13, 0 }, { 1, -8, -8.6, -9, -13, 0 }, { 0, -7, -8.2, -5, -13, 0 }, { 2, 9.6, -8.6, 8, -13, 0 }, { 0, -14.4, 8.4, -14, 13, 0 }, { 1, -1.6, 8.6, -1, 13, 0 }, { 0, 4.6, 8.3, 5, 13, 0 }, { 0, -18.6, -15.2, -20, -17, 0 }, { 1, -21, -15, -20, -17, 0 } };
static FLinearColor Fa(const TCHAR* H) { return FLinearColor(FColor::FromHex(H)); }

AKzTreffen::AKzTreffen() { PrimaryActorTick.bCanEverTick = false; RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Wurzel")); RootComponent->SetMobility(EComponentMobility::Movable); }
void AKzTreffen::Start(FKzWelt& We, UKzWegDaten* D, UKzAutoDaten* A, FKzKatalog& K, AKzLebenAktor* L)
{
	Welt = &We; Leben = L; const bool bMi = We.bMiami; Ox = bMi ? 575 : -351; Oz = bMi ? 253 : 76; Oyaw = bMi ? UE_DOUBLE_HALF_PI : UE_DOUBLE_PI; Y = bMi ? 4.5 : 6; Su = bMi ? 1 : 0; Cu = bMi ? 0 : -1; { const FVector2D P = W(11, 0), S = W(-42, 0); Platz = FVector(P.X, Y, P.Y); Anfahrt[0] = S.X; Anfahrt[1] = S.Y; Anfahrt[2] = Oyaw; }
	Autos.SetNum(14); TArray<FKzHindernis> Ha; for (int32 i = 0; i < 14; i++)
	{
		const FGastAuto& Q = AUTOS[i]; const int32 Nr = K.Nr(Q.Id); const FKzSpec& S = K.Autos[Nr]; const double s = i < 7 ? -1 : 1, U = -24 + i % 7 * 6.4, Yw = Oyaw + (s < 0 ? UE_DOUBLE_HALF_PI : -UE_DOUBLE_HALF_PI) - s * .3; const FVector2D P = W(U, s * 12.8); const double Hy = We.Boden(P.X, P.Y).Y; // leicht schräg zur Bühne
		FKzModell& M = Autos[i]; M.Bauen(this, RootComponent, A); FKzAussehen Au; Au.Lack = FString(TEXT("#")) + Q.Lack; if (Q.Streif) Au.Streifen = FString(TEXT("#")) + Q.Streif; Au.Neon = FString(TEXT("#")) + Q.Neon; for (int32 k = 0; k < 7; k++) Au.Tune.W[FKzTune::Kit + k] = Q.T[k]; M.Anziehen(K, Nr, Au);
		M.Hinstellen(NachUnreal(0, Yw, 0, P.X, Hy, P.Y), S); M.Karosse->SetRelativeTransform(NachUnreal(0, 0, 0, 0, -Au.Tune[FKzTune::Tief] * .027, 0)); for (int32 k = 0; k < 2; k++) M.Raeder[k]->SetRelativeTransform(NachUnreal(0, s * .35, M.Sturz[k], M.RadOrt[k].X, M.RadOrt[k].Y, M.RadOrt[k].Z));
		for (UStaticMeshComponent* C : M.Teile) C->SetCastShadow(false); for (UStaticMeshComponent* C : M.Raeder) C->SetCastShadow(false); for (int32 k = 0; k < 2; k++) M.Stoffe[k]->SetScalarParameterValue(TEXT("Selbst"), .22f); M.Zeigen(false);
		FKzHindernis O; O.T = 1; O.A = P.X; O.B = P.Y; O.C = 1; O.D = S.Zahl(TEXT("L")) / 2; O.E = cos(Yw); O.F = sin(Yw); O.Oben = -99; O.Unten = -1e9; Ha.Add(O); Hoehen.Add(Hy + 1.7);
	}
	We.TreffenDazu(MoveTemp(Ha));
	auto Netz = [this](UStaticMeshComponent* C, UStaticMesh* M, int32 Li) { C->SetMobility(EComponentMobility::Movable); C->SetupAttachment(RootComponent); C->SetStaticMesh(M); C->SetCollisionEnabled(ECollisionEnabled::NoCollision); C->SetGenerateOverlapEvents(false); C->SetCanEverAffectNavigation(false); C->SetCastShadow(false); C->SetTranslucentSortPriority(Li); return C; };
	Balken = NewObject<UInstancedStaticMeshComponent>(this); Netz(Balken, LoadObject<UStaticMesh>(nullptr, TEXT("/Engine/BasicShapes/Cube.Cube")), 0); Balken->SetMaterial(0, D->MBalken); Balken->SetNumCustomDataFloats(3); { TArray<FTransform> T; T.Init(FTransform(Ort(Ox, Y, Oz)), 16); Balken->AddInstances(T, false); } for (int32 i = 0; i < 16; i++) { const FLinearColor F = FMath::Lerp(Fa(PK), Fa(TK), i / 15.f); Balken->SetCustomData(i, TArrayView<const float>(&F.R, 3)); } Balken->RegisterComponent(); Balken->SetVisibility(false);
	const TCHAR* KF[6] = { PK, TK, LI, TEXT("ffd23a"), TK, PK }, * WF[3] = { PK, TK, TEXT("ffc24a") }; for (int32 i = 0; i < 9; i++) { const bool b = i < 6; UStaticMeshComponent* C = Netz(NewObject<UStaticMeshComponent>(this), b ? D->Kegel : D->Welle, b ? 3 : 2); C->RegisterComponent(); C->SetVisibility(false); UMaterialInstanceDynamic* M = C->CreateDynamicMaterialInstance(0); M->SetVectorParameterValue(TEXT("Farbe"), Fa(b ? KF[i] : WF[i - 6])); (b ? Kegel : Wellen).Add(C); (b ? MKegel : MWellen).Add(M); }
	if (Leben) for (int32 k = 0; k < 15; k++) { FKzPerson& P = Leben->Leute.Einzel[6 + k]; const FGast& G = GAESTE[k]; const FVector2D S = W(G.U, G.V), Z = W(G.Zu, G.Zv); P.X = P.Fx = S.X; P.Z = P.Fz = S.Y; P.Y = Y; P.bGelaende = P.bAus = true; P.Yaw = P.FYaw = atan2(Z.X - S.X, Z.Y - S.Y); }
}
int32 AKzTreffen::Wert(const FKzEigen& E) { double P = 34; for (int32 k = FKzTune::Kit; k < FKzTune::Zahl; k++) if (E.Tune[k]) P += 6; for (int32 k = 0; k < FKzTune::Kit; k++) P += E.Tune[k] * .5; return FMath::FloorToInt32(P + (E.Neon.IsEmpty() ? 0 : 8) + (E.bStreifen ? 3 : 0) + .5); }
FString AKzTreffen::Rat(const FKzEigen& E, double S) { return E.Neon.IsEmpty() ? TEXT("Neonlicht aus der Werkstatt bringt mehr Punkte") : !E.Tune[FKzTune::Kit] ? TEXT("Ein Bodykit bringt mehr Punkte") : !E.Tune[FKzTune::Felge] ? TEXT("Neue Felgen bringen mehr Punkte") : !E.Tune[FKzTune::Tief] ? TEXT("Leg dein Auto tiefer") : !E.Tune[FKzTune::Lack] ? TEXT("Ein besonderer Lack bringt mehr Punkte") : S < 8 ? TEXT("Mach mehr Show: Burnout und Hupe") : TEXT("Bald gewinnst du"); }
void AKzTreffen::Zeigen(const FUmfeld& U) { if (bLauf) return; bLauf = true; LaufT = Show = 0; U.Sagen(TEXT("Zeig dein Auto"), TEXT("W und S zusammen: Burnout. H: Hupe"), 3); U.Klang(TEXT("goal")); }
void AKzTreffen::Schluss(const FUmfeld& U)
{
	const FKzEigen& E = U.Stand->Ich(); const int32 P = FMath::Min(100, Wert(E) + FMath::FloorToInt32(Show + .5)); int32 Ra = 1; for (const FGastAuto& A : AUTOS) if (A.P > P) Ra++; const FString T = Rat(E, Show); bLauf = false; LetzteP = P; LetzterRang = Ra; if (P > U.Stand->Treffen) { U.Stand->Treffen = P; U.Stand->Sichern(); }
	U.Sagen(Ra == 1 ? FString(TEXT("Bestes Auto der Nacht!")) : FString::Printf(TEXT("Platz %d von 15"), Ra), FString::Printf(TEXT("%d von 100 Punkten. "), P) + (Ra == 1 ? FString(TEXT("Alle feiern dich.")) : T + TEXT(".")), 4.6); if (Ra <= 3) { U.Feier(); U.Klang(TEXT("goal")); } if (Leben) for (int32 k = 0; k < 15; k++) Leben->Leute.Einzel[6 + k].Wink = 3 + FMath::FRand() * 2;
}
void AKzTreffen::Schritt(double Dt, const FKzZeit& Z, const FVector& Ka, const FUmfeld& U)
{
	const double Kx = Ka.X / 100, Kz_ = Ka.Y / 100, Ky = Ka.Z / 100, D = Laenge(Kx - Ox, Kz_ - Oz), Hoch = FMath::Max(0., Ky - 40); const bool bN = Z.Dunkel(), bNah = bN && !U.bRennen && D < 330 + Hoch * 6; const FKzAuto& C = *U.Ich;
	if (bN != bNacht) { bNacht = bN; for (int32 i = 0; i < 14; i++) Welt->Treffen[i].Oben = bN ? Hoehen[i] : -99; }
	if (bNah != bAn) { bAn = bNah; for (FKzModell& M : Autos) M.Zeigen(bAn); Balken->SetVisibility(bAn); for (UStaticMeshComponent* K : Kegel) K->SetVisibility(bAn); if (!bAn) { for (UStaticMeshComponent* K : Wellen) K->SetVisibility(false); if (Leben) for (int32 k = 0; k < 15; k++) Leben->Leute.Einzel[6 + k].bAus = true; } }
	bMusik = bNah && U.bFrei && Laenge(C.X - Ox, C.Z - Oz) < 75; if (!bNah) { bLauf = false; return; }
	if (Leben) for (int32 k = 0; k < 15; k++) { FKzPerson& P = Leben->Leute.Einzel[6 + k]; P.bAus = Laenge(Kx - P.Fx, Kz_ - P.Fz) > 170 + Hoch * 2; }
	Uhr += Dt; const double B = U.Schlag >= 0 ? U.Schlag : Uhr * 2.1, Puls = pow(1 - (B - floor(B)), 2.2); const int32 Tk = (int32)floor(B);
	for (int32 i = 0; i < 14; i++) { FKzModell& M = Autos[i]; M.Stoffe[5]->SetScalarParameterValue(TEXT("Deckung"), .34f * (.62 + .5 * Puls)); if (i % 3 == 1 && Takt[i] != Tk >> 2) { Takt[i] = Tk >> 2; static const TCHAR* F[5] = { PK, TK, LI, TEXT("35ff58"), TEXT("ff6a10") }; const FLinearColor Q = Fa(F[(i + Takt[i]) % 5]); M.Stoffe[5]->SetVectorParameterValue(TEXT("Farbe"), Q); M.Stoffe[6]->SetVectorParameterValue(TEXT("Farbe"), Q); } }
	{ TArray<FTransform> T; for (int32 i = 0; i < 16; i++) { const double H = .25 + 2.5 * (.35 + .65 * FMath::Abs(sin(i * 1.7 + Tk * 2.3))) * (.35 + .65 * Puls); const FVector2D P = W(31.6, -3.6 + i * .48); T.Add(FTransform(FQuat::Identity, Ort(P.X, Y + .5 + H / 2, P.Y), Su != 0 ? FVector(.16, .36, H) : FVector(.36, .16, H))); } Balken->BatchUpdateInstancesTransforms(0, T, true, true, true); }
	for (int32 i = 0; i < 6; i++) { const double w = Uhr * (.5 + i * .07) + i * 1.9; const FVector2D P = W(27.1, -6.2 + i * 2.48); Kegel[i]->SetWorldTransform(NachUnreal(bLauf ? .98 : .75 + .42 * sin(w * .8 + i), Oyaw + (bLauf ? 0 : sin(w) * .5), 0, P.X, Y + 7.1, P.Y)); MKegel[i]->SetScalarParameterValue(TEXT("Deckung"), .16 + .2 * Puls); }
	if (Leben) for (int32 k = 0; k < 15; k++) if (const int32 T = GAESTE[k].Tut) { FKzPerson& P = Leben->Leute.Einzel[6 + k]; if (T == 1 && P.Wink <= 0 && FMath::FRand() < Dt * (bLauf ? 1.6 : .35)) P.Wink = .8 + FMath::FRand() * 1.2; P.Gr = 1 + .025 * Puls; }
	if (!bLauf) return; auto Aus = [this] { bLauf = false; for (UStaticMeshComponent* K : Wellen) K->SetVisibility(false); }; if (!U.bFrei) { Aus(); return; } LaufT += Dt; if (Laenge(C.X - Platz.X, C.Z - Platz.Z) > R + 5) { Aus(); U.Sagen(TEXT("Zu weit weg"), TEXT("Bleib beim Zeigen im Kreis"), 2.2); return; }
	if (C.Bo > .5) Show += Dt * 2.6; if (U.bHupe) Show += Dt * .8; Show = FMath::Min(16., Show); for (int32 i = 0; i < 3; i++) { const double q = Uhr * .7 + i / 3., f = q - floor(q), G = 4.6 + f * 6; Wellen[i]->SetVisibility(true); Wellen[i]->SetWorldTransform(FTransform(FQuat::Identity, Ort(Platz.X, Y + .09, Platz.Z), FVector(G, G, 1))); MWellen[i]->SetScalarParameterValue(TEXT("Deckung"), (1 - f) * .8); }
	U.Punkte(FString::Printf(TEXT("Show %d %%"), FMath::FloorToInt32(Show / 16 * 100 + .5)), FString::Printf(TEXT("noch %d s"), FMath::Max(0, (int32)ceil(12 - LaufT))), .4); if (LaufT >= 12) { Aus(); Schluss(U); }
}
#undef PK
#undef TK
#undef LI
