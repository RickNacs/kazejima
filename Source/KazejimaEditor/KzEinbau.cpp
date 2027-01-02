#include "KzBefehle.h"
#include "KzLebenDaten.h"
#include "KzAutoDaten.h"
#include "MaterialDomain.h"
#include "Materials/MaterialExpressionPixelDepth.h"
#include "Materials/MaterialExpressionSceneTexture.h"
#include "Materials/MaterialExpressionVertexNormalWS.h"
#include "KzWelt.h"
#include "KzWetter.h"
#include "Engine/TextureRenderTarget2D.h"
#include "Materials/MaterialExpressionCollectionParameter.h"
#include "Materials/MaterialParameterCollection.h"
#include "AssetRegistry/AssetRegistryModule.h"
#include "Dom/JsonObject.h"
#include "Engine/StaticMesh.h"
#include "Engine/Texture2D.h"
#include "Engine/TextureCube.h"
#include "MaterialShared.h"
#include "Materials/Material.h"
#include "Materials/MaterialExpressionCameraPositionWS.h"
#include "Materials/MaterialExpressionCameraVectorWS.h"
#include "Materials/MaterialExpressionReflectionVectorWS.h"
#include "Materials/MaterialExpressionConstant.h"
#include "Materials/MaterialExpressionCustom.h"
#include "Materials/MaterialExpressionMultiply.h"
#include "Materials/MaterialExpressionPerInstanceCustomData.h"
#include "Materials/MaterialExpressionScalarParameter.h"
#include "Materials/MaterialExpressionTextureCoordinate.h"
#include "Materials/MaterialExpressionTextureObject.h"
#include "Materials/MaterialExpressionTextureSampleParameter2D.h"
#include "Materials/MaterialExpressionTime.h"
#include "Materials/MaterialExpressionVectorParameter.h"
#include "Materials/MaterialExpressionVertexColor.h"
#include "Materials/MaterialExpressionWorldPosition.h"
#include "Materials/MaterialInstanceConstant.h"
#include "Misc/FileHelper.h"
#include "Misc/PackageName.h"
#include "Misc/Paths.h"
#include "PhysicsEngine/BodySetup.h"
#include "Serialization/JsonSerializer.h"
#include "StaticMeshAttributes.h"
#include "UObject/Package.h"
#include "UObject/SavePackage.h"
DEFINE_LOG_CATEGORY_STATIC(LogKzE, Log, All);

static bool bMi = false; // -KzMiami: Costa Brisa statt der Insel
static FString Quelle() { return FPaths::ProjectDir() / (bMi ? TEXT("Export/miami") : TEXT("Export")); }
template<class T> static T* AusInsel(const TCHAR* N) { return LoadObject<T>(nullptr, *FKzKarte::Pfad(false, N)); }
static TArray<uint8> Roh; template<class T> static const T* Stueck(int64 O) { return reinterpret_cast<const T*>(Roh.GetData() + O); }
template<class T> static T* Neu(const FString& Name) { UPackage* P = CreatePackage(*((bMi ? TEXT("/Game/Miami/") : TEXT("/Game/Insel/")) + Name)); P->FullyLoad(); T* O = NewObject<T>(P, *Name, RF_Public | RF_Standalone); FAssetRegistryModule::AssetCreated(O); return O; }
static bool Sichern(UObject* O) { UPackage* P = O->GetPackage(); P->MarkPackageDirty(); FSavePackageArgs A; A.TopLevelFlags = RF_Public | RF_Standalone; A.SaveFlags = SAVE_NoError; return UPackage::SavePackage(P, O, *FPackageName::LongPackageNameToFilename(P->GetName(), FPackageName::GetAssetPackageExtension()), A); }
template<class T> static T* Knoten(UMaterial* M) { T* E = NewObject<T>(M); M->GetExpressionCollection().AddExpression(E); return E; }
static UMaterialExpressionCustom* Code(UMaterial* M, const FString& C, ECustomMaterialOutputType Aus, const TArray<TPair<FName, UMaterialExpression*>>& Ein) { auto* E = Knoten<UMaterialExpressionCustom>(M); E->Code = C; E->OutputType = Aus; E->Inputs.Reset(); for (const auto& P : Ein) { FCustomInput& I = E->Inputs.AddDefaulted_GetRef(); I.InputName = P.Key; I.Input.Connect(0, P.Value); } return E; }
static UMaterialExpressionVectorParameter* Farbe(UMaterial* M, const TCHAR* N, const FLinearColor& F) { auto* E = Knoten<UMaterialExpressionVectorParameter>(M); E->ParameterName = N; E->DefaultValue = F; return E; }
static UMaterialExpressionScalarParameter* Zahl(UMaterial* M, const TCHAR* N, float F) { auto* E = Knoten<UMaterialExpressionScalarParameter>(M); E->ParameterName = N; E->DefaultValue = F; return E; }
static void Fertig(UMaterial* M) { M->PreEditChange(nullptr); M->PostEditChange(); Sichern(M); }
static FString Hex(const TCHAR* H) { const FLinearColor C(FColor::FromHex(H)); return FString::Printf(TEXT("float3(%f,%f,%f)"), C.R, C.G, C.B); }
static UTexture2D* Weiss() { return LoadObject<UTexture2D>(nullptr, TEXT("/Engine/EngineResources/WhiteSquareTexture.WhiteSquareTexture")); }


/* Wetterwerte, die alle Stoffe gemeinsam lesen. Wird nur einmal angelegt, sonst passen alte Stoffe nicht mehr dazu */
static UMaterialParameterCollection* Sammlung()
{
	static UMaterialParameterCollection* S = nullptr; if (S) return S; S = LoadObject<UMaterialParameterCollection>(nullptr, *FKzKarte::Pfad(false, TEXT("MPC_Wetter")), nullptr, LOAD_NoWarn | LOAD_Quiet); if (!S) { const bool b = bMi; bMi = false; S = Neu<UMaterialParameterCollection>(TEXT("MPC_Wetter")); bMi = b; } bool bNeu = false;
	auto Dazu = [&](const TCHAR* N, const FLinearColor& F) { for (const auto& P : S->VectorParameters) if (P.ParameterName == N) return; FCollectionVectorParameter P; P.ParameterName = N; P.DefaultValue = F; S->VectorParameters.Add(P); bNeu = true; }; auto H = [](const TCHAR* C, float A = 1) { FLinearColor F(FColor::FromHex(C)); F.A = A; return F; };
	Dazu(TEXT("Wetter"), FLinearColor(0, 0, 0, 0)); for (const TCHAR* N : { TEXT("PV0"), TEXT("PV1"), TEXT("PV2"), TEXT("PV3") }) Dazu(N, FLinearColor(0, 0, 0, 0)); Dazu(TEXT("Zen"), H(TEXT("2478d4"))); Dazu(TEXT("Hor"), H(TEXT("bfe1f2"))); Dazu(TEXT("Glow"), H(TEXT("fff3d0"))); Dazu(TEXT("Scheibe"), H(TEXT("fffbe8"))); Dazu(TEXT("Deep"), H(TEXT("0c5f8a"))); Dazu(TEXT("Shal"), H(TEXT("43c4c0"))); Dazu(TEXT("MSonne"), H(TEXT("fff0d6"))); Dazu(TEXT("Wolke"), FLinearColor::White); Dazu(TEXT("WolkeL"), H(TEXT("aebfd2")) * .62f);
	// Tageszeit: Richtung der Sonne (w = Nacht), Sonnenscheibe, Stärke der Lichter in Fenstern, Schildern und Lampen
	{ const FVector Sr = FVector(.46, .7, .4).GetSafeNormal(); Dazu(TEXT("Sonne"), FLinearColor(Sr.X, Sr.Y, Sr.Z, 0)); } Dazu(TEXT("Disc"), FLinearColor(.9991f, .9995f, 0, 0)); Dazu(TEXT("Licht1"), FLinearColor(0, 0, .12f, .55f)); Dazu(TEXT("Licht2"), FLinearColor(.82f, .84f, .12f, .34f)); Dazu(TEXT("Lampe"), FLinearColor(.16f, 0, 0, 1)); Dazu(TEXT("Berg"), H(TEXT("6f93bd"))); Dazu(TEXT("Schnee"), FLinearColor::White);
	Dazu(TEXT("SpH"), FLinearColor(.49f, .72f, .96f)); Dazu(TEXT("SpZ"), FLinearColor(.03f, .17f, .7f)); Dazu(TEXT("SpB"), FLinearColor(.17f, .17f, .15f)); Dazu(TEXT("RegenF"), H(TEXT("e3ecf4"))); Dazu(TEXT("RauchF"), FLinearColor::White);
	if (bNeu) { S->PreEditChange(nullptr); S->PostEditChange(); Sichern(S); } return S;
}
static UMaterialExpression* Mess(UMaterial* M, const TCHAR* N) { auto* E = Knoten<UMaterialExpressionCollectionParameter>(M); E->Collection = Sammlung(); E->ParameterName = N; E->ParameterId = Sammlung()->GetParameterId(N); return E; }
/* kleines Bild vom letzten Bildschirm, spiegelt sich auf nasser Straße */
static UTextureRenderTarget2D* SpiegelZiel()
{
	static UTextureRenderTarget2D* T = nullptr; if (T) return T; T = LoadObject<UTextureRenderTarget2D>(nullptr, *FKzKarte::Pfad(false, TEXT("T_Spiegel")), nullptr, LOAD_NoWarn | LOAD_Quiet); if (T) return T; const bool b = bMi; bMi = false; T = Neu<UTextureRenderTarget2D>(TEXT("T_Spiegel")); bMi = b;
	T->RenderTargetFormat = RTF_RGBA8; T->bForceLinearGamma = true; T->SRGB = false; T->bAutoGenerateMips = true; T->bSupportsUAV = true; T->AddressX = T->AddressY = TA_Clamp; T->ClearColor = FLinearColor::Black; T->InitAutoFormat(512, 256); T->UpdateResourceImmediate(true); Sichern(T); return T;
}
/* Nässe wie im alten Spiel: Pfützen, feuchter Glanz, Tropfenringe und das Spiegelbild der Umgebung. Rechnet in Metern mit y nach oben */
static const TCHAR* NASS = TEXT(R"(
struct F{
 float nh(float2 p){p=frac(p*float2(.1031,.1030));p+=dot(p,p.yx+33.33);return frac((p.x+p.y)*p.x*7.13);}
 float nv(float2 p){float2 i=floor(p),f=frac(p);f=f*f*(3.-2.*f);return lerp(lerp(nh(i),nh(i+float2(1,0)),f.x),lerp(nh(i+float2(0,1)),nh(i+float2(1,1)),f.x),f.y);}
 float2 ring(float2 p,float o,float zt){float2 c=floor(p);float h=nh(c+o),t=zt*(1.1+.5*h)+h*9.,k=floor(t);t=frac(t);float2 m=float2(nh(c+k*1.7+o),nh(c.yx+k*2.3+o))*.5+.25,d=frac(p)-m;float l=length(d),e=l-t*.42;return d/max(l,.01)*sin(e*46.)*(1.-smoothstep(0.,.09,abs(e)))*(1.-t);}
 float weg(float a,float b,float x){return 1.-smoothstep(a,b,x);}
};F f;
float n=We.y;Gl=float3(0,0,0);float3 gn=normalize(N.xzy);if(n<=.01||gn.y<=.5)return C;
float3 o=P.xzy*.01,v=K.xzy*.01-o;float dist=length(v);v/=dist;float2 q=o.xz;float pf,rand=0.;
if(Wi<.5){float feld=f.nv(q*.17)*.62+f.nv(q*.53+7.)*.28+f.nv(q*1.9)*.1;pf=smoothstep(.8-.21*n,.85-.21*n,feld)*smoothstep(.93,.985,gn.y)*n;}
else{float tief=f.nv(q*.23+40.)*.6+f.nv(q*.71+3.)*.4,h=f.weg(50.,64.,o.y)*n;pf=smoothstep(.66,.76,tief)*smoothstep(.965,.995,gn.y)*h;rand=smoothstep(.5,.72,tief)*smoothstep(.95,.99,gn.y)*h;}
float2 rau=(float2(f.nv(q*7.),f.nv(q*7.+31.))-.5)*lerp(.05,.006,pf)*f.weg(8.,55.,dist);
if(We.x>.02&&dist<42.)rau+=(f.ring(q*1.7,0.,T)+f.ring(q*2.9+5.,3.,T))*We.x*lerp(.035,.13,pf)*f.weg(14.,42.,dist);
float3 nn=normalize(gn+float3(rau.x,0,rau.y)),R=reflect(-v,nn);R.y=abs(R.y)+.01;float fr=.03+.97*pow(1.-saturate(dot(nn,v)),4.);
float3 s=lerp(Hor.rgb,Zen.rgb,pow(smoothstep(-.02,.6,R.y),.7));
if(We.z>.5&&dist<170.)
{
 float t=20.+dist*1.35,lod=max(0.,lerp(2.8,1.2,pf)-smoothstep(30.,120.,dist)),w=0.;float3 a=float3(0,0,0);
 [loop]for(int i=0;i<9;i++)
 {
  float g=1.-abs(i-1.)*lerp(.12,.34,pf);if(g<=0.)continue;float3 r=float3(R.x,R.y*(.8+.34*i)+.01,R.z),z=(o+r*t)*100.;float4 c=z.x*A0+z.z*A1+z.y*A2+A3;
  if(c.w<10.)continue;float3 e;{float2 u=c.xy/c.w*float2(.5,-.5)+.5,d=min(u,1.-u);float k=smoothstep(0.,.08,d.x)*smoothstep(0.,.08,d.y);float3 b=pow(max(Texture2DSampleLevel(SB,SBSampler,clamp(u,.004,.996),lod).rgb,0.),2.2);b=min(b*(1.+3.6*smoothstep(.1,.6,max(b.r,max(b.g,b.b)))),1.7);e=lerp(s,b,k);}a+=e*g;w+=g;
 }
 if(w>0.)s=lerp(s,a/w,f.weg(110.,170.,dist));
}
float3 c=C;float st;if(Wi<.5){st=n*lerp(.62,1.,pf)*(fr+.03);c*=1.-n*lerp(.4,.55,pf);}
else{st=n*lerp(.16,.85,pf)*(fr+.02);float hl=dot(c,float3(.3,.5,.2));c=lerp(c,hl*float3(1.15,.8,.5),rand*.72);c*=1.-n*lerp(.3,.5,pf);}
st=clamp(st,0.,.8);Gl=s*st;return c*(1.-st);)");
static const TCHAR* TON = TEXT("q=clamp(q,0.,.96);q=((.59*q-.03)+sqrt(max((.03-.59*q)*(.03-.59*q)+4.*(2.51-2.43*q)*.14*q,0.)))/(2.*(2.51-2.43*q))/.6;"); // hebt die Tonkurve auf: die Farbe kommt genau so auf den Bildschirm
struct FMat { bool bVc, bTex, bTr, bAt, bZwei, bAdd, bInst, bWind, bHell; int32 Nass = 0, Nacht = 0; FString Name() const { return FString::Printf(TEXT("M_%d%d%d%d%d%d%d%d%d"), bVc, bTex, bTr, bAt, bZwei, bAdd, bInst, bWind, bHell) + (Nass ? FString::Printf(TEXT("_N%d"), Nass) : FString()) + (Nacht ? FString::Printf(TEXT("_L%d"), Nacht) : FString()); } }; // Nacht: 1 = Fenster, 2 = Schilder, 3 = Neonschilder, 4 = Scheinwerfer, 5 = Lampions, 6 = Tafeln vom Treffen, 7 = Leinwände, 8 = Phönix, 9 = Leinwand mit vier Bildern; Nass: 1 = Straße, 2 = Wiese, 3 = Wolken, 4 = Fuji

