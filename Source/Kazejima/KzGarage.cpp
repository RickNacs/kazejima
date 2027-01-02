#include "KzGarage.h"
#include "Dom/JsonObject.h"
#include "HAL/FileManager.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonSerializer.h"
#include "Serialization/JsonWriter.h"
DEFINE_LOG_CATEGORY_STATIC(LogKzG, Log, All);

const TCHAR* FKzTune::Schluessel[Zahl] = { TEXT("motor"), TEXT("turbo"), TEXT("reifen"), TEXT("fahrwerk"), TEXT("bremsen"), TEXT("nitro"), TEXT("kit"), TEXT("spoiler"), TEXT("felge"), TEXT("felgf"), TEXT("tief"), TEXT("auspuff"), TEXT("lack") };
int32 FKzTune::Stufen(int32 I) { return I < Kit ? 4 : FKzKatalog::Optik(I - Kit).Num(); }
const FKzWahl FKzKatalog::LACKE[13] = { { TEXT("Feuerrot"), TEXT("#d11f1a") }, { TEXT("Sonnengelb"), TEXT("#ffbe00") }, { TEXT("Ozeanblau"), TEXT("#0b5fc4") }, { TEXT("Giftgrün"), TEXT("#4fae1c") }, { TEXT("Orange"), TEXT("#f05a0c") }, { TEXT("Türkis"), TEXT("#0f9f9a") }, { TEXT("Weiß"), TEXT("#eef0ee") }, { TEXT("Silber"), TEXT("#9aa5ae") }, { TEXT("Schwarz"), TEXT("#15171b") }, { TEXT("Himbeer"), TEXT("#c2185b") }, { TEXT("Kirschblüte"), TEXT("#f59dbd") }, { TEXT("Gold"), TEXT("#e8a317") }, { TEXT("Rosé-Gold"), TEXT("#e58a7b") } };
const FKzWahl FKzKatalog::NEON[6] = { { TEXT("Aus"), TEXT("") }, { TEXT("Pink"), TEXT("#ff2f8e") }, { TEXT("Türkis"), TEXT("#10d8ff") }, { TEXT("Lila"), TEXT("#9a40ff") }, { TEXT("Grün"), TEXT("#35ff58") }, { TEXT("Orange"), TEXT("#ff6a10") } };
const FKzRauchArt FKzKatalog::RAUCH[4] = { { TEXT("Weiß"), TEXT(""), TEXT("#f4f5f8"), { 0, 0, 0 } }, { TEXT("Pink"), TEXT("pink"), TEXT("#ff4fa3"), { 1, .2f, .52f } }, { TEXT("Blau"), TEXT("blau"), TEXT("#3b8dff"), { .1f, .4f, 1 } }, { TEXT("Grün"), TEXT("gruen"), TEXT("#3fdc62"), { .12f, .85f, .25f } } };
const FKzLeistung FKzKatalog::LEISTUNG[6] = { { TEXT("Motor"), TEXT("Mehr Kraft und Höchsttempo") }, { TEXT("Turbolader"), TEXT("Schiebt stärker aus der Kurve") }, { TEXT("Reifen"), TEXT("Mehr Halt in jeder Kurve") }, { TEXT("Fahrwerk"), TEXT("Lenkt schneller und enger ein") }, { TEXT("Bremsen"), TEXT("Kürzerer Bremsweg") }, { TEXT("Nitro"), TEXT("Hält länger und schiebt mehr") } };
const TCHAR* FKzKatalog::OPTIK[7] = { TEXT("Bodykit"), TEXT("Spoiler"), TEXT("Felgen"), TEXT("Felgenfarbe"), TEXT("Tieferlegen"), TEXT("Auspuff"), TEXT("Lack") };
const TArray<const TCHAR*>& FKzKatalog::Optik(int32 I)
{
	static const TArray<const TCHAR*> L[7] = { { TEXT("Serie"), TEXT("Sport"), TEXT("Breitbau") }, { TEXT("Serie"), TEXT("Ohne"), TEXT("Lippe"), TEXT("Sport"), TEXT("Rennflügel"), TEXT("Riesig") }, { TEXT("Serie"), TEXT("Fünfstern"), TEXT("Doppelspeiche"), TEXT("Vielspeiche"), TEXT("Dreistern"), TEXT("Feinspeiche") }, { TEXT("Serie"), TEXT("Silber"), TEXT("Schwarz"), TEXT("Gold"), TEXT("Weiß"), TEXT("Rot"), TEXT("Bronze") }, { TEXT("Serie"), TEXT("Tief"), TEXT("Tiefer"), TEXT("Am Boden") }, { TEXT("Serie"), TEXT("Sport"), TEXT("Rennanlage") }, { TEXT("Glanz"), TEXT("Metallic"), TEXT("Matt"), TEXT("Perleffekt"), TEXT("Chrom") } }; return L[I];
}

