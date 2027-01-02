#include "Modules/ModuleManager.h"
#include "HAL/PlatformProcess.h"
#include "HAL/FileManager.h"
#include "Misc/CommandLine.h"
#include "Misc/FileHelper.h"
#include "Misc/Parse.h"
#include "Misc/Paths.h"

/* Wird das Spiel direkt geöffnet (z. B. über ein falsch angeheftetes Symbol), kennt es den Spielstand nicht.
   Dann ruft es den Starter, der legt alles richtig fest. Den Weg dorthin schreibt der Starter bei jedem Start in starter.txt */
class FKzModul : public FDefaultGameModuleImpl
{
	virtual void StartupModule() override
	{
#if UE_BUILD_SHIPPING && PLATFORM_WINDOWS
		FString U; if (FParse::Value(FCommandLine::Get(), TEXT("userdir="), U)) return;
		FString Ich = FPlatformProcess::ExecutablePath(); FPaths::NormalizeFilename(Ich); const int32 i = Ich.Find(TEXT("/spiel/Kazejima/Binaries/"), ESearchCase::IgnoreCase, ESearchDir::FromEnd); if (i < 0) return;
		const FString Ordner = Ich.Left(i); FString Weg; FFileHelper::LoadFileToString(Weg, *(Ordner / TEXT("starter.txt"))); Weg.TrimStartAndEndInline(); FProcHandle P;
		if (!Weg.IsEmpty() && IFileManager::Get().FileExists(*Weg)) P = FPlatformProcess::CreateProc(*Weg, *FString::Printf(TEXT("--nach %u"), FPlatformProcess::GetCurrentProcessId()), true, false, false, nullptr, 0, *FPaths::GetPath(Weg), nullptr);
		if (!P.IsValid()) P = FPlatformProcess::CreateProc(*Ich, *FString::Printf(TEXT("-userdir=\"%s/\" -nosplash"), *Ordner), true, false, false, nullptr, 0, *FPaths::GetPath(Ich), nullptr); // Starter verschoben oder gelöscht: wenigstens der richtige Spielstand
		if (P.IsValid()) FPlatformMisc::RequestExit(true);
#endif
	}
};
IMPLEMENT_PRIMARY_GAME_MODULE(FKzModul, Kazejima, "Kazejima");
