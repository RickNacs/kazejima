#include "KzStart.h"
#include "KzSpiel.h"
#include "KzTon.h"
#include "Dom/JsonObject.h"
#include "HAL/PlatformApplicationMisc.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Rendering/DrawElements.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "Styling/CoreStyle.h"
using namespace Kz;
typedef FKzTafel K;
static const TCHAR* ROT = TEXT("d92f17"), * SCHWARZ = TEXT("1a1512"), * PAPIER = TEXT("fbf4e4"), * HELL = TEXT("ffffff");
static const TCHAR* ARTEN[4] = { TEXT("Fehler"), TEXT("Kritik"), TEXT("Idee"), TEXT("Lob") }, * FRAGEN[4] = { TEXT("Was ist kaputt? Was hast du davor gemacht?"), TEXT("Was gefällt dir nicht? Wie wäre es besser?"), TEXT("Was fehlt dir im Spiel?"), TEXT("Was gefällt dir richtig gut?") };
static constexpr double RD = 24, BR = 620, HO = 640;

/* Neuigkeiten stehen in Daten/neues.json, die neueste Version zuerst. v ist die laufende Zahl, n die Nummer, die man sieht */
const TArray<SKzDialog::FNeu>& SKzDialog::Liste()
{
	static TArray<FNeu> L; if (L.Num()) return L; FString T; TArray<TSharedPtr<FJsonValue>> A; if (FFileHelper::LoadFileToString(T, *(FPaths::ProjectContentDir() / TEXT("Daten/neues.json"))) && FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), A)) for (const auto& V : A) { const auto O = V->AsObject(); FNeu& N = L.AddDefaulted_GetRef(); N.V = (int32)O->GetNumberField(TEXT("v")); N.N = O->GetStringField(TEXT("n")); for (const auto& P : O->GetArrayField(TEXT("punkte"))) N.P.Add(P->AsString()); }
	if (!L.Num()) { L.AddDefaulted(); L[0].N = TEXT("?"); } return L;
}
FString SKzDialog::Version() { return Liste()[0].N; }
int32 SKzDialog::VersionNr() { return Liste()[0].V; }
static FString Kodiert(const FString& T) { FString A; const FTCHARToUTF8 U(*T); for (int32 i = 0; i < U.Length(); i++) { const uint8 C = (uint8)U.Get()[i]; if ((C >= '0' && C <= '9') || (C >= 'a' && C <= 'z') || (C >= 'A' && C <= 'Z') || C == '-' || C == '_' || C == '.' || C == '~') A.AppendChar((TCHAR)C); else A += FString::Printf(TEXT("%%%02X"), C); } return A; }
FString SKzDialog::Adresse(const FString& Art, const FString& Text, const FString& G) { FString Z = Text; int32 i; if (Z.FindChar('\n', i)) Z = Z.Left(i); if (Z.Len() > 60) Z = Z.Left(57) + TEXT("…"); return TEXT("https://github.com/RickNacs/kazejima/issues/new?title=") + Kodiert(Art + TEXT(": ") + Z) + TEXT("&body=") + Kodiert(G); }
static TArray<FString> Zeilen(FKzSchrift& S, const FString& T, double Gr, double B)
{
	TArray<FString> Ab, L; T.ParseIntoArray(Ab, TEXT("\n"), false); for (const FString& A : Ab)
	{
		TArray<FString> W; A.ParseIntoArray(W, TEXT(" "), false); FString Z; bool bErst = true; for (FString Q : W) { const FString N = bErst ? Q : Z + TEXT(" ") + Q; if (bErst || S.Breite(2, N) * Gr <= B) Z = N; else { L.Add(Z); Z = Q; } bErst = false; while (S.Breite(2, Z) * Gr > B && Z.Len() > 1) { int32 n = Z.Len() - 1; while (n > 1 && S.Breite(2, Z.Left(n)) * Gr > B) n--; L.Add(Z.Left(n)); Z = Z.Mid(n); } } L.Add(Z);
	}
	return L;
}