static UMaterial* Grundstoff(const FMat& Q)
{
	UMaterial* M = Neu<UMaterial>(Q.Name()); auto* D = M->GetEditorOnlyData(); M->TwoSided = Q.bZwei; M->BlendMode = Q.bAdd ? BLEND_Additive : Q.bTr ? BLEND_Translucent : Q.bAt ? BLEND_Masked : BLEND_Opaque; M->OpacityMaskClipValue = .5; M->SetShadingModel(Q.bHell ? MSM_Unlit : MSM_DefaultLit); if (Q.bTr && !Q.bHell) M->TranslucencyLightingMode = TLM_SurfacePerPixelLighting; { bool bNeu = false; M->SetMaterialUsage(bNeu, MATUSAGE_InstancedStaticMeshes); }
	UMaterialExpression* F = Farbe(M, TEXT("Farbe"), FLinearColor::White); auto Mal = [M](UMaterialExpression* A, UMaterialExpression* B) { auto* E = Knoten<UMaterialExpressionMultiply>(M); E->A.Connect(0, A); E->B.Connect(0, B); return E; };
	if (Q.bVc) F = Mal(F, Code(M, TEXT("return pow(max(V,0.),2.2);"), CMOT_Float3, { { TEXT("V"), Knoten<UMaterialExpressionVertexColor>(M) } }));
	UMaterialExpressionTextureSampleParameter2D* T = nullptr; if (Q.bTex) { T = Knoten<UMaterialExpressionTextureSampleParameter2D>(M); T->ParameterName = TEXT("Bild"); T->Texture = Weiss(); T->SamplerType = SAMPLERTYPE_Color; F = Mal(F, T); if (Q.Nacht == 9) T->Coordinates.Connect(0, Code(M, TEXT("float z=T/4.6,i=floor(z),q=(z-i)*4.6,k=smoothstep(0.,.5,q);float x=U.x+k;if(x<1.)i-=1.;else x-=1.;i=fmod(i+4000.,4.);return float2((fmod(i,2.)+clamp(x,.002,.998))*.5,(floor(i*.5)+clamp(U.y,.003,.997))*.5);"), CMOT_Float2, { { TEXT("U"), Knoten<UMaterialExpressionTextureCoordinate>(M) }, { TEXT("T"), Knoten<UMaterialExpressionTime>(M) } })); }
	if (Q.bInst) { TArray<TPair<FName, UMaterialExpression*>> L; for (int32 i = 0; i < 3; i++) { auto* E = Knoten<UMaterialExpressionPerInstanceCustomData>(M); E->DataIndex = i; E->ConstDefaultValue = 1; L.Add({ *FString::Printf(TEXT("C%d"), i), E }); } F = Mal(F, Code(M, TEXT("return float3(C0,C1,C2);"), CMOT_Float3, L)); }
	if (Q.Nass == 3) { D->BaseColor.Connect(0, Code(M, TEXT("return W.rgb;"), CMOT_Float3, { { TEXT("W"), Mess(M, TEXT("Wolke")) } })); D->EmissiveColor.Connect(0, Code(M, TEXT("return W.rgb;"), CMOT_Float3, { { TEXT("W"), Mess(M, TEXT("WolkeL")) } })); D->Roughness.Connect(0, Zahl(M, TEXT("Rau"), 1)); D->Specular.Connect(0, Zahl(M, TEXT("Glanz"), 0)); }
	else if (Q.Nass == 4) // Fuji: unten verschwindet er im Dunst, oben liegt Schnee
	{
		M->SetShadingModel(MSM_Unlit); D->EmissiveColor.Connect(0, Code(M, FString(TEXT("float3 w=P.xzy*.01,l=w-float3(2715.,0.,-1330.),d=normalize(w-K.xzy*.01),sd=So.xyz;float y=(l.y+2.)/345.,wk=We.x;float3 sky=lerp(Ho.rgb,Ze.rgb,pow(smoothstep(-.02,.6,max(d.y,0.)),.7));float s=max(dot(d,sd),0.);sky+=Gw.rgb*(pow(s,5.)*.16+pow(s,60.)*.3)*(1.-wk);float a=atan2(l.z,l.x),z=sin(a*13.)*.5+sin(a*29.+1.)*.32+sin(a*53.+2.)*.18,k=smoothstep(-.012,.012,y-.5-.085*z);float li=dot(normalize(N.xzy),sd)*.5+.5;float3 q=lerp(Be.rgb,Sn.rgb,k)*lerp(.62,1.1,li);q=lerp(sky,q,smoothstep(.015,.4,y)*lerp(.88,.97,k)*(1.-wk*.94));")) + TON + TEXT("return q;"), CMOT_Float3,
			{ { TEXT("P"), Knoten<UMaterialExpressionWorldPosition>(M) }, { TEXT("K"), Knoten<UMaterialExpressionCameraPositionWS>(M) }, { TEXT("N"), Knoten<UMaterialExpressionVertexNormalWS>(M) }, { TEXT("So"), Mess(M, TEXT("Sonne")) }, { TEXT("Be"), Mess(M, TEXT("Berg")) }, { TEXT("Sn"), Mess(M, TEXT("Schnee")) }, { TEXT("Ho"), Mess(M, TEXT("Hor")) }, { TEXT("Ze"), Mess(M, TEXT("Zen")) }, { TEXT("Gw"), Mess(M, TEXT("Glow")) }, { TEXT("We"), Mess(M, TEXT("Wetter")) } }));
	}
	else if (Q.Nass)
	{
		auto* To = Knoten<UMaterialExpressionTextureObject>(M); To->Texture = SpiegelZiel(); To->SamplerType = SAMPLERTYPE_LinearColor; auto* Art = Knoten<UMaterialExpressionConstant>(M); Art->R = Q.Nass == 2 ? 1 : 0;
		auto* E = Code(M, NASS, CMOT_Float3, { { TEXT("C"), F }, { TEXT("Wi"), Art }, { TEXT("P"), Knoten<UMaterialExpressionWorldPosition>(M) }, { TEXT("N"), Knoten<UMaterialExpressionVertexNormalWS>(M) }, { TEXT("K"), Knoten<UMaterialExpressionCameraPositionWS>(M) }, { TEXT("T"), Knoten<UMaterialExpressionTime>(M) }, { TEXT("We"), Mess(M, TEXT("Wetter")) }, { TEXT("Zen"), Mess(M, TEXT("Zen")) }, { TEXT("Hor"), Mess(M, TEXT("Hor")) }, { TEXT("A0"), Mess(M, TEXT("PV0")) }, { TEXT("A1"), Mess(M, TEXT("PV1")) }, { TEXT("A2"), Mess(M, TEXT("PV2")) }, { TEXT("A3"), Mess(M, TEXT("PV3")) }, { TEXT("SB"), To } });
		FCustomOutput& O = E->AdditionalOutputs.AddDefaulted_GetRef(); O.OutputName = TEXT("Gl"); O.OutputType = CMOT_Float3; E->RebuildOutputs(); D->BaseColor.Connect(0, E); D->EmissiveColor.Connect(1, E); D->Roughness.Connect(0, Zahl(M, TEXT("Rau"), 1)); D->Metallic.Connect(0, Zahl(M, TEXT("Metall"), 0)); D->Specular.Connect(0, Zahl(M, TEXT("Glanz"), 0));
	}
	else if (Q.bHell) D->EmissiveColor.Connect(0, Q.Nacht == 6 ? Code(M, FString(TEXT("float3 q=F*L.x;")) + TON + TEXT("return q;"), CMOT_Float3, { { TEXT("F"), F }, { TEXT("L"), Mess(M, TEXT("Licht2")) } }) : Q.Nacht == 7 || Q.Nacht == 9 ? Code(M, TEXT("return F*L.y;"), CMOT_Float3, { { TEXT("F"), F }, { TEXT("L"), Mess(M, TEXT("Licht2")) } }) : F); else { D->BaseColor.Connect(0, F); D->Roughness.Connect(0, Zahl(M, TEXT("Rau"), 1)); D->Metallic.Connect(0, Zahl(M, TEXT("Metall"), 0)); D->Specular.Connect(0, Zahl(M, TEXT("Glanz"), 0)); UMaterialExpression* L = Farbe(M, TEXT("Leucht"), FLinearColor::Black);
		if (Q.Nacht == 1) { auto* Lb = Knoten<UMaterialExpressionTextureSampleParameter2D>(M); Lb->ParameterName = TEXT("LeuchtBild"); Lb->Texture = Weiss(); Lb->SamplerType = SAMPLERTYPE_Color; L = Mal(L, Lb); } else if (T) L = Mal(L, T);
		if (Q.Nacht == 5) L = Code(M, TEXT("return F*U.x*L.x;"), CMOT_Float3, { { TEXT("F"), F }, { TEXT("U"), Knoten<UMaterialExpressionTextureCoordinate>(M) }, { TEXT("L"), Mess(M, TEXT("Lampe")) } }); else if (Q.Nacht) L = Code(M, FString::Printf(TEXT("return F*L.%s;"), Q.Nacht == 1 ? TEXT("x") : Q.Nacht == 2 ? TEXT("y") : Q.Nacht == 8 ? TEXT("z") : Q.Nacht == 3 ? TEXT("z") : TEXT("a")), CMOT_Float3, { { TEXT("F"), L }, { TEXT("L"), Mess(M, Q.Nacht == 8 ? TEXT("Licht2") : TEXT("Licht1")) } });
		D->EmissiveColor.Connect(0, L); }
	if (Q.bAt && T) D->OpacityMask.Connect(4, T); if (Q.bTr || Q.bAdd) { UMaterialExpression* O = Zahl(M, TEXT("Deckung"), 1); if (T) { auto* E = Knoten<UMaterialExpressionMultiply>(M); E->A.Connect(0, O); E->B.Connect(4, T); O = E; } D->Opacity.Connect(0, O); }
	if (Q.bWind) D->WorldPositionOffset.Connect(0, Code(M, TEXT("float h=P.z*.01-O.z*.01;float ph=O.x*.0013+O.y*.0017;float s=smoothstep(1.2,7.,h)*(sin(T*1.3+ph)+.5*sin(T*2.9+ph*1.7))*10.;return float3(s,s*.6,0);"), CMOT_Float3, { { TEXT("P"), [M] { auto* E = Knoten<UMaterialExpressionWorldPosition>(M); E->WorldPositionShaderOffset = WPT_ExcludeAllShaderOffsets; return E; }() }, { TEXT("O"), Code(M, TEXT("return LWCToFloat(TransformLocalPositionToWorld(Parameters,float3(0,0,0)));"), CMOT_Float3, {}) }, { TEXT("T"), Knoten<UMaterialExpressionTime>(M) } }));
	Fertig(M); return M;
}

/* Ecke im eigenen Raum des Netzes (cm) aus der Weltlage zurückrechnen; X, Y, Z = Achsen des Netzes in der Welt */
static UMaterialExpression* Achse(UMaterial* M, const TCHAR* A) { return Code(M, FString::Printf(TEXT("return TransformLocalVectorToWorld(Parameters,float3(%s)).xyz;"), A), CMOT_Float3, {}); }
static UMaterialExpression* Ursprung(UMaterial* M) { return Code(M, TEXT("return LWCToFloat(TransformLocalPositionToWorld(Parameters,float3(0,0,0)));"), CMOT_Float3, {}); }
static UMaterialExpression* Ecke(UMaterial* M) { auto* E = Knoten<UMaterialExpressionWorldPosition>(M); E->WorldPositionShaderOffset = WPT_ExcludeAllShaderOffsets; return E; }
static UMaterialExpression* Wert(UMaterial* M, int32 I) { auto* E = Knoten<UMaterialExpressionPerInstanceCustomData>(M); E->DataIndex = I; E->ConstDefaultValue = 1; return E; }
static void Matt(UMaterial* M) { bool b = false; M->SetMaterialUsage(b, MATUSAGE_InstancedStaticMeshes); M->SetShadingModel(MSM_DefaultLit); auto* D = M->GetEditorOnlyData(); D->Roughness.Connect(0, Zahl(M, TEXT("Rau"), 1)); D->Specular.Connect(0, Zahl(M, TEXT("Glanz"), 0)); }

static UMaterial* GrasStoff()
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_Gras")); M->TwoSided = true; Matt(M); auto* D = M->GetEditorOnlyData(); D->BaseColor.Connect(0, Code(M, TEXT("return pow(max(V,0.),2.2)*float3(A,B,C)*(1.-.3*We.y);"), CMOT_Float3, { { TEXT("We"), Mess(M, TEXT("Wetter")) }, { TEXT("V"), Knoten<UMaterialExpressionVertexColor>(M) }, { TEXT("A"), Wert(M, 0) }, { TEXT("B"), Wert(M, 1) }, { TEXT("C"), Wert(M, 2) } }));
	D->WorldPositionOffset.Connect(0, Code(M, TEXT("float3 d=P-O;float h=d.z/length(Z);float w=length(K-O)*.01;float g=smoothstep(3.,6.,w)*(1.-smoothstep(84.,100.,w));float ph=O.x*.006+O.y*.004;return d*(g-1.)+X*(h*(sin(T*2.1+ph)*.18+.08));"), CMOT_Float3, { { TEXT("P"), Ecke(M) }, { TEXT("O"), Ursprung(M) }, { TEXT("X"), Achse(M, TEXT("1,0,0")) }, { TEXT("Z"), Achse(M, TEXT("0,0,1")) }, { TEXT("K"), Knoten<UMaterialExpressionCameraPositionWS>(M) }, { TEXT("T"), Knoten<UMaterialExpressionTime>(M) } }));
	Fertig(M); return M;
}
/* Fußgänger: uv.x = Körperteil (0 Rumpf, 1/2 Beine, 3/4 Arme), uv.y = Farbe (0 fest, 1 Haut, 2 oben, 3 unten, 4 Haare) */
static UMaterial* LeuteStoff()
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_Leute")); Matt(M); M->bTangentSpaceNormal = false; auto* D = M->GetEditorOnlyData(); auto* Uv = Knoten<UMaterialExpressionTextureCoordinate>(M); TArray<TPair<FName, UMaterialExpression*>> L = { { TEXT("V"), Knoten<UMaterialExpressionVertexColor>(M) }, { TEXT("U"), Uv } }; for (int32 i = 0; i < 12; i++) L.Add({ *FString::Printf(TEXT("C%d"), i), Wert(M, 4 + i) });
	D->BaseColor.Connect(0, Code(M, TEXT("float q=U.y;return q<.5?pow(max(V,0.),2.2):q<1.5?float3(C0,C1,C2):q<2.5?float3(C3,C4,C5):q<3.5?float3(C6,C7,C8):float3(C9,C10,C11);"), CMOT_Float3, L));
	const FString Winkel = TEXT("float t=U.x,w=sin(G0),s=(t<1.5||t>3.5)?1.:-1.;float a=t<.5?0.:t<2.5?-w*s*G1:-w*s*G1*.85-(t>3.5?G2:G3);");
	D->WorldPositionOffset.Connect(0, Code(M, Winkel + TEXT("float3 d=P-O;float3 p=float3(dot(d,X)/dot(X,X),dot(d,Y)/dot(Y,Y),dot(d,Z)/dot(Z,Z))*.01;float3 v=p;if(t>.5){if(t<2.5&&p.z<.47){float k=max(0.,sin(G0+(s>0.?0.:3.1416)+1.9))*G1*1.5,c=cos(k),n=sin(k),y=p.z-.47;v=float3(p.x,n*y+c*p.y,c*y-n*p.y+.47);}float r=t<2.5?.88:1.37,c=cos(a),n=sin(a),y=v.z-r;v=float3(v.x,n*y+c*v.y,c*y-n*v.y+r);}v=(v-p)*100.;return X*v.x+Y*v.y+Z*v.z;"), CMOT_Float3, { { TEXT("P"), Ecke(M) }, { TEXT("O"), Ursprung(M) }, { TEXT("X"), Achse(M, TEXT("1,0,0")) }, { TEXT("Y"), Achse(M, TEXT("0,1,0")) }, { TEXT("Z"), Achse(M, TEXT("0,0,1")) }, { TEXT("U"), Uv }, { TEXT("G0"), Wert(M, 0) }, { TEXT("G1"), Wert(M, 1) }, { TEXT("G2"), Wert(M, 2) }, { TEXT("G3"), Wert(M, 3) } }));
	D->Normal.Connect(0, Code(M, Winkel + TEXT("float3 y=normalize(Y),z=normalize(Z);float ny=dot(N,y),nz=dot(N,z),c=cos(a),n=sin(a);return normalize(N+y*(n*nz+c*ny-ny)+z*(c*nz-n*ny-nz));"), CMOT_Float3, { { TEXT("N"), Knoten<UMaterialExpressionVertexNormalWS>(M) }, { TEXT("Y"), Achse(M, TEXT("0,1,0")) }, { TEXT("Z"), Achse(M, TEXT("0,0,1")) }, { TEXT("U"), Uv }, { TEXT("G0"), Wert(M, 0) }, { TEXT("G1"), Wert(M, 1) }, { TEXT("G2"), Wert(M, 2) }, { TEXT("G3"), Wert(M, 3) } }));
	Fertig(M); return M;
}
/* kleine Karte: runder Ausschnitt mit Rand und rotem Pfeil. Ort = Mitte im Bild (0 bis 1), Cosinus, Sinus; Mass = Bildanteil je Kartenpunkt, Kartenpunkte je Pixel */
static UMaterial* KartenStoff(UTexture2D* T)
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_Karte")); M->MaterialDomain = MD_UI; M->BlendMode = BLEND_Translucent; M->SetShadingModel(MSM_Unlit); auto* To = Knoten<UMaterialExpressionTextureObject>(M); To->Texture = T; To->SamplerType = SAMPLERTYPE_Color; auto* Uv = Knoten<UMaterialExpressionTextureCoordinate>(M); auto* Ort = Farbe(M, TEXT("Ort"), FLinearColor(.8, .5, 1, 0)), * Mass = Farbe(M, TEXT("Mass"), FLinearColor(.001, .002, 1, 0));
	const FString C = FString::Printf(TEXT(R"(
struct F{float st(float2 p,float2 a,float2 b){float2 e=b-a,w=p-a;return length(w-e*saturate(dot(w,e)/dot(e,e)));}
 float2 ein(float2 p,float2 a,float2 b,float2 r){float2 e=b-a,w=p-a;bool3 c=bool3(p.y>=a.y,p.y<b.y,e.x*w.y>e.y*w.x);return (all(c)||!any(c))?-r:r;}};F q;
float2 p=(U-.5)*204.;float l=length(p),k=Ma.z*1.2;float2 d=p-float2(0,19);float2 w=float2(O.z*d.x+Os*d.y,-Os*d.x+O.z*d.y);float2 u=O.xy+w*Ma.xy;
float3 c=all(u>0.)&&all(u<1.)?Texture2DSampleLevel(KB,KBSampler,u,0).rgb:%s;
float2 A=float2(0,-9.5),B=float2(6.84,7.6),D=float2(0,3.99),E=float2(-6.84,7.6);float m=min(min(q.st(d,A,B),q.st(d,B,D)),min(q.st(d,D,E),q.st(d,E,A)));float2 s=float2(1,1);s=q.ein(d,A,B,s);s=q.ein(d,B,D,s);s=q.ein(d,D,E,s);s=q.ein(d,E,A,s);float sd=m*s.x;
c=lerp(c,float3(1,1,1),smoothstep(2.+k,2.-k*.2,sd));c=lerp(c,%s,smoothstep(k*.5,-k*.5,sd));
c=lerp(c,%s,smoothstep(95.-k*.5,95.+k*.5,l));c=lerp(c,%s,smoothstep(98.-k*.5,98.+k*.5,l));return float4(c,smoothstep(102.,102.-k,l));)"), *Hex(TEXT("24729c")), *Hex(TEXT("e0261c")), *Hex(TEXT("151618")), *Hex(TEXT("fffdf6")));
	auto* Osin = Knoten<UMaterialExpressionMultiply>(M); Osin->A.Connect(4, Ort); Osin->ConstB = 1; auto Ein = TArray<TPair<FName, UMaterialExpression*>>{ { TEXT("U"), Uv }, { TEXT("O"), Ort }, { TEXT("Ma"), Mass }, { TEXT("KB"), To }, { TEXT("Os"), Osin } };
	auto* D = M->GetEditorOnlyData(); FString Cd = C; auto* G = Code(M, Cd.Replace(TEXT("return float4(c,smoothstep(102.,102.-k,l));"), TEXT("return c;")), CMOT_Float3, Ein); D->EmissiveColor.Connect(0, G); D->Opacity.Connect(0, Code(M, TEXT("float k=Ma.z*1.2;return smoothstep(102.,102.-k,length(U-.5)*204.);"), CMOT_Float1, { { TEXT("U"), Uv }, { TEXT("Ma"), Mass } })); Fertig(M); return M;
}

