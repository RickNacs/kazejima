#pragma once
#include "Commandlets/Commandlet.h"
#include "KzBefehle.generated.h"
/* Holt Export/kopf.json und daten.bin herein und macht daraus Unreal-Dateien unter Content/Insel */
UCLASS() class UKzEinbauCommandlet : public UCommandlet { GENERATED_BODY() public: virtual int32 Main(const FString& P) override; };
/* Vergleicht Boden und Testfahrten mit dem alten Spiel */
UCLASS() class UKzVergleichCommandlet : public UCommandlet { GENERATED_BODY() public: virtual int32 Main(const FString& P) override; };