/* Wo jede Zeile im Text anfängt: am Umbruch fällt genau ein Leerzeichen oder Zeilenende weg */
static TArray<int32> Anfaenge(const TArray<FString>& L, const FString& T) { TArray<int32> A; int32 p = 0; for (const FString& Z : L) { A.Add(p); p += Z.Len(); if (p < T.Len() && (T[p] == ' ' || T[p] == '\n')) p++; } return A; }

void SKzDialog::Construct(const FArguments&, AKzWagen* W) { Bauen(W, 1); Holen(); }
void SKzDialog::Auf(EArt A, const FString& T, int32 Von) { Ist = A; Titel = T.IsEmpty() ? FString(TEXT("Alle Neuigkeiten")) : T; Ab = Von; bAlte = false; Rolle = RolleMax = SagT = 0; Sagt.Reset(); Feld = A == Kritik ? 1 : 0; Hinten = 0; bFokus = Feld > 0; FeldZeit = 0; Maus = FVector2D(-999, -999); Auffrischen(); SetVisibility(EVisibility::Visible); if (Wagen.IsValid()) Wagen->MausZeigen(); }
void SKzDialog::Zu() { Ist = Keins; Feld = 0; SetVisibility(EVisibility::Collapsed); }
void SKzDialog::Legen() { FTeil& T = Teile[0]; if (T.B != BR) { T.B = BR; T.H = HO; T.bNeu = true; } T.X = (Breite - BR) / 2; T.Y = (HOCH - HO) / 2; }
void SKzDialog::Lauf(double Dt) { if (bFokus) { bFokus = false; if (Feld) FSlateApplication::Get().SetKeyboardFocus(AsShared(), EFocusCause::SetDirectly); } if (SagT > 0) { SagT -= Dt; if (SagT <= 0) { Sagt.Reset(); Auffrischen(); } } }
FReply SKzDialog::OnMouseWheel(const FGeometry& G, const FPointerEvent& E) { Rolle = Klemm(Rolle - E.GetWheelDelta() * 60, 0, RolleMax); Auffrischen(); return FReply::Handled(); }
int32 SKzDialog::OnPaint(const FPaintArgs& A, const FGeometry& G, const FSlateRect& R, FSlateWindowElementList& L, int32 Lage, const FWidgetStyle& St, bool bAn) const { FSlateDrawElement::MakeBox(L, ++Lage, G.ToPaintGeometry(), FCoreStyle::Get().GetBrush("WhiteBrush"), ESlateDrawEffect::None, FLinearColor(.004f, .01f, .018f, .6f)); return SKzFlaeche::OnPaint(A, G, R, L, Lage, St, bAn); }
void SKzDialog::Malen(int32, FKzMaler& M)
{
	FKzSchrift& S = Wagen->Katalog.Schrift; M.Farbe(FColor::Black); M.Deckung(.13); M.Rund(0, 10, BR, HO, 18); M.Deckung(1); K::Rahmen(M, 0, 0, BR, HO, 18, 3, PAPIER, SCHWARZ); M.Farbe(K::Hx(PAPIER)); M.Rund(6, 6, BR - 12, HO - 12, 12);
	M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, Ist == Kritik ? FString(TEXT("Fehler & Kritik schreiben")) : Titel, RD, 46, Ist == Kritik ? 27 : 30, 0, -1); M.Farbe(K::Hx(ROT)); K::Text(M, S, Ist == Kritik ? TEXT("意見箱") : TEXT("新着"), BR - RD, 46, 21, 0, 1); if (Ist == Kritik) MalKritik(M); else MalNeues(M);
}
void SKzDialog::MalNeues(FKzMaler& M)
{
	FKzSchrift& S = Wagen->Katalog.Schrift; const double Y0 = 78, H0 = HO - Y0 - 88; M.Merken(); M.Ausschnitt(RD, Y0, BR - 2 * RD, H0); double Y = Y0 + 6 - Rolle; for (const FNeu& N : Liste()) { if (N.V <= Ab) continue; M.Farbe(K::Hx(ROT)); if (Y > Y0 - 40 && Y < Y0 + H0) K::Text(M, S, TEXT("Version ") + N.N, RD, Y + 14, 21, 2, -1); Y += 36; for (const FString& P : N.P) { const TArray<FString> L = Zeilen(S, P, 18, BR - 2 * RD - 40); for (int32 i = 0; i < L.Num(); i++) { if (Y > Y0 - 30 && Y < Y0 + H0) { M.Farbe(K::Hx(SCHWARZ)); if (!i) { M.Beginn(); M.Kreis(RD + 8, Y + 11, 3); M.Fuellen(); } K::Text(M, S, L[i], RD + 22, Y + 11, 18, 2, -1); } Y += 23; } Y += 5; } Y += 12; }
	M.Zurueck(); const double Ganz0 = Y + Rolle - Y0; RolleMax = FMath::Max(0., Ganz0 - H0); if (RolleMax > 0) { M.Farbe(K::Hx(TEXT("e3d8c0"))); M.Rund(BR - RD - 6, Y0, 6, H0, 3); M.Farbe(K::Hx(SCHWARZ)); const double Bh = FMath::Max(40., H0 * H0 / Ganz0); M.Rund(BR - RD - 6, Y0 + (H0 - Bh) * Rolle / RolleMax, 6, Bh, 3); } Gross(M, RD, HO - 72, BR - 2 * RD, 50, TEXT("Alles klar"), 0, [this] { Zu(); });
}
void SKzDialog::MalKritik(FKzMaler& M)
{
	FKzSchrift& S = Wagen->Katalog.Schrift; const double B = BR - 2 * RD; double Y = 78; Wahl(M, RD, Y, B, { TEXT("Schreiben"), FString::Printf(TEXT("Schon geschrieben (%d)"), Alte.Num()) }, bAlte ? 1 : 0, TEXT("Seite "), [this](int32 i) { bAlte = i == 1; Rolle = 0; Feld = i ? 0 : 1; }); Y += 62;
	if (!bAlte)
	{
		RolleMax = 0; Wahl(M, RD, Y, B, { ARTEN[0], ARTEN[1], ARTEN[2], ARTEN[3] }, TextArt, TEXT(""), [this](int32 i) { TextArt = i; if (!Feld) Feld = 1; }); Y += 62; const double H = 186; if (Feld) { M.Farbe(K::Hx(TEXT("ffcf5c"))); M.Rund(RD - 3, Y - 3, B + 6, H + 6, 13); } K::Rahmen(M, RD, Y, B, H, 10, 2, SCHWARZ, HELL); TArray<FString> L = Zeilen(S, Entwurf, 18, B - 30); if (!L.Num()) L.Add(FString()); const TArray<int32> An = Anfaenge(L, Entwurf); const int32 Mk = FMath::Clamp(Entwurf.Len() - Hinten, 0, Entwurf.Len()); int32 Mz = 0; for (int32 i = 0; i < An.Num(); i++) if (An[i] <= Mk) Mz = i; const int32 Ab0 = FMath::Min(FMath::Max(0, L.Num() - 7), Mz);
		Knopf(RD, Y, B, H, TEXT("Text"), [this, L, An, Ab0, Y] /* Schreibmarke dorthin, wo die Maus steht */
		{
			Feld = 1; FKzSchrift& Sc = Wagen->Katalog.Schrift; const int32 i = FMath::Clamp(Ab0 + (int32)floor((Maus.Y - Teile[0].Y - Y - 12) / 24), 0, L.Num() - 1); const double Mx = (Maus.X - Teile[0].X - RD - 14) / 18; int32 p = 0; while (p < L[i].Len() && (Sc.Breite(2, L[i].Left(p)) + Sc.Breite(2, L[i].Left(p + 1))) / 2 < Mx) p++; Hinten = FMath::Max(0, Entwurf.Len() - An[i] - p);
		});
		if (Entwurf.IsEmpty()) { M.Farbe(K::Hx(TEXT("6f665a"))); K::Text(M, S, FRAGEN[TextArt], RD + 14, Y + 24, 18, 2, -1); } M.Farbe(K::Hx(SCHWARZ)); for (int32 i = Ab0; i < L.Num() && i < Ab0 + 7; i++) K::Text(M, S, L[i], RD + 14, Y + 24 + (i - Ab0) * 24, 18, 2, -1); if (Feld && fmod(FeldZeit, 1.) < .5) M.Kasten(RD + 15 + S.Breite(2, L[Mz].Left(Mk - An[Mz])) * 18, Y + 13 + (Mz - Ab0) * 24, 2, 22); Y += H + 16;
		M.Farbe(K::Hx(TEXT("6f665a"))); K::Text(M, S, FString::Printf(TEXT("%d von 1000"), Entwurf.Len()), BR - RD, Y, 15, 2, 1); Y += 20; for (const FString& Z : Zeilen(S, Wagen->LageText(), 15, B)) { K::Text(M, S, Z, RD, Y, 15, 2, -1); Y += 19; }
		Y = HO - 190; Gross(M, RD, Y, B / 2 - 5, 50, TEXT("Kopieren für Discord"), 0, [this] { Senden(-1, false); }); Gross(M, RD + B / 2 + 5, Y, B / 2 - 5, 50, TEXT("Auf GitHub melden"), 1, [this] { Senden(-1, true); }); Y += 66; M.Farbe(K::Hx(SCHWARZ)); for (const FString& Z : Zeilen(S, Sagt.IsEmpty() ? FString(TEXT("Für GitHub brauchst du ein Konto. Dort kann jeder deinen Text lesen, schreib also nichts Privates rein.")) : Sagt, 16, B)) { K::Text(M, S, Z, RD, Y, 16, 2, -1); Y += 20; }
	}
	else
	{
		const double Y0 = Y, H0 = HO - Y0 - 110; M.Merken(); M.Ausschnitt(RD, Y0, B, H0); Y -= Rolle; if (!Alte.Num()) { M.Farbe(K::Hx(SCHWARZ)); for (const FString& Z : Zeilen(S, TEXT("Hier steht später alles, was du geschrieben hast. Es bleibt auf diesem Computer."), 18, B)) { K::Text(M, S, Z, RD, Y + 14, 18, 2, -1); Y += 24; } }
		for (int32 i = 0; i < Alte.Num(); i++)
		{
			const FText& T = Alte[i]; TArray<FString> L = Zeilen(S, T.Text, 17, B - 32); if (L.Num() > 4) { L.SetNum(4); L[3] += TEXT(" …"); } const double H = 92 + L.Num() * 21; if (Y + H > Y0 && Y < Y0 + H0) { M.Farbe(K::Hx(TEXT("f1e7d2"))); M.Rund(RD, Y, B - 12, H, 11); M.Farbe(K::Hx(ROT)); K::Text(M, S, ARTEN[T.Art], RD + 14, Y + 18, 18, 2, -1); M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, T.Tag, RD + B - 26, Y + 18, 15, 2, 1); for (int32 k = 0; k < L.Num(); k++) K::Text(M, S, L[k], RD + 14, Y + 42 + k * 21, 17, 2, -1); const double Ky = Y + H - 46; if (Ky > Y0 && Ky + 36 < Y0 + H0) { const FString Nr = FString::Printf(TEXT(" %d"), i); auto Kl = [&](double X, double Br, const TCHAR* N, TFunction<void()> Tun) { const bool b = Knopf(X, Ky, Br, 36, N + Nr, MoveTemp(Tun)); K::Rahmen(M, X, Ky, Br, 36, 8, 2, SCHWARZ, b ? TEXT("eeeeee") : HELL); M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, N, X + Br / 2, Ky + 19, 16); }; Kl(RD + 14, 100, TEXT("Kopieren"), [this, i] { Senden(i, false); }); Kl(RD + 122, 90, TEXT("GitHub"), [this, i] { Senden(i, true); }); Kl(RD + 220, 90, TEXT("Löschen"), [this, i] { if (Alte.IsValidIndex(i)) { Alte.RemoveAt(i); Merken(); } }); } } Y += H + 9;
		}
		M.Zurueck(); RolleMax = FMath::Max(0., Y + Rolle - Y0 - H0); M.Farbe(K::Hx(SCHWARZ)); K::Text(M, S, Sagt, RD, HO - 92, 16, 2, -1);
	}
	Gross(M, RD, HO - 72, B, 48, TEXT("Schließen"), 2, [this] { Zu(); });
}
FString SKzDialog::Ganz(const FText& T) const { return FString::Printf(TEXT("**%s**\n%s\n\n%s"), ARTEN[T.Art], *T.Text, *T.Lage); }
/* Das Spiel verschickt selbst nichts: der Text kommt in die Zwischenablage oder fertig ausgefüllt auf die Seite im Browser */
void SKzDialog::Senden(int32 Nr, bool bGit)
{
	auto Sag = [this](const TCHAR* T) { Sagt = T; SagT = 7; Auffrischen(); }; FText T; if (Nr >= 0) { if (!Alte.IsValidIndex(Nr)) return; T = Alte[Nr]; } else { T.Text = Entwurf.TrimStartAndEnd(); if (T.Text.Len() < 5) { Sag(TEXT("Schreib erst kurz auf, was los ist.")); Feld = 1; return; } T.Art = TextArt; T.Lage = Wagen->LageText(); const FDateTime Z = FDateTime::Now(); T.Tag = FString::Printf(TEXT("%d.%d.%d"), Z.GetDay(), Z.GetMonth(), Z.GetYear()); }
	const FString G = Ganz(T); if (bGit) { FString U = Adresse(ARTEN[T.Art], T.Text, G); const bool bLang = U.Len() > 1900; if (bLang) { FPlatformApplicationMisc::ClipboardCopy(*G); U = Adresse(ARTEN[T.Art], T.Text, TEXT("Bitte hier mit Strg + V einfügen.")); } if (!FParse::Param(FCommandLine::Get(), TEXT("KzTest"))) FPlatformProcess::LaunchURL(*U, nullptr, nullptr); Sag(bLang ? TEXT("GitHub geht im Browser auf. Füge dort den Text mit Strg + V ein.") : TEXT("GitHub geht im Browser auf. Drück dort auf den grünen Knopf.")); }
	else { FPlatformApplicationMisc::ClipboardCopy(*G); Sag(TEXT("Kopiert! Jetzt in Discord mit Strg + V einfügen.")); } if (Nr < 0) { Alte.RemoveAll([&](const FText& Q) { return Q.Text == T.Text && Q.Art == T.Art; }); Alte.Insert(T, 0); if (Alte.Num() > 20) Alte.SetNum(20); Entwurf.Reset(); Hinten = 0; Merken(); }
}
static FString Ablage() { return FPaths::ProjectSavedDir() / (FParse::Param(FCommandLine::Get(), TEXT("KzTest")) ? TEXT("Geschrieben_test.json") : TEXT("Geschrieben.json")); }
void SKzDialog::Merken() { TArray<TSharedPtr<FJsonValue>> L; for (const FText& T : Alte) { const auto O = MakeShared<FJsonObject>(); O->SetNumberField(TEXT("art"), T.Art); O->SetStringField(TEXT("text"), T.Text); O->SetStringField(TEXT("lage"), T.Lage); O->SetStringField(TEXT("tag"), T.Tag); L.Add(MakeShared<FJsonValueObject>(O)); } FString T; FJsonSerializer::Serialize(L, TJsonWriterFactory<>::Create(&T)); FFileHelper::SaveStringToFile(T, *Ablage(), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM); }
void SKzDialog::Holen() { FString T; TArray<TSharedPtr<FJsonValue>> L; if (FFileHelper::LoadFileToString(T, *Ablage()) && FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), L)) for (const auto& V : L) { const TSharedPtr<FJsonObject>* O; if (!V->TryGetObject(O)) continue; FText Q; (*O)->TryGetNumberField(TEXT("art"), Q.Art); Q.Art = FMath::Clamp(Q.Art, 0, 3); (*O)->TryGetStringField(TEXT("text"), Q.Text); (*O)->TryGetStringField(TEXT("lage"), Q.Lage); (*O)->TryGetStringField(TEXT("tag"), Q.Tag); if (!Q.Text.IsEmpty() && Alte.Num() < 20) Alte.Add(Q); } }