/* ---------- Fahrwerte mit eingebauten Teilen ---------- */
TMap<FString, double> FKzSpec::Getunt(const FKzTune& T) const
{
	TMap<FString, double> A = P; auto Mal = [&A](const TCHAR* K, double F) { if (double* V = A.Find(K)) *V *= F; }; typedef FKzTune E;
	Mal(TEXT("acc"), 1 + .06 * T[E::Motor] + .05 * T[E::Turbo]); Mal(TEXT("top"), 1 + .025 * T[E::Motor] + .012 * T[E::Turbo]); Mal(TEXT("grip"), 1 + .05 * T[E::Reifen]); if (double* V = A.Find(TEXT("offGrip"))) *V = FMath::Min(1., *V + .02 * T[E::Reifen]); Mal(TEXT("turnR"), 1 - .035 * T[E::Fahrwerk]); A.Add(TEXT("lenk"), 1 + .1 * T[E::Fahrwerk]); Mal(TEXT("grip"), 1 + .015 * T[E::Fahrwerk]); Mal(TEXT("brake"), 1 + .1 * T[E::Bremsen]); A.Add(TEXT("nVerb"), .3 * (1 - .15 * T[E::NitroT])); A.Add(TEXT("nKraft"), 9 + 1.6 * T[E::NitroT]); return A;
}
void FKzSpec::Werte(const FKzTune& T, double A[4]) const { typedef FKzTune E; A[0] = Stats[0] + T[E::Motor] * 3 + T[E::Turbo] * 1.5 + T[E::NitroT]; A[1] = Stats[1] + T[E::Motor] * 4 + T[E::Turbo] * 3; A[2] = Stats[2] + T[E::Reifen] * 4 + T[E::Fahrwerk] * 2.5 + T[E::Bremsen] * 1.5; A[3] = Stats[3] + T[E::Reifen] * 2; for (int32 i = 0; i < 4; i++) A[i] = FMath::Min(100., A[i] / 1.22); }
FString FKzSpec::HatStreif(const FString& F) const { if (!Streif.IsEmpty()) return Streif; const FLinearColor C(FColor::FromHex(F)); return C.R * .3 + C.G * .6 + C.B * .1 > .3 ? TEXT("#15171b") : TEXT("#f4f2ec"); }

