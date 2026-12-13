# Idle Isekai – Game Design (v0.1)

> Stand: 13.12.2026 · Status: Entwurf zur Durchsicht vor Schritt 2 (Prototyp)

## 1. Vision in einem Satz

Du wirst in eine Fantasywelt wiedergeboren und baust dir dort ein Leben auf: Dein Held kämpft automatisch, sammelt Rohstoffe und stellt Ausrüstung her, auch wenn das iPhone in der Tasche ist. Man öffnet die App für kurze Sessions (1–3 Minuten), sammelt Ertrag ein, trifft ein paar Entscheidungen und schließt sie wieder.

**Design-Säulen**

1. **Kurze Sessions, langer Fortschritt:** Jede Session bringt sichtbar etwas (Level, neues Item, neue Zone).
2. **Entscheidungen statt Klicken:** Der Spieler wählt *was* passiert (Aktivität, Ausrüstung, Zone), nicht *wie* (kein Tap-Spam).
3. **Lebendige isometrische Welt:** Man sieht den Helden Holz hacken oder kämpfen, statt nur Zahlen.
4. **Fair offline:** Offline-Fortschritt ist garantiert, aber gedeckelt, damit Wiederkommen lohnt.

---

## 2. Charaktererstellung

Ein Bildschirm, in unter einer Minute erledigt.

| Auswahl | Optionen (Prototyp) | Wirkung |
|---|---|---|
| Name | frei, 2–16 Zeichen | nur kosmetisch |
| Aussehen | 2 Körpertypen × 4 Haarfarben × 3 Hauttöne | nur kosmetisch (Sprite-Tint) |
| **Herkunft** (Leben vor dem Isekai) | Büroangestellter, Sportler, Gamer | kleiner Startbonus, siehe unten |
| **Klasse** | Krieger, Waldläufer, Magier | Startwerte + Waffentyp |

**Herkunft (Flavour + kleiner Bonus):**
- *Büroangestellter:* +10 % Ertrag bei Hintergrundaktivitäten („Excel-Effizienz“)
- *Sportler:* +10 % max. HP
- *Gamer:* +10 % EXP

**Klassen (Startwerte bei Level 1):**

| Klasse | STR | DEX | INT | VIT | Waffe | Spielgefühl |
|---|---|---|---|---|---|---|
| Krieger | 6 | 3 | 2 | 5 | Schwert | robust, Nahkampf |
| Waldläufer | 3 | 6 | 3 | 4 | Bogen | schnell, kritische Treffer |
| Magier | 2 | 3 | 7 | 4 | Stab | hoher Schaden, zerbrechlich |

Der Prolog: kurze Textszene (LKW, weißes Licht, Göttin), danach Spawn im Startdorf.

---

## 3. Werte und Levelkurve

### Primärwerte
- **STR** – Nahkampfschaden, Traglast
- **DEX** – Angriffstempo, kritische Trefferchance, Fernkampfschaden
- **INT** – Magieschaden, Crafting-Qualität
- **VIT** – max. HP, HP-Regeneration

### Abgeleitete Werte
| Wert | Formel |
|---|---|
| Max. HP | `50 + VIT × 10 + Level × 5` |
| Angriff (ATK) | `Waffenschaden + Hauptwert × 1,5` (Hauptwert = STR/DEX/INT je nach Klasse) |
| Verteidigung (DEF) | Summe Rüstung + `VIT × 0,5` |
| Angriffsintervall | `max(0,6 s, 2,0 s − DEX × 0,02 s)` |
| Krit-Chance | `5 % + DEX × 0,5 %` (max. 50 %), Krit = ×1,5 Schaden |

### Level
- **EXP für nächstes Level:** `EXP(n) = round(50 × n^1,6)`
  - Lv 1→2: 50 · Lv 5→6: 657 · Lv 10→11: 1.991 · Lv 20→21: 6.034
- **Pro Level:** +3 freie Wertpunkte (manuell oder per „Auto-Verteilen“) und automatisch +1 auf den Hauptwert der Klasse.
- **Level-Cap Prototyp:** 20. Später erweiterbar (Klassenwechsel/Prestige möglich, nicht im Scope).

