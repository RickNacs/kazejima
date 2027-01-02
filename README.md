# Kazejima – das Projekt zum Mitbauen

Hier liegt das ganze Unreal-Projekt. Das fertige Spiel zum Herunterladen ist im Zweig [`main`](https://github.com/RickNacs/kazejima#readme).

## Was du brauchst
- Windows 10 oder 11
- Unreal Engine 5.9 (über den Epic Games Launcher)
- Visual Studio 2022 oder die „Build Tools“ mit „Desktopentwicklung mit C++“
- Git

## Herunterladen
```
git clone -b projekt --single-branch https://github.com/RickNacs/kazejima.git
```

## Starten
1. Doppelklick auf `Kazejima.uproject`.
2. Die Frage, ob fehlende Module gebaut werden sollen, mit „Ja“ beantworten. Der erste Bau dauert ein paar Minuten.
3. Im Editor auf „Play“ drücken.

## Was ist wo
| Ordner | Inhalt |
| --- | --- |
| `Source/Kazejima` | der Code vom Spiel (C++) |
| `Source/KazejimaEditor` | Code, der Karten und Autos in Unreal einbaut |
| `Content` | Karten, Autos, Töne, Bilder |
| `Content/Daten` | Zahlen und Texte als JSON, z. B. `autos.json` und `neues.json` |
| `Werkzeug/autos` | Baukasten für die Autos (läuft in Blender) |
| `Werkzeug` | Skripte zum Bauen, Einbauen und Prüfen |
| `Starter` | die kleine `Kazejima.exe`, die das Spiel lädt und aktualisiert |
| `altes-spiel` | die alte Browser-Fassung, aus der die Karten stammen |

Die Skripte in `Werkzeug` und `Starter` haben feste Wege wie `D:/KazejimaUnreal` und `D:/games/UE_5.9`. Auf einem anderen PC müssen die angepasst werden.

Nicht dabei sind Dateien, die der PC selbst wieder erzeugt (`Binaries`, `Intermediate`, `Saved`, `Export` …).

## Änderungen zurückgeben
Am besten einen eigenen Zweig machen und auf GitHub einen „Pull Request“ zum Zweig `projekt` öffnen.
