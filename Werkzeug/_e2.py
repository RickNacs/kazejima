import sys; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug'); from er import er
er('KazejimaEditor/KzEinbau.cpp',
('''/* vierter Wert (Alpha) aus der Sammlung */
static UMaterialExpression* Alpha(UMaterial* M, const TCHAR* N) { return Code(M, TEXT("return S.a;"), CMOT_Float1, { { TEXT("S"), Mess(M, N) } }); }
''',''),
('static int32 Wege()\n','''/* Lichter der Nacht. Alle werden zum Bild dazugezählt */
static UMaterial* NachtStoff(const TCHAR* N, int32 Art) // 0 = Lichtpunkt, 1 = Lichtfleck am Boden, 2 = Strahl vom Leuchtturm, 3 = Lichtkegel und Wellen, 4 = Balken an der Bühne
{
	UMaterial* M = Neu<UMaterial>(N); M->SetShadingModel(MSM_Unlit); M->TwoSided = true; if (Art < 4) M->BlendMode = BLEND_Additive; bool b = false; M->SetMaterialUsage(b, MATUSAGE_InstancedStaticMeshes); auto* D = M->GetEditorOnlyData(); auto* K = Knoten<UMaterialExpressionCameraPositionWS>(M); auto* U = Uvs(M, 0);
	const TArray<TPair<FName, UMaterialExpression*>> C = { { TEXT("A"), Wert(M, 0) }, { TEXT("B"), Wert(M, 1) }, { TEXT("C"), Wert(M, 2) } }; auto Mit = [&C](TArray<TPair<FName, UMaterialExpression*>> L) { TArray<TPair<FName, UMaterialExpression*>> Q = C; Q.Append(L); return Q; };
	if (Art == 0)
	{
		D->EmissiveColor.Connect(0, Code(M, FString(TEXT("float r=length(U-.5)*2.,a=r<.16?lerp(1.,.62,r/.16):r<.45?lerp(.62,.17,(r-.16)/.29):lerp(.17,0.,saturate((r-.45)/.55));float3 q=min(float3(A,B,C),1.)*pow(a*S,1.8);")) + TON + TEXT("return q*step(.0005,a*S);"), CMOT_Float3, Mit({ { TEXT("U"), U }, { TEXT("S"), Zahl(M, TEXT("Staerke"), 1) } })));
		D->WorldPositionOffset.Connect(0, Code(M, TEXT("float s=G*(F>.5?1./ResolvedView.ViewToClip[1][1]:1.)*100.;float2 q=(U-.5)*s;return O+ResolvedView.ViewRight*q.x+ResolvedView.ViewUp*q.y-P;"), CMOT_Float3, { { TEXT("P"), Ecke(M) }, { TEXT("O"), Ursprung(M) }, { TEXT("G"), Wert(M, 3) }, { TEXT("U"), U }, { TEXT("F"), Zahl(M, TEXT("Fern"), 1) } }));
	}
	else if (Art == 1)
	{
		D->EmissiveColor.Connect(0, Code(M, FString(TEXT("float r=length(U-.5)*2.,a=r<.35?lerp(.95,.55,r/.35):r<.7?lerp(.55,.16,(r-.35)/.35):lerp(.16,0.,saturate((r-.7)/.3));float3 q=min(float3(A,B,C)*pow(max(V,0.),2.2)*1.35,1.)*pow(a*.6,1.5);")) + TON + TEXT("return q*step(.001,a);"), CMOT_Float3, Mit({ { TEXT("U"), U }, { TEXT("V"), Knoten<UMaterialExpressionVertexColor>(M) } })));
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
static void Leg(FJsonObject& O, const TCHAR* K, const TArray<float>& A) { while (Roh.Num() % 16) Roh.Add(0); O.SetNumberField(K, Roh.Num()); Roh.Append(reinterpret_cast<const uint8*>(A.GetData()), A.Num() * 4); }
static void NachtNetze(UKzWegDaten* D)
{
	const TArray<float> Uq = { 0, 0, 1, 0, 1, 1, 0, 1 }, Nh = { 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1 }, No = { 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0 }, Pq = { -.5f, -.5f, 0, .5f, -.5f, 0, .5f, .5f, 0, -.5f, .5f, 0 }; const TArray<uint32> Iq = { 0, 1, 2, 0, 2, 3 };
	D->Punkt = Netz(TEXT("W_Punkt"), *Eigen(Pq, Nh, Uq, Iq), NachtStoff(TEXT("M_Punkt"), 0)); D->MFleck = NachtStoff(TEXT("M_Fleck"), 1); D->Fleck = Netz(TEXT("W_Fleck"), *Eigen({ -.5f, 0, .5f, .5f, 0, .5f, .5f, 0, -.5f, -.5f, 0, -.5f }, No, Uq, Iq), D->MFleck); D->Strahl = Netz(TEXT("W_Strahl"), *Eigen(Pq, Nh, Uq, Iq), NachtStoff(TEXT("M_Strahl"), 2)); D->MBalken = NachtStoff(TEXT("M_Balken"), 4); UMaterial* Ke = NachtStoff(TEXT("M_Kegel"), 3);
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
		const float* E = &P[q * 12], * F = &C[q * 12]; const float B = FMath::Abs(E[3] - E[0]); if (B > 5) { D->Flecken.Add(FVector4f((E[0] + E[6]) / 2, E[1], (E[2] + E[8]) / 2, B)); D->FleckFarben.Add(FLinearColor(F[0], F[1], F[2]) * (1 / 1.35f)); continue; }
		FStueck& S = Ka.FindOrAdd(FIntPoint(FMath::FloorToInt32(E[0] / 220), FMath::FloorToInt32(E[2] / 220))); const uint32 a = S.P.Num() / 3; for (int32 k = 0; k < 4; k++) { S.P.Append({ E[k * 3], E[k * 3 + 1], E[k * 3 + 2] }); S.N.Append({ 0, 1, 0 }); S.U.Append({ U[q * 8 + k * 2], U[q * 8 + k * 2 + 1] }); for (int32 c = 0; c < 3; c++) S.C.Add(FMath::Pow(FMath::Clamp(F[k * 3 + c] / 1.35f, 0.f, 1.f), 1 / 2.2f)); } S.I.Append({ a, a + 1, a + 2, a, a + 2, a + 3 });
	}
	for (auto& K : Ka) { auto E = Eigen(K.Value.P, K.Value.N, K.Value.U, K.Value.I); Leg(*E, TEXT("c"), K.Value.C); D->FleckNetze.Add(Netz(FString::Printf(TEXT("N_Fleck_%d"), Nr++), *E, W->MFleck)); } { const auto& A = J->GetArrayField(TEXT("turm")); D->Turm = FVector(A[0]->AsNumber(), A[1]->AsNumber(), A[2]->AsNumber()); }
	const TSharedPtr<FJsonObject>* R; if (J->TryGetObjectField(TEXT("rad"), R)) { const TArray<float> Rp = L(**R, TEXT("p")); TArray<float> Rc = L(**R, TEXT("c")), N, Ru; N.Init(.577f, Rp.Num()); Ru.Init(0, Rp.Num() / 3 * 2); TArray<uint32> I; for (const auto& V : (*R)->GetArrayField(TEXT("i"))) I.Add((uint32)V->AsNumber()); const TArray<float> Fa = L(**R, TEXT("farbe")); for (int32 i = 0; i < Rc.Num(); i++) Rc[i] = FMath::Pow(FMath::Clamp(Rc[i] * Fa[i % 3], 0.f, 1.f), 1 / 2.2f); auto E = Eigen(Rp, N, Ru, I); Leg(*E, TEXT("c"), Rc); D->RadLicht = Netz(TEXT("N_Rad"), *E, RadStoffM); }
	UE_LOG(LogKzE, Display, TEXT("NACHT: %d Punkte, %d einzelne Flecken, %d Fleckennetze, Riesenrad %d"), D->Punkte.Num(), D->Flecken.Num(), D->FleckNetze.Num(), D->RadLicht != nullptr); return true;
}
static int32 Wege()
'''),
('{ 0, 1, 2, 0, 2, 3 }), ZeichenStoff());\n','{ 0, 1, 2, 0, 2, 3 }), ZeichenStoff()); NachtNetze(D);\n'),
('	const auto& Ne = J->GetArrayField(TEXT("netze")); TMap<FString, UStaticMesh*> Fe; auto Hol = [&](const FJsonObject& O) { const int32 n','	UMaterial* Rl = nullptr; if (bMi) { const FMat Q{ true, false, false, false, true, false, false, false, true }; Rl = LoadObject<UMaterial>(nullptr, *FKzKarte::Pfad(false, *Q.Name()), nullptr, LOAD_NoWarn | LOAD_Quiet); if (!Rl) Rl = Grundstoff(Q); }\n	const auto& Ne = J->GetArrayField(TEXT("netze")); TMap<FString, UStaticMesh*> Fe; auto Hol = [&](const FJsonObject& O) { const int32 n'),
('D->Wasser = Wasser(*J->GetObjectField(TEXT("welt")));','D->Wasser = Wasser(*J->GetObjectField(TEXT("welt"))); if (!NachtDaten(D, Rl)) { UE_LOG(LogKzE, Error, TEXT("nacht.json oder WegDaten fehlen")); return 5; }'),
)
er('Kazejima/KzWetter.h',('	UPROPERTY() TObjectPtr<UStaticMesh> Zeichen;\n','''	UPROPERTY() TObjectPtr<UStaticMesh> Zeichen;
	// Nacht
	UPROPERTY() TObjectPtr<UStaticMesh> Punkt;
	UPROPERTY() TObjectPtr<UStaticMesh> Fleck;
	UPROPERTY() TObjectPtr<UStaticMesh> Strahl; // Leuchtturm
	UPROPERTY() TObjectPtr<UStaticMesh> Kegel; // Autotreffen
	UPROPERTY() TObjectPtr<UStaticMesh> Welle;
	UPROPERTY() TObjectPtr<UMaterialInterface> MFleck;
	UPROPERTY() TObjectPtr<UMaterialInterface> MBalken;
'''))
er('Kazejima/KzInselDaten.h',('	UPROPERTY() TObjectPtr<UTextureCube> Umgebung;\n','''	UPROPERTY() TObjectPtr<UTextureCube> Umgebung;
	UPROPERTY() TObjectPtr<UTextureCube> UmgebungA; // Abend
	UPROPERTY() TObjectPtr<UTextureCube> UmgebungN; // Nacht
	UPROPERTY() TArray<FVector4f> Punkte; // Lichter der Nacht in Metern, y oben; w = Größe
	UPROPERTY() TArray<FLinearColor> PunktFarben;
	UPROPERTY() TArray<FVector4f> Flecken; // helle Kreise unter Laternen und Automaten; w = Breite
	UPROPERTY() TArray<FLinearColor> FleckFarben;
	UPROPERTY() TArray<TObjectPtr<UStaticMesh>> FleckNetze;
	UPROPERTY() TObjectPtr<UStaticMesh> RadLicht;
	UPROPERTY() FVector Turm = FVector::ZeroVector;
'''))
