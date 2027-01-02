import sys; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug'); from er import er
er('Kazejima/Kazejima.Build.cs',('"ImageCore" });','"ImageCore", "HTTP" });'))
er('Kazejima/KzAuto.cpp',('FMath::IsNaN(Y1) ? Q.Y : Y1;','FMath::IsNaN(Y1) || Y1 > 9000 ? Q.Y : Y1;'))
er('Kazejima/KzSpiel.h',('bool Auffrischbar() const;','bool Auffrischbar() const; FString Starter; int32 Neueste = 0; double NetzZeit = -99; void NeuesteHolen(TFunction<void(bool)> Da);'))
er('Kazejima/KzSpielStart.cpp',
('bool AKzWagen::Auffrischbar() const { return true; }\nFString AKzWagen::UpdateText() const { return TEXT("Aktualisieren"); }\nvoid AKzWagen::Aktualisieren() { if (Dialog) Dialog->Auf(SKzDialog::Neues); }\n','''
/* ---------- Aktualisieren: nur auf Knopfdruck. Das Spiel sieht nach, was es gibt; laden und tauschen macht die Kazejima.exe ---------- */
void AKzWagen::NeuesteHolen(TFunction<void(bool)> Da)
{
	FString Wo = TEXT("https://raw.githubusercontent.com/RickNacs/kazejima/main/"), P; if (FParse::Value(FCommandLine::Get(), TEXT("KzNetz="), P) && P.StartsWith(TEXT("http://127.0.0.1:"))) Wo = P; // Prüflauf: nur vom eigenen Computer
	const auto R = FHttpModule::Get().CreateRequest(); R->SetURL(Wo + FString::Printf(TEXT("version.json?t=%lld"), FDateTime::UtcNow().ToUnixTimestamp())); R->SetVerb(TEXT("GET")); R->SetHeader(TEXT("User-Agent"), TEXT("Kazejima")); R->SetTimeout(8); TWeakObjectPtr<AKzWagen> Ich(this);
	R->OnProcessRequestComplete().BindLambda([Ich, Da](FHttpRequestPtr, FHttpResponsePtr A, bool bOk) { if (!Ich.IsValid()) return; TSharedPtr<FJsonObject> J; int32 V = 0; bOk = bOk && A && A->GetResponseCode() == 200 && FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(A->GetContentAsString()), J) && J && J->TryGetNumberField(TEXT("version"), V) && V > 0; if (bOk) Ich->Neueste = V; UE_LOG(LogKzSt, Display, TEXT("NETZ ok %d, neueste %d, hier %d"), bOk, V, SKzDialog::VersionNr()); if (Ich->Start) Ich->Start->Auffrischen(); if (Da) Da(bOk); }); R->ProcessRequest();
}
bool AKzWagen::Auffrischbar() const { return Neueste > SKzDialog::VersionNr(); }
FString AKzWagen::UpdateText() const { return TEXT("Aktualisieren"); }
void AKzWagen::Aktualisieren()
{
	if (FPlatformTime::Seconds() - NetzZeit < 2) return; NetzZeit = FPlatformTime::Seconds();
	NeuesteHolen([this](bool bOk)
	{
		if (!Dialog) return; if (!bOk) { Dialog->Auf(SKzDialog::Neues, TEXT("Keine Verbindung zum Internet")); return; } if (!Auffrischbar()) { Dialog->Auf(SKzDialog::Neues, TEXT("Du hast schon die neueste Version")); return; }
		if (Starter.IsEmpty() || !IFileManager::Get().FileExists(*Starter)) { Dialog->Auf(SKzDialog::Neues, TEXT("Bitte über Kazejima.exe starten")); return; }
		OrtMerken(); Stand.Sichern(); if (FPlatformProcess::CreateProc(*Starter, TEXT("--aktualisieren"), true, false, false, nullptr, 0, *FPaths::GetPath(Starter), nullptr).IsValid()) FPlatformMisc::RequestExit(false); else Dialog->Auf(SKzDialog::Neues, TEXT("Das Aktualisieren ließ sich nicht starten"));
	});
}
'''),
('#include "GameFramework/PlayerController.h"\n','#include "GameFramework/PlayerController.h"\n#include "HttpModule.h"\n#include "Interfaces/IHttpRequest.h"\n#include "Interfaces/IHttpResponse.h"\n#include "Dom/JsonObject.h"\n#include "HAL/FileManager.h"\n#include "Misc/Paths.h"\n#include "Serialization/JsonReader.h"\n#include "Serialization/JsonSerializer.h"\n'),
('if (Start) Start->Auf(); MausAn(true); Schnitt();\n','if (Start) Start->Auf(); MausAn(true); Schnitt(); if (!Starter.IsEmpty() && FPlatformTime::Seconds() - NetzZeit > 60) { NetzZeit = FPlatformTime::Seconds(); NeuesteHolen(nullptr); }\n'))
