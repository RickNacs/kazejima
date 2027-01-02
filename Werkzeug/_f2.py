import sys; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug'); from er import er
er('Kazejima/KzInselDaten.h',('USTRUCT()\nstruct FKzRad\n','''/* Ein Teil, das sich bewegt. P = Ort und Zahlen für die Bewegung, in Metern mit y nach oben */
USTRUCT()
struct FKzBeweg
{
	GENERATED_BODY()
	UPROPERTY() TObjectPtr<UStaticMesh> Netz;
	UPROPERTY() FString Art;
	UPROPERTY() int32 Nr = 0;
	UPROPERTY() int32 Zahl = 1;
	UPROPERTY() TArray<float> P;
	UPROPERTY() TArray<float> Farben;
	UPROPERTY() bool bSchatten = true;
};
USTRUCT()
struct FKzRad
'''),('	UPROPERTY() TArray<TObjectPtr<UStaticMesh>> Karosserie;\n','	UPROPERTY() TArray<FKzBeweg> Beweg;\n	UPROPERTY() TArray<FVector3f> Bluete; // Felder von 22 m mit Kirschbäumen: i, j, Dichte\n	UPROPERTY() TArray<TObjectPtr<UStaticMesh>> Karosserie;\n'))
er('Kazejima/KzWetter.h',('	UPROPERTY() TObjectPtr<UMaterialInterface> MFilter; // Fotomodus\n','	UPROPERTY() TObjectPtr<UMaterialInterface> MFilter; // Fotomodus\n	UPROPERTY() TObjectPtr<UStaticMesh> Bluete; // Kirschblüten in der Luft\n	UPROPERTY() TObjectPtr<UStaticMesh> Spur; // Reifenspuren\n'))
# Einbau
er('KazejimaEditor/KzEinbau.cpp',
('	if (bMi) // Tore und Kreise der alten Garagen\n','''	if (J->HasField(TEXT("bewegt"))) { for (const auto& V : J->GetArrayField(TEXT("bewegt"))) { const auto O = V->AsObject(); FKzBeweg B; B.Netz = Hol(*O); B.Art = O->GetStringField(TEXT("art")); B.Nr = O->GetIntegerField(TEXT("i")); B.Zahl = O->GetIntegerField(TEXT("n")); B.bSchatten = O->GetIntegerField(TEXT("s")) != 0; for (const auto& Q : O->GetArrayField(TEXT("P"))) B.P.Add(Q->AsNumber()); const TArray<TSharedPtr<FJsonValue>>* F; if (O->TryGetArrayField(TEXT("F"), F)) for (const auto& Q : *F) B.Farben.Add(Q->AsNumber()); D->Beweg.Add(B); } for (const auto& V : J->GetArrayField(TEXT("bluete"))) { const auto& Q = V->AsArray(); D->Bluete.Add(FVector3f(Q[0]->AsNumber(), Q[1]->AsNumber(), Q[2]->AsNumber())); } UE_LOG(LogKzE, Display, TEXT("BEWEGT: %d Teile, %d Felder mit Kirschbäumen"), D->Beweg.Num(), D->Bluete.Num()); }
	if (bMi) // Tore und Kreise der alten Garagen
'''),
# Leinwand mit vier Bildern
('T->SamplerType = SAMPLERTYPE_Color; F = Mal(F, T); }','T->SamplerType = SAMPLERTYPE_Color; F = Mal(F, T); if (Q.Nacht == 9) T->Coordinates.Connect(0, Code(M, TEXT("float z=T/4.6,i=floor(z),q=(z-i)*4.6,k=smoothstep(0.,.5,q);float x=U.x+k;if(x<1.)i-=1.;else x-=1.;i=fmod(i+4000.,4.);return float2((fmod(i,2.)+clamp(x,.002,.998))*.5,(floor(i*.5)+clamp(U.y,.003,.997))*.5);"), CMOT_Float2, { { TEXT("U"), Knoten<UMaterialExpressionTextureCoordinate>(M) }, { TEXT("T"), Knoten<UMaterialExpressionTime>(M) } })); }'),
('Q.Nacht == 7 ? Code(M, TEXT("return F*L.y;")','Q.Nacht == 7 || Q.Nacht == 9 ? Code(M, TEXT("return F*L.y;")'),
('Ni == 6 || Ni == 7 ? FLinearColor::White','Ni == 6 || Ni == 7 || Ni == 9 ? FLinearColor::White'),
('7 = Leinwände, 8 = Phönix;','7 = Leinwände, 8 = Phönix, 9 = Leinwand mit vier Bildern;'),
# Blatt im Rauch
('float3 q=float3(A,B,C);q=A>5.?float3(A-10.,B,C):A>1.?q:q*Rf.rgb;")','float3 q=float3(A,B,C);q=De>1.?q*lerp(Rf.rgb,1.,.5):A>5.?float3(A-10.,B,C):A>1.?q:q*Rf.rgb;")'),
('{ { TEXT("Rf"), Mess(M, TEXT("RauchF")) }, { TEXT("A"), Wert(M, 0) }','{ { TEXT("De"), Wert(M, 3) }, { TEXT("Rf"), Mess(M, TEXT("RauchF")) }, { TEXT("A"), Wert(M, 0) }'),
('TEXT("float r=length(U-.5);float a=A*smoothstep','TEXT("if(A>1.){float3 o=LWCToFloat(TransformLocalPositionToWorld(Parameters,float3(0,0,0))).xzy*.01;float w=dot(o,float3(2.1,4.3,1.7)),s=sin(w),c=cos(w);float2 u=U-.5;u=float2(c*u.x+s*u.y,c*u.y-s*u.x);u.y/=.35+.6*abs(sin(w*1.7));return min(1.,(A-1.)*4.)*step(length(u),.47)*step(u.x,.3+abs(u.y)*.8);}float r=length(U-.5);float a=A*smoothstep'),
# Blüten und Spuren
('/* Lichter der Nacht. Alle werden zum Bild dazugezählt */\n','''/* Kirschblüten in der Luft: kleine Blätter, die um die Kamera herum taumeln */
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
'''),
('{ 0, 1, 2, 0, 2, 3 }), ZeichenStoff()); NachtNetze(D);','''{ 0, 1, 2, 0, 2, 3 }), ZeichenStoff()); NachtNetze(D);
	{ TArray<float> P, N, U, U2; TArray<uint32> I; FRandomStream R(31); for (uint32 k = 0; k < 2600; k++) { const float x = R.FRand(), z = R.FRand(), y = R.FRand(); for (int32 e = 0; e < 4; e++) { const float cx = e == 1 || e == 2, cy = e > 1; P.Append({ x + cx * .01f, y + cy * .01f, z }); N.Append({ 0, 1, 0 }); U.Append({ cx, cy }); U2.Append({ x, z }); } I.Append({ k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3 }); } auto O = Eigen(P, N, U, I); Leg(*O, TEXT("u2"), U2); D->Bluete = Netz(TEXT("W_Bluete"), *O, BluetenStoff()); }
	D->Spur = Netz(TEXT("W_Spur"), *Eigen({ -.5f, 0, -.5f, .5f, 0, -.5f, .5f, 0, .5f, -.5f, 0, .5f }, { 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0 }, { 0, 0, 1, 0, 1, 1, 0, 1 }, { 0, 1, 2, 0, 2, 3 }), SpurStoff());'''))
