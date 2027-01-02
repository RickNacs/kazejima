import sys; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug'); from er import er
er('KazejimaEditor/KzEinbau.cpp',
('static void Leg(FJsonObject& O,','''/* Filter vom Fotomodus, gerechnet wie im Browser */
static UMaterial* FilterStoff()
{
	UMaterial* M = Neu<UMaterial>(TEXT("M_Filter")); M->MaterialDomain = MD_PostProcess; M->BlendableLocation = BL_SceneColorAfterTonemapping; auto* S = Knoten<UMaterialExpressionSceneTexture>(M); S->SceneTextureId = PPI_PostProcessInput0;
	M->GetEditorOnlyData()->EmissiveColor.Connect(0, Code(M, TEXT("float3 c=saturate(I.rgb);if(A>2.5){c=dot(c,float3(.2126,.7152,.0722));c=saturate((c-.5)*1.15+.5);}else if(A>1.5){float3 s=saturate(float3(dot(c,float3(.393,.769,.189)),dot(c,float3(.349,.686,.168)),dot(c,float3(.272,.534,.131))));c=lerp(c,s,.45);float l=dot(c,float3(.213,.715,.072));c=saturate(lerp(l.xxx,c,1.2));c=saturate((c-.5)*.95+.5);c=saturate(c*1.04);}else if(A>.5){float l=dot(c,float3(.213,.715,.072));c=saturate(lerp(l.xxx,c,1.4));c=saturate((c-.5)*1.08+.5);}return c;"), CMOT_Float3, { { TEXT("I"), S }, { TEXT("A"), Zahl(M, TEXT("Art"), 0) } }));
	Fertig(M); return M;
}
static void Leg(FJsonObject& O,'''),
('D->MBalken = NachtStoff(TEXT("M_Balken"), 4);','D->MBalken = NachtStoff(TEXT("M_Balken"), 4); D->MFilter = FilterStoff();'),
)