### Fertigkeitslevel (Skills)
Jede Hintergrundaktivität hat ein eigenes Level (1–99) mit eigener Kurve: `SkillEXP(n) = round(25 × n^1,5)`. Höheres Skill-Level = schnellere Ernte und Zugang zu besseren Rohstoffen.

---

## 4. Auto-Battle

**Ablauf:** Der Spieler wählt eine **Zone** (z. B. „Wiese am Dorfrand“). Der Held kämpft dann endlos Welle um Welle selbstständig. Kein manuelles Eingreifen nötig.

**Regeln:**
- 1 Held gegen 1–3 Gegner pro Welle, Gegner nacheinander als Ziel (niedrigste HP zuerst).
- Echtzeit-Ticks mit Angriffsintervallen (siehe oben), keine Runden.
- **Schaden:** `max(1, ATK × Zufall(0,9–1,1) − DEF_Ziel × 0,5)`, bei Krit ×1,5.
- **Fähigkeit pro Klasse** (automatisch, Abklingzeit 8 s):
  - Krieger: *Wirbelhieb* – trifft alle Gegner mit 120 % Schaden
  - Waldläufer: *Doppelschuss* – 2 Treffer à 80 %
  - Magier: *Feuerball* – 200 % auf ein Ziel
- **Tränke:** Heiltrank wird automatisch bei < 30 % HP genutzt, wenn vorhanden.
- **Niederlage:** Held fällt, 10 s Regeneration im Dorf, dann geht es automatisch in der Zone weiter. Kein Verlust von Items, nur Zeit.
- **Belohnung pro Gegner:** EXP, Gold, Drop-Chance auf Material (z. B. Schleimgel, Wolfsfell).
- **Boss:** Jede Zone hat einen Boss, der nach 10 besiegten Wellen erscheint. Sieg schaltet die nächste Zone frei.

**Zonen im Prototyp:**

| Zone | Empf. Level | Gegner | Drops | Boss |
|---|---|---|---|---|
| Wiese am Dorfrand | 1–5 | Schleim, Riesenratte | Schleimgel, Rattenfell | König-Schleim |
| Dunkelwald | 5–12 | Wolf, Goblin | Wolfsfell, Goblin-Zahn | Goblin-Häuptling |

**Kampf und Hintergrundaktivität:** Der Held macht *eine* Sache gleichzeitig: entweder kämpfen **oder** sammeln. Das ist die zentrale Entscheidung des Spielers. (Später: Begleiter/NPCs können parallel sammeln.)

---

## 5. Hintergrundaktivitäten und Offline-Fortschritt

### Aktivitäten (Prototyp: nur Holzfällen, der Rest folgt in Schritt 3)

| Aktivität | Rohstoffe (nach Skill-Level) | Basisdauer pro Ertrag |
|---|---|---|
| **Holzfällen** | Kiefernholz (1), Eichenholz (10), Ahornholz (25) | 4 s |
| Bergbau | Kupfererz (1), Eisenerz (10), Kohle (15) | 5 s |
| Kräutersammeln | Heilkraut (1), Manablume (12) | 4 s |
| Angeln | Forelle (1), Lachs (15) | 6 s |

- **Dauer pro Ertrag:** `Basisdauer × 0,99^(SkillLevel − 1)`, mit Werkzeug-Bonus (z. B. Eisenaxt −15 %).
- Jede Aktion gibt Skill-EXP, und der Held bekommt nebenbei ein wenig Charakter-EXP (10 % der Skill-EXP).

### Offline-Fortschritt
- Beim Schließen/Wechsel speichern wir `lastSeen` (Zeitstempel).
- Beim Öffnen: `vergangeneZeit = jetzt − lastSeen`, gedeckelt auf **8 Stunden** (später durch Upgrades bis 24 h).
- Die Simulation läuft **nicht** Tick für Tick, sondern wird berechnet:
  - *Sammeln:* `Anzahl = floor(vergangeneZeit / DauerProErtrag)` → Rohstoffe + EXP direkt gutschreiben.
  - *Kampf:* aus Zone und Heldenwerten wird eine durchschnittliche „Kills pro Minute“ und eine Niederlagenquote geschätzt, daraus folgen EXP, Gold und Drops (Erwartungswert, leicht randomisiert). Offline-Kampf ergibt 70 % des Online-Ertrags, damit aktives Zuschauen ein kleiner Bonus bleibt.