# Vergleich
er('KazejimaEditor/KzVergleich.cpp',('/* Alle Autos mit allen Ausbaustufen','''/* Bewegte Teile und Fußball gegen das alte Spiel */
static int32 Bewegt()
{
	auto Lies = [](const TCHAR* N, TArray<TSharedPtr<FJsonValue>>& J) { FString T; return FFileHelper::LoadFileToString(T, *Alt(N)) && FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J); }; TArray<TSharedPtr<FJsonValue>> J, B; const auto* D = LoadObject<UKzInselDaten>(nullptr, *FKzKarte::Pfad(bMi, TEXT("InselDaten"))); if (!D || !Lies(TEXT("bewegt.json"), J) || !Lies(TEXT("ball.json"), B)) return 1; int32 Fehler = 0; TMap<FString, FVector2D> Je; TArray<FTransform> T;
	for (const auto& V : J) { const auto O = V->AsObject(); const FKzBeweg& W = D->Beweg[O->GetIntegerField(TEXT("nr"))]; for (const auto& Pv : O->GetArrayField(TEXT("probe"))) { const auto P = Pv->AsObject(); double s = 0; P->TryGetNumberField(TEXT("s"), s); AKzBewegt::Lage(W, P->GetNumberField(TEXT("t")), s, s - .75, T); const auto& M = P->GetArrayField(TEXT("m")); if (T.Num() * 16 != M.Num()) { Fehler++; continue; } for (int32 i = 0; i < T.Num(); i++) { float E[16]; for (int32 k = 0; k < 16; k++) E[k] = M[i * 16 + k]->AsNumber(); const FTransform Q = Kz::MatrixNachUnreal(E); FVector2D& G = Je.FindOrAdd(W.Art); G.X = FMath::Max(G.X, FVector::Dist(T[i].GetLocation(), Q.GetLocation())); for (const FVector& Ec : { FVector(100, 0, 0), FVector(0, 100, 0), FVector(0, 0, 100) }) G.Y = FMath::Max(G.Y, FVector::Dist(T[i].TransformVector(Ec), Q.TransformVector(Ec))); } } }
	for (const auto& P : Je) { UE_LOG(LogKzV, Display, TEXT("BEWEGT %s: Ort %.4f cm, Drehung und Größe %.4f cm je Meter"), *P.Key, P.Value.X, P.Value.Y); if (P.Value.X > .5 || P.Value.Y > .5) Fehler++; }
	FKzWelt W; if (!W.Laden(FKzKarte::Daten(bMi))) return 2; const FKzBeweg* Bb = D->Beweg.FindByPredicate([](const FKzBeweg& Q) { return Q.Art == TEXT("ball"); }); if (!Bb) return 3; int32 Gut = 0; double Gr = 0; for (const auto& V : B) { const auto O = V->AsObject(); const auto& S = O->GetArrayField(TEXT("s")); auto Z = [&S](int32 i) { return S[i]->AsNumber(); }; FKzBall K; K.Start(W, Bb->P[0], Bb->P[1], Bb->P[2]); K.Y = Z(6); FKzAuto C; C.Einrichten(W); C.S.L = 4.4; C.X = Z(0); C.Y = Z(1); C.Z = Z(2); C.Yaw = Z(3); C.Vx = Z(4); C.Vz = Z(5); C.Vy = 0; double Ab = 0; int32 e = 0; for (int32 i = 0; i < 840; i++) { C.X += C.Vx / 120; C.Z += C.Vz / 120; K.Schritt(W, { &C }, 1 / 120.); if (i % 60 == 59) { const auto& E = O->GetArrayField(TEXT("E"))[e++]->AsArray(); Ab = FMath::Max(Ab, FVector::Dist(FVector(K.X, K.Y, K.Z), FVector(E[0]->AsNumber(), E[1]->AsNumber(), E[2]->AsNumber()))); } } Gr = FMath::Max(Gr, Ab); if (Ab < .05) Gut++; }
	UE_LOG(LogKzV, Display, TEXT("BALL: %d von %d Schüssen gleich, größte Abweichung %.3f m; Blüten %d Felder; Fehler %d"), Gut, B.Num(), Gr, D->Bluete.Num(), Fehler); return Fehler;
}
/* Alle Autos mit allen Ausbaustufen'''),('#include "KzTreffen.h"\n','#include "KzTreffen.h"\n#include "KzBewegt.h"\n#include "KzInselDaten.h"\n'))
