# SudokuWeb - Phase 2 (Visual Studio 2026)

ASP.NET Core (`net10.0`) mit Browser-Oberfläche. Die Sudoku-Lösung läuft lokal in JavaScript.

## Start
1. `SudokuWeb.csproj` in Visual Studio 2026 öffnen (.NET 10 SDK und Workload ASP.NET und Webentwicklung).
2. F5 starten, Browser auf `https://localhost:...` öffnen.
3. Kamera starten und das Sudoku vollständig im quadratischen Ausschnitt fotografieren **oder** eine Bilddatei auswählen. Bei der Kamera wird genau der angezeigte mittige Ausschnitt übernommen; ausgewählte Bilder werden nicht quadratisch zugeschnitten.
4. **Sudoku aus Bild erkennen** klicken. Gelbe Zellen und alle übrigen Ziffern prüfen und korrigieren.
5. **Lösen** klicken. Vorgaben bleiben schwarz, berechnete Zahlen sind blau.

## Abhängigkeiten und Datenschutz
- OpenCV.js wird über `https://docs.opencv.org/4.x/opencv.js` geladen.
- Tesseract.js v6.0.1 wird über jsDelivr geladen und lädt beim ersten Einsatz OCR-Modelldateien nach.
- Internetverbindung ist für diese Bibliotheken/Modelle erforderlich. Das Bild wird in dieser Implementierung nicht an einen eigenen Backend-Service hochgeladen; die Verarbeitung erfolgt im Browser.
- Kamera benötigt `localhost` oder HTTPS und eine Browserberechtigung.

## Grenzen des Prototyps
- Die automatische Rastererkennung setzt ein deutlich sichtbares, viereckiges 9x9-Raster voraus. Sie kann bei Schatten, überlagerten Linien oder sehr schrägen Aufnahmen scheitern.
- Die OCR verarbeitet jedes Feld einzeln, passt den Schwarz-Weiß-Schwellenwert an und ist auf einzelne Ziffern von 1 bis 9 beschränkt. Sie verwendet dennoch ein allgemeines Tesseract-Modell, kein eigens trainiertes Sudoku-Ziffernmodell. Ziffern können falsch oder gar nicht erkannt werden. **Vor dem Lösen immer prüfen!**
- Bei falsch erkanntem Raster ein anderes Foto aufnehmen. Ein manueller Perspektiv-Crop ist noch nicht integriert.
- Für bessere Qualität in Phase 2.1: ein Sudoku-spezifisches ONNX-Modell, manuelle Eckpunktkorrektur, automatische Konfliktmarkierung und Tests mit echten Smartphone-Aufnahmen.
- Der Solver findet eine Lösung, prüft aber noch nicht auf Eindeutigkeit.

## Diagnose bei scheinbarem Hängen
- Während der Rastererkennung wird der Lade- und Initialisierungsstatus von OpenCV angezeigt; schlägt die Initialisierung fehl, erscheint eine Fehlermeldung.
- Beim ersten Aufruf müssen OCR-Modelle geladen werden; der Fortschritt wird angezeigt und dies kann je nach Verbindung dauern.
- In Edge/Chrome F12 öffnen: **Konsole** auf rote Fehlermeldungen prüfen und **Netzwerk** auf blockierte Downloads von OpenCV, jsDelivr und Tesseract-Modellen.
- Die OpenCV-Rastererkennung wird nach spätestens 30 Sekunden abgebrochen.