static UTexture2D* Bild(const FString& Name, int32 W, int32 H, const uint8* Rgba, bool bWdh, bool bSrgb, bool bGrau)
{
	UTexture2D* T = Neu<UTexture2D>(Name); if (bGrau) T->Source.Init(W, H, 1, 1, TSF_G8, Rgba); else { TArray<uint8> B; B.SetNumUninitialized(W * H * 4); for (int32 i = 0; i < W * H; i++) { B[i * 4] = Rgba[i * 4 + 2]; B[i * 4 + 1] = Rgba[i * 4 + 1]; B[i * 4 + 2] = Rgba[i * 4]; B[i * 4 + 3] = Rgba[i * 4 + 3]; } T->Source.Init(W, H, 1, 1, TSF_BGRA8, B.GetData()); }
	const bool bZwei = FMath::IsPowerOfTwo(W) && FMath::IsPowerOfTwo(H); T->SRGB = bSrgb; T->CompressionSettings = bGrau ? TC_Grayscale : TC_BC7; T->MipGenSettings = bZwei && !bGrau ? TMGS_FromTextureGroup : TMGS_NoMipmaps; T->LODGroup = TEXTUREGROUP_World; T->NeverStream = true; T->AddressX = T->AddressY = bWdh ? TA_Wrap : TA_Clamp; T->UpdateResource(); T->PostEditChange(); Sichern(T); return T;
}

static UStaticMesh* Netz(const FString& Name, const FJsonObject& O, UMaterialInterface* M, UMaterialInterface* Glas = nullptr, bool bAuto = false) // Glas: zweiter Stoff ab der Stelle "teil"; bAuto: einfachere Fassungen für die Ferne
{
	const int32 Nv = O.GetIntegerField(TEXT("v")), Ni = O.GetIntegerField(TEXT("i")); const float* P = Stueck<float>(O.GetNumberField(TEXT("p"))), * N = Stueck<float>(O.GetNumberField(TEXT("n"))), * C = Stueck<float>(O.GetNumberField(TEXT("c"))), * U = Stueck<float>(O.GetNumberField(TEXT("u"))); const uint32* I = Stueck<uint32>(O.GetNumberField(TEXT("ix")));
	UStaticMesh* S = Neu<UStaticMesh>(Name); S->GetStaticMaterials().Add(FStaticMaterial(M, TEXT("Stoff"), TEXT("Stoff"))); FStaticMeshSourceModel& Q = S->AddSourceModel(); Q.BuildSettings.bRecomputeNormals = false; Q.BuildSettings.bRecomputeTangents = true; Q.BuildSettings.bUseMikkTSpace = true; Q.BuildSettings.bGenerateLightmapUVs = false; Q.BuildSettings.bRemoveDegenerates = true; Q.BuildSettings.bUseFullPrecisionUVs = !bAuto; if (bAuto) Q.BuildSettings.bUseMikkTSpace = false; double Ab = 0; if (!Glas || !O.TryGetNumberField(TEXT("teil"), Ab) || Ab <= 0) Ab = Ni; else S->GetStaticMaterials().Add(FStaticMaterial(Glas, TEXT("Glas"), TEXT("Glas")));
	FMeshDescription* D = S->CreateMeshDescription(0); FStaticMeshAttributes A(*D); A.Register(); auto Vp = A.GetVertexPositions(); auto In = A.GetVertexInstanceNormals(); auto Ic = A.GetVertexInstanceColors(); auto Iu = A.GetVertexInstanceUVs(); double U2o = 0; const float* U2 = O.TryGetNumberField(TEXT("u2"), U2o) ? Stueck<float>(U2o) : nullptr; if (U2) Iu.SetNumChannels(2); D->ReserveNewVertices(Nv); D->ReserveNewVertexInstances(Ni); D->ReserveNewTriangles(Ni / 3); const FPolygonGroupID G = D->CreatePolygonGroup(); A.GetPolygonGroupMaterialSlotNames()[G] = TEXT("Stoff"); FPolygonGroupID Gg = G; if (Ab < Ni) { Gg = D->CreatePolygonGroup(); A.GetPolygonGroupMaterialSlotNames()[Gg] = TEXT("Glas"); }
	TArray<FVertexID> V; V.Reserve(Nv); for (int32 i = 0; i < Nv; i++) { V.Add(D->CreateVertex()); Vp[V[i]] = FVector3f(P[i * 3], P[i * 3 + 2], P[i * 3 + 1]) * 100; }
	for (int32 t = 0; t + 2 < Ni; t += 3) { FVertexInstanceID E[3]; if (I[t] == I[t + 1] || I[t] == I[t + 2] || I[t + 1] == I[t + 2]) continue; for (int32 k = 0; k < 3; k++) { const uint32 v = I[t + k]; E[k] = D->CreateVertexInstance(V[v]); In[E[k]] = FVector3f(N[v * 3], N[v * 3 + 2], N[v * 3 + 1]); Ic[E[k]] = FVector4f(FMath::Clamp(C[v * 3], 0.f, 1.f), FMath::Clamp(C[v * 3 + 1], 0.f, 1.f), FMath::Clamp(C[v * 3 + 2], 0.f, 1.f), 1); Iu.Set(E[k], 0, FVector2f(U[v * 2], U[v * 2 + 1])); if (U2) Iu.Set(E[k], 1, FVector2f(U2[v * 2], U2[v * 2 + 1])); } D->CreateTriangle(t >= Ab ? Gg : G, E); }
	S->CommitMeshDescription(0); if (bAuto && Ni > 900) { S->SetAutoComputeLODScreenSize(false); Q.ScreenSize.Default = 1; for (const auto& [Pr, Sc] : { TPair<float, float>(.38f, .30f), TPair<float, float>(.12f, .11f) }) { FStaticMeshSourceModel& L = S->AddSourceModel(); L.BuildSettings = S->GetSourceModel(0).BuildSettings; L.ReductionSettings.PercentTriangles = Pr; L.ReductionSettings.PercentVertices = Pr; L.ScreenSize.Default = Sc; } } S->SetLightingGuid(); S->CreateBodySetup(); S->GetBodySetup()->DefaultInstance.SetCollisionProfileName(TEXT("NoCollision")); S->GetBodySetup()->CollisionTraceFlag = CTF_UseSimpleAsComplex; if (bAuto) return S; S->Build(true); Sichern(S); return S;
}

static UMaterial* Himmel()
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_Himmel")); M->SetShadingModel(MSM_Unlit); M->TwoSided = true; M->bIsSky = true;
	const FString C = TEXT("float3 n=normalize(W-K);n=n.xzy;float3 sd=So.xyz;float N=Di.z;float3 zen=Ze.rgb,hor=Ho.rgb,glow=Gw.rgb,sunc=Sb.rgb;float y=max(n.y,0.);float3 c=lerp(hor,zen,pow(smoothstep(-.02,.6,y),.7));float s=max(dot(n,sd),0.);c+=glow*(pow(s,5.)*.16+pow(s,60.)*.3);c=lerp(c,sunc*lerp(2.,1.,smoothstep(0.,.3,N)),smoothstep(Di.x,Di.y,s)*Sa);if(We.x>.001){struct F{float wh(float2 p){return frac(sin(dot(p,float2(127.1,311.7)))*43758.5);}float wn(float2 p){float2 i=floor(p),f=frac(p);f=f*f*(3.-2.*f);return lerp(lerp(wh(i),wh(i+float2(1,0)),f.x),lerp(wh(i+float2(0,1)),wh(i+float2(1,1)),f.x),f.y);}};F w;float2 a=n.xz/(y+.2)*1.5+T*.012;float f=w.wn(a)*.5+w.wn(a*2.3+4.)*.3+w.wn(a*5.1-T*.02)*.2;c*=lerp(1.,.62+.8*f,We.x*smoothstep(.06,.36,y));}if(N>.5){float3 u=n*170.,g=floor(u);float h=frac(sin(dot(g,float3(12.9,78.2,37.7)))*43758.5);float3 fr=frac(u)-.5;c+=step(.996,h)*smoothstep(.02,.35,n.y)*smoothstep(.34,.05,length(fr))*(.4+.6*frac(h*977.))*smoothstep(.5,.95,N)*(1.-smoothstep(0.,.5,We.x));}float3 q=min(saturate(c),.96);float l=dot(q,float3(.2,.7,.1));q=clamp(l+(q-l)*1.12,0.,.96);return ((.59*q-.03)+sqrt(max((.03-.59*q)*(.03-.59*q)+4.*(2.51-2.43*q)*.14*q,0.)))/(2.*(2.51-2.43*q))/.6;"); auto* Sb = Mess(M, TEXT("Scheibe")); auto* Sa = Knoten<UMaterialExpressionMultiply>(M); Sa->A.Connect(4, Sb); Sa->ConstB = 1; if (!Sb->GetOutputs().IsValidIndex(4)) Sa->A.Connect(0, Code(M, TEXT("return S.a;"), CMOT_Float1, { { TEXT("S"), Sb } }));
	M->GetEditorOnlyData()->EmissiveColor.Connect(0, Code(M, C, CMOT_Float3, { { TEXT("W"), Knoten<UMaterialExpressionWorldPosition>(M) }, { TEXT("K"), Knoten<UMaterialExpressionCameraPositionWS>(M) }, { TEXT("T"), Knoten<UMaterialExpressionTime>(M) }, { TEXT("We"), Mess(M, TEXT("Wetter")) }, { TEXT("Ze"), Mess(M, TEXT("Zen")) }, { TEXT("Ho"), Mess(M, TEXT("Hor")) }, { TEXT("Gw"), Mess(M, TEXT("Glow")) }, { TEXT("Sb"), Sb }, { TEXT("Sa"), Sa }, { TEXT("So"), Mess(M, TEXT("Sonne")) }, { TEXT("Di"), Mess(M, TEXT("Disc")) } })); Fertig(M); return M;
}
static UMaterial* Wasser(const FJsonObject& W)
{
	const int32 N = W.GetIntegerField(TEXT("N")); const double Ha = W.GetNumberField(TEXT("HALF")); const float* H = Stueck<float>(W.GetNumberField(TEXT("H"))); TArray<uint8> B; B.SetNumUninitialized(N * N); for (int32 i = 0; i < N * N; i++) B[i] = (uint8)FMath::Clamp((H[i] + 12) / 16 * 255, 0.f, 255.f);
	UTexture2D* T = Bild(TEXT("T_Tiefe"), N, N, B.GetData(), false, false, true); UMaterial* M = Neu<UMaterial>(TEXT("M_Wasser")); M->SetShadingModel(MSM_Unlit); auto* To = Knoten<UMaterialExpressionTextureObject>(M); To->Texture = T; To->SamplerType = SAMPLERTYPE_LinearGrayscale;
	const FString C = FString::Printf(TEXT(R"(
struct F{
 float h2(float2 p){return frac(sin(dot(p,float2(127.1,311.7)))*43758.5);}
 float vn(float2 p){float2 i=floor(p),f=frac(p);f=f*f*(3.-2.*f);return lerp(lerp(h2(i),h2(i+float2(1,0)),f.x),lerp(h2(i+float2(0,1)),h2(i+float2(1,1)),f.x),f.y);}
 float2 wv(float2 p,float2 d,float f,float s,float t){return d*cos(dot(p,d)*f+t*s);}
};F q;
float3 w=P.xzy*.01,v=K.xzy*.01-w;float dist=length(v);v/=dist;
float2 uv=(w.xz+%f)/%f;float ins=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
float dep=lerp(12.,12.-Texture2DSampleLevel(HM,HMSampler,uv*%f+%f,0).r*16.,ins);
float2 p=w.xz+2.5*sin(w.zx*.11+t*.25);
float2 g=q.wv(p,float2(.8,.6),.32,1.,t)*.5+q.wv(p,float2(-.51,.86),.57,1.4,t)*.45+q.wv(p,float2(.2,-.98),1.05,2.,t)*.35+q.wv(p,float2(-.93,-.37),1.9,2.7,t)*.25;
float fd=1./(1.+dist*.006);float3 n=normalize(float3(g.x*.13*fd,1.,g.y*.13*fd));float fr=pow(1.-max(dot(n,v),0.),4.);
float3 deep=De.rgb,shal=Sl.rgb,skyc=lerp(Ho.rgb,Ze.rgb,.35),sunc=So.rgb,sd=Sr.xyz;float N=Di.z;
float3 c=lerp(shal,deep,smoothstep(.2,9.,dep));c*=.86+.28*q.vn(w.xz*.05+t*.12);c=lerp(c,skyc,.08+.62*fr);
float3 r=reflect(-v,n);c+=sunc*(pow(max(dot(r,sd),0.),220.)*1.5+pow(max(dot(r,sd),0.),24.)*.1);
float nz=q.vn(w.xz*.45+float2(t*.35,-t*.22)),sh=dep+.32*sin(t*.8+q.vn(w.xz*.07)*7.)+(nz-.5)*.7;
float foam=smoothstep(.62,.12,sh)*(.55+.45*nz)*ins;%sc=lerp(c,float3(.95,.98,1.)*(1.-N*.75),foam*.85);float3 z=min(saturate(c),.96);float l=dot(z,float3(.2,.7,.1));z=clamp(l+(z-l)*1.12,0.,.96);return ((.59*z-.03)+sqrt(max((.03-.59*z)*(.03-.59*z)+4.*(2.51-2.43*z)*.14*z,0.)))/(2.*(2.51-2.43*z))/.6;)"), Ha, 2 * Ha, (N - 1.) / N, .5 / N, bMi ? TEXT("float su=smoothstep(-1030.,-1080.,w.x)*step(-1490.,w.x)*(1.-smoothstep(1.,2.2,dep));c=lerp(c,float3(.13,.17,.085)*(1.-N*.8)+skyc*fr*.35,su*.86);foam*=1.-su;") : TEXT(""));
	M->GetEditorOnlyData()->EmissiveColor.Connect(0, Code(M, C, CMOT_Float3, { { TEXT("P"), Knoten<UMaterialExpressionWorldPosition>(M) }, { TEXT("K"), Knoten<UMaterialExpressionCameraPositionWS>(M) }, { TEXT("t"), Knoten<UMaterialExpressionTime>(M) }, { TEXT("HM"), To }, { TEXT("De"), Mess(M, TEXT("Deep")) }, { TEXT("Sl"), Mess(M, TEXT("Shal")) }, { TEXT("Ho"), Mess(M, TEXT("Hor")) }, { TEXT("Ze"), Mess(M, TEXT("Zen")) }, { TEXT("So"), Mess(M, TEXT("MSonne")) }, { TEXT("Sr"), Mess(M, TEXT("Sonne")) }, { TEXT("Di"), Mess(M, TEXT("Disc")) } })); Fertig(M); return M;
}

/* Licht aus der Umgebung: obere Hälfte Himmel, untere Hälfte Boden */
static UTextureCube* Umgebung(int32 Zeit) // 0 = Tag, 1 = Abend, 2 = Nacht. Oben immer gleich hell, der Himmel wird im Spiel gefärbt; unten so viel dunkler wie zu dieser Zeit
{
	static const TCHAR* Oben[2][3] = { { TEXT("cfe4ff"), TEXT("b7b2e4"), TEXT("5068a6") }, { TEXT("cfe4ff"), TEXT("d3a8e6"), TEXT("5068a6") } }, * Unten[2][3] = { { TEXT("8c8f62"), TEXT("8a6547"), TEXT("2a3348") }, { TEXT("8c8f62"), TEXT("8a5560"), TEXT("33304a") } }; auto L = [](const TCHAR* H) { return FLinearColor(FColor::FromHex(H)); };
	UTextureCube* T = Neu<UTextureCube>(Zeit ? FString::Printf(TEXT("T_Umgebung%d"), Zeit) : FString(TEXT("T_Umgebung"))); constexpr int32 B = 128, Ho = 64; const FColor O = FColor::FromHex(TEXT("cfe4ff")); const FLinearColor Q0 = L(TEXT("cfe4ff")), Q1 = L(Oben[bMi][Zeit]), Q2 = L(Unten[bMi][Zeit]); const FColor U = Zeit ? FLinearColor(Q0.R * Q2.R / Q1.R, Q0.G * Q2.G / Q1.G, Q0.B * Q2.B / Q1.B).ToFColor(true) : FColor::FromHex(TEXT("8c8f62")); TArray<FColor> P; P.SetNumUninitialized(B * Ho); for (int32 i = 0; i < B * Ho; i++) P[i] = i < B * Ho / 2 ? O : U;
	T->Source.Init(B, Ho, 1, 1, TSF_BGRA8, reinterpret_cast<const uint8*>(P.GetData())); T->SRGB = true; T->CompressionSettings = TC_VectorDisplacementmap; T->MaxTextureSize = 64; T->MipGenSettings = TMGS_SimpleAverage; T->UpdateResource(); T->PostEditChange(); Sichern(T); return T;
}

static TArray<UMaterialInterface*> Stoffe(const FJsonObject& J, const TArray<UTexture2D*>& Bi, const TCHAR* Vor, bool bAlt)
{
	TMap<FString, UMaterial*> Gr; TArray<UMaterialInterface*> Ma; for (const auto& V : J.GetArrayField(TEXT("mats")))
	{
		const auto O = V->AsObject(); auto Z = [&O](const TCHAR* K) { return O->GetNumberField(K); }; auto F = [&O](const TCHAR* K) { const auto& L = O->GetArrayField(K); return FLinearColor(L[0]->AsNumber(), L[1]->AsNumber(), L[2]->AsNumber()); }; const FString Art = O->GetStringField(TEXT("art"));
		const FLinearColor Le = F(TEXT("leucht")); int32 Ni = O->HasField(TEXT("ni")) ? O->GetIntegerField(TEXT("ni")) : 0; if (!Ni && FMath::IsNearlyEqual(Le.R, .55f, .01f) && FMath::IsNearlyEqual(Le.G, .4976f, .01f) && FMath::IsNearlyEqual(Le.B, .3777f, .01f)) Ni = 4; // Scheinwerfer
		const FMat Q{ Z(TEXT("vc")) != 0, Z(TEXT("tex")) >= 0, Z(TEXT("tr")) != 0, Z(TEXT("at")) > 0, Z(TEXT("zwei")) != 0, Z(TEXT("add")) != 0, Z(TEXT("inst")) != 0, Z(TEXT("wind")) != 0, Art == TEXT("Basic"), O->HasField(TEXT("nass")) ? O->GetIntegerField(TEXT("nass")) : 0, Ni }; UMaterial*& G = Gr.FindOrAdd(Q.Name()); if (!G && bAlt) G = LoadObject<UMaterial>(nullptr, *(TEXT("/Game/Insel/") + Q.Name() + TEXT(".") + Q.Name()), nullptr, LOAD_NoWarn | LOAD_Quiet); if (!G) G = Grundstoff(Q);
		auto* I = Neu<UMaterialInstanceConstant>(FString::Printf(TEXT("%s_%d"), Vor, Ma.Num())); I->SetParentEditorOnly(G); I->SetVectorParameterValueEditorOnly(FName(TEXT("Farbe")), Ni == 6 || Ni == 7 || Ni == 9 ? FLinearColor::White : F(TEXT("farbe"))); I->SetVectorParameterValueEditorOnly(FName(TEXT("Leucht")), Ni >= 1 && Ni <= 3 ? FLinearColor::White : Ni == 4 ? Le / .55f : Ni == 8 ? Le / .12f : Le); if (Ni == 1) I->SetTextureParameterValueEditorOnly(FName(TEXT("LeuchtBild")), Bi[(int32)Z(TEXT("em"))]); I->SetScalarParameterValueEditorOnly(FName(TEXT("Rau")), Z(TEXT("rau"))); I->SetScalarParameterValueEditorOnly(FName(TEXT("Metall")), Z(TEXT("met"))); I->SetScalarParameterValueEditorOnly(FName(TEXT("Glanz")), Art == TEXT("Lambert") ? 0 : .5); I->SetScalarParameterValueEditorOnly(FName(TEXT("Deckung")), Z(TEXT("op"))); if (Q.bTex) I->SetTextureParameterValueEditorOnly(FName(TEXT("Bild")), Bi[(int32)Z(TEXT("tex"))]); I->PostEditChange(); Sichern(I); Ma.Add(I);
	}
	UE_LOG(LogKzE, Display, TEXT("%d Bilder, %d Grundstoffe, %d Stoffe"), Bi.Num(), Gr.Num(), Ma.Num()); return Ma;
}
static int32 Leben()
{
	const FString E = Quelle(); FString T; TSharedPtr<FJsonObject> J; FFileHelper::LoadFileToString(T, *(E / TEXT("kopf2.json"))); if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J) || !FFileHelper::LoadFileToArray(Roh, *(E / TEXT("daten2.bin")))) return 1;
	TArray<UTexture2D*> Bi; for (const auto& V : J->GetArrayField(TEXT("tex"))) { const auto O = V->AsObject(); Bi.Add(Bild(FString::Printf(TEXT("L_T_%d"), Bi.Num()), O->GetIntegerField(TEXT("w")), O->GetIntegerField(TEXT("h")), Stueck<uint8>(O->GetNumberField(TEXT("off"))), false, O->GetIntegerField(TEXT("srgb")) != 0, false)); }
	const TArray<UMaterialInterface*> Ma = Stoffe(*J, Bi, TEXT("L_MI"), true); const auto& Ne = J->GetArrayField(TEXT("netze")); TMap<FString, UStaticMesh*> Fe;
	auto Hol = [&](const FJsonObject& O) { const int32 n = O.GetIntegerField(TEXT("netz")), m = O.GetIntegerField(TEXT("mat")); const FString K = FString::Printf(TEXT("L_S_%d_%d"), n, m); UStaticMesh*& S = Fe.FindOrAdd(K); if (!S) S = Netz(K, *Ne[n]->AsObject(), Ma[m]); return S; };
	UKzLebenDaten* D = Neu<UKzLebenDaten>(TEXT("LebenDaten")); const auto G = J->GetObjectField(TEXT("gras")), K = J->GetObjectField(TEXT("karte")); D->Gras = Netz(TEXT("L_Gras"), *Ne[G->GetIntegerField(TEXT("netz"))]->AsObject(), bMi ? AusInsel<UMaterial>(TEXT("M_Gras")) : GrasStoff()); D->KartenBild = Bi[K->GetIntegerField(TEXT("tex"))]; D->Karte = KartenStoff(D->KartenBild); UMaterial* Le = bMi ? AusInsel<UMaterial>(TEXT("M_Leute")) : LeuteStoff(); if (bMi) D->Autos = AusInsel<UKzLebenDaten>(TEXT("LebenDaten"))->Autos;
	for (const auto& V : J->GetObjectField(TEXT("leute"))->GetArrayField(TEXT("arten"))) D->Leute.Add(Netz(FString::Printf(TEXT("L_Mensch_%d"), D->Leute.Num()), *Ne[V->AsObject()->GetIntegerField(TEXT("netz"))]->AsObject(), Le));
	for (const auto& V : J->GetArrayField(TEXT("autos"))) { const auto A = V->AsObject(); FKzAutoNetze& Q = D->Autos.AddDefaulted_GetRef(); for (const auto& Te : A->GetArrayField(TEXT("teile"))) { const auto O = Te->AsObject(); if (O->GetIntegerField(TEXT("heck"))) Q.Heck.Add(Q.Teile.Num()); Q.Teile.Add(Hol(*O)); } for (const auto& Ra : A->GetArrayField(TEXT("raeder"))) { const auto O = Ra->AsObject(); FKzRad R; R.Netz = Hol(*O); R.Ort = FVector(O->GetNumberField(TEXT("x")), O->GetNumberField(TEXT("y")), O->GetNumberField(TEXT("z"))); R.Sturz = O->GetNumberField(TEXT("sturz")); Q.Raeder.Add(R); } }
	const bool bOk = Sichern(D); UE_LOG(LogKzE, Display, TEXT("LEBEN EINGEBAUT: %d Autos, %d Netze, %d Menschen, gespeichert %d"), D->Autos.Num(), Fe.Num(), D->Leute.Num(), bOk); return bOk ? 0 : 3;
}


