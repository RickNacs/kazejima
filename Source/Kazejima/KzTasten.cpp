#include "KzTasten.h"
#include "Dom/JsonObject.h"
const FKzTasten::FAktion& FKzTasten::Aktion(int32 i)
{
	static const FAktion L[ZAHL] = { { EKeys::W, TEXT("gas"), TEXT("Gas geben") }, { EKeys::S, TEXT("bremse"), TEXT("Bremsen, rückwärts") }, { EKeys::A, TEXT("links"), TEXT("Nach links") }, { EKeys::D, TEXT("rechts"), TEXT("Nach rechts") }, { EKeys::SpaceBar, TEXT("hand"), TEXT("Handbremse, Drift") }, { EKeys::N, TEXT("nitro"), TEXT("Nitro") }, { EKeys::H, TEXT("hupe"), TEXT("Hupe") }, { EKeys::R, TEXT("zurueck"), TEXT("Auto zurücksetzen") }, { EKeys::C, TEXT("kamera"), TEXT("Kamera wechseln") }, { EKeys::V, TEXT("hinten"), TEXT("Nach hinten sehen") },
		{ EKeys::E, TEXT("ja"), TEXT("Im Kreis bestätigen") }, { EKeys::K, TEXT("karte"), TEXT("Karte und Navi") }, { EKeys::G, TEXT("werkstatt"), TEXT("Werkstatt") }, { EKeys::B, TEXT("foto"), TEXT("Fotomodus") }, { EKeys::X, TEXT("abbruch"), TEXT("Auftrag abbrechen") }, { EKeys::T, TEXT("zeit"), TEXT("Tageszeit") }, { EKeys::Z, TEXT("wetter"), TEXT("Wetter") }, { EKeys::M, TEXT("musik"), TEXT("Musik an, aus") }, { EKeys::F, TEXT("vollbild"), TEXT("Vollbild") } };
	return L[i];
}
void FKzTasten::Standard() { for (int32 i = 0; i < ZAHL; i++) Ist[i] = Aktion(i).Std; }
bool FKzTasten::IstStandard() const { for (int32 i = 0; i < ZAHL; i++) if (Ist[i] != Aktion(i).Std) return false; return true; }
int32 FKzTasten::Nr(const FKey& Std) const { for (int32 i = 0; i < ZAHL; i++) if (Aktion(i).Std == Std) return i; return -1; }
int32 FKzTasten::Belegt(const FKey& K) const { for (int32 i = 0; i < ZAHL; i++) if (Ist[i] == K) return i; return -1; }
FKey FKzTasten::Um(const FKey& K, bool bMenue) const
{
	const int32 i = Nr(K); if (i >= 0) return Ist[i]; if (bMenue && (K == EKeys::Up || K == EKeys::Down || K == EKeys::Left || K == EKeys::Right)) return K; return Belegt(K) >= 0 ? EKeys::Invalid : K;
}
bool FKzTasten::Erlaubt(const FKey& K)
{
	static const TSet<FKey> Nein = { EKeys::Escape, EKeys::Enter, EKeys::LeftAlt, EKeys::RightAlt, EKeys::LeftCommand, EKeys::RightCommand, EKeys::CapsLock, EKeys::NumLock, EKeys::ScrollLock, EKeys::Pause, EKeys::F1, EKeys::F2, EKeys::F3, EKeys::F11 }; return K.IsValid() && !K.IsMouseButton() && !K.IsGamepadKey() && !K.IsTouch() && K.IsBindableInBlueprints() && !Nein.Contains(K);
}
int32 FKzTasten::Setzen(int32 i, const FKey& K) { const int32 j = Belegt(K); if (j == i) return -1; if (j >= 0) Ist[j] = Ist[i]; Ist[i] = K; return j; }
FString FKzTasten::Anzeige(const FKey& K)
{
	static const TMap<FKey, const TCHAR*> N = { { EKeys::SpaceBar, TEXT("Leertaste") }, { EKeys::LeftShift, TEXT("Umschalt links") }, { EKeys::RightShift, TEXT("Umschalt rechts") }, { EKeys::LeftControl, TEXT("Strg links") }, { EKeys::RightControl, TEXT("Strg rechts") }, { EKeys::Up, TEXT("Pfeil hoch") }, { EKeys::Down, TEXT("Pfeil runter") }, { EKeys::Left, TEXT("Pfeil links") }, { EKeys::Right, TEXT("Pfeil rechts") }, { EKeys::Tab, TEXT("Tab") }, { EKeys::BackSpace, TEXT("Rücktaste") }, { EKeys::Delete, TEXT("Entf") }, { EKeys::Insert, TEXT("Einfg") }, { EKeys::Home, TEXT("Pos1") }, { EKeys::End, TEXT("Ende") }, { EKeys::PageUp, TEXT("Bild hoch") }, { EKeys::PageDown, TEXT("Bild runter") },
		{ EKeys::Zero, TEXT("0") }, { EKeys::One, TEXT("1") }, { EKeys::Two, TEXT("2") }, { EKeys::Three, TEXT("3") }, { EKeys::Four, TEXT("4") }, { EKeys::Five, TEXT("5") }, { EKeys::Six, TEXT("6") }, { EKeys::Seven, TEXT("7") }, { EKeys::Eight, TEXT("8") }, { EKeys::Nine, TEXT("9") }, { EKeys::NumPadZero, TEXT("Num 0") }, { EKeys::NumPadOne, TEXT("Num 1") }, { EKeys::NumPadTwo, TEXT("Num 2") }, { EKeys::NumPadThree, TEXT("Num 3") }, { EKeys::NumPadFour, TEXT("Num 4") }, { EKeys::NumPadFive, TEXT("Num 5") }, { EKeys::NumPadSix, TEXT("Num 6") }, { EKeys::NumPadSeven, TEXT("Num 7") }, { EKeys::NumPadEight, TEXT("Num 8") }, { EKeys::NumPadNine, TEXT("Num 9") }, { EKeys::Add, TEXT("Num +") }, { EKeys::Subtract, TEXT("Num -") }, { EKeys::Multiply, TEXT("Num *") }, { EKeys::Divide, TEXT("Num /") }, { EKeys::Decimal, TEXT("Num ,") },
		{ EKeys::Comma, TEXT(",") }, { EKeys::Period, TEXT(".") }, { EKeys::Hyphen, TEXT("-") }, { EKeys::Equals, TEXT("=") } };
	if (const TCHAR* const* Q = N.Find(K)) return *Q; const FString S = K.GetDisplayName(false).ToString(); return S.Len() == 1 ? S.ToUpper() : S;
}
void FKzTasten::Lesen(const FJsonObject& J)
{
	Standard(); const TSharedPtr<FJsonObject>* T; if (!J.TryGetObjectField(TEXT("tasten"), T)) return; FString N; for (int32 i = 0; i < ZAHL; i++) if ((*T)->TryGetStringField(Aktion(i).Id, N)) { const FKey K{ FName(*N) }; if (Erlaubt(K)) Ist[i] = K; }
	for (int32 i = 0; i < ZAHL; i++) if (Belegt(Ist[i]) != i) { Standard(); return; } // doppelt belegt: Datei ist kaputt
}
void FKzTasten::Schreiben(FJsonObject& J) const { if (IstStandard()) { J.RemoveField(TEXT("tasten")); return; } const TSharedRef<FJsonObject> T = MakeShared<FJsonObject>(); for (int32 i = 0; i < ZAHL; i++) if (Ist[i] != Aktion(i).Std) T->SetStringField(Aktion(i).Id, Ist[i].ToString()); J.SetObjectField(TEXT("tasten"), T); }
