/* Taskleiste: wer das laufende Spiel anheftet, heftet damit den Starter an und nicht die Spieldatei */
#include "KzLeiste.h"
#if PLATFORM_WINDOWS
#include "Windows/AllowWindowsPlatformTypes.h"
#include <shellapi.h>
#include <shobjidl.h>
#include <propsys.h>
#include "Windows/HideWindowsPlatformTypes.h"
#endif
#if PLATFORM_WINDOWS
static BOOL CALLBACK KzSuche(HWND F, LPARAM Z) { DWORD Nr = 0; ::GetWindowThreadProcessId(F, &Nr); if (Nr != ::GetCurrentProcessId() || !::IsWindowVisible(F) || ::GetWindow(F, GW_OWNER)) return 1; *(HWND*)Z = F; return 0; }
#endif
bool KzLeisteSetzen(const FString& Starter)
{
#if PLATFORM_WINDOWS
	if (Starter.IsEmpty()) return true; HWND Fenster = nullptr; ::EnumWindows(KzSuche, (LPARAM)&Fenster); if (!Fenster) return false;
	IPropertyStore* L = nullptr; if (FAILED(SHGetPropertyStoreForWindow(Fenster, __uuidof(IPropertyStore), (void**)&L)) || !L) return true;
	FString Weg = Starter; Weg.ReplaceInline(TEXT("/"), TEXT("\\"));
	auto Setz = [L](DWORD Nr, const FString& W) { PROPERTYKEY K = { { 0x9F4C2855, 0x9F79, 0x4B39, { 0xA8, 0xD0, 0xE1, 0xD4, 0x2D, 0xE1, 0xD5, 0xF3 } }, Nr }; PROPVARIANT V; FMemory::Memzero(V); V.vt = VT_LPWSTR; V.pwszVal = const_cast<wchar_t*>(*W); L->SetValue(K, V); };
	Setz(2, TEXT("\"") + Weg + TEXT("\"")); Setz(4, TEXT("Kazejima")); Setz(3, Weg + TEXT(",0")); Setz(5, Weg.Len() < 128 ? Weg : FString(TEXT("RickNacs.Kazejima"))); // Befehl, Name, Bild, Kennung. Die Kennung ist der Weg zum Starter: so führt Windows auch sein angeheftetes Symbol, und beide werden eins
	L->Commit(); L->Release();
#endif
	return true;
}