/* ---------- Autos: Lack mit Aufklebern, Felgen, Kennzeichen, Neon, Rauch ---------- */
static UMaterialExpressionTextureCoordinate* Uvs(UMaterial* M, int32 I) { auto* E = Knoten<UMaterialExpressionTextureCoordinate>(M); E->CoordinateIndex = I; return E; }
/* gespiegelter Himmel (R = Spiegelrichtung): Horizont hell, oben tiefblau, unten Boden. f = streifender Blick */
static const TCHAR* SPIEGEL = TEXT("float h=R.z;float3 ho=SpH.rgb;float3 e=h>0.?lerp(ho,SpZ.rgb,pow(saturate(h),.6)):lerp(ho*.6,SpB.rgb,saturate(-h*6.));e=lerp(e,dot(e,float3(.3,.5,.2))*float3(1.02,1.08,1.14)*(h>0.?1.:.6),We.x*.85);float f=1.-saturate(dot(normalize(N),W));float fc=.04+.96*pow(f,5.);"); // im Regen grau
static UMaterial* TeilStoff() // Scheiben, Gitter und Anbauteile
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_Teil")); auto* D = M->GetEditorOnlyData(); auto* V = Knoten<UMaterialExpressionVertexColor>(M); D->BaseColor.Connect(0, Code(M, TEXT("return pow(max(V,0.),2.2);"), CMOT_Float3, { { TEXT("V"), V } })); D->Roughness.Connect(0, Zahl(M, TEXT("Rau"), .16)); D->Metallic.Connect(0, Zahl(M, TEXT("Metall"), .35)); D->Specular.Connect(0, Zahl(M, TEXT("Glanz"), .2));
	D->EmissiveColor.Connect(0, Code(M, FString(SPIEGEL) + TEXT("return e*(fc*.9+pow(max(V,0.),2.2)*.3);"), CMOT_Float3, { { TEXT("SpH"), Mess(M, TEXT("SpH")) }, { TEXT("SpZ"), Mess(M, TEXT("SpZ")) }, { TEXT("SpB"), Mess(M, TEXT("SpB")) }, { TEXT("We"), Mess(M, TEXT("Wetter")) }, { TEXT("V"), V }, { TEXT("R"), Knoten<UMaterialExpressionReflectionVectorWS>(M) }, { TEXT("N"), Knoten<UMaterialExpressionVertexNormalWS>(M) }, { TEXT("W"), Knoten<UMaterialExpressionCameraVectorWS>(M) } })); Fertig(M); return M;
}
static UMaterial* LackStoff(UTexture2D* Leer)
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_Lack")); M->SetShadingModel(MSM_ClearCoat); auto* D = M->GetEditorOnlyData(); auto* T = Knoten<UMaterialExpressionTextureSampleParameter2D>(M); T->ParameterName = TEXT("Folie"); T->Texture = Leer; T->SamplerType = SAMPLERTYPE_LinearColor; T->Coordinates.Connect(0, Uvs(M, 1));
	auto* Hat = Zahl(M, TEXT("Hat"), 0); auto* Uv = Uvs(M, 1); auto Vier = [](UMaterialExpressionCustom* E, int32 I) { UMaterialExpression* Tx = E->Inputs[I].Input.Expression; E->Inputs[I].Input.Connect(5, Tx); return E; }; const TArray<TPair<FName, UMaterialExpression*>> Fo = { { TEXT("K"), T }, { TEXT("V"), Uv }, { TEXT("Hat"), Hat } }; auto Mit = [&Fo](TArray<TPair<FName, UMaterialExpression*>> L) { TArray<TPair<FName, UMaterialExpression*>> Q = Fo; Q.Append(L); return Q; }; const FString A = TEXT("float a=(Hat>.5&&V.x>=0.)?K.a:0.;");
	D->BaseColor.Connect(0, Vier(Code(M, A + TEXT("float3 c=F.rgb*U.x;float f=1.-saturate(dot(normalize(N),W));float l=dot(c,float3(.3,.6,.1));float3 p=f<.35?lerp(float3(.11,.035,.03),float3(.13,.03,.12),f/.35):lerp(float3(.13,.03,.12),float3(.09,.17,.26),saturate((f-.35)/.4));c=lerp(c,saturate(c*.6+p*(.7+l*1.6)),Wx);if(a>.004)c=lerp(c,pow(min(K.rgb/a,1.),2.2),a);float g=Me*(1.-a)*(1.-Ra)*(1.-Ra);return c*(1.-.65*g);"), CMOT_Float3, Mit({ { TEXT("Me"), Zahl(M, TEXT("Metall"), .2) }, { TEXT("Ra"), Zahl(M, TEXT("Rau"), .42) }, { TEXT("F"), Farbe(M, TEXT("Farbe"), FLinearColor::White) }, { TEXT("U"), Uvs(M, 0) }, { TEXT("Wx"), Zahl(M, TEXT("Wechsel"), 0) }, { TEXT("N"), Knoten<UMaterialExpressionVertexNormalWS>(M) }, { TEXT("W"), Knoten<UMaterialExpressionCameraVectorWS>(M) } })), 0));
	D->Roughness.Connect(0, Vier(Code(M, A + TEXT("return lerp(R,.34,a);"), CMOT_Float1, Mit({ { TEXT("R"), Zahl(M, TEXT("Rau"), .42) } })), 0)); D->Metallic.Connect(0, Vier(Code(M, A + TEXT("return lerp(R,.05,a);"), CMOT_Float1, Mit({ { TEXT("R"), Zahl(M, TEXT("Metall"), .2) } })), 0)); D->EmissiveColor.Connect(0, Vier(Code(M, A + SPIEGEL + TEXT("float g=Me*(1.-a)*(1.-Ra)*(1.-Ra);return e*(fc*Kl*.9+F.rgb*U.x*g*(1.-fc))+F.rgb*U.x*Selbst*(1.-a);"), CMOT_Float3, Mit({ { TEXT("Selbst"), Zahl(M, TEXT("Selbst"), 0) }, { TEXT("SpH"), Mess(M, TEXT("SpH")) }, { TEXT("SpZ"), Mess(M, TEXT("SpZ")) }, { TEXT("SpB"), Mess(M, TEXT("SpB")) }, { TEXT("We"), Mess(M, TEXT("Wetter")) }, { TEXT("F"), Farbe(M, TEXT("Farbe"), FLinearColor::White) }, { TEXT("U"), Uvs(M, 0) }, { TEXT("Me"), Zahl(M, TEXT("Metall"), .2) }, { TEXT("Ra"), Zahl(M, TEXT("Rau"), .42) }, { TEXT("Kl"), Zahl(M, TEXT("Klar"), 1) }, { TEXT("R"), Knoten<UMaterialExpressionReflectionVectorWS>(M) }, { TEXT("N"), Knoten<UMaterialExpressionVertexNormalWS>(M) }, { TEXT("W"), Knoten<UMaterialExpressionCameraVectorWS>(M) } })), 0));
	D->Specular.Connect(0, Zahl(M, TEXT("Glanz"), .5)); D->ClearCoat.Connect(0, Zahl(M, TEXT("Klar"), 1)); D->ClearCoatRoughness.Connect(0, Zahl(M, TEXT("KlarRau"), .05)); Fertig(M); return M;
}
static UMaterial* RadStoff()
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_Rad")); M->TwoSided = true; auto* D = M->GetEditorOnlyData(); D->BaseColor.Connect(0, Code(M, TEXT("return U.x<.5?pow(max(V,0.),2.2):(U.x<1.5?F.rgb:L.rgb)*U.y;"), CMOT_Float3, { { TEXT("U"), Uvs(M, 0) }, { TEXT("V"), Knoten<UMaterialExpressionVertexColor>(M) }, { TEXT("F"), Farbe(M, TEXT("Felge"), FLinearColor::Gray) }, { TEXT("L"), Farbe(M, TEXT("Lippe"), FLinearColor::Gray) } })); D->Roughness.Connect(0, Zahl(M, TEXT("Rau"), .42)); D->Metallic.Connect(0, Zahl(M, TEXT("Metall"), .5)); D->Specular.Connect(0, Zahl(M, TEXT("Glanz"), .5)); Fertig(M); return M;
}
static UMaterial* SchildStoff()
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_Schild")); auto* D = M->GetEditorOnlyData(); auto* T = Knoten<UMaterialExpressionTextureSampleParameter2D>(M); T->ParameterName = TEXT("Bild"); T->Texture = Weiss(); T->SamplerType = SAMPLERTYPE_Color; D->BaseColor.Connect(0, T); D->Roughness.Connect(0, Zahl(M, TEXT("Rau"), 1)); D->Specular.Connect(0, Zahl(M, TEXT("Glanz"), 0)); Fertig(M); return M;
}
static UMaterial* HellStoff(const TCHAR* N, int32 Art) // 0 = Neonschein, 1 = Neonröhre, 2 = Ring, 3 = Lichtsäule
{
	UMaterial* M = Neu<UMaterial>(N); M->SetShadingModel(MSM_Unlit); auto* D = M->GetEditorOnlyData(); auto* F = Farbe(M, TEXT("Farbe"), FLinearColor(FColor::FromHex(TEXT("ffc24a"))));
	if (Art == 0) { M->BlendMode = BLEND_Additive; D->EmissiveColor.Connect(0, Code(M, TEXT("float2 q=max(0.,abs(U-.5)-float2(.17,.31))/float2(.33,.19);float k=max(0.,1.-length(q));return F.rgb*k*k*A*2.4*L.a/.34;"), CMOT_Float3, { { TEXT("L"), Mess(M, TEXT("Licht2")) }, { TEXT("U"), Uvs(M, 0) }, { TEXT("F"), F }, { TEXT("A"), Zahl(M, TEXT("Deckung"), .34) } })); D->WorldPositionOffset.Connect(0, Code(M, TEXT("float3 v=K-P;return v/max(length(v),1.)*min(40.,2.6*length(v)/max(abs(v.z),1.));"), CMOT_Float3, { { TEXT("P"), Knoten<UMaterialExpressionWorldPosition>(M) }, { TEXT("K"), Knoten<UMaterialExpressionCameraPositionWS>(M) } })); } // etwas zur Kamera hin, damit der Boden den Schein nicht abschneidet
	else { D->EmissiveColor.Connect(0, Code(M, FString(TEXT("float3 q=F.rgb;")) + TON + TEXT("return q;"), CMOT_Float3, { { TEXT("F"), F } })); if (Art >= 2) { bool b = false; M->SetMaterialUsage(b, MATUSAGE_InstancedStaticMeshes); M->BlendMode = BLEND_Translucent; M->TwoSided = true; auto* K = Zahl(M, TEXT("Deckung"), .85); if (Art == 2) D->Opacity.Connect(0, K); else D->Opacity.Connect(0, Code(M, TEXT("return K*U.y*.75;"), CMOT_Float1, { { TEXT("K"), K }, { TEXT("U"), Uvs(M, 0) } })); } }
	Fertig(M); return M;
}
static UMaterial* RauchStoff() // kleine Wolke, immer zur Kamera gedreht. Zahlen je Wolke: Farbe und Deckung
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_Rauch")); M->SetShadingModel(MSM_Unlit); M->BlendMode = BLEND_Translucent; M->TwoSided = true; bool b = false; M->SetMaterialUsage(b, MATUSAGE_InstancedStaticMeshes); auto* D = M->GetEditorOnlyData();
	D->EmissiveColor.Connect(0, Code(M, FString(TEXT("float3 q=float3(A,B,C);q=De>1.?q*lerp(Rf.rgb,1.,.5):A>5.?float3(A-10.,B,C):A>1.?q:q*Rf.rgb;")) + TON + TEXT("return q;"), CMOT_Float3, { { TEXT("De"), Wert(M, 3) }, { TEXT("Rf"), Mess(M, TEXT("RauchF")) }, { TEXT("A"), Wert(M, 0) }, { TEXT("B"), Wert(M, 1) }, { TEXT("C"), Wert(M, 2) } }));
	D->Opacity.Connect(0, Code(M, TEXT("if(A>1.){float3 o=LWCToFloat(TransformLocalPositionToWorld(Parameters,float3(0,0,0))).xzy*.01;float w=dot(o,float3(2.1,4.3,1.7)),s=sin(w),c=cos(w);float2 u=U-.5;u=float2(c*u.x+s*u.y,c*u.y-s*u.x);u.y/=.35+.6*abs(sin(w*1.7));return min(1.,(A-1.)*4.)*step(length(u),.47)*step(u.x,.3+abs(u.y)*.8);}float r=length(U-.5);float a=A*smoothstep(.5,.12,r);if(length(X)>1.)a*=smoothstep(150.,750.,length(K-P));return saturate(a);"), CMOT_Float1, { { TEXT("U"), Uvs(M, 0) }, { TEXT("A"), Wert(M, 3) }, { TEXT("X"), Achse(M, TEXT("1,0,0")) }, { TEXT("K"), Knoten<UMaterialExpressionCameraPositionWS>(M) }, { TEXT("P"), Knoten<UMaterialExpressionWorldPosition>(M) } }));
	D->WorldPositionOffset.Connect(0, Code(M, TEXT("float s=length(X)*100.;float2 q=U-.5;return O+ResolvedView.ViewRight*q.x*s+ResolvedView.ViewUp*q.y*s-P;"), CMOT_Float3, { { TEXT("P"), Ecke(M) }, { TEXT("O"), Ursprung(M) }, { TEXT("X"), Achse(M, TEXT("1,0,0")) }, { TEXT("U"), Uvs(M, 0) } })); Fertig(M); return M;
}
static TSharedRef<FJsonObject> Eigen(const TArray<float>& P, const TArray<float>& N, const TArray<float>& U, const TArray<uint32>& I)
{
	auto O = MakeShared<FJsonObject>(); auto Leg = [&O](const TCHAR* K, const void* D, int64 L) { while (Roh.Num() % 16) Roh.Add(0); O->SetNumberField(K, Roh.Num()); Roh.Append(static_cast<const uint8*>(D), L); }; TArray<float> C; C.Init(1, P.Num()); Leg(TEXT("p"), P.GetData(), P.Num() * 4); Leg(TEXT("n"), N.GetData(), N.Num() * 4); Leg(TEXT("c"), C.GetData(), C.Num() * 4); Leg(TEXT("u"), U.GetData(), U.Num() * 4); Leg(TEXT("ix"), I.GetData(), I.Num() * 4); O->SetNumberField(TEXT("v"), P.Num() / 3); O->SetNumberField(TEXT("i"), I.Num()); return O;
}
static void Ringe(const FKzWelt& W, UKzAutoDaten* D, UMaterialInterface* Ring)
{
	for (const auto& H : W.Scheunen) { TArray<float> P, N, U; TArray<uint32> I; for (int32 i = 0; i <= 64; i++) for (const double R : { 3.45, 3.8 }) { const double w = i * UE_DOUBLE_PI / 32, X = cos(w) * R, Z = sin(w) * R; P.Append({ (float)X, (float)(W.Gelaende(H.Kx + X, H.Kz + Z) + .09), (float)Z }); N.Append({ 0, 1, 0 }); U.Append({ 0, 0 }); } for (uint32 i = 0; i < 64; i++) I.Append({ i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3 }); D->Ringe.Add(Netz(TEXT("A_Ring_") + H.Id, *Eigen(P, N, U, I), Ring)); }
}
static int32 Garage()
{
	const FString E = Quelle(); FString T; TSharedPtr<FJsonObject> J; FFileHelper::LoadFileToString(T, *(E / TEXT("kopf3.json"))); if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J) || !FFileHelper::LoadFileToArray(Roh, *(E / TEXT("daten3.bin")))) return 1; FKzWelt W; if (!W.Laden(FPaths::ProjectContentDir() / TEXT("Daten"))) return 2;
	const uint8 Null[64] = {}; UTexture2D* Leer = Bild(TEXT("A_Leer"), 4, 4, Null, false, false, false); const TArray<UMaterialInterface*> Ma = Stoffe(*J, {}, TEXT("A_MI"), true); const auto So = J->GetObjectField(TEXT("stoff")); UMaterialInterface* Tm = TeilStoff(); auto St = [&](const TCHAR* K) -> UMaterialInterface* { if (!FCString::Strcmp(K, TEXT("teil"))) return Tm; return Ma[So->GetIntegerField(K)]; }; const auto& Ne = J->GetArrayField(TEXT("netze"));
	UKzAutoDaten* D = Neu<UKzAutoDaten>(TEXT("AutoDaten")); D->MLack = LackStoff(Leer); D->MRad = RadStoff(); D->MSchild = SchildStoff(); D->MSchein = HellStoff(TEXT("M_Schein"), 0); D->MRohr = HellStoff(TEXT("M_Rohr"), 1); UMaterial* Ring = HellStoff(TEXT("M_Ring"), 2); int32 Zahl = 0;
	auto Hol = [&](int32 n, UMaterialInterface* M) -> UStaticMesh* { if (n < 0) return nullptr; Zahl++; return Netz(FString::Printf(TEXT("A_S_%d"), n), *Ne[n]->AsObject(), M); };
	for (const auto& V : J->GetArrayField(TEXT("autos")))
	{
		const auto A = V->AsObject(); FKzAutoSatz& Q = D->Autos.AddDefaulted_GetRef(); for (const auto& Vk : A->GetArrayField(TEXT("kits"))) { const auto K = Vk->AsObject(); auto N = [&K](const TCHAR* F) { return K->GetIntegerField(F); }; Q.Kit.Add(Hol(N(TEXT("lack")), D->MLack)); Q.Kit.Add(Hol(N(TEXT("zweit")), D->MLack)); Q.Kit.Add(Hol(N(TEXT("teil")), St(TEXT("teil")))); Q.Kit.Add(Hol(N(TEXT("licht")), St(TEXT("licht")))); Q.Kit.Add(Hol(N(TEXT("heck")), St(TEXT("heck")))); for (const auto& F : K->GetArrayField(TEXT("auspuff"))) Q.Kit.Add(Hol((int32)F->AsNumber(), St(TEXT("teil")))); }
		for (const auto& Vs : A->GetArrayField(TEXT("spoiler"))) { const auto& L = Vs->AsArray(); Q.Spoiler.Add(Hol((int32)L[0]->AsNumber(), D->MLack)); Q.Spoiler.Add(Hol((int32)L[1]->AsNumber(), St(TEXT("teil")))); } for (const auto& F : A->GetArrayField(TEXT("felgen"))) Q.Felgen.Add(Hol((int32)F->AsNumber(), D->MRad));
	}
	for (const auto& H : J->GetArrayField(TEXT("tore"))) for (const auto& F : H->AsArray()) D->Tore.Add(Hol(F->AsObject()->GetIntegerField(TEXT("netz")), St(TEXT("tor"))));
	const TArray<float> Uq = { 0, 1, 1, 1, 1, 0, 0, 0 }; D->Schild = Netz(TEXT("A_Schild"), *Eigen({ -.185f, -.0925f, 0, .185f, -.0925f, 0, .185f, .0925f, 0, -.185f, .0925f, 0 }, { 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1 }, Uq, { 0, 1, 2, 0, 2, 3 }), D->MSchild);
	D->Schein = Netz(TEXT("A_Schein"), *Eigen({ -.5f, 0, .5f, .5f, 0, .5f, .5f, 0, -.5f, -.5f, 0, -.5f }, { 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0 }, Uq, { 0, 1, 2, 0, 2, 3 }), D->MSchein); D->Wolke = Netz(TEXT("A_Wolke"), *Eigen({ -.5f, -.5f, 0, .5f, -.5f, 0, .5f, .5f, 0, -.5f, .5f, 0 }, { 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1 }, { 0, 0, 1, 0, 1, 1, 0, 1 }, { 0, 1, 2, 0, 2, 3 }), RauchStoff());
	Ringe(W, D, Ring);
	D->Kasten = LoadObject<UStaticMesh>(nullptr, TEXT("/Engine/BasicShapes/Cube.Cube")); const bool bOk = Sichern(D); UE_LOG(LogKzE, Display, TEXT("GARAGE EINGEBAUT: %d Autos, %d Netze, %d Tore, %d Ringe, gespeichert %d"), D->Autos.Num(), Zahl, D->Tore.Num(), D->Ringe.Num(), bOk); return bOk ? 0 : 3;
}
/* ---------- Die neuen Autos aus Blender (Werkzeug/autos): Lack mit Klarlack, Glas, Felgen, Lichter ---------- */
/* gespiegelte Umgebung: Straße, dunkle Baumlinie am Horizont, Himmel mit weichen Wolken. rr = Rauheit (macht alles weicher) */
static const TCHAR* UMGEB = TEXT(R"(
struct KzU{float h(float2 p){return frac(sin(dot(p,float2(127.1,311.7)))*43758.5);}float n(float2 p){float2 i=floor(p),f=frac(p);f=f*f*(3.-2.*f);return lerp(lerp(h(i),h(i+float2(1,0)),f.x),lerp(h(i+float2(0,1)),h(i+float2(1,1)),f.x),f.y);}};KzU q;
float hh=R.z;float2 rd=R.xy/max(length(R.xy),.001);float we=.012+rr*.5;
float baum=.035+.075*q.n(rd*5.+20.)+.035*q.n(rd*17.+3.);
float3 ho=SpH.rgb,himmel=lerp(ho*1.05,SpZ.rgb,pow(saturate(hh),.55));
float wo=smoothstep(.45,.8,q.n(R.xy/(abs(hh)+.25)*1.3+7.))*smoothstep(.1,.4,hh);himmel=lerp(himmel,ho*1.15,wo*.55);
float3 wald=ho*float3(.10,.13,.11),boden=lerp(ho*.24,SpB.rgb*.62,saturate(-hh*3.));
float3 e=lerp(boden,wald,smoothstep(-.02-we,.0+we,hh));e=lerp(e,himmel,smoothstep(baum-we,baum+we,hh));
e=lerp(e,dot(e,float3(.3,.5,.2))*float3(1.02,1.08,1.14)*(hh>0.?1.:.6),We.x*.85);
float f=1.-saturate(abs(dot(normalize(N),W)));float fc=.04+.96*pow(f,5.);
)");
static TArray<TPair<FName, UMaterialExpression*>> Um(UMaterial* M, TArray<TPair<FName, UMaterialExpression*>> L) { L.Append({ { TEXT("SpH"), Mess(M, TEXT("SpH")) }, { TEXT("SpZ"), Mess(M, TEXT("SpZ")) }, { TEXT("SpB"), Mess(M, TEXT("SpB")) }, { TEXT("We"), Mess(M, TEXT("Wetter")) }, { TEXT("R"), Knoten<UMaterialExpressionReflectionVectorWS>(M) }, { TEXT("N"), Knoten<UMaterialExpressionVertexNormalWS>(M) }, { TEXT("W"), Knoten<UMaterialExpressionCameraVectorWS>(M) } }); return L; }
static UMaterial* NeuLack(UTexture2D* Leer)
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_AutoLack")); M->SetShadingModel(MSM_ClearCoat); auto* D = M->GetEditorOnlyData(); auto* T = Knoten<UMaterialExpressionTextureSampleParameter2D>(M); T->ParameterName = TEXT("Folie"); T->Texture = Leer; T->SamplerType = SAMPLERTYPE_LinearColor; T->Coordinates.Connect(0, Uvs(M, 1));
	auto* Hat = Zahl(M, TEXT("Hat"), 0); auto* Uv = Uvs(M, 1); auto* Me = Zahl(M, TEXT("Metall"), .2); auto* Ra = Zahl(M, TEXT("Rau"), .42); auto* Kl = Zahl(M, TEXT("Klar"), 1); auto* Fa = Farbe(M, TEXT("Farbe"), FLinearColor::White); auto* U0 = Uvs(M, 0); auto* Wx = Zahl(M, TEXT("Wechsel"), 0);
	auto Mach = [&](const FString& C, ECustomMaterialOutputType Aus, TArray<TPair<FName, UMaterialExpression*>> L, bool bUm) { L.Append({ { TEXT("K"), T }, { TEXT("V"), Uv }, { TEXT("Hat"), Hat }, { TEXT("F"), Fa }, { TEXT("U"), U0 }, { TEXT("Me"), Me }, { TEXT("Ra"), Ra } }); if (bUm) L = Um(M, L); auto* E = Code(M, FString(TEXT("float a=(Hat>.5&&V.x>=0.)?K.a:0.;")) + C, Aus, L); for (int32 i = 0; i < E->Inputs.Num(); i++) if (E->Inputs[i].InputName == TEXT("K")) E->Inputs[i].Input.Connect(5, T); return E; };
	const TCHAR* FARB = TEXT("float3 c=F.rgb*min(U.x,1.);if(U.x>1.5)c=lerp(c,float3(.78,.79,.77),.86);float ff=1.-saturate(dot(normalize(N),W));float l=dot(c,float3(.3,.6,.1));float3 p=ff<.35?lerp(float3(.11,.035,.03),float3(.13,.03,.12),ff/.35):lerp(float3(.13,.03,.12),float3(.09,.17,.26),saturate((ff-.35)/.4));c=lerp(c,saturate(c*.6+p*(.7+l*1.6)),Wx);if(a>.004)c=lerp(c,pow(min(K.rgb/a,1.),2.2),a);");
	D->BaseColor.Connect(0, Mach(FString(FARB) + TEXT("float g=Me*(1.-a)*(1.-Ra)*(1.-Ra);return c*(1.-.65*g);"), CMOT_Float3, { { TEXT("Wx"), Wx }, { TEXT("N"), Knoten<UMaterialExpressionVertexNormalWS>(M) }, { TEXT("W"), Knoten<UMaterialExpressionCameraVectorWS>(M) } }, false));
	D->Roughness.Connect(0, Mach(TEXT("return lerp(Ra,.34,a);"), CMOT_Float1, {}, false)); D->Metallic.Connect(0, Mach(TEXT("return lerp(Me,.05,a);"), CMOT_Float1, {}, false));
	D->EmissiveColor.Connect(0, Mach(FString(TEXT("float rr=0.;")) + UMGEB + FARB + TEXT("float g=Me*(1.-a)*(1.-Ra)*(1.-Ra);float fk=.05+.95*pow(f,5.);float3 sp=e*(fk*Kl*.85+c*g*(1.-fc)*1.1);return sp+c*Selbst;"), CMOT_Float3, { { TEXT("Wx"), Wx }, { TEXT("Kl"), Kl }, { TEXT("Selbst"), Zahl(M, TEXT("Selbst"), 0) } }, true));
	D->Specular.Connect(0, Zahl(M, TEXT("Glanz"), .5)); D->ClearCoat.Connect(0, Kl); D->ClearCoatRoughness.Connect(0, Zahl(M, TEXT("KlarRau"), .05)); Fertig(M); return M;
}
static UMaterial* NeuTeil(bool bRad) // Ecken tragen Farbe, Rauheit und Metall
{
	UMaterial* M = Neu<UMaterial>(bRad ? TEXT("M_AutoRad") : TEXT("M_AutoTeil")); M->TwoSided = bRad; auto* D = M->GetEditorOnlyData(); auto* V = Knoten<UMaterialExpressionVertexColor>(M); auto* U = Uvs(M, 0); auto* G = bRad ? Uvs(M, 1) : U; const FString C = bRad ? TEXT("float3 c=U.x<.5?pow(max(V,0.),2.2):(U.x<1.5?F.rgb:L.rgb)*U.y;") : TEXT("float3 c=pow(max(V,0.),2.2);"); TArray<TPair<FName, UMaterialExpression*>> Q = { { TEXT("V"), V }, { TEXT("U"), U }, { TEXT("G"), G } }; if (bRad) Q.Append({ { TEXT("F"), Farbe(M, TEXT("Felge"), FLinearColor::Gray) }, { TEXT("L"), Farbe(M, TEXT("Lippe"), FLinearColor::Gray) } });
	D->BaseColor.Connect(0, Code(M, C + TEXT("return c*(1.-.72*G.y*(1.-G.x));"), CMOT_Float3, Q)); D->Roughness.Connect(0, Code(M, TEXT("return max(G.x,.08);"), CMOT_Float1, { { TEXT("G"), G } })); D->Metallic.Connect(0, Code(M, TEXT("return G.y*.8;"), CMOT_Float1, { { TEXT("G"), G } })); D->Specular.Connect(0, Code(M, TEXT("return .5*(1.-G.x*G.x);"), CMOT_Float1, { { TEXT("G"), G } }));
	D->EmissiveColor.Connect(0, Code(M, FString(TEXT("float rr=G.x;")) + UMGEB + C + TEXT("float gl=(1.-rr)*(1.-rr);return e*(fc*gl*.9*(1.-G.y)+c*G.y*(.35+.65*gl));"), CMOT_Float3, Um(M, Q))); Fertig(M); return M;
}
static UMaterial* NeuGlas() // dunkel getönt, spiegelt am Rand stärker
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_AutoGlas")); M->SetShadingModel(MSM_Unlit); M->BlendMode = BLEND_Translucent; auto* D = M->GetEditorOnlyData(); auto* V = Knoten<UMaterialExpressionVertexColor>(M); auto* U = Uvs(M, 0); auto* So = Mess(M, TEXT("Sonne"));
	D->EmissiveColor.Connect(0, Code(M, FString(TEXT("float rr=.0;")) + UMGEB + TEXT("float k=saturate(U.x*1.12),A=k+fc*(1.-k);float sp=pow(saturate(dot(R,So.xzy)),900.)*6.*(1.-So.w)*(1.-We.x);return (pow(max(V,0.),2.2)*ho*k*(1.-fc)+e*fc+sp*.3)/max(A,.02);"), CMOT_Float3, Um(M, { { TEXT("V"), V }, { TEXT("U"), U }, { TEXT("So"), So } })));
	D->Opacity.Connect(0, Code(M, TEXT("float f=1.-saturate(dot(normalize(N),W));float fc=.04+.96*pow(f,5.);float k=saturate(U.x*1.12);return saturate(k+fc*(1.-k));"), CMOT_Float1, { { TEXT("U"), U }, { TEXT("N"), Knoten<UMaterialExpressionVertexNormalWS>(M) }, { TEXT("W"), Knoten<UMaterialExpressionCameraVectorWS>(M) } })); Fertig(M); return M;
}
static UMaterial* NeuLicht() // Scheinwerferglas: am Tag klar mit leichtem Schein, nachts hell
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_AutoLicht")); auto* D = M->GetEditorOnlyData(); D->BaseColor.Connect(0, Farbe(M, TEXT("Farbe"), FLinearColor(.24, .26, .29))); D->Roughness.Connect(0, Zahl(M, TEXT("Rau"), .12)); D->Metallic.Connect(0, Zahl(M, TEXT("Metall"), .3)); D->Specular.Connect(0, Zahl(M, TEXT("Glanz"), .6));
	D->EmissiveColor.Connect(0, Code(M, FString(TEXT("float rr=.08;")) + UMGEB + TEXT("float mi_=saturate(dot(normalize(N),W));return e*(.22+fc*.7)+float3(1.,.93,.8)*(.10+max(L.a-.5,0.)*1.1)*(.35+.65*mi_*mi_);"), CMOT_Float3, Um(M, { { TEXT("L"), Mess(M, TEXT("Licht1")) } }))); Fertig(M); return M;
}
static UMaterialInstanceConstant* Farbig(const FString& N, UMaterialInterface* M, const TArray<TPair<FName, FLinearColor>>& L) { auto* I = Neu<UMaterialInstanceConstant>(N); I->SetParentEditorOnly(M); for (const auto& P : L) I->SetVectorParameterValueEditorOnly(FMaterialParameterInfo(P.Key), P.Value); I->PostEditChange(); Sichern(I); return I; }
static int32 Autos()
{
	const FString E = FPaths::ProjectDir() / TEXT("Export"); FString T; TSharedPtr<FJsonObject> J; FFileHelper::LoadFileToString(T, *(E / TEXT("autos.json"))); if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J) || !FFileHelper::LoadFileToArray(Roh, *(E / TEXT("autos.bin")))) return 1; bMi = false;
	UKzAutoDaten* D = AusInsel<UKzAutoDaten>(TEXT("AutoDaten")); if (!D || D->Autos.Num() < 12) return 2; UMaterialInterface* MHeck = D->Autos[0].Kit[4]->GetMaterial(0); UTexture2D* Leer = AusInsel<UTexture2D>(TEXT("A_Leer")); D->MLack = NeuLack(Leer); UMaterial* Te = NeuTeil(false), * Gl = NeuGlas(), * Li = NeuLicht(); D->MRad = NeuTeil(true);
	const auto& Ne = J->GetArrayField(TEXT("netze")); TMap<int32, UStaticMesh*> Da; int32 Neue = 0; struct FOffen { UStaticMesh* S; FString Merk, Wert; }; TArray<FOffen> Offen; auto Hol = [&](int32 n) -> UStaticMesh* { if (n < 0) return nullptr; if (UStaticMesh** S = Da.Find(n)) return *S; const auto O = Ne[n]->AsObject(); const FString N = O->GetStringField(TEXT("name")); UMaterialInterface* M = N.EndsWith(TEXT("_lack")) || N.EndsWith(TEXT("_zweit")) ? D->MLack.Get() : N.EndsWith(TEXT("_licht")) ? Li : N.EndsWith(TEXT("_heck")) ? MHeck : N.EndsWith(TEXT("_teil")) ? Te : D->MRad.Get(); FMD5 Md; for (const TCHAR* K : { TEXT("p"), TEXT("n"), TEXT("c"), TEXT("u"), TEXT("ix"), TEXT("u2") }) { double Ab = 0; if (O->TryGetNumberField(K, Ab)) Md.Update(Roh.GetData() + (int64)Ab, 4ll * O->GetIntegerField(!FCString::Strcmp(K, TEXT("ix")) ? TEXT("i") : TEXT("v")) * (FCString::Strlen(K) == 1 && *K != 'u' ? 3 : !FCString::Strcmp(K, TEXT("ix")) ? 1 : 2)); } FMD5Hash Hs; Hs.Set(Md); // unveränderte Netze nicht noch einmal bauen
		const FString Merk = FPaths::ProjectDir() / TEXT("Werkzeug/autos/stand") / N + TEXT(".txt"), Wert = LexToString(Hs) + TEXT(" 1"); FString Alt; FFileHelper::LoadFileToString(Alt, *Merk, FFileHelper::EHashOptions::None, FILEREAD_Silent); if (Alt == Wert) if (UStaticMesh* S = AusInsel<UStaticMesh>(*(TEXT("K_") + N))) return Da.Add(n, S);
		Neue++; UStaticMesh* S = Netz(TEXT("K_") + N, *O, M, Gl, true); Offen.Add({ S, Merk, Wert }); return Da.Add(n, S); };
	auto Backen = [&] { for (int32 a = 0; a < Offen.Num(); a += 24) { TArray<UStaticMesh*> L; for (int32 i = a; i < FMath::Min(a + 24, Offen.Num()); i++) L.Add(Offen[i].S); UStaticMesh::BatchBuild(L, true); for (int32 i = a; i < a + L.Num(); i++) if (Sichern(Offen[i].S)) FFileHelper::SaveStringToFile(Offen[i].Wert, *Offen[i].Merk); } Offen.Reset(); }; // viele gleichzeitig
	auto Zahlen = [](const TSharedPtr<FJsonObject>& O, const TCHAR* K) { TArray<double> L; for (const auto& V : O->GetArrayField(K)) L.Add(V->AsNumber()); return L; }; const auto& Au = J->GetArrayField(TEXT("autos")); D->Autos.Reset();
	for (const auto& V : Au) { const auto A = V->AsObject(); FKzAutoSatz& Q = D->Autos.AddDefaulted_GetRef(); for (const double n : Zahlen(A, TEXT("kit"))) Q.Kit.Add(Hol((int32)n)); for (const double n : Zahlen(A, TEXT("spoiler"))) Q.Spoiler.Add(Hol((int32)n)); for (const double n : Zahlen(A, TEXT("felgen"))) Q.Felgen.Add(Hol((int32)n)); }
	Backen(); bool bOk = Sichern(D); TArray<FKzAutoNetze> Ve; for (const auto& V : J->GetArrayField(TEXT("verkehr")))
	{
		const auto A = V->AsObject(); auto F = [&](const TCHAR* K) { const TArray<double> L = Zahlen(A, K); return FLinearColor(L[0], L[1], L[2]); }; const int32 Nr = Ve.Num(); FKzAutoNetze& Q = Ve.AddDefaulted_GetRef(); UMaterialInterface* La = Farbig(FString::Printf(TEXT("K_V_%d_L"), Nr), D->MLack, { { TEXT("Farbe"), F(TEXT("lack")) } }), * Zw = Farbig(FString::Printf(TEXT("K_V_%d_Z"), Nr), D->MLack, { { TEXT("Farbe"), F(TEXT("zweit")) } }), * Ra = Farbig(FString::Printf(TEXT("K_V_%d_R"), Nr), D->MRad, { { TEXT("Felge"), F(TEXT("felge")) }, { TEXT("Lippe"), F(TEXT("lippe")) } });
		const TArray<double> Ti = Zahlen(A, TEXT("teile")), X = Zahlen(A, TEXT("x")); for (int32 i = 0; i < Ti.Num(); i++) { UStaticMesh* S = Hol((int32)Ti[i]); if (!S) continue; if (i == 4) Q.Heck.Add(Q.Teile.Num()); Q.Teile.Add(S); Q.Stoffe.Add(i == 0 || i == 6 ? La : i == 1 ? Zw : nullptr); } Q.Stoffe.Add(Ra);
		for (int32 i = 0; i < 4; i++) { FKzRad R; R.Netz = Hol(A->GetIntegerField(TEXT("rad"))); const double s = i % 2 ? -1 : 1; R.Ort = FVector(s * X[i / 2], A->GetNumberField(TEXT("rw")), A->GetNumberField(i < 2 ? TEXT("zf") : TEXT("zr"))); R.Sturz = s * A->GetNumberField(TEXT("sturz")) * (i < 2 ? 1 : .6); Q.Raeder.Add(R); }
	}
	Backen(); for (const bool b : { false, true }) { UKzLebenDaten* L = LoadObject<UKzLebenDaten>(nullptr, *FKzKarte::Pfad(b, TEXT("LebenDaten"))); if (!L || L->Autos.Num() != Ve.Num()) return 4; L->Autos = Ve; bOk &= Sichern(L); }
	int32 Park = 0; for (const bool b : { false, true }) // geparkte Autos am Straßenrand
	{
		UKzInselDaten* L = LoadObject<UKzInselDaten>(nullptr, *FKzKarte::Pfad(b, TEXT("InselDaten"))); if (!L) return 5; TMap<FString, UMaterialInterface*> Ra; for (const auto& V : J->GetArrayField(TEXT("parken"))[b]->AsArray())
		{
			const auto A = V->AsObject(); const int32 i = A->GetIntegerField(TEXT("i")), n = A->GetIntegerField(TEXT("n")); const FString Id = A->GetStringField(TEXT("id")); if (!L->Teile.IsValidIndex(i + 5) || L->Teile[i].Orte.Num() != n || L->Teile[i + 5].Orte.Num() != 4 * n) return 6; const TArray<double> Ti = Zahlen(A, TEXT("teile")), X = Zahlen(A, TEXT("x")), Fe = Zahlen(A, TEXT("felge")), Li_ = Zahlen(A, TEXT("lippe"));
			UMaterialInterface*& R = Ra.FindOrAdd(Id); if (!R) R = Farbig(FString::Printf(TEXT("K_P%d_%s"), (int32)b, *Id), D->MRad, { { TEXT("Felge"), FLinearColor(Fe[0], Fe[1], Fe[2]) }, { TEXT("Lippe"), FLinearColor(Li_[0], Li_[1], Li_[2]) } });
			for (int32 k = 0; k < 6; k++) { FKzTeil& Tl = L->Teile[i + k]; Tl.Netz = Hol((int32)Ti[k]); Tl.bAuto = true; Tl.Stoff = k < 2 ? D->MLack.Get() : k == 5 ? R : nullptr; Tl.Weit = k < 2 ? 420 : k == 5 ? 300 : 220; if (k > 1) Tl.Farben.Reset(); }
			for (int32 k = 0; k < n * 4; k++) L->Teile[i + 5].Orte[k] = Kz::NachUnreal(0, 0, 0, (k % 2 ? -1 : 1) * X[k % 4 / 2], A->GetNumberField(TEXT("rw")), A->GetNumberField(k % 4 < 2 ? TEXT("zf") : TEXT("zr"))) * L->Teile[i].Orte[k / 4]; Park += n;
		}
		Backen(); bOk &= Sichern(L);
	}
	UE_LOG(LogKzE, Display, TEXT("GEPARKT: %d Autos"), Park);
	UE_LOG(LogKzE, Display, TEXT("AUTOS EINGEBAUT: %d Autos, %d Netze (%d neu), %d Verkehr, gespeichert %d"), D->Autos.Num(), Da.Num(), Neue, Ve.Num(), bOk); return bOk ? 0 : 3;
}
/* Geister-Auto: blau durchscheinend, am Rand heller. Die eigene Tiefe verdeckt das Innenleben */
static UMaterial* GeistStoff()
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_Geist")); M->SetShadingModel(MSM_Unlit); M->BlendMode = BLEND_Translucent; M->AllowTranslucentCustomDepthWrites = true; auto* D = M->GetEditorOnlyData(); auto* N = Knoten<UMaterialExpressionVertexNormalWS>(M); auto* W = Knoten<UMaterialExpressionCameraVectorWS>(M); auto* T = Knoten<UMaterialExpressionSceneTexture>(M); T->SceneTextureId = PPI_CustomDepth;
	D->EmissiveColor.Connect(0, Code(M, FString(TEXT("float r=1.-abs(dot(normalize(N),W));float3 q=lerp(F.rgb*1.15,float3(.8,1.,1.),smoothstep(.25,.95,r));")) + TON + TEXT("return q;"), CMOT_Float3, { { TEXT("N"), N }, { TEXT("W"), W }, { TEXT("F"), Farbe(M, TEXT("Farbe"), FLinearColor(FColor::FromHex(TEXT("0fb4ff")))) } }));
	D->Opacity.Connect(0, Code(M, TEXT("float r=1.-abs(dot(normalize(N),W));return K*(.46+.5*pow(r,1.3))*(P>T.r+6.?0.:1.);"), CMOT_Float1, { { TEXT("N"), N }, { TEXT("W"), W }, { TEXT("K"), Zahl(M, TEXT("Deckung"), 1) }, { TEXT("P"), Knoten<UMaterialExpressionPixelDepth>(M) }, { TEXT("T"), T } })); Fertig(M); return M;
}
static int32 Rennen()
{
	const FString E = Quelle(); FString T; TSharedPtr<FJsonObject> J; FFileHelper::LoadFileToString(T, *(E / TEXT("kopf5.json"))); if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J) || !FFileHelper::LoadFileToArray(Roh, *(E / TEXT("daten5.bin")))) return 1;
	TArray<UTexture2D*> Bi; for (const auto& V : J->GetArrayField(TEXT("tex"))) { const auto O = V->AsObject(); Bi.Add(Bild(FString::Printf(TEXT("R_T_%d"), Bi.Num()), O->GetIntegerField(TEXT("w")), O->GetIntegerField(TEXT("h")), Stueck<uint8>(O->GetNumberField(TEXT("off"))), O->GetIntegerField(TEXT("wdh")) != 0, O->GetIntegerField(TEXT("srgb")) != 0, false)); }
	const TArray<UMaterialInterface*> Ma = Stoffe(*J, Bi, TEXT("R_MI"), true); UKzRennDaten* D = Neu<UKzRennDaten>(TEXT("RennDaten")); D->Geist = bMi ? AusInsel<UMaterial>(TEXT("M_Geist")) : GeistStoff(); const auto& St = J->GetArrayField(TEXT("strecken"));
	for (int32 s = 0; s < St.Num(); s++) for (const auto& V : J->GetObjectField(TEXT("gruppen"))->GetArrayField(St[s]->AsObject()->GetStringField(TEXT("id")))) { const int32 n = V->AsObject()->GetIntegerField(TEXT("netz")); FKzTeil K; K.Netz = Netz(FString::Printf(TEXT("R_%d"), n), *J->GetArrayField(TEXT("netze"))[n]->AsObject(), Ma[V->AsObject()->GetIntegerField(TEXT("mat"))]); D->Teile.Add(K); D->Strecke.Add(s); }
	const bool bOk = Sichern(D); UE_LOG(LogKzE, Display, TEXT("RENNEN: %d Teile, gespeichert %d"), D->Teile.Num(), bOk); return bOk ? 0 : 3;
}

