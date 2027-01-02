#include "KzTafel.h"
#include "RHI.h"
#include "TextureResource.h"

bool FKzTafel::Malen(const FString& S, int32 W, int32 H, TFunctionRef<void(FKzMaler&)> F)
{
	const bool bMass = !Bild || Bild->GetSizeX() != W || Bild->GetSizeY() != H; if (!bMass && S == Alt) return false; const double T0 = FPlatformTime::Seconds(); Alt = S; M.Neu(W, H); F(M);
	if (bMass) { Bild.Reset(UTexture2D::CreateTransient(W, H, PF_B8G8R8A8)); Bild->SRGB = true; Bild->Filter = TF_Bilinear; Bild->NeverStream = true; Bild->AddressX = Bild->AddressY = TA_Clamp; Bild->UpdateResource(); Pinsel.SetResourceObject(Bild.Get()); Pinsel.ImageSize = FVector2D(W, H); }
	uint8* D = (uint8*)FMemory::Malloc(M.Px.Num()); FMemory::Memcpy(D, M.Px.GetData(), M.Px.Num()); auto* R = new FUpdateTextureRegion2D(0, 0, 0, 0, W, H); Bild->UpdateTextureRegions(0, 1, R, W * 4, 4, D, [](uint8* Q, const FUpdateTextureRegion2D* P) { FMemory::Free(Q); delete P; }); Zeit = FPlatformTime::Seconds() - T0; return true;
}
void FKzTafel::Text(FKzMaler& M, FKzSchrift& S, const FString& T, double X, double Y, double Gr, int32 Art, int32 L) { M.Text(S, Art, T, X - L * S.Breite(Art, T) * Gr / 2, Y, Gr); }
void FKzTafel::Rahmen(FKzMaler& M, double X, double Y, double B, double H, double R, double D, const TCHAR* A, const TCHAR* I) { M.Farbe(Hx(A)); M.Rund(X, Y, B, H, R); M.Farbe(Hx(I)); M.Rund(X + D, Y + D, B - 2 * D, H - 2 * D, R - D); }
void FKzTafel::Schild(FKzMaler& M, double X, double Y, double B, double H, double R, const TCHAR* F) { M.Farbe(Hx(F)); M.Rund(X, Y, B, H, R); M.Farbe(FColor::White); M.Rund(X + 2, Y + 2, B - 4, H - 4, R - 2); M.Farbe(Hx(F)); M.Rund(X + 4, Y + 4, B - 8, H - 8, R - 4); }
void FKzTafel::Strich(FKzMaler& M, const TArray<FVector2D>& P, double Dk, bool bZu)
{
	const int32 n = P.Num(); for (int32 i = 0; i < n; i++) { M.Beginn(); M.Kreis(P[i].X, P[i].Y, Dk / 2); M.Fuellen(); if (i + 1 >= n && !bZu) break; const FVector2D A = P[i], B = P[(i + 1) % n], D = B - A; const double L = D.Size(); if (L < 1e-6) continue; const FVector2D Q(-D.Y / L * Dk / 2, D.X / L * Dk / 2); M.Zug({ A + Q, B + Q, B - Q, A - Q }); }
}
