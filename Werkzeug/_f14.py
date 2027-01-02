import sys; sys.path.insert(0,'D:/KazejimaUnreal/Werkzeug'); from er import er
er('Kazejima/KzTestMiami.inl',('Dat(TEXT("Hauptmenue")); Start->Klicken(TEXT("Kennzeichen")); }, nullptr });','Dat(TEXT("Hauptmenue")); }, nullptr }); L.Add({ 1.5, [=, this] { if (!Start->Klicken(TEXT("Kennzeichen"))) UE_LOG(LogKz, Error, TEXT("Kennzeichenfeld fehlt")); }, nullptr });'))