/* ---------- Katalog ---------- */
static bool Lies(const FString& D, TSharedPtr<FJsonObject>& J) { FString T; return FFileHelper::LoadFileToString(T, *D) && FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(T), J) && J.IsValid(); }
int32 FKzKatalog::Nr(const FString& Id) const { return Autos.IndexOfByPredicate([&Id](const FKzSpec& S) { return S.Id == Id; }); }
bool FKzKatalog::Laden(const FString& O)
{
	if (Autos.Num()) return true; TSharedPtr<FJsonObject> J; if (!Lies(O / TEXT("autos.json"), J) || !Schrift.Laden(O) || !FFileHelper::LoadFileToArray(LeeresSchild, *(O / TEXT("schild.bin")))) return false;
	auto Zahlen = [](const FJsonObject& Q, const TCHAR* K) { TArray<double> L; for (const auto& V : Q.GetArrayField(K)) L.Add(V->AsNumber()); return L; }; auto Karte = [](const FJsonObject& Q, TMap<FString, double>& M) { for (const auto& P : Q.Values) M.Add(FString(P.Key), P.Value->AsNumber()); };
	for (const auto& V : J->GetArrayField(TEXT("autos")))
	{
		const auto A = V->AsObject(); FKzSpec& S = Autos.AddDefaulted_GetRef(); auto Tx = [&A](const TCHAR* K) { return A->GetStringField(K); }; S.Id = Tx(TEXT("id")); S.Name = Tx(TEXT("name")); S.Kanji = Tx(TEXT("kanji")); S.Info = Tx(TEXT("info")); S.Fund = Tx(TEXT("fund")); S.Streif = Tx(TEXT("streif")); S.bPanda = A->GetNumberField(TEXT("panda")) != 0; Karte(*A->GetObjectField(TEXT("P")), S.P); Karte(*A->GetObjectField(TEXT("haube")), S.Haube);
		const auto St = Zahlen(*A, TEXT("stats")), Ro = Zahlen(*A, TEXT("rohr")), Fe = Zahlen(*A, TEXT("felge")), Li = Zahlen(*A, TEXT("lippe")); for (int32 i = 0; i < 4; i++) { S.Stats[i] = St[i]; S.Rohr[i] = Ro[i]; } S.Felge = FLinearColor(Fe[0], Fe[1], Fe[2]); S.Lippe = FLinearColor(Li[0], Li[1], Li[2]); int32 k = 0;
		for (const auto& Vk : A->GetArrayField(TEXT("kits")))
		{
			const auto Q = Vk->AsObject(), F = Q->GetObjectField(TEXT("kF")); FKzKit& K = S.Kits[k++]; const auto R = Zahlen(*Q, TEXT("rad")), Sv = Zahlen(*Q, TEXT("schildV")), Sh = Zahlen(*Q, TEXT("schildH")), Ha = Zahlen(*F, TEXT("haube")), Da = Zahlen(*F, TEXT("dach")); K.Rad[0] = R[0]; K.Rad[1] = R[1]; K.SchildV = FVector(Sv[0], Sv[1], Sv[2]); K.SchildH = FVector(Sh[0], Sh[1], Sh[2]); K.Rx = Q->GetNumberField(TEXT("rx"));
			FKzFolie& L = K.Folie; auto Z = [&F](const TCHAR* N) { return F->GetNumberField(N); }; L.Z0 = Z(TEXT("z0")); L.Z1 = Z(TEXT("z1")); L.Y0 = Z(TEXT("y0")); L.Y1 = Z(TEXT("y1")); L.W = Z(TEXT("W")); L.Zf = Z(TEXT("zf")); L.Zr = Z(TEXT("zr")); L.Arch = Z(TEXT("arch")); L.Tuer = Z(TEXT("tuer")); L.Unten = Z(TEXT("unten")); L.Oben = Z(TEXT("oben")); for (int32 i = 0; i < 2; i++) { L.Haube[i] = Ha[i]; L.Dach[i] = Da[i]; }
			for (const auto& U : F->GetArrayField(TEXT("umriss"))) { const auto& E = U->AsArray(); L.Umriss.Add(FVector(E[0]->AsNumber(), E[1]->AsNumber(), E[2]->AsNumber())); }
		}
	}
	int32 h = 0; for (const auto& V : J->GetArrayField(TEXT("tore"))) { int32 t = 0; for (const auto& U : V->AsArray()) { const auto Q = U->AsObject(); if (h < 2 && t < 2) Tore[h][t] = FVector4d(Q->GetNumberField(TEXT("x")), Q->GetNumberField(TEXT("y")), Q->GetNumberField(TEXT("z")), Q->GetNumberField(TEXT("s"))); t++; } h++; } return Autos.Num() == 12;
}

