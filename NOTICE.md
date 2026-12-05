# Lizenz- und Rechtehinweis

**Modul:** Arga's SWADE Horror Companion (German) (`argas-swade-horror-companion-german`)
**© 2026 Arga (Arga-Mods)**

Dieses Modul besteht aus mehreren rechtlich getrennten Bestandteilen mit
unterschiedlichen Bedingungen. Bitte alle Abschnitte beachten.

---

## 1. Programmcode

Aller von Arga erstellte Programmcode (u. a. `register.js`, Konverter,
Babele-Konfiguration und Stylesheets) steht unter der
**GNU General Public License v3.0** – siehe Datei `LICENSE`.

Code, Aufbau und Strukturierung: © 2026 Arga. Alle Rechte vorbehalten,
soweit nicht durch die GPL-3.0 ausdrücklich gewährt.

## 2. Übersetzungsdaten (deutsche Regeltexte)

Die deutschen Regeltexte in den Übersetzungsdateien (unter `compendiums/` und
`lang/` sowie die in `register.js` eingebetteten deutschen Textbausteine)
stehen **NICHT** unter der GPL-3.0 und **NICHT** unter einer offenen Lizenz.

- Die deutschen Regeltexte sind **© Ulisses Spiele** (deutsche Ausgabe:
  *Horror-Kompendium*).
- Sie werden mit **ausdrücklicher, persönlicher und nicht übertragbarer
  schriftlicher Zustimmung** verwendet. Diese schriftliche Zustimmung ist nach
  der deutschen Savage Worlds Fan-Lizenz (Punkt 4) erforderlich, um
  Regelwerksmaterial zu vervielfältigen; die Rechte an der deutschen
  Übersetzung liegen bei Ulisses.
- Die Zustimmung gilt ausschließlich für die Veröffentlichung durch Arga und
  geht **nicht** auf Dritte über, die dieses Repository kopieren, forken oder
  weiterverbreiten. Dritte benötigen eine eigene Zustimmung von Ulisses Spiele.
- Das gilt ebenso für das deutsch beschriftete Bildmaterial: die Karte von
  *Huntley House* (`assets/Huntley_House_Jason_Juta_v4_DE.webp`) und die Kopf-
  und Fußgrafiken der Kästen (`assets/toe_slice1_DE.png`,
  `assets/toe_slice3_DE.png`, `assets/rx_slice1_DE.png`); das zugrunde liegende
  Artwork ist © Pinnacle Entertainment Group.
- Aufbereitung und Strukturierung (Verlinkung, Prüfung, Korrektur,
  Formatierung u. a.): © 2026 Arga.

## 3. Savage Worlds (Deutsche Fan-Lizenz)

Dieses Modul wird unter der deutschen Savage Worlds Fan-Lizenz von Ulisses
Spiele / Pinnacle Entertainment Group veröffentlicht und ist **kostenlos**;
für das Produkt werden keine Gebühren erhoben und keine Entschädigung
angenommen (Fan-Lizenz, Punkt 7). Die Lizenz ist widerruflich (Punkt 8).

**Pflichthinweis (Fan-Lizenz, Punkt 2):**

> Dieses Produkt bezieht sich auf das Regelsystem Savage Worlds, erhältlich bei
> der Pinnacle Entertainment Group unter www.peginc.com. Savage Worlds und alle
> zugehörigen Logos und Warenzeichen sind urheberrechtlich geschützt durch die
> Pinnacle Entertainment Group. Verwendung mit Genehmigung. Die deutsche
> Übersetzung der Begrifflichkeiten von Ulisses Spiele darf verwendet werden.
> Pinnacle oder Ulisses Spiele geben keine Zusicherungen oder Garantien in
> Bezug auf die Qualität, Funktionsfähigkeit oder Eignung dieses Produkts für
> einen bestimmten Zweck.

**Pflicht-Logo:** Das offizielle „Savage Worlds Fanprodukt"-Logo wurde in
unveränderter Dimension gut sichtbar in der README eingebunden.

PNG: https://ulisses-spiele.de/wp-content/uploads/2023/06/Savage-Worlds-Fanprodukt-Logo.png

## 4. Ergänzungsschriften für Umlaute

Drei Zierschriften des Originalmoduls (Clarisse-Peg, TrashCinema, You Murder)
enthalten weder Umlaute noch „ß" und werden **nicht** mitgeliefert. Für genau
diese fehlenden Zeichen liefert das Modul drei abgeleitete Schriftdateien mit,
die zur Laufzeit nur die betreffenden Zeichen beisteuern:

| Datei | abgeleitet von | Urheber | Lizenztext |
|---|---|---|---|
| `fonts/ArgaHorrorUmlauteTitel.ttf` | IM Fell DW Pica | © 2010 Igino Marini | `fonts/OFL-Arga-Horror-Umlaute-Titel.txt` |
| `fonts/ArgaHorrorUmlauteTabellen.ttf` | Passion One | © 2011 Fontstage | `fonts/OFL-Arga-Horror-Umlaute-Tabellen.txt` |
| `fonts/ArgaHorrorUmlauteZitate.ttf` | Covered By Your Grace | © 2010 Kimberly Geswein | `fonts/OFL-Arga-Horror-Umlaute-Zitate.txt` |

Alle drei Ausgangsschriften stehen unter der **SIL Open Font License,
Version 1.1**; die abgeleiteten Dateien stehen unter derselben Lizenz und
tragen eigene Namen („Arga Horror Umlaute …"), weil die OFL die Verwendung
geschützter Schriftnamen für veränderte Fassungen untersagt.

## 5. Abhängigkeiten (nicht enthalten)

Separat zu installieren, **nicht** mitgeliefert:

- **swade-horror-companion** – das (englische) kostenpflichtige Originalmodul
  von Pinnacle, dessen Compendium-Einträge zur Laufzeit übersetzt werden. Vom
  Nutzer selbst zu besitzen; ohne dieses Modul ist die Übersetzung wirkungslos.
  Das Begrüßungsfenster bindet zur Laufzeit Seitenhintergrund, Überschriften-
  schrift, Pinselstrich und – als Schattenumriss beim Schließen – sechs
  Kreaturenbilder aus der dortigen Installation ein; keine dieser Dateien wird
  mitgeliefert.
- **Arga's SWADE Translation (German)** (`argas-swade-translation-german`) –
  die deutsche Übersetzung des SWADE-Grundregelwerks; eigenes Repository mit
  eigenem Rechtehinweis. Setzt seinerseits **swade-core-rules** (kostenpflichtig,
  Pinnacle) voraus.
- **Babele** von Simone (riccisi) – Übersetzungs-Framework; als Abhängigkeit
  (`relationships.requires`) deklariert. Eigene Lizenz von Babele.
- **libWrapper** von ruipin – Hilfsbibliothek; als Abhängigkeit
  (`relationships.requires`) deklariert. Eigene Lizenz von libWrapper.