- Rückkehr-Dialog: „Während du weg warst (3 h 12 min): +540 Kiefernholz, Holzfällen Lv 7 → 9“.
- **Schutz gegen Uhr-Tricks:** Negative oder unrealistische Zeitsprünge werden ignoriert (später optional Serverzeit).

**Hinweis iPhone:** Eine Web-App läuft im Hintergrund auf iOS nicht weiter. Das ist kein Problem, weil der Fortschritt immer beim Öffnen berechnet wird. Push-Benachrichtigungen („Dein Lager ist voll“) sind für installierte PWAs ab iOS 16.4 möglich, aber nicht im Prototyp.

---

## 6. Ressourcen und Crafting

### Ressourcen
- **Gold** – aus Kämpfen und dem Verkauf von Items
- **Rohstoffe** – aus Aktivitäten (Holz, Erz, Kräuter, Fisch)
- **Monster-Materialien** – aus Kämpfen (Gel, Fell, Zahn)
- **Lager:** begrenzt auf 200 Stück pro Rohstoff am Anfang, später ausbaubar (gibt einen Grund, wiederzukommen).

### Werkstätten
- **Werkbank** (Holz/Leder): Werkzeuge, Bögen, Stäbe, leichte Rüstung
- **Schmiede** (Erz → Barren → Waffen/Rüstung)
- **Alchemie** (Kräuter → Tränke)

Crafting kostet Material und Zeit (läuft wie eine Hintergrundaktivität mit eigenem Skill-Level).

### Rezepte (erste Auswahl)

| Item | Werkstatt | Zutaten | Dauer | Effekt |
|---|---|---|---|---|
| Holzschwert | Werkbank | 10 Kiefernholz | 10 s | Waffe, Schaden 4 |
| Kurzbogen | Werkbank | 12 Kiefernholz, 2 Rattenfell | 15 s | Waffe, Schaden 4, +2 DEX |
| Lehrlingsstab | Werkbank | 8 Kiefernholz, 3 Schleimgel | 15 s | Waffe, Schaden 5 |
| Steinaxt | Werkbank | 15 Kiefernholz | 10 s | Holzfällen −10 % Dauer |
| Lederweste | Werkbank | 6 Rattenfell, 4 Wolfsfell | 30 s | Rüstung, DEF 3 |
| Kupferbarren | Schmiede | 3 Kupfererz | 5 s | Zwischenprodukt |
| Eisenbarren | Schmiede | 2 Eisenerz, 1 Kohle | 8 s | Zwischenprodukt |
| Eisenschwert | Schmiede | 5 Eisenbarren, 3 Eichenholz | 45 s | Waffe, Schaden 12 |
| Eisenaxt | Schmiede | 3 Eisenbarren, 5 Eichenholz | 40 s | Holzfällen −15 % Dauer |
| Kleiner Heiltrank | Alchemie | 2 Heilkraut, 1 Schleimgel | 8 s | heilt 40 % HP |

### Ausrüstungsplätze
Waffe · Kopf · Brust · Beine · Werkzeug (aktiv für die laufende Aktivität) · Accessoire.
Später: Seltenheiten (Gewöhnlich/Selten/Episch) mit Zufallswerten, durch INT beim Crafting beeinflusst.

### Quests (Ausblick Schritt 3)
Quest-Brett im Dorf mit kurzen Aufträgen („Bringe 50 Kiefernholz“, „Besiege 20 Schleime“) gegen Gold und EXP, plus eine leichte Storyline mit der Göttin.

---

## 7. Empfohlener Tech-Stack