/* ---------- Spielstand ---------- */
FString FKzStand::SchildSauber(const FString& S) { FString O; for (const TCHAR C : S) if ((C >= 'A' && C <= 'Z') || (C >= 'a' && C <= 'z') || (C >= '0' && C <= '9') || C == ' ' || C == '-' || FCString::Strchr(TEXT("ÄÖÜäöüß"), C)) O.AppendChar(C); return O.Left(11); }
int32 FKzStand::RauchNr(const FString& Id) const { const FKzEigen* E = Autos.Find(Id); if (E) for (int32 i = 0; i < 4; i++) if (E->Rauch == FKzKatalog::RAUCH[i].Id) return i; return 0; }
void FKzStand::Laden(const FKzKatalog& K, const FString& D)
{
	Datei = D; static const TCHAR* Fa[12] = { TEXT("#0b5fc4"), TEXT("#eef0ee"), TEXT("#15171b"), TEXT("#d11f1a"), TEXT("#f05a0c"), TEXT("#ffbe00"), TEXT("#4fae1c"), TEXT("#c2185b"), TEXT("#9aa5ae"), TEXT("#8fc4c0"), TEXT("#f59dbd"), TEXT("#d11f1a") };
	for (int32 i = 0; i < K.Autos.Num(); i++) { const FString& Id = K.Autos[i].Id; FKzEigen E; E.Lack = Fa[i]; E.bStreifen = Id == TEXT("kitsune") || Id == TEXT("donner") || Id == TEXT("flamingo"); E.Neon = Id == TEXT("skyline") || Id == TEXT("tengu") ? TEXT("#10d8ff") : Id == TEXT("kitsune") ? TEXT("#ff2f8e") : Id == TEXT("oni") ? TEXT("#9a40ff") : TEXT(""); Autos.Add(Id, E); }
	if (!Lies(D, Roh)) { if (IFileManager::Get().FileExists(*D)) IFileManager::Get().Copy(*(D + TEXT(".kaputt")), *D); if (!Lies(D + TEXT(".alt"), Roh)) { Roh = MakeShared<FJsonObject>(); return; } }
	bGab = true; Roh->TryGetNumberField(TEXT("neu"), NeuV);
	FString T; if (Roh->TryGetStringField(TEXT("grafik"), T)) Grafik = T == TEXT("niedrig") ? 0 : T == TEXT("mittel") ? 1 : T == TEXT("hoch") ? 2 : 3; Tasten.Lesen(*Roh); { int32 Gz = 0; if (Roh->TryGetNumberField(TEXT("grafikA"), Gz)) GrafikA = FMath::Clamp(Gz, 0, 2); if (Roh->TryGetNumberField(TEXT("cam"), Gz) && Gz >= 0 && Gz < 4) Kam = Gz; } if (Roh->TryGetStringField(TEXT("plate"), T)) Schild = SchildSauber(T); const TArray<TSharedPtr<FJsonValue>>* L; if (Roh->TryGetArrayField(TEXT("fund"), L)) for (const auto& V : *L) { FString Id; if (V->TryGetString(Id)) { const int32 n = K.Nr(Id); if (n >= 0 && !K.Autos[n].Fund.IsEmpty()) Fund.AddUnique(Id); } } { auto Liste = [&](const TCHAR* N, TArray<int32>& Z) { if (Roh->TryGetArrayField(N, L)) for (const auto& V : *L) { int32 i = -1; if (V->TryGetNumber(i) && i >= 0 && i < 100) Z.AddUnique(i); } }; Liste(TEXT("stars"), Sterne); Liste(TEXT("starsM"), Dort.Sterne); } Roh->TryGetNumberField(TEXT("auftr"), Auftraege); Roh->TryGetNumberField(TEXT("herz"), Herzen); if (Roh->TryGetStringField(TEXT("wetter"), T)) Wetter = T == TEXT("sonne") ? 0 : T == TEXT("regen") ? 1 : 2; if (Roh->TryGetStringField(TEXT("zeit"), T)) Zeit = T == TEXT("tag") ? 0 : T == TEXT("abend") ? 1 : T == TEXT("nacht") ? 2 : 3; { double H = 0; if (Roh->TryGetNumberField(TEXT("uhr"), H) && H >= 0 && H < 24) Uhr = H; if (Roh->TryGetNumberField(TEXT("treffen"), H) && H >= 0 && H <= 100) Treffen = (int32)H; }
	auto Feld = [this](const TCHAR* N) { const TSharedPtr<FJsonObject>* O; return Roh->TryGetObjectField(N, O) ? *O : MakeShared<FJsonObject>(); }; const auto Pa = Feld(TEXT("paint")), Sp = Feld(TEXT("stripe")), Ne = Feld(TEXT("neon")), Ra = Feld(TEXT("rauch")), Tu = Feld(TEXT("tune")), Kl = Feld(TEXT("kleb"));
	for (auto& P : Autos)
	{
		FKzEigen& E = P.Value; if (Pa->TryGetStringField(P.Key, T) && T.Len() == 7 && T[0] == '#') E.Lack = T; Sp->TryGetBoolField(P.Key, E.bStreifen); if (Ne->TryGetStringField(P.Key, T)) for (const FKzWahl& W : FKzKatalog::NEON) if (T == W.Hex) E.Neon = T; if (Ra->TryGetStringField(P.Key, T)) for (const FKzRauchArt& W : FKzKatalog::RAUCH) if (T == W.Id) E.Rauch = T;
		const TSharedPtr<FJsonObject>* O; if (Tu->TryGetObjectField(P.Key, O)) for (int32 i = 0; i < FKzTune::Zahl; i++) { int32 V = 0; if ((*O)->TryGetNumberField(FKzTune::Schluessel[i], V) && V >= 0 && V < FKzTune::Stufen(i)) E.Tune.W[i] = V; }
		if (Kl->TryGetObjectField(P.Key, O)) { FKzKleber& Q = E.Kleber; (*O)->TryGetNumberField(TEXT("m"), Q.M); (*O)->TryGetNumberField(TEXT("mf"), Q.Mf); (*O)->TryGetNumberField(TEXT("tf"), Q.Tf); (*O)->TryGetNumberField(TEXT("s"), Q.S); (*O)->TryGetStringField(TEXT("nr"), Q.Nr); (*O)->TryGetStringField(TEXT("t"), Q.T); (*O)->TryGetStringField(TEXT("bild"), Q.Bild); Q.Pruefen(); }
	}
	auto Stelle = [&](const TCHAR* N, bool& b, double* O) { if (Roh->TryGetArrayField(N, L) && L->Num() == 4) { b = true; for (int32 i = 0; i < 4; i++) if (!(*L)[i]->TryGetNumber(O[i]) || !FMath::IsFinite(O[i])) b = false; } }; Stelle(TEXT("ort"), bOrt, Ort); Stelle(TEXT("ortM"), Dort.bOrt, Dort.Ort); if (Roh->TryGetStringField(TEXT("trackM"), T) && (T == TEXT("mtrack") || T == TEXT("mring") || T == TEXT("mcity") || T == TEXT("mdrift"))) Dort.Strecke = T;
	if (Roh->TryGetStringField(TEXT("track"), T) && (T == TEXT("track") || T == TEXT("ring") || T == TEXT("city") || T == TEXT("pass"))) Strecke = T; int32 Z = 0; if (Roh->TryGetNumberField(TEXT("level"), Z) && Z >= 0 && Z <= 2) Stufe = Z; if (Roh->TryGetStringField(TEXT("hilfe"), T)) bHilfe = T != TEXT("aus"); if (Roh->TryGetStringField(TEXT("geist"), T)) bGeist = T != TEXT("aus");
	{ const auto La = Feld(TEXT("laps")); for (auto& P : Runden) if (La->TryGetNumberField(P.Key, Z)) P.Value = FMath::Clamp(Z, 1, 9); auto Zeiten = [&](const TCHAR* N, TMap<FString, double>& M) { for (const auto& P : Feld(N)->Values) { double V = 0; if (P.Value->TryGetNumber(V) && V > 0 && FMath::IsFinite(V)) M.Add(FString(P.Key), V); } }; Zeiten(TEXT("best"), Beste); Zeiten(TEXT("lap"), Runde); Zeiten(TEXT("radar"), Radar); auto Wert = [this](const TCHAR* N, double& W) { double V = 0; if (Roh->TryGetNumberField(N, V) && V > 0 && FMath::IsFinite(V)) W = V; }; Wert(TEXT("drift"), Drift); Wert(TEXT("driftI"), DriftI); Wert(TEXT("driftM"), Dort.DriftI); Wert(TEXT("burnout"), Burnout); Wert(TEXT("jump"), Sprung); }
	{ const TSharedPtr<FJsonObject>* O; if (Roh->TryGetObjectField(TEXT("fahrt"), O)) Fahrt = *O; }
	if (Roh->TryGetStringField(TEXT("car"), T)) { const int32 n = K.Nr(T); if (n >= 0 && Meins(K.Autos[n])) Auto = T; }
	if (Roh->TryGetStringField(TEXT("karte"), T) && T == TEXT("miami")) Wechseln();
}
bool FKzStand::Zahl(const TCHAR* N, int32& V) const { double D = 0; if (!Roh || !Roh->TryGetNumberField(N, D)) return false; V = (int32)D; return true; }
bool FKzStand::Sichern()
{
	if (Datei.IsEmpty()) return false; if (!Roh) Roh = MakeShared<FJsonObject>(); Roh->SetNumberField(TEXT("stand"), 4); Roh->SetNumberField(TEXT("neu"), NeuV); if (Fahrt) Roh->SetObjectField(TEXT("fahrt"), Fahrt); else Roh->RemoveField(TEXT("fahrt")); Roh->SetStringField(TEXT("grafik"), Grafik == 0 ? TEXT("niedrig") : Grafik == 1 ? TEXT("mittel") : Grafik == 2 ? TEXT("hoch") : TEXT("auto")); Roh->SetNumberField(TEXT("grafikA"), GrafikA); Tasten.Schreiben(*Roh); Roh->SetNumberField(TEXT("cam"), Kam); Roh->SetStringField(TEXT("car"), Auto); Roh->SetStringField(TEXT("plate"), Schild); TArray<TSharedPtr<FJsonValue>> L; for (const FString& F : Fund) L.Add(MakeShared<FJsonValueString>(F)); Roh->SetArrayField(TEXT("fund"), L); FDort Hier; Hier.bOrt = bOrt; for (int32 i = 0; i < 4; i++) Hier.Ort[i] = Ort[i]; Hier.Strecke = Strecke; Hier.DriftI = DriftI; Hier.Sterne = Sterne; const FDort& In = bMiami ? Dort : Hier, & Cb = bMiami ? Hier : Dort; auto Stelle = [&](const TCHAR* N, const FDort& D) { if (!D.bOrt) { Roh->RemoveField(N); return; } L.Reset(); for (const double V : D.Ort) L.Add(MakeShared<FJsonValueNumber>(V)); Roh->SetArrayField(N, L); }; Stelle(TEXT("ort"), In); Stelle(TEXT("ortM"), Cb); Roh->SetStringField(TEXT("karte"), bMiami ? TEXT("miami") : TEXT("insel")); Roh->SetStringField(TEXT("trackM"), Cb.Strecke); Roh->SetNumberField(TEXT("driftM"), Cb.DriftI); for (int32 k = 0; k < 2; k++) { L.Reset(); for (const int32 i : (k ? Cb : In).Sterne) L.Add(MakeShared<FJsonValueNumber>(i)); Roh->SetArrayField(k ? TEXT("starsM") : TEXT("stars"), L); }
	TSharedPtr<FJsonObject> O[6]; for (auto& Q : O) Q = MakeShared<FJsonObject>(); for (const auto& P : Autos)
	{
		const FKzEigen& E = P.Value; O[0]->SetStringField(P.Key, E.Lack); O[1]->SetBoolField(P.Key, E.bStreifen); O[2]->SetStringField(P.Key, E.Neon); O[3]->SetStringField(P.Key, E.Rauch); const auto T = MakeShared<FJsonObject>(); for (int32 i = 0; i < FKzTune::Zahl; i++) T->SetNumberField(FKzTune::Schluessel[i], E.Tune.W[i]); O[4]->SetObjectField(P.Key, T);
		const FKzKleber& Q = E.Kleber; const auto K = MakeShared<FJsonObject>(); K->SetNumberField(TEXT("m"), Q.M); K->SetNumberField(TEXT("mf"), Q.Mf); K->SetNumberField(TEXT("tf"), Q.Tf); K->SetNumberField(TEXT("s"), Q.S); K->SetStringField(TEXT("nr"), Q.Nr); K->SetStringField(TEXT("t"), Q.T); K->SetStringField(TEXT("bild"), Q.Bild); O[5]->SetObjectField(P.Key, K);
	}
	{
		Roh->SetStringField(TEXT("track"), In.Strecke); Roh->SetNumberField(TEXT("level"), Stufe); Roh->SetStringField(TEXT("hilfe"), bHilfe ? TEXT("an") : TEXT("aus")); Roh->SetStringField(TEXT("geist"), bGeist ? TEXT("an") : TEXT("aus")); Roh->SetNumberField(TEXT("drift"), Drift); Roh->SetNumberField(TEXT("driftI"), In.DriftI); Roh->SetNumberField(TEXT("burnout"), Burnout); Roh->SetNumberField(TEXT("jump"), Sprung);
		auto Dazu = [this](const TCHAR* Na, const auto& M) { const TSharedPtr<FJsonObject>* A; const auto Q = Roh->TryGetObjectField(Na, A) ? *A : MakeShared<FJsonObject>(); for (const auto& P : M) Q->SetNumberField(P.Key, P.Value); Roh->SetObjectField(Na, Q); }; Dazu(TEXT("laps"), Runden); Dazu(TEXT("best"), Beste); Dazu(TEXT("lap"), Runde); Dazu(TEXT("radar"), Radar); Roh->SetNumberField(TEXT("auftr"), Auftraege); Roh->SetNumberField(TEXT("herz"), Herzen); Roh->SetStringField(TEXT("zeit"), Zeit == 0 ? TEXT("tag") : Zeit == 1 ? TEXT("abend") : Zeit == 2 ? TEXT("nacht") : TEXT("wechsel")); Roh->SetNumberField(TEXT("uhr"), Uhr); Roh->SetNumberField(TEXT("treffen"), Treffen); Roh->SetStringField(TEXT("wetter"), Wetter == 0 ? TEXT("sonne") : Wetter == 1 ? TEXT("regen") : TEXT("wechsel"));
	}
	const TCHAR* N[6] = { TEXT("paint"), TEXT("stripe"), TEXT("neon"), TEXT("rauch"), TEXT("tune"), TEXT("kleb") }; for (int32 i = 0; i < 6; i++) Roh->SetObjectField(N[i], O[i]);
	FString T; FJsonSerializer::Serialize(Roh.ToSharedRef(), TJsonWriterFactory<>::Create(&T)); IFileManager& F = IFileManager::Get(); const FString Neu = Datei + TEXT(".neu"); // erst daneben schreiben, dann tauschen: so geht nie ein Stand verloren
	if (!FFileHelper::SaveStringToFile(T, *Neu, FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM)) { UE_LOG(LogKzG, Error, TEXT("Spielstand nicht geschrieben")); return false; } if (F.FileExists(*Datei)) F.Copy(*(Datei + TEXT(".alt")), *Datei); return F.Move(*Datei, *Neu, true);
}
