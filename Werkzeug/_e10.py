import sys; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug'); from er import er
er('Kazejima/KzSpielNacht.cpp',
('#include "Async/Async.h"\n','#include "Async/Async.h"\n#include "Async/ParallelFor.h"\n'),
('static FString FotoOrdner()\n','''/* Filter für das gespeicherte Foto, gleiche Rechnung wie der Stoff M_Filter auf dem Bildschirm */
static void Filtern(TArray<FColor>& Px, int32 B, int32 H, int32 Art)
{
	if (Art < 1) return; ParallelFor(H, [&](int32 y)
	{
		for (FColor* P = &Px[y * B], * E = P + B; P < E; P++)
		{
			FVector3f C(P->R / 255.f, P->G / 255.f, P->B / 255.f); auto Kl = [](const FVector3f& V) { return FVector3f(FMath::Clamp(V.X, 0.f, 1.f), FMath::Clamp(V.Y, 0.f, 1.f), FMath::Clamp(V.Z, 0.f, 1.f)); }; const FVector3f Eins(1, 1, 1), Hell(.213f, .715f, .072f); auto Satt = [&](float S) { const float L = C | Hell; C = Kl(Eins * L + (C - Eins * L) * S); }; auto Kon = [&](float K) { C = Kl((C - Eins * .5f) * K + Eins * .5f); };
			if (Art == 3) { C = Eins * (C | FVector3f(.2126f, .7152f, .0722f)); Kon(1.15f); } else if (Art == 2) { const FVector3f S = Kl(FVector3f(C | FVector3f(.393f, .769f, .189f), C | FVector3f(.349f, .686f, .168f), C | FVector3f(.272f, .534f, .131f))); C += (S - C) * .45f; Satt(1.2f); Kon(.95f); C = Kl(C * 1.04f); } else { Satt(1.4f); Kon(1.08f); }
			P->R = (uint8)(C.X * 255 + .5f); P->G = (uint8)(C.Y * 255 + .5f); P->B = (uint8)(C.Z * 255 + .5f);
		}
	});
}
static FString FotoOrdner()
'''),
('K->PostProcessSettings = Cam->PostProcessSettings;','K->PostProcessSettings = Cam->PostProcessSettings; K->PostProcessSettings.WeightedBlendables.Array.Reset();'),
('if (!bOk) Px.Reset(); FotoFertig','if (!bOk) Px.Reset(); else Filtern(Px, B, H, F.Filter); FotoFertig'))
