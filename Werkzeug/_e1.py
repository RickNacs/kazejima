import sys; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug'); from er import er
MPC='''Dazu(TEXT("WolkeL"), H(TEXT("aebfd2")) * .62f);
	// Tageszeit: Richtung der Sonne (w = Nacht), Sonnenscheibe, Stärke der Lichter in Fenstern, Schildern und Lampen
	{ FLinearColor S(.46f, .7f, .4f, 0); const float L = FMath::Sqrt(S.R * S.R + S.G * S.G + S.B * S.B); Dazu(TEXT("Sonne"), FLinearColor(S.R / L, S.G / L, S.B / L, 0)); } Dazu(TEXT("Disc"), FLinearColor(.9991f, .9995f, 0, 0)); Dazu(TEXT("Licht1"), FLinearColor(0, 0, .12f, .55f)); Dazu(TEXT("Licht2"), FLinearColor(.82f, .84f, .12f, .34f)); Dazu(TEXT("Lampe"), FLinearColor(.16f, 0, 0, 1)); Dazu(TEXT("Berg"), H(TEXT("6f93bd"))); Dazu(TEXT("Schnee"), FLinearColor::White);
	Dazu(TEXT("SpH"), FLinearColor(.49f, .72f, .96f)); Dazu(TEXT("SpZ"), FLinearColor(.03f, .17f, .7f)); Dazu(TEXT("SpB"), FLinearColor(.17f, .17f, .15f)); Dazu(TEXT("RegenF"), H(TEXT("e3ecf4"))); Dazu(TEXT("RauchF"), FLinearColor::White);'''