| Bereich | Wahl | Warum |
|---|---|---|
| Sprache | **TypeScript** | Spielwerte und Speicherstand sind viel Datenlogik, Typen verhindern Fehler. |
| Build | **Vite** | Schneller Dev-Server, Hot Reload, baut statische Dateien für GitHub Pages. |
| Rendering | **PixiJS v8** (WebGL/WebGPU) | Schnellster 2D-Renderer im Browser, sehr gut auf iPhone-Safari, schlank. Isometrie ist nur eine Koordinatenumrechnung, dafür braucht es keine ganze Engine. |
| UI (Menüs, Inventar) | **HTML/CSS als Overlay** über dem Canvas | Menüs, Listen und Texte sind in HTML viel einfacher, scharf auf Retina und barrierefrei. Das Canvas zeigt nur die Welt. |
| Spiellogik | eigene, reine TS-Module (ohne Rendering) | Kampf, Sammeln und Offline-Berechnung sind dieselben Funktionen, testbar mit **Vitest**. |
| Speichern | **localStorage** (JSON, versioniert) + Export/Import als Text | Reicht für einen Spielstand, einfach. Später IndexedDB oder Cloud-Sync. |
| PWA | Web-App-Manifest + Service Worker (**vite-plugin-pwa**) | „Zum Home-Bildschirm“, Vollbild ohne Safari-Leiste, offline spielbar. |
| Grafik | Kostenlose Isometrie-Asset-Packs (z. B. Kenney, CC0) als Platzhalter | Schnell sichtbar; eigene Grafik später austauschbar. |
| Hosting | **GitHub Pages** über GitHub Actions | Kostenlos, automatisch bei jedem Push. |

**Warum nicht Phaser?** Phaser wäre auch gut, bringt aber Physik, Szenenverwaltung usw. mit, die ein Idle-Spiel kaum nutzt. PixiJS ist kleiner und lässt uns die Isometrie gezielt bauen. **Warum nicht Unity/Godot-Web?** Große Downloads, langsamer Start auf dem iPhone, schwierigeres PWA-Verhalten.

**Mobile-Details:** Hochformat zuerst, Safe-Area (Notch) beachten, große Touch-Ziele (≥ 44 pt), 30 FPS-Begrenzung im Leerlauf für Akku, Pausieren des Renderings bei verstecktem Tab.

---

## 8. Scope des Prototyps (Schritt 2)

**Drin:**
1. Projektgerüst (Vite + TS + PixiJS), lauffähig auf dem iPhone über GitHub Pages oder lokal.
2. Charaktererstellung: Name, Klasse (3), Herkunft (3), einfache Optik-Auswahl.
3. Isometrische Dorf-/Waldkarte (eine Szene, ca. 20×20 Kacheln), Held als animiertes Sprite.
4. Eine Hintergrundaktivität: **Holzfällen** mit Skill-Level und sichtbarer Animation.
5. Auto-Battle in **einer** Zone (Wiese am Dorfrand) inkl. Boss, EXP, Level-ups, Gold, Drops.
6. Umschalten zwischen „Holz sammeln“ und „Kämpfen“.
7. Offline-Fortschritt (max. 8 h) mit Rückkehr-Dialog.
8. Lokales Speichern/Laden (Autosave alle 10 s und beim Schließen).
9. Einfaches HUD: Level, EXP-Balken, HP, Gold, Holz.

**Nicht drin (Schritt 3 und später):** Crafting, Ausrüstungsslots, Quests, weitere Aktivitäten und Zonen, Sound, Cloud-Sync, Push-Benachrichtigungen, Balancing-Feinschliff.

**Erfolgskriterium:** Auf dem iPhone vom Home-Bildschirm starten, Helden erstellen, 5 Minuten zuschauen und eingreifen, App schließen, nach einer Stunde wieder öffnen und den Offline-Ertrag sehen.

---

## 9. Offene Fragen an Sebastian

1. Ton der Welt: eher humorvoll (Isekai-Klischees auf die Schippe nehmen) oder ernst?
2. Sollen Herkunft und Klasse so bleiben oder hast du eigene Ideen?
3. Grafikstil: Pixel-Art oder „glatte“ Low-Poly/Cartoon-Isometrie?
4. Ist ein 8-h-Offline-Limit für dich ok?
