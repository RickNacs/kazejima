import re
p='D:/KazejimaUnreal/Source/Kazejima/KzSpielNacht.cpp'; t=open(p,encoding='utf-8').read()
a=t.index('/* Filter für das gespeicherte Foto'); b=t.index('static FString FotoOrdner()'); t=t[:a]+t[b:]
t=t.replace('#include "Async/ParallelFor.h"\n','').replace('#include "Components/SceneCaptureComponent2D.h"\n','').replace('#include "Engine/TextureRenderTarget2D.h"\n','').replace('#include "TextureResource.h"\n','#include "HighResScreenshot.h"\n#include "UnrealClient.h"\n')
a=t.index('	UTextureRenderTarget2D* Z = NewObject'); b=t.index('/* Als Datei speichern')
t=t[:a]+'''	// das normale Spielbild, nur größer: so sieht das Foto genauso aus wie auf dem Schirm, ohne Leiste
	UGameViewportClient* G = GEngine ? GEngine->GameViewport : nullptr; F.Warte = 6; if (FotoGriff.IsValid()) UGameViewportClient::OnScreenshotCaptured().Remove(FotoGriff);
	FotoGriff = UGameViewportClient::OnScreenshotCaptured().AddWeakLambda(this, [this](int32 Br, int32 Ho, const TArray<FColor>& Bi) { UGameViewportClient::OnScreenshotCaptured().Remove(FotoGriff); FotoGriff.Reset(); if (Foto.Warte <= 0) return; Foto.Warte = 0; TArray<FColor> Px = Bi; for (FColor& C : Px) C.A = 255; if (Px.Num() != Br * Ho) Px.Reset(); FotoFertig(MoveTemp(Px), Br, Ho); });
	FHighResScreenshotConfig& Ko = GetHighResScreenshotConfig(); Ko.SetHDRCapture(false); if (!G || !G->Viewport || !Ko.SetResolution(B, H) || !G->Viewport->TakeHighResScreenShot()) F.Warte = .01;
}
'''+t[b:]
t=t.replace('F.MeldT -= Dt;','F.MeldT -= Dt; if (F.Warte > 0 && (F.Warte -= Dt) <= 0) FotoFertig({}, 1, 1);',1)
open(p,'w',encoding='utf-8',newline='').write(t)
import sys; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug'); from er import er
er('Kazejima/KzSpiel.h',('MeldT = 0, Blitz = 0, V[3]','MeldT = 0, Warte = 0, Blitz = 0, V[3]'),('	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> FilterStoff;','	FDelegateHandle FotoGriff;\n	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> FilterStoff;'))