/* ---------- Regen, Schirme, Kreise, Säulen und Pfeile ---------- */
static UMaterial* RegenStoff()
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_Regen")); M->SetShadingModel(MSM_Unlit); M->BlendMode = BLEND_Translucent; M->TwoSided = true; auto* D = M->GetEditorOnlyData(); D->EmissiveColor.Connect(0, Code(M, FString(TEXT("float3 q=Rf.rgb;")) + TON + TEXT("return q;"), CMOT_Float3, { { TEXT("Rf"), Mess(M, TEXT("RegenF")) } }));
	D->Opacity.Connect(0, Code(M, TEXT("float q=U.x*2.-1.,w=Z*.01;return .25*(1.-q*q*.6)*smoothstep(.6,2.5,w)*(1.-smoothstep(9.,19.,w))*lerp(.25,1.,U.y);"), CMOT_Float1, { { TEXT("U"), Uvs(M, 0) }, { TEXT("Z"), Knoten<UMaterialExpressionPixelDepth>(M) } }));
	auto* We = Farbe(M, TEXT("Weg"), FLinearColor(0, 0, 0, 1)); auto* Wa = Knoten<UMaterialExpressionMultiply>(M); Wa->A.Connect(4, We); Wa->ConstB = 1;
	D->WorldPositionOffset.Connect(0, Code(M, TEXT("float ry=frac(R.x*511.17+R.y*773.31),w=frac(R.x*1291.7+R.y*397.3);float3 B=float3(38,24,38);float3 p=(frac(float3(R.x,ry,R.y)+W.xyz/B)-.5)*B;float3 r=L.xyz;r=r.xzy;float3 m=p.xzy+r*U.y;float3 s=cross(normalize(r+float3(0,0,-.0001)),normalize(m));s/=max(length(s),.001);float z=max(.3,dot(m,ResolvedView.ViewForward));float h=max(.55*z/(ResolvedView.ViewSizeAndInvSize.y*.5*ResolvedView.ViewToClip[1][1]),.0055);return w<=Wa?(O-P)+(m+s*(U.x*2.-1.)*h)*100.:O-P;"), CMOT_Float3, { { TEXT("P"), Ecke(M) }, { TEXT("O"), Ursprung(M) }, { TEXT("U"), Uvs(M, 0) }, { TEXT("R"), Uvs(M, 1) }, { TEXT("W"), We }, { TEXT("Wa"), Wa }, { TEXT("L"), Farbe(M, TEXT("Rel"), FLinearColor(0, -.4, 0, 0)) } })); Fertig(M); return M;
}
static UMaterial* ZeichenStoff() // Schild, das immer zur Kamera schaut
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_Zeichen")); M->SetShadingModel(MSM_Unlit); M->BlendMode = BLEND_Translucent; M->TwoSided = true; auto* D = M->GetEditorOnlyData(); auto* T = Knoten<UMaterialExpressionTextureSampleParameter2D>(M); T->ParameterName = TEXT("Bild"); T->Texture = Weiss(); T->SamplerType = SAMPLERTYPE_Color; T->Coordinates.Connect(0, Code(M, TEXT("return float2(U.x,1.-U.y);"), CMOT_Float2, { { TEXT("U"), Uvs(M, 0) } }));
	auto* E = Code(M, FString(TEXT("float3 q=K.rgb/max(K.a,.02);")) + TON + TEXT("return q;"), CMOT_Float3, { { TEXT("K"), T } }); E->Inputs[0].Input.Connect(5, T); D->EmissiveColor.Connect(0, E); D->Opacity.Connect(4, T);
	D->WorldPositionOffset.Connect(0, Code(M, TEXT("float2 q=(U-.5)*G*100.;return O+ResolvedView.ViewRight*q.x+ResolvedView.ViewUp*q.y-P;"), CMOT_Float3, { { TEXT("P"), Ecke(M) }, { TEXT("O"), Ursprung(M) }, { TEXT("G"), Zahl(M, TEXT("Groesse"), 1.5) }, { TEXT("U"), Uvs(M, 0) } })); Fertig(M); return M;
}
/* Kirschblüten in der Luft: kleine Blätter, die um die Kamera herum taumeln */
static UMaterial* BluetenStoff()
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_Bluete")); M->SetShadingModel(MSM_Unlit); M->BlendMode = BLEND_Masked; M->OpacityMaskClipValue = .5; M->TwoSided = true; auto* D = M->GetEditorOnlyData(); auto* Uh = Zahl(M, TEXT("Uhr"), 0); const FString A = TEXT("float4 a=float4(R.x,frac(R.x*511.17+R.y*773.31),R.y,frac(R.x*1291.7+R.y*397.3));"), F = A + TEXT("float2 v=float2(T*(1.1+a.w*2.2)+a.x*40.,T*(1.6+a.y*2.4)+a.z*40.),u=U-.5;float s=sin(v.x),o=cos(v.x);u=float2(o*u.x+s*u.y,o*u.y-s*u.x);u.y/=.28+.62*abs(sin(v.y));");
	D->EmissiveColor.Connect(0, Code(M, F + TEXT("float3 q=lerp(float3(1.,.4,.57),float3(1.,.74,.84),a.y+u.x*.6)*H.rgb;") + TON + TEXT("return q;"), CMOT_Float3, { { TEXT("T"), Uh }, { TEXT("U"), Uvs(M, 0) }, { TEXT("R"), Uvs(M, 1) }, { TEXT("H"), Farbe(M, TEXT("Hell"), FLinearColor::White) } }));
	D->OpacityMask.Connect(0, Code(M, F + TEXT("return length(u)>.47||u.x>.3+abs(u.y)*.8?0.:1.;"), CMOT_Float1, { { TEXT("T"), Uh }, { TEXT("U"), Uvs(M, 0) }, { TEXT("R"), Uvs(M, 1) } }));
	auto* We = Farbe(M, TEXT("Weg"), FLinearColor(0, 0, 0, 1)); auto* Wa = Knoten<UMaterialExpressionMultiply>(M); Wa->A.Connect(4, We); Wa->ConstB = 1;
	D->WorldPositionOffset.Connect(0, Code(M, A + TEXT("if(frac(a.w*13.7)>Wa-.001)return O-P;float3 B=float3(58.,21.,58.),c=W.xyz,p=a.xyz*B+float3(1.7,-1.35,.8)*T*(.7+.6*a.w);p.x+=sin(T*1.7+a.w*50.)*.9;p.z+=cos(T*1.3+a.w*70.)*.9;p-=c;p=p-B*floor(p/B)-B*float3(.5,.34,.5);float3 m=p.xzy;float z=dot(m,ResolvedView.ViewForward);float g=.24*smoothstep(1.,4.,z);float2 q=(U-.5)*g;return (O-P)+(m+ResolvedView.ViewRight*q.x+ResolvedView.ViewUp*q.y)*100.;"), CMOT_Float3, { { TEXT("P"), Ecke(M) }, { TEXT("O"), Ursprung(M) }, { TEXT("U"), Uvs(M, 0) }, { TEXT("R"), Uvs(M, 1) }, { TEXT("W"), We }, { TEXT("Wa"), Wa }, { TEXT("T"), Uh } })); Fertig(M); return M;
}
/* Reifenspuren: jedes Stück ist ein Viereck. Zahlen: Kante vorn (x, z), Weg (x, y, z), Kante hinten (x, z), Deckung vorn und hinten */
static UMaterial* SpurStoff()
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_Spur")); M->SetShadingModel(MSM_Unlit); M->BlendMode = BLEND_Translucent; M->TwoSided = true; bool b = false; M->SetMaterialUsage(b, MATUSAGE_InstancedStaticMeshes); auto* D = M->GetEditorOnlyData(); D->EmissiveColor.Connect(0, Code(M, TEXT("return float3(.012,.012,.014);"), CMOT_Float3, {}));
	D->Opacity.Connect(0, Code(M, TEXT("return saturate(lerp(A,B,U.y));"), CMOT_Float1, { { TEXT("U"), Uvs(M, 0) }, { TEXT("A"), Wert(M, 7) }, { TEXT("B"), Wert(M, 8) } }));
	TArray<TPair<FName, UMaterialExpression*>> L = { { TEXT("P"), Ecke(M) }, { TEXT("O"), Ursprung(M) }, { TEXT("U"), Uvs(M, 0) }, { TEXT("K"), Knoten<UMaterialExpressionCameraPositionWS>(M) } }; for (int32 i = 0; i < 9; i++) L.Add({ *FString::Printf(TEXT("W%d"), i), Wert(M, i) });
	D->WorldPositionOffset.Connect(0, Code(M, TEXT("if(W7+W8<=0.)return O-P;float s=U.x<.5?1.:-1.;float3 q=O+(U.y<.5?float3(W0,W1,0)*s:float3(W2,W4,W3)+float3(W5,W6,0)*s)*100.;q+=(K-q)*.004;return q-P;"), CMOT_Float3, L)); Fertig(M); return M;
}
/* Lichter der Nacht. Alle werden zum Bild dazugezählt */
static UMaterial* NachtStoff(const TCHAR* N, int32 Art) // 0 = Lichtpunkt, 1 = Lichtfleck am Boden, 2 = Strahl vom Leuchtturm, 3 = Lichtkegel und Wellen, 4 = Balken an der Bühne
{
	UMaterial* M = Neu<UMaterial>(N); M->SetShadingModel(MSM_Unlit); M->TwoSided = true; if (Art < 4) M->BlendMode = BLEND_Additive; if (Art != 1) M->bUseTranslucencyVertexFog = false; bool b = false; M->SetMaterialUsage(b, MATUSAGE_InstancedStaticMeshes); auto* D = M->GetEditorOnlyData(); auto* K = Knoten<UMaterialExpressionCameraPositionWS>(M); auto* U = Uvs(M, 0);
	const TArray<TPair<FName, UMaterialExpression*>> C = { { TEXT("A"), Wert(M, 0) }, { TEXT("B"), Wert(M, 1) }, { TEXT("C"), Wert(M, 2) } }; auto Mit = [&C](TArray<TPair<FName, UMaterialExpression*>> L) { TArray<TPair<FName, UMaterialExpression*>> Q = C; Q.Append(L); return Q; };
	if (Art == 0)
	{
		D->EmissiveColor.Connect(0, Code(M, FString(TEXT("float r=length(U-.5)*2.,a=r<.16?lerp(1.,.62,r/.16):r<.45?lerp(.62,.17,(r-.16)/.29):lerp(.17,0.,saturate((r-.45)/.55));float3 q=min(float3(A,B,C),1.)*pow(a*S,1.8);")) + TON + TEXT("return q*step(.0005,a*S);"), CMOT_Float3, Mit({ { TEXT("U"), U }, { TEXT("S"), Zahl(M, TEXT("Staerke"), 1) } })));
		D->WorldPositionOffset.Connect(0, Code(M, TEXT("float s=G*(F>.5?1./ResolvedView.ViewToClip[1][1]:1.)*100.;float2 q=(U-.5)*s;return O+ResolvedView.ViewRight*q.x+ResolvedView.ViewUp*q.y-P;"), CMOT_Float3, { { TEXT("P"), Ecke(M) }, { TEXT("O"), Ursprung(M) }, { TEXT("G"), Wert(M, 3) }, { TEXT("U"), U }, { TEXT("F"), Zahl(M, TEXT("Fern"), 1) } }));
	}
	else if (Art == 1)
	{
		D->EmissiveColor.Connect(0, Code(M, FString(TEXT("float r=length(U-.5)*2.,a=r<.35?lerp(.95,.55,r/.35):r<.7?lerp(.55,.16,(r-.35)/.35):lerp(.16,0.,saturate((r-.7)/.3));float3 q=min(float3(A,B,C)*pow(max(V,0.),2.2)*1.35,1.)*pow(a*.6,1.65)*float3(.52,.5,.9);")) + TON + TEXT("return q*step(.001,a);"), CMOT_Float3, Mit({ { TEXT("U"), U }, { TEXT("V"), Knoten<UMaterialExpressionVertexColor>(M) } })));
		D->WorldPositionOffset.Connect(0, Code(M, TEXT("return (K-P)*.004;"), CMOT_Float3, { { TEXT("P"), Ecke(M) }, { TEXT("K"), K } })); // ein Stück zur Kamera, damit er nicht mit der Straße flimmert
	}
	else if (Art == 2)
	{
		auto* Ri = Farbe(M, TEXT("Ri"), FLinearColor(1, 0, 0, 0)); auto* Ra = Farbe(M, TEXT("Ende"), FLinearColor(300, 0, 0, 0));
		D->EmissiveColor.Connect(0, Code(M, TEXT("float weg=A,sig=B,ende=E.x;float3 p=O+R.xyz*weg*100.;float3 v=K-p;float d=length(v)*.01,c=dot(R.xyz,normalize(v));float streu=min(.75/pow(1.25-c,1.5),1.05);float a=E.y*.13*streu*pow(.6/sig,.62)*exp(-weg/210.)*(1.-smoothstep(ende-sig*2.,ende+sig,weg))*(1.-smoothstep(180.,300.,weg))*smoothstep(sig*.6,sig*3.5,d);float2 q=(U-.5)*5.;return float3(1.,.8,.46)*max(0.,exp(-dot(q,q)*.5)-.044)*a*.9;"), CMOT_Float3, Mit({ { TEXT("U"), U }, { TEXT("O"), Ursprung(M) }, { TEXT("R"), Ri }, { TEXT("E"), Ra }, { TEXT("K"), K } })));
		D->WorldPositionOffset.Connect(0, Code(M, TEXT("float2 q=(U-.5)*500.*B;return O+R.xyz*A*100.+ResolvedView.ViewRight*q.x+ResolvedView.ViewUp*q.y-P;"), CMOT_Float3, Mit({ { TEXT("P"), Ecke(M) }, { TEXT("U"), U }, { TEXT("O"), Ursprung(M) }, { TEXT("R"), Ri } })));
	}
	else if (Art == 3) D->EmissiveColor.Connect(0, Code(M, FString(TEXT("float3 q=min(F.rgb*V.x,1.)*pow(S,1.5);")) + TON + TEXT("return q*step(.0005,V.x*S);"), CMOT_Float3, { { TEXT("V"), Knoten<UMaterialExpressionVertexColor>(M) }, { TEXT("F"), Farbe(M, TEXT("Farbe"), FLinearColor::White) }, { TEXT("S"), Zahl(M, TEXT("Deckung"), .3) } }));
	else D->EmissiveColor.Connect(0, Code(M, FString(TEXT("float3 q=float3(A,B,C);")) + TON + TEXT("return q;"), CMOT_Float3, C));
	Fertig(M); return M;
}
/* Filter vom Fotomodus, gerechnet wie im Browser */
static UMaterial* FilterStoff()
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_Filter")); M->MaterialDomain = MD_PostProcess; M->BlendableLocation = BL_SceneColorAfterTonemapping; auto* S = Knoten<UMaterialExpressionSceneTexture>(M); S->SceneTextureId = PPI_PostProcessInput0;
	M->GetEditorOnlyData()->EmissiveColor.Connect(0, Code(M, TEXT("float3 c=saturate(I.rgb);if(A>2.5){c=dot(c,float3(.2126,.7152,.0722));c=saturate((c-.5)*1.15+.5);}else if(A>1.5){float3 s=saturate(float3(dot(c,float3(.393,.769,.189)),dot(c,float3(.349,.686,.168)),dot(c,float3(.272,.534,.131))));c=lerp(c,s,.45);float l=dot(c,float3(.213,.715,.072));c=saturate(lerp(l.xxx,c,1.2));c=saturate((c-.5)*.95+.5);c=saturate(c*1.04);}else if(A>.5){float l=dot(c,float3(.213,.715,.072));c=saturate(lerp(l.xxx,c,1.4));c=saturate((c-.5)*1.08+.5);}return c;"), CMOT_Float3, { { TEXT("I"), S }, { TEXT("A"), Zahl(M, TEXT("Art"), 0) } }));
	Fertig(M); return M;
}
static void Leg(FJsonObject& O, const TCHAR* K, const TArray<float>& A) { while (Roh.Num() % 16) Roh.Add(0); O.SetNumberField(K, Roh.Num()); Roh.Append(reinterpret_cast<const uint8*>(A.GetData()), A.Num() * 4); }
static void NachtNetze(UKzWegDaten* D)
{
	const TArray<float> Uq = { 0, 0, 1, 0, 1, 1, 0, 1 }, Nh = { 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1 }, No = { 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0 }, Pq = { -.5f, -.5f, 0, .5f, -.5f, 0, .5f, .5f, 0, -.5f, .5f, 0 }; const TArray<uint32> Iq = { 0, 1, 2, 0, 2, 3 };
	D->Punkt = Netz(TEXT("W_Punkt"), *Eigen(Pq, Nh, Uq, Iq), NachtStoff(TEXT("M_Punkt"), 0)); D->MFleck = NachtStoff(TEXT("M_Fleck"), 1); D->Fleck = Netz(TEXT("W_Fleck"), *Eigen({ -.5f, 0, .5f, .5f, 0, .5f, .5f, 0, -.5f, -.5f, 0, -.5f }, No, Uq, Iq), D->MFleck); D->Strahl = Netz(TEXT("W_Strahl"), *Eigen(Pq, Nh, Uq, Iq), NachtStoff(TEXT("M_Strahl"), 2)); D->MBalken = NachtStoff(TEXT("M_Balken"), 4); D->MFilter = FilterStoff(); UMaterial* Ke = NachtStoff(TEXT("M_Kegel"), 3);
	{ TArray<float> P, N, U, C; TArray<uint32> I; constexpr int32 Rn = 14, Hn = 8; for (int32 h = 0; h <= Hn; h++) for (int32 i = 0; i <= Rn; i++) { const float v = (float)h / Hn, r = FMath::Lerp(.12f, 1.7f, v), y = -26 * v, w = i * 2 * UE_PI / Rn, f = FMath::Pow(FMath::Clamp(1 + y / 14, 0.f, 1.f), 1.6f); P.Append({ sinf(w) * r, y, cosf(w) * r }); N.Append({ sinf(w), 0, cosf(w) }); U.Append({ 0, 0 }); C.Append({ f, f, f }); } for (uint32 h = 0; h < Hn; h++) for (uint32 i = 0; i < Rn; i++) { const uint32 a = h * (Rn + 1) + i, b = a + Rn + 1; I.Append({ a, b, a + 1, b, b + 1, a + 1 }); } auto O = Eigen(P, N, U, I); Leg(*O, TEXT("c"), C); D->Kegel = Netz(TEXT("W_Kegel"), *O, Ke); }
	{ TArray<float> P, N, U; TArray<uint32> I; for (uint32 i = 0; i <= 48; i++) for (const float R : { .94f, 1.f }) { const float w = i * UE_PI / 24; P.Append({ cosf(w) * R, 0, sinf(w) * R }); N.Append({ 0, 1, 0 }); U.Append({ 0, 0 }); } for (uint32 i = 0; i < 48; i++) I.Append({ i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3 }); D->Welle = Netz(TEXT("W_Welle"), *Eigen(P, N, U, I), Ke); }
}
/* Laternen, Lichtflecken und Riesenrad dieser Karte */
static bool NachtDaten(UKzInselDaten* D, UMaterialInterface* RadStoffM)
{
	FString T; TSharedPtr<FJsonObject> J; UKzWegDaten* W = AusInsel<UKzWegDaten>(TEXT("WegDaten")); if (!W || !FFileHelper::LoadFileToString(T, *(Quelle() / TEXT("nacht.json"))) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J)) return false; auto L = [](const FJsonObject& O, const TCHAR* K) { TArray<float> A; for (const auto& V : O.GetArrayField(K)) A.Add(V->AsNumber()); return A; };
	{ const auto O = J->GetObjectField(TEXT("punkte")); const TArray<float> P = L(*O, TEXT("p")), C = L(*O, TEXT("c")), G = L(*O, TEXT("g")); for (int32 i = 0; i < G.Num(); i++) { D->Punkte.Add(FVector4f(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], G[i] * 4.6f)); D->PunktFarben.Add(FLinearColor(C[i * 3], C[i * 3 + 1], C[i * 3 + 2])); } }
	const auto O = J->GetObjectField(TEXT("flecken")); const TArray<float> P = L(*O, TEXT("p")), C = L(*O, TEXT("c")), U = L(*O, TEXT("u")); struct FStueck { TArray<float> P, N, U, C; TArray<uint32> I; }; TMap<FIntPoint, FStueck> Ka; int32 Nr = 0;
	for (int32 q = 0; q * 12 + 11 < P.Num(); q++)
	{
		const float* E = &P[q * 12], * F = &C[q * 12]; const float B = FMath::Abs(E[3] - E[0]); if (U[q * 8] < .01f && U[q * 8 + 2] > .99f) { // ein ganzer Kreis: der verschwindet, wenn man die Laterne umfährt
 D->Flecken.Add(FVector4f((E[0] + E[6]) / 2, E[1], (E[2] + E[8]) / 2, B)); D->FleckFarben.Add(FLinearColor(F[0], F[1], F[2]) * (1 / 1.35f)); continue; }
		FStueck& S = Ka.FindOrAdd(FIntPoint(FMath::FloorToInt32(E[0] / 220), FMath::FloorToInt32(E[2] / 220))); const uint32 a = S.P.Num() / 3; for (int32 k = 0; k < 4; k++) { S.P.Append({ E[k * 3], E[k * 3 + 1], E[k * 3 + 2] }); S.N.Append({ 0, 1, 0 }); S.U.Append({ U[q * 8 + k * 2], U[q * 8 + k * 2 + 1] }); for (int32 c = 0; c < 3; c++) S.C.Add(FMath::Pow(FMath::Clamp(F[k * 3 + c] / 1.35f, 0.f, 1.f), 1 / 2.2f)); } S.I.Append({ a, a + 1, a + 2, a, a + 2, a + 3 });
	}
	for (auto& K : Ka) { auto E = Eigen(K.Value.P, K.Value.N, K.Value.U, K.Value.I); Leg(*E, TEXT("c"), K.Value.C); D->FleckNetze.Add(Netz(FString::Printf(TEXT("N_Fleck_%d"), Nr++), *E, W->MFleck)); } { const auto& A = J->GetArrayField(TEXT("turm")); D->Turm = FVector(A[0]->AsNumber(), A[1]->AsNumber(), A[2]->AsNumber()); }
	const TSharedPtr<FJsonObject>* R; if (J->TryGetObjectField(TEXT("rad"), R)) { const TArray<float> Rp = L(**R, TEXT("p")); TArray<float> Rc = L(**R, TEXT("c")), N, Ru; N.Init(.577f, Rp.Num()); Ru.Init(0, Rp.Num() / 3 * 2); TArray<uint32> I; for (const auto& V : (*R)->GetArrayField(TEXT("i"))) I.Add((uint32)V->AsNumber()); const TArray<float> Fa = L(**R, TEXT("farbe")); for (int32 i = 0; i < Rc.Num(); i++) Rc[i] = FMath::Pow(FMath::Clamp(Rc[i] * Fa[i % 3], 0.f, 1.f), 1 / 2.2f); auto E = Eigen(Rp, N, Ru, I); Leg(*E, TEXT("c"), Rc); D->RadLicht = Netz(TEXT("N_Rad"), *E, RadStoffM); }
	UE_LOG(LogKzE, Display, TEXT("NACHT: %d Punkte, %d einzelne Flecken, %d Fleckennetze, Riesenrad %d"), D->Punkte.Num(), D->Flecken.Num(), D->FleckNetze.Num(), D->RadLicht != nullptr); return true;
}
static int32 Wege()
{
	Roh.Reset(); FString T; TSharedPtr<FJsonObject> J; FFileHelper::LoadFileToString(T, *(FPaths::ProjectDir() / TEXT("Export/schirm.json"))); if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J)) return 1; UKzWegDaten* D = Neu<UKzWegDaten>(TEXT("WegDaten")); D->Sammlung = Sammlung(); D->Spiegel = SpiegelZiel();
	{ TArray<float> P, N, U, U2; TArray<uint32> I; FRandomStream R(41); for (uint32 k = 0; k < 5600; k++) { const float x = R.FRand(), z = R.FRand(), y = R.FRand(); for (int32 e = 0; e < 4; e++) { const float cx = e == 1 || e == 2, cy = e > 1; P.Append({ x + cx * .01f, y + cy * .01f, z }); N.Append({ 0, 1, 0 }); U.Append({ cx, cy }); U2.Append({ x, z }); } I.Append({ k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3 }); } auto O = Eigen(P, N, U, I); while (Roh.Num() % 16) Roh.Add(0); O->SetNumberField(TEXT("u2"), Roh.Num()); Roh.Append(reinterpret_cast<const uint8*>(U2.GetData()), U2.Num() * 4); D->Tropfen = Netz(TEXT("W_Tropfen"), *O, RegenStoff()); }
	{ auto L = [&J](const TCHAR* K) { TArray<float> A; for (const auto& V : J->GetArrayField(K)) A.Add(V->AsNumber()); return A; }; const TArray<float> P = L(TEXT("P")), N = L(TEXT("N")), C = L(TEXT("C")); TArray<uint32> I; for (const auto& V : J->GetArrayField(TEXT("I"))) I.Add((uint32)V->AsNumber()); TArray<float> U; U.Init(0, P.Num() / 3 * 2); auto O = Eigen(P, N, U, I); while (Roh.Num() % 16) Roh.Add(0); O->SetNumberField(TEXT("c"), Roh.Num()); Roh.Append(reinterpret_cast<const uint8*>(C.GetData()), C.Num() * 4); const FMat Q{ true, false, false, false, true, false, true, false, false }; UMaterial* G = LoadObject<UMaterial>(nullptr, *FKzKarte::Pfad(false, *Q.Name()), nullptr, LOAD_NoWarn | LOAD_Quiet); D->Schirm = Netz(TEXT("W_Schirm"), *O, G ? G : Grundstoff(Q)); }
	UMaterial* Rs = HellStoff(TEXT("M_Kreis"), 2), * Ss = HellStoff(TEXT("M_Saeule"), 3); auto Scheibe = [&](const TCHAR* Na, float R0, float R1) { TArray<float> P, N, U; TArray<uint32> I; for (uint32 i = 0; i <= 48; i++) for (const float R : { R0, R1 }) { const float w = i * UE_PI / 24; P.Append({ cosf(w) * R, 0, sinf(w) * R }); N.Append({ 0, 1, 0 }); U.Append({ 0, 0 }); } for (uint32 i = 0; i < 48; i++) I.Append({ i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3 }); return Netz(Na, *Eigen(P, N, U, I), Rs); };
	auto Rohr = [&](const TCHAR* Na, float R, float H, int32 Z) { TArray<float> P, N, U; TArray<uint32> I; for (int32 i = 0; i <= Z; i++) for (int32 k = 0; k < 2; k++) { const float w = i * 2 * UE_PI / Z; P.Append({ cosf(w) * R, k * H, sinf(w) * R }); N.Append({ cosf(w), 0, sinf(w) }); U.Append({ 0, k ? 0.f : 1.f }); } for (uint32 i = 0; i < (uint32)Z; i++) I.Append({ i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3 }); return Netz(Na, *Eigen(P, N, U, I), Ss); };
	D->Ring = Scheibe(TEXT("W_Ring"), 2.95f, 3.4f); D->Innen = Scheibe(TEXT("W_Innen"), .01f, 2.95f); D->SaeuleA = Rohr(TEXT("W_SaeuleA"), 3.1f, 46, 28); D->SaeuleN = Rohr(TEXT("W_SaeuleN"), 2.2f, 60, 24);
	{ const float S[6][2] = { { 0, 1.5f }, { 1.45f, .1f }, { 1.45f, -1.15f }, { 0, .3f }, { -1.45f, -1.15f }, { -1.45f, .1f } }; TArray<float> P, N, U; const float w = UE_PI / 2 - .75f; for (const auto& Q : S) { P.Append({ Q[0], Q[1] * cosf(w) + 1.05f, Q[1] * sinf(w) }); N.Append({ 0, sinf(w), -cosf(w) }); U.Append({ 0, 0 }); } D->Pfeil = Netz(TEXT("W_Pfeil"), *Eigen(P, N, U, { 0, 1, 3, 0, 3, 5, 1, 2, 3, 5, 3, 4 }), Rs); }
	D->Zeichen = Netz(TEXT("W_Zeichen"), *Eigen({ -.5f, -.5f, 0, .5f, -.5f, 0, .5f, .5f, 0, -.5f, .5f, 0 }, { 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1 }, { 0, 0, 1, 0, 1, 1, 0, 1 }, { 0, 1, 2, 0, 2, 3 }), ZeichenStoff()); NachtNetze(D);
	{ TArray<float> P, N, U, U2; TArray<uint32> I; FRandomStream R(31); for (uint32 k = 0; k < 2600; k++) { const float x = R.FRand(), z = R.FRand(), y = R.FRand(); for (int32 e = 0; e < 4; e++) { const float cx = e == 1 || e == 2, cy = e > 1; P.Append({ x + cx * .01f, y + cy * .01f, z }); N.Append({ 0, 1, 0 }); U.Append({ cx, cy }); U2.Append({ x, z }); } I.Append({ k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3 }); } auto O = Eigen(P, N, U, I); Leg(*O, TEXT("u2"), U2); D->Bluete = Netz(TEXT("W_Bluete"), *O, BluetenStoff()); }
	D->Spur = Netz(TEXT("W_Spur"), *Eigen({ -.5f, 0, -.5f, .5f, 0, -.5f, .5f, 0, .5f, -.5f, 0, .5f }, { 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0 }, { 0, 0, 1, 0, 1, 1, 0, 1 }, { 0, 1, 2, 0, 2, 3 }), SpurStoff());
	const bool bOk = Sichern(D); UE_LOG(LogKzE, Display, TEXT("WEGE: gespeichert %d, %d Wetterwerte"), bOk, D->Sammlung->VectorParameters.Num()); return bOk ? 0 : 3;
}
int32 UKzEinbauCommandlet::Main(const FString& Pa)
{
	bMi = Pa.Contains(TEXT("KzMiami")); if (Pa.Contains(TEXT("KzWege"))) return Wege(); if (Pa.Contains(TEXT("KzGarage"))) return Garage(); if (Pa.Contains(TEXT("KzAutos"))) return Autos(); if (Pa.Contains(TEXT("KzRennen"))) return Rennen();
	if (Pa.Contains(TEXT("KzLeben"))) return Leben();
	const FString E = Quelle(); FString T; TSharedPtr<FJsonObject> J; FFileHelper::LoadFileToString(T, *(E / TEXT("kopf.json"))); if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J) || !FFileHelper::LoadFileToArray(Roh, *(E / TEXT("daten.bin")))) return 1;
	TArray<UTexture2D*> Bi; for (const auto& V : J->GetArrayField(TEXT("tex"))) { const auto O = V->AsObject(); Bi.Add(Bild(FString::Printf(TEXT("T_%d"), Bi.Num()), O->GetIntegerField(TEXT("w")), O->GetIntegerField(TEXT("h")), Stueck<uint8>(O->GetNumberField(TEXT("off"))), O->GetIntegerField(TEXT("wdh")) != 0, O->GetIntegerField(TEXT("srgb")) != 0, false)); }
	J->GetArrayField(TEXT("mats"))[0]->AsObject()->SetNumberField(TEXT("nass"), 3); UMaterial* Fuji = nullptr; if (!bMi) { FMat Q{ true, false, false, false, true, false, false, false, false }; Q.Nass = 4; Fuji = Grundstoff(Q); }
	const TArray<UMaterialInterface*> Ma = Stoffe(*J, Bi, TEXT("MI"), bMi);
	UMaterial* Rl = nullptr; if (bMi) { const FMat Q{ true, false, false, false, true, false, false, false, true }; Rl = LoadObject<UMaterial>(nullptr, *FKzKarte::Pfad(false, *Q.Name()), nullptr, LOAD_NoWarn | LOAD_Quiet); if (!Rl) Rl = Grundstoff(Q); }
	const auto& Ne = J->GetArrayField(TEXT("netze")); TMap<FString, UStaticMesh*> Fe; auto Hol = [&](const FJsonObject& O) { const int32 n = O.GetIntegerField(TEXT("netz")), m = O.GetIntegerField(TEXT("mat")); const auto Q = Ne[n]->AsObject(); const FString K = FString::Printf(TEXT("S_%d_%d"), n, m); uint32 Cr = Q->GetIntegerField(TEXT("v")); { const int32 v = Cr, i = Q->GetIntegerField(TEXT("i")); const TPair<const TCHAR*, int32> L[5] = { { TEXT("p"), v * 12 }, { TEXT("n"), v * 12 }, { TEXT("c"), v * 12 }, { TEXT("u"), v * 8 }, { TEXT("ix"), i * 4 } }; for (const auto& P : L) Cr = FCrc::MemCrc32(Stueck<uint8>(Q->GetNumberField(P.Key)), P.Value, Cr); } // gleiche Netze nur einmal
		UStaticMesh*& S = Fe.FindOrAdd(FString::Printf(TEXT("%u_%d_%d"), Cr, Q->GetIntegerField(TEXT("i")), m)); if (!S) S = Netz(O.HasField(TEXT("fern")) ? TEXT("S_Fuji") : K, *Q, O.HasField(TEXT("fern")) ? Fuji : Ma[m]); return S; };
	UKzInselDaten* D = Neu<UKzInselDaten>(TEXT("InselDaten")); D->Himmel = Himmel(); D->Umgebung = Umgebung(0); D->UmgebungA = Umgebung(1); D->UmgebungN = Umgebung(2); D->Wasser = Wasser(*J->GetObjectField(TEXT("welt"))); if (!NachtDaten(D, Rl)) { UE_LOG(LogKzE, Error, TEXT("nacht.json oder WegDaten fehlen")); return 5; }
	for (const auto& V : J->GetArrayField(TEXT("teile")))
	{
		const auto O = V->AsObject(); FKzTeil K; K.Netz = Hol(*O); K.bWolke = O->GetIntegerField(TEXT("mat")) == 0; double n; const auto Mt = J->GetArrayField(TEXT("mats"))[O->GetIntegerField(TEXT("mat"))]->AsObject(); K.bSchatten = !O->HasField(TEXT("fern")) && Mt->GetNumberField(TEXT("tr")) == 0 && Mt->GetStringField(TEXT("art")) != TEXT("Basic") && O->GetIntegerField(TEXT("mat")) != 0; O->TryGetStringField(TEXT("dyn"), K.Ding); { double Wt = 0; if (O->TryGetNumberField(TEXT("weit"), Wt) && Wt > 0) K.Weit = Wt + (O->HasField(TEXT("n")) ? 40 : 90); else if (bMi && !K.Ding.IsEmpty()) K.Weit = 460; }
		if (O->TryGetNumberField(TEXT("n"), n)) { const float* X = Stueck<float>(O->GetNumberField(TEXT("x"))), * F = Stueck<float>(O->GetNumberField(TEXT("f"))); for (int32 i = 0; i < (int32)n; i++) K.Orte.Add(Kz::MatrixNachUnreal(X + i * 16)); if (O->GetIntegerField(TEXT("ic"))) K.Farben.Append(F, (int32)n * 3); } D->Teile.Add(K);
	}
	if (J->HasField(TEXT("bewegt"))) { for (const auto& V : J->GetArrayField(TEXT("bewegt"))) { const auto O = V->AsObject(); FKzBeweg B; B.Netz = Hol(*O); B.Art = O->GetStringField(TEXT("art")); B.Nr = O->GetIntegerField(TEXT("i")); B.Zahl = O->GetIntegerField(TEXT("n")); B.bSchatten = O->GetIntegerField(TEXT("s")) != 0; for (const auto& Q : O->GetArrayField(TEXT("P"))) B.P.Add(Q->AsNumber()); const TArray<TSharedPtr<FJsonValue>>* F; if (O->TryGetArrayField(TEXT("F"), F)) for (const auto& Q : *F) B.Farben.Add(Q->AsNumber()); D->Beweg.Add(B); } for (const auto& V : J->GetArrayField(TEXT("bluete"))) { const auto& Q = V->AsArray(); D->Bluete.Add(FVector3f(Q[0]->AsNumber(), Q[1]->AsNumber(), Q[2]->AsNumber())); } UE_LOG(LogKzE, Display, TEXT("BEWEGT: %d Teile, %d Felder mit Kirschbäumen"), D->Beweg.Num(), D->Bluete.Num()); }
	if (bMi) // Tore und Kreise der alten Garagen
	{
		FKzWelt W; if (!W.Laden(FKzKarte::Daten(true))) return 4; UKzAutoDaten* T2 = Neu<UKzAutoDaten>(TEXT("AutoDaten")); for (const auto& V : J->GetArrayField(TEXT("tore"))) T2->Tore.Add(Hol(*V->AsObject())); Ringe(W, T2, AusInsel<UMaterial>(TEXT("M_Ring")));
		const bool bT = Sichern(T2), bD = Sichern(D); UE_LOG(LogKzE, Display, TEXT("COSTA BRISA: %d Netze, %d Teile, %d Tore, %d Ringe, gespeichert %d %d"), Fe.Num(), D->Teile.Num(), T2->Tore.Num(), T2->Ringe.Num(), bT, bD); return bT && bD ? 0 : 3;
	}
	const auto A = J->GetObjectField(TEXT("auto")); for (const auto& V : A->GetArrayField(TEXT("teile"))) { const auto O = V->AsObject(); if (O->GetIntegerField(TEXT("heck"))) D->Heck.Add(D->Karosserie.Num()); D->Karosserie.Add(Hol(*O)); }
	for (const auto& V : A->GetArrayField(TEXT("raeder"))) { const auto O = V->AsObject(); FKzRad R; R.Netz = Hol(*O); R.Ort = FVector(O->GetNumberField(TEXT("x")), O->GetNumberField(TEXT("y")), O->GetNumberField(TEXT("z"))); R.Sturz = O->GetNumberField(TEXT("sturz")); D->Raeder.Add(R); }
	const bool bOk = Sichern(D); UE_LOG(LogKzE, Display, TEXT("EINGEBAUT: %d Netze, %d Teile, gespeichert %d"), Fe.Num(), D->Teile.Num(), bOk); return bOk ? 0 : 3;
}