HI='''{ TEXT("Sb"), Sb }, { TEXT("Sa"), Sa } })); Fertig(M); return M;'''
er('KazejimaEditor/KzEinbau.cpp',
('Dazu(TEXT("WolkeL"), H(TEXT("aebfd2")) * .62f);',MPC),
# Tonkurve nach oben
('''static const TCHAR* TON = TEXT("q=clamp(q,0.,.96);q=((.59*q-.03)+sqrt(max((.03-.59*q)*(.03-.59*q)+4.*(2.51-2.43*q)*.14*q,0.)))/(2.*(2.51-2.43*q))/.6;"); // hebt die Tonkurve auf: die Farbe kommt genau so auf den Bildschirm
''',''),
('struct FMat { bool bVc,','''static const TCHAR* TON = TEXT("q=clamp(q,0.,.96);q=((.59*q-.03)+sqrt(max((.03-.59*q)*(.03-.59*q)+4.*(2.51-2.43*q)*.14*q,0.)))/(2.*(2.51-2.43*q))/.6;"); // hebt die Tonkurve auf: die Farbe kommt genau so auf den Bildschirm
/* vierter Wert (Alpha) aus der Sammlung */
static UMaterialExpression* Alpha(UMaterial* M, const TCHAR* N) { return Code(M, TEXT("return S.a;"), CMOT_Float1, { { TEXT("S"), Mess(M, N) } }); }
struct FMat { bool bVc,'''),
('int32 Nass = 0; FString Name()','int32 Nass = 0, Nacht = 0; FString Name()'),
('(Nass ? FString::Printf(TEXT("_N%d"), Nass) : FString()); } }; //','(Nass ? FString::Printf(TEXT("_N%d"), Nass) : FString()) + (Nacht ? FString::Printf(TEXT("_L%d"), Nacht) : FString()); } }; // Nacht: 1 = Fenster, 2 = Schilder, 3 = Neonschilder, 4 = Scheinwerfer, 5 = Lampions, 6 = Tafeln vom Treffen, 7 = Leinwände, 8 = Phönix;'),
('''else if (Q.Nass == 4) { D->BaseColor.Connect(0, Code(M, TEXT("return F*(1.-.94*We.x);"), CMOT_Float3, { { TEXT("F"), F }, { TEXT("We"), Mess(M, TEXT("Wetter")) } })); D->EmissiveColor.Connect(0, Code(M, TEXT("return H.rgb*.94*We.x;"), CMOT_Float3, { { TEXT("H"), Mess(M, TEXT("Hor")) }, { TEXT("We"), Mess(M, TEXT("Wetter")) } })); D->Roughness.Connect(0, Zahl(M, TEXT("Rau"), 1)); D->Specular.Connect(0, Zahl(M, TEXT("Glanz"), 0)); }''',
'''else if (Q.Nass == 4) // Fuji: unten verschwindet er im Dunst, oben liegt Schnee
	{
		M->SetShadingModel(MSM_Unlit); D->EmissiveColor.Connect(0, Code(M, FString(TEXT("float3 w=P.xzy*.01,l=w-float3(2715.,0.,-1330.),d=normalize(w-K.xzy*.01),sd=So.xyz;float y=(l.y+2.)/345.,wk=We.x;float3 sky=lerp(Ho.rgb,Ze.rgb,pow(smoothstep(-.02,.6,max(d.y,0.)),.7));float s=max(dot(d,sd),0.);sky+=Gw.rgb*(pow(s,5.)*.16+pow(s,60.)*.3)*(1.-wk);float a=atan2(l.z,l.x),z=sin(a*13.)*.5+sin(a*29.+1.)*.32+sin(a*53.+2.)*.18,k=smoothstep(-.012,.012,y-.5-.085*z);float li=dot(normalize(N.xzy),sd)*.5+.5;float3 q=lerp(Be.rgb,Sn.rgb,k)*lerp(.62,1.1,li);q=lerp(sky,q,smoothstep(.015,.4,y)*lerp(.88,.97,k)*(1.-wk*.94));")) + TON + TEXT("return q;"), CMOT_Float3,
			{ { TEXT("P"), Knoten<UMaterialExpressionWorldPosition>(M) }, { TEXT("K"), Knoten<UMaterialExpressionCameraPositionWS>(M) }, { TEXT("N"), Knoten<UMaterialExpressionVertexNormalWS>(M) }, { TEXT("So"), Mess(M, TEXT("Sonne")) }, { TEXT("Be"), Mess(M, TEXT("Berg")) }, { TEXT("Sn"), Mess(M, TEXT("Schnee")) }, { TEXT("Ho"), Mess(M, TEXT("Hor")) }, { TEXT("Ze"), Mess(M, TEXT("Zen")) }, { TEXT("Gw"), Mess(M, TEXT("Glow")) }, { TEXT("We"), Mess(M, TEXT("Wetter")) } }));
	}'''),
('''	else if (Q.bHell) D->EmissiveColor.Connect(0, F); else {''','''	else if (Q.bHell) D->EmissiveColor.Connect(0, Q.Nacht == 6 ? Code(M, FString(TEXT("float3 q=F*L.x;")) + TON + TEXT("return q;"), CMOT_Float3, { { TEXT("F"), F }, { TEXT("L"), Mess(M, TEXT("Licht2")) } }) : Q.Nacht == 7 ? Code(M, TEXT("return F*L.y;"), CMOT_Float3, { { TEXT("F"), F }, { TEXT("L"), Mess(M, TEXT("Licht2")) } }) : F); else {'''),
('''UMaterialExpression* L = Farbe(M, TEXT("Leucht"), FLinearColor::Black); if (T) L = Mal(L, T); D->EmissiveColor.Connect(0, L); }''','''UMaterialExpression* L = Farbe(M, TEXT("Leucht"), FLinearColor::Black);
		if (Q.Nacht == 1) { auto* Lb = Knoten<UMaterialExpressionTextureSampleParameter2D>(M); Lb->ParameterName = TEXT("LeuchtBild"); Lb->Texture = Weiss(); Lb->SamplerType = SAMPLERTYPE_Color; L = Mal(L, Lb); } else if (T) L = Mal(L, T);
		if (Q.Nacht == 5) L = Code(M, TEXT("return F*U.x*L.x;"), CMOT_Float3, { { TEXT("F"), F }, { TEXT("U"), Knoten<UMaterialExpressionTextureCoordinate>(M) }, { TEXT("L"), Mess(M, TEXT("Lampe")) } }); else if (Q.Nacht) L = Code(M, FString::Printf(TEXT("return F*L.%s;"), Q.Nacht == 1 ? TEXT("x") : Q.Nacht == 2 ? TEXT("y") : Q.Nacht == 8 ? TEXT("z") : Q.Nacht == 3 ? TEXT("z") : TEXT("a")), CMOT_Float3, { { TEXT("F"), L }, { TEXT("L"), Mess(M, Q.Nacht == 8 ? TEXT("Licht2") : TEXT("Licht1")) } });
		D->EmissiveColor.Connect(0, L); }'''),
# Himmel
('n=n.xzy;float3 sd=normalize(float3(.46,.7,.4));','n=n.xzy;float3 sd=So.xyz;float N=Di.z;'),
('c=lerp(c,sunc*2.,smoothstep(.9991,.9995,s)*Sa);','c=lerp(c,sunc*lerp(2.,1.,smoothstep(0.,.3,N)),smoothstep(Di.x,Di.y,s)*Sa);'),
('c*=lerp(1.,.62+.8*f,We.x*smoothstep(.06,.36,y));}float3 q=','c*=lerp(1.,.62+.8*f,We.x*smoothstep(.06,.36,y));}if(N>.5){float3 u=n*170.,g=floor(u);float h=frac(sin(dot(g,float3(12.9,78.2,37.7)))*43758.5);float3 fr=frac(u)-.5;c+=step(.996,h)*smoothstep(.02,.35,n.y)*smoothstep(.34,.05,length(fr))*(.4+.6*frac(h*977.))*smoothstep(.5,.95,N)*(1.-smoothstep(0.,.5,We.x));}float3 q='),
(HI,'''{ TEXT("Sb"), Sb }, { TEXT("Sa"), Sa }, { TEXT("So"), Mess(M, TEXT("Sonne")) }, { TEXT("Di"), Mess(M, TEXT("Disc")) } })); Fertig(M); return M;'''),
# Wasser
('sunc=So.rgb,sd=normalize(float3(.46,.7,.4));','sunc=So.rgb,sd=Sr.xyz;float N=Di.z;'),
('c=lerp(c,float3(.95,.98,1.),foam*.85);','c=lerp(c,float3(.95,.98,1.)*(1.-N*.75),foam*.85);'),
('float3(.13,.17,.085)+skyc','float3(.13,.17,.085)*(1.-N*.8)+skyc'),
('{ TEXT("So"), Mess(M, TEXT("MSonne")) } })); Fertig(M); return M;','{ TEXT("So"), Mess(M, TEXT("MSonne")) }, { TEXT("Sr"), Mess(M, TEXT("Sonne")) }, { TEXT("Di"), Mess(M, TEXT("Disc")) } })); Fertig(M); return M;'),
# Umgebung
('static UTextureCube* Umgebung()\n{\n	UTextureCube* T = Neu<UTextureCube>(TEXT("T_Umgebung")); constexpr int32 B = 128, Ho = 64; const FColor O = FColor::FromHex(TEXT("cfe4ff")), U = FColor::FromHex(TEXT("8c8f62"));',
 '''static UTextureCube* Umgebung(int32 Zeit) // 0 = Tag, 1 = Abend, 2 = Nacht. Oben immer gleich hell, der Himmel wird im Spiel gefärbt; unten so viel dunkler wie zu dieser Zeit
{
	static const TCHAR* Oben[2][3] = { { TEXT("cfe4ff"), TEXT("b7b2e4"), TEXT("5068a6") }, { TEXT("cfe4ff"), TEXT("d3a8e6"), TEXT("5068a6") } }, * Unten[2][3] = { { TEXT("8c8f62"), TEXT("8a6547"), TEXT("2a3348") }, { TEXT("8c8f62"), TEXT("8a5560"), TEXT("33304a") } }; auto L = [](const TCHAR* H) { return FLinearColor(FColor::FromHex(H)); };
	UTextureCube* T = Neu<UTextureCube>(Zeit ? FString::Printf(TEXT("T_Umgebung%d"), Zeit) : FString(TEXT("T_Umgebung"))); constexpr int32 B = 128, Ho = 64; const FColor O = FColor::FromHex(TEXT("cfe4ff")); const FLinearColor Q0 = L(TEXT("cfe4ff")), Q1 = L(Oben[bMi][Zeit]), Q2 = L(Unten[bMi][Zeit]); const FColor U = Zeit ? FLinearColor(Q0.R * Q2.R / Q1.R, Q0.G * Q2.G / Q1.G, Q0.B * Q2.B / Q1.B).ToFColor(true) : FColor::FromHex(TEXT("8c8f62"));'''),
('D->Umgebung = Umgebung();','D->Umgebung = Umgebung(0); D->UmgebungA = Umgebung(1); D->UmgebungN = Umgebung(2);'),
# Stoffe
('O->HasField(TEXT("nass")) ? O->GetIntegerField(TEXT("nass")) : 0 }; UMaterial*& G','O->HasField(TEXT("nass")) ? O->GetIntegerField(TEXT("nass")) : 0, Ni }; UMaterial*& G'),
('const FMat Q{ Z(TEXT("vc")) != 0, Z(TEXT("tex")) >= 0,','''const FLinearColor Le = F(TEXT("leucht")); int32 Ni = O->HasField(TEXT("ni")) ? O->GetIntegerField(TEXT("ni")) : 0; if (!Ni && FMath::IsNearlyEqual(Le.R, .55f, .01f) && FMath::IsNearlyEqual(Le.G, .4976f, .01f) && FMath::IsNearlyEqual(Le.B, .3777f, .01f)) Ni = 4; // Scheinwerfer
		const FMat Q{ Z(TEXT("vc")) != 0, Z(TEXT("tex")) >= 0,'''),
('I->SetVectorParameterValueEditorOnly(FName(TEXT("Farbe")), F(TEXT("farbe"))); I->SetVectorParameterValueEditorOnly(FName(TEXT("Leucht")), F(TEXT("leucht")));','I->SetVectorParameterValueEditorOnly(FName(TEXT("Farbe")), Ni == 6 || Ni == 7 ? FLinearColor::White : F(TEXT("farbe"))); I->SetVectorParameterValueEditorOnly(FName(TEXT("Leucht")), Ni >= 1 && Ni <= 3 ? FLinearColor::White : Ni == 4 ? Le / .55f : Ni == 8 ? Le / .12f : Le); if (Ni == 1) I->SetTextureParameterValueEditorOnly(FName(TEXT("LeuchtBild")), Bi[(int32)Z(TEXT("em"))]);'),
# Spiegel
('float3 ho=float3(.49,.72,.96);float3 e=h>0.?lerp(ho,float3(.03,.17,.7),pow(saturate(h),.6)):lerp(ho*.6,float3(.17,.17,.15),saturate(-h*6.));','float3 ho=SpH.rgb;float3 e=h>0.?lerp(ho,SpZ.rgb,pow(saturate(h),.6)):lerp(ho*.6,SpB.rgb,saturate(-h*6.));'),
('TEXT("return e*(fc*.9+pow(max(V,0.),2.2)*.3);"), CMOT_Float3, {','TEXT("return e*(fc*.9+pow(max(V,0.),2.2)*.3);"), CMOT_Float3, { { TEXT("SpH"), Mess(M, TEXT("SpH")) }, { TEXT("SpZ"), Mess(M, TEXT("SpZ")) }, { TEXT("SpB"), Mess(M, TEXT("SpB")) },'),
('return e*(fc*Kl*.9+F.rgb*U.x*g*(1.-fc));"), CMOT_Float3, Mit({','return e*(fc*Kl*.9+F.rgb*U.x*g*(1.-fc))+F.rgb*U.x*Selbst*(1.-a);"), CMOT_Float3, Mit({ { TEXT("Selbst"), Zahl(M, TEXT("Selbst"), 0) }, { TEXT("SpH"), Mess(M, TEXT("SpH")) }, { TEXT("SpZ"), Mess(M, TEXT("SpZ")) }, { TEXT("SpB"), Mess(M, TEXT("SpB")) },'),
# Schein, Rauch, Regen
('return F.rgb*k*k*A*2.4;"), CMOT_Float3, {','return F.rgb*k*k*A*2.4*L.a/.34;"), CMOT_Float3, { { TEXT("L"), Mess(M, TEXT("Licht2")) },'),
('TEXT("float3 q=float3(A,B,C);")) + TON + TEXT("return q;"), CMOT_Float3, {','TEXT("float3 q=float3(A,B,C);q=A>5.?float3(A-10.,B,C):A>1.?q:q*Rf.rgb;")) + TON + TEXT("return q;"), CMOT_Float3, { { TEXT("Rf"), Mess(M, TEXT("RauchF")) },'),
('Code(M, FString::Printf(TEXT("float3 q=%s;"), *Hex(TEXT("e3ecf4"))) + TON + TEXT("return q;"), CMOT_Float3, {})','Code(M, FString(TEXT("float3 q=Rf.rgb;")) + TON + TEXT("return q;"), CMOT_Float3, { { TEXT("Rf"), Mess(M, TEXT("RegenF")) } })'),
)
