// Prüfwerte der Originalfunktionen, die weiter unten deutsch nachgebaut
// werden (automatisch erzeugte Datei).
import {
  ORIGINAL_PRUEFWERTE, argaNormQuelltext, argaPasstAufPruefwert, argaImQuelltextEnthalten,
} from './scripts/original-pruefwerte.mjs';

const MODULE_ID = 'argas-swade-horror-companion-german';
const ORIGINAL_ID = 'swade-horror-companion';
// Buchstaben-Token des Originals (Platzhalterbild mit dem Anfangsbuchstaben des Namens).
const ARGA_BUCHSTABEN_TOKEN = new RegExp(`^modules/${ORIGINAL_ID}/assets/tokens/[A-Z]\\.webp$`);

// Läuft der Converter gerade im eigenen Kompendium? (Array-Felder wie
// system.grants werden von Babele vollständig ersetzt; ein typweit registrierter Converter
// darf sie deshalb nur in den eigenen Packs anfassen – sonst löscht er die Übersetzung des
// Nachbarmoduls.) Babele reicht das Kompendium als vierten Wert durch; ist nichts bekannt,
// wird übersetzt.
function argaEigenesPack(kompendium) {
  const daten = kompendium?.metadata;
  if (!daten) return true;
  const kennung = String(daten.id ?? daten.collection ?? daten.name ?? '');
  if (kennung) return kennung.startsWith(ORIGINAL_ID);
  const paket = String(daten.packageName ?? daten.ownerPackageName ?? '');
  return paket ? paket === ORIGINAL_ID : true;
}

function argaModuleDisabled() {
  try { return game.settings.get(MODULE_ID, 'moduleDisabled') === true; } catch (e) { return false; }
}

// Originalmodul (kostenpflichtig) aktiv? HARTE Voraussetzung – ohne das Original
// findet keine Übersetzung statt. Die `requires`-Angabe in module.json lässt sich
// leicht entfernen, daher zusätzlich dieser Laufzeit-Check.
function originalActive() {
  try { return game.modules.get(ORIGINAL_ID)?.active === true; } catch (e) { return false; }
}

function argaActive() {
  if (game.settings.get('core', 'language') !== 'de') return false;
  if (!originalActive()) return false;
  return !argaModuleDisabled();
}

let argaSettingsRegistered = false;
function argaRegisterSettings() {
  if (argaSettingsRegistered) return;
  argaSettingsRegistered = true;
  game.settings.register(MODULE_ID, 'moduleDisabled', {
    name: 'Modul deaktivieren',
    hint: 'Deaktiviert die deutsche Übersetzung des Horror Companion, unabhängig von der eingestellten Sprache. Charaktere und Items, die unter Nutzung der übersetzten Kompendien in der Spielwelt erstellt wurden, bleiben jedoch weiterhin deutsch.',
    scope: 'client',
    config: true,
    type: Boolean,
    default: false,
    requiresReload: true,
  });
  game.settings.register(MODULE_ID, 'welcomeDismissed', {
    name: 'Begrüßungsfenster ausblenden',
    hint: 'Das Begrüßungsfenster dieses Moduls wird beim Start der Welt nicht mehr angezeigt. Nach einem Update des Moduls erscheint es einmal wieder.',
    scope: 'client',
    config: true,
    type: Boolean,
    default: false,
    // Gilt für den Haken im Fenster ebenso wie für die Moduleinstellungen.
    onChange: (wert) => {
      if (wert !== true) return;
      try { game.settings.set(MODULE_ID, 'welcomeDismissedVersion', argaModulVersion()); } catch (e) {}
    },
  });
  // Merker: Modulversion, bei der das Begrüßungsfenster ausgeblendet wurde.
  game.settings.register(MODULE_ID, 'welcomeDismissedVersion', {
    scope: 'client',
    config: false,
    type: String,
    default: '',
  });
  // Merker: Stelle in der Reihenfolge der Schattenumrisse des Begrüßungsfensters.
  game.settings.register(MODULE_ID, 'welcomeSchatten', {
    scope: 'client',
    config: false,
    type: Number,
    default: 0,
  });
  // Merker: Der Kompendium-Ordner des Originals wurde einmal auf „alphabetisch“
  // voreingestellt (siehe Hook 'ready'); danach gilt die Wahl des Nutzers.
  game.settings.register(MODULE_ID, 'ordnerSortierungVoreingestellt', {
    scope: 'world',
    config: false,
    type: Boolean,
    default: false,
  });
}

Hooks.once('init', () => {
  argaRegisterSettings();
  argaTokenBildImIndex();
});

// Die Inhaltsübersicht des SWADE-Systems (CompendiumTOC) zeigt bei Actors das Token-Bild
// und lädt `prototypeToken.texture.src` dafür erst beim Öffnen per getIndex() nach. Babele
// übersetzt einen Indexeintrag nur beim ersten Mal (dann fehlt das Feld noch) und verwendet
// danach das gemerkte Ergebnis – dessen Schlüssel kennt die nachgeladenen Felder nicht, das
// Token-Bild bliebe in der Übersicht englisch. Deshalb wird es nach jedem getIndex() der
// eigenen Actor-Packs aus dem Übersetzungseintrag (`horrorTokenImg`) nachgetragen.
function argaTokenBildImIndex() {
  if (!globalThis.libWrapper) return;
  libWrapper.register(MODULE_ID, 'foundry.documents.collections.CompendiumCollection.prototype.getIndex', async function (wrapped, ...args) {
    const index = await wrapped(...args);
    try {
      if (this.documentName !== 'Actor' || !String(this.collection).startsWith(`${ORIGINAL_ID}.`)) return index;
      if (!argaActive()) return index;
      const kompendium = game.babele?.translatedCompendiumFor?.(this.collection);
      if (!kompendium) return index;
      for (const eintrag of index) {
        const textur = eintrag?.prototypeToken?.texture;
        if (!textur?.src || !ARGA_BUCHSTABEN_TOKEN.test(textur.src)) continue;
        const bild = kompendium.translationsFor(eintrag)?.horrorTokenImg;
        if (typeof bild === 'string' && bild) textur.src = bild;
      }
    } catch (e) {
      console.warn(`${MODULE_ID} | Token-Bild im Kompendium-Index nicht nachgetragen`, e);
    }
    return index;
  }, 'WRAPPER');
}

// Harte Voraussetzung: Fehlt das (kostenpflichtige) Originalmodul, dauerhaft warnen.
Hooks.once('ready', () => {
  if (argaModuleDisabled()) return;
  if (!originalActive()) {
    ui.notifications?.error('Arga\'s SWADE Horror Companion (German): Das Originalmodul „Savage Worlds Horror Companion“ ist nicht aktiv – es findet keine Übersetzung statt. Bitte aktiviere das kostenpflichtige Originalmodul.', { permanent: true });
    return;
  }
  if (!argaActive()) return;
  argaVoreinstellungOrdnerSortierung();
  // Deutsche Fassung der hart englischen Modul-JS-Dialoge (siehe unten).
  // Bewusst im 'ready'-Hook: Der 'init'-Hook des Originals, der `api` setzt und
  // die Welteinstellung registriert, ist dann sicher durch.
  argaUebersetzeModulJs();
});

// ---------------------------------------------------------------------------
// Nachschlagetabellen für die Converter.
// ---------------------------------------------------------------------------

// Deutsche Namen für grants[]-Verweise: Schlüssel = UUID des referenzierten
// Items, Wert = deutscher Name (identisch mit der Übersetzung im jeweiligen
// Pack). Der Converter "grantsTranslation" ersetzt nur den zwischengespeicherten
// Anzeigenamen – uuid und img bleiben unverändert.
const argaGrantNameByUuid = {
  // abilities-Pack: grants der Ahnen-/Basisfähigkeiten. Deutsche
  // Namen exakt wie im Core-Modul (argas-swade-translation-german) übersetzt.
  "Compendium.swade-core-rules.swade-hindrances.Item.97ulajnqpnVgGb63": "Schwur",       // Vow
  "Compendium.swade-core-rules.swade-hindrances.Item.hFbO0LpbVmABCb3t": "Verpeilt",      // Clueless
  "Compendium.swade-core-rules.swade-hindrances.Item.2fIS0BZ8JFIClynB": "Angewohnheit",  // Habit
  "Compendium.swade-core-rules.swade-personal-weapons.Item.NOA98ElhCtJc4XaX": "Biss",    // Natural Bite
  "Compendium.swade-core-rules.swade-personal-weapons.Item.1TUtzm0rkTg1gyXo": "Klauen",  // Natural Claws

  // ancestries-Pack: grants der 8 Abstammungen. Horror-Fähigkeiten =
  // DE-Name aus dem abilities-Pack; Core-Items = DE-Name aus argas-swade-translation-german.
  // Ausnahmen (Flavor-Umbenennung abweichend vom Core-Item-Namen, nur hier verwendet):
  //   Fire Bad! (Core „Phobie") → „Feuer schlecht!"; Science! (Core „Arkane Resistenz") → „Wissenschaft!".
  // Engel
  "Compendium.swade-horror-companion.abilities.Item.angel00001350000": "Alterslos",                         // Ageless
  "Compendium.swade-horror-companion.abilities.Item.angel00001350001": "Verschönern",                       // Beautify
  "Compendium.swade-horror-companion.abilities.Item.angel00001350002": "Göttliche Macht",                   // Divine Might
  "Compendium.swade-horror-companion.abilities.Item.angel00001350003": "Glaube",                            // Faith
  "Compendium.swade-core-rules.swade-racial-abilities.Item.FLYDsFXsFJvZsIwc": "Fliegen",                    // Flight (Core)
  "Compendium.swade-horror-companion.abilities.Item.angel00001350005": "Immunität gegen Krankheiten und Gifte", // Immune to Disease and Poison
  "Compendium.swade-horror-companion.abilities.Item.angel00001350006": "Diener des Himmels",               // Vow → Servant of Heaven
  // Dämon
  "Compendium.swade-horror-companion.abilities.Item.demon00000120001": "Entziehen",                         // Bespoil
  "Compendium.swade-horror-companion.abilities.Item.demon00000120002": "Dunkelsicht",                       // Darkvision
  "Compendium.swade-horror-companion.abilities.Item.demon00000120003": "Pakt-Unterhändler",                 // Deal Maker
  "Compendium.swade-horror-companion.abilities.Item.demon00000120004": "Atmet nicht",                       // Doesn't Breathe
  "Compendium.swade-horror-companion.abilities.Item.demon00000120005": "Widerstand gegen Naturgewalten (Kälte, Elektrizität, Hitze)", // Environmental Resistance
  "Compendium.swade-horror-companion.abilities.Item.demon00000120006": "Immunität gegen Krankheiten und Gifte", // Immune to Disease and Poison
  "Compendium.swade-horror-companion.abilities.Item.demon00000120007": "Höllische Ausdauer",                // Infernal Stamina
  "Compendium.swade-horror-companion.abilities.Item.demon00000120008": "Beherzt",                           // Spirited
  "Compendium.swade-horror-companion.abilities.Item.demon00000120009": "Schwäche (Kaltes Eisen)",           // Weakness (Cold Iron)
  // Mumie
  "Compendium.swade-horror-companion.abilities.Item.mummy00001240000": "Alterslos",                         // Ageless
  "Compendium.swade-core-rules.swade-hindrances.Item.fcpi7DwrE1aFc8iW": "Langsam",                          // Slow (Core)
  "Compendium.swade-horror-companion.abilities.Item.mummy00001240002": "Stärke der Zeitalter",              // The Strength of Ages
  "Compendium.swade-core-rules.swade-specialabilities.Item.PeJLgvhsNJRgeyYr": "Untot",                      // Undead (Core)
  "Compendium.swade-horror-companion.abilities.Item.mummy00001240004": "Schwäche (Feuer)",                  // Weakness (Fire)
  // Phantom
  "Compendium.swade-horror-companion.abilities.Item.phantom012340000": "Alterslos",                         // Ageless
  "Compendium.swade-horror-companion.abilities.Item.phantom012340001": "Dunkelsicht",                       // Darkvision
  "Compendium.swade-horror-companion.abilities.Item.phantom012340002": "Atmet nicht",                       // Doesn't Breathe
  "Compendium.swade-horror-companion.abilities.Item.phantom012340003": "Ätherisch",                         // Ethereal
  "Compendium.swade-horror-companion.abilities.Item.phantom012340004": "Fliegen",                           // Flight
  "Compendium.swade-horror-companion.abilities.Item.phantom012340005": "Immunität gegen Krankheiten und Gifte", // Immune to Poison and Disease
  "Compendium.swade-horror-companion.abilities.Item.phantom012340006": "Starker Wille",                     // Strong Spirit
  "Compendium.swade-horror-companion.abilities.Item.phantom012340007": "Schwäche (Salz)",                   // Weakness (Salt)
  // Wiedergänger
  "Compendium.swade-horror-companion.abilities.Item.revenant12340000": "Alterslos",                         // Ageless
  "Compendium.swade-core-rules.swade-racial-abilities.Item.HARDsFXsFJvZsIwc": "Zäh",                        // Hardy (Core)
  "Compendium.swade-horror-companion.abilities.Item.revenant12340002": "Regeneration (Langsam)",            // Regeneration (Slow)
  "Compendium.swade-horror-companion.abilities.Item.revenant12340003": "Stärke der Toten",                  // Strength of the Dead
  "Compendium.swade-horror-companion.abilities.Item.revenant12340005": "Vergeltung",                        // Vengeance
  // Vampir
  "Compendium.swade-horror-companion.abilities.Item.vampire012340000": "Alterslos",                         // Ageless
  "Compendium.swade-core-rules.swade-racial-abilities.Item.BITEsFXsFJvZsIwc": "Biss",                       // Bite (Core)
  "Compendium.swade-horror-companion.abilities.Item.vampire012340002": "Dunkelsicht",                       // Darkvision
  "Compendium.swade-horror-companion.abilities.Item.vampire012340004": "Hunger",                            // Feed
  "Compendium.swade-horror-companion.abilities.Item.vampire012340005": "Regeneration (Langsam)",            // Regeneration (Slow)
  "Compendium.swade-horror-companion.abilities.Item.vampire012340006": "Stärke der Verdammten",             // Strength of the Damned
  "Compendium.swade-core-rules.swade-specialabilities.Item.qGuPWgbTEx65qQiz": "Schwäche",                   // Weakness (Core)
  // Werwolf
  "Compendium.swade-horror-companion.abilities.Item.werewolf12340000": "Biss/Klauen",                       // Bite/Claws
  "Compendium.swade-horror-companion.abilities.Item.werewolf12340001": "Kann nicht sprechen",               // Cannot speak
  "Compendium.swade-horror-companion.abilities.Item.werewolf12340002": "Wildheit",                          // Ferocity
  "Compendium.swade-core-rules.swade-racial-abilities.Item.INFRsFXsFJvZsIwc": "Wärmesicht",                 // Infravision (Core)
  "Compendium.swade-horror-companion.abilities.Item.werewolf12340004": "Regeneration (Langsam)",            // Regeneration (Slow)
  "Compendium.swade-core-rules.swade-specialabilities.Item.nmsR1n9LRHzw41DU": "Schnell",                    // Speed (Core; das PDF nennt die Fähigkeit „Geschwindigkeit")
  "Compendium.swade-horror-companion.abilities.Item.werewolf12340006": "Verwandlung",                       // Transformation
  "Compendium.swade-horror-companion.abilities.Item.werewolf12340007": "Schwäche",                          // Weakness
  // Flickwerk
  "Compendium.swade-horror-companion.abilities.Item.EszdVR6yzTtND89d": "Alterslos",                         // Ageless
  "Compendium.swade-core-rules.swade-edges.Item.Xv6TAc0VcnkEqt20": "Berserker",                             // Berserk (Core)
  "Compendium.swade-horror-companion.abilities.Item.uMjPcZLZUil6taut": "Todesdunst",                        // Death's Haze
  "Compendium.swade-core-rules.swade-hindrances.Item.qg2JfyMripHqS1O0": "Feuer schlecht!",                  // Fire Bad! (Flavor; Core „Phobie")
  "Compendium.swade-horror-companion.abilities.Item.Kjhpzd5332D0NeK3": "Teile",                             // Parts
  "Compendium.swade-core-rules.swade-edges.Item.DmK4f86PtcCZPweS": "Wissenschaft!",                         // Science! (Flavor; Core „Arkane Resistenz")
  "Compendium.swade-horror-companion.abilities.Item.68KtBv6wA7a98EQX": "Schwäche (Feuer)",                  // Weakness (Fire)

  // edges-Pack (Talent-grants). Mächte: DE-Namen exakt wie im Core-Modul
  // (argas-swade-translation-german/swade-core-rules.swade-powers) bzw. – für die
  // Horror-Mächte – wie im powers-Pack (DE-PDF-Kapitel „Magie").
  // Core-Mächte:
  "Compendium.swade-core-rules.swade-powers.Item.FSwGNyzYvYRMhOkV": "Eigenschaft erhöhen/senken",  // Boost/Lower Trait
  "Compendium.swade-core-rules.swade-powers.Item.oRef4wp8YizkFo8u": "Marionette",                   // Puppet
  "Compendium.swade-core-rules.swade-powers.Item.9Ia8jJNOCy0z7yXn": "Schutz",                       // Protection
  "Compendium.swade-core-rules.swade-powers.Item.ZENjNl2yp0p6zX7C": "Zombie",                       // Zombie
  "Compendium.swade-core-rules.swade-powers.Item.WRxYTnILZKlA53ct": "Verkleiden",                   // Disguise
  "Compendium.swade-core-rules.swade-powers.Item.oKfNj3eBIdd0Z5yB": "Empathie",                     // Empathy
  "Compendium.swade-core-rules.swade-powers.Item.AitNGEL0f6BQxmuE": "Gedankenlesen",                // Mind Reading
  "Compendium.swade-core-rules.swade-powers.Item.Tvr0FZJPP3ygOl94": "Abwehren",                     // Deflection
  "Compendium.swade-core-rules.swade-powers.Item.J1sBXophcEfZYrR7": "Furcht",                       // Fear
  "Compendium.swade-core-rules.swade-powers.Item.triR6qt9CpkMTJsl": "Illusion",                     // Illusion
  "Compendium.swade-core-rules.swade-powers.Item.AF3ASpvByLYRkdkh": "Zwiesprache",                  // Divination
  "Compendium.swade-core-rules.swade-powers.Item.R7PJ0KAU43GgLQC9": "Heilung",                      // Healing
  "Compendium.swade-core-rules.swade-powers.Item.AlGYtSZmjUDRfUGM": "Waffe verbessern",             // Smite
  // Horror-Mächte (powers-Pack, DE-PDF-Machtnamen):
  "Compendium.swade-horror-companion.powers.Item.zPUtdykhad85AEu3": "Fluch",                        // Curse
  "Compendium.swade-horror-companion.powers.Item.jSaRMH9IekMODqEO": "Albträume",                    // Nightmares
  "Compendium.swade-horror-companion.powers.Item.hZxavdVYf7cNrYGA": "Verbündeten beschwören",       // Summon Ally
  "Compendium.swade-horror-companion.powers.Item.7t963JPnNOrtLLmq": "Dämon beschwören",             // Summon Demon
  "Compendium.swade-horror-companion.powers.Item.MXaFxkQRRAXmJDEU": "Ausspähung",                   // Scrying
  // Horror-Ausrüstung (gear-Pack): „Geräte"-Items, die Talente gewähren.
  "Compendium.swade-horror-companion.gear.Item.TGwjAuh3X7tVPd92": "Höllenfeuer",                    // Hellfire
  "Compendium.swade-horror-companion.gear.Item.K4b26gk4pPJvHgLv": "Heiliges Licht",                 // Holy Light
  // Core-Nahkampfwaffe: Flügelschlag gewährt „Unarmed", via mutation in „Flügelschlag" umbenannt.
  "Compendium.swade-core-rules.swade-personal-weapons.Item.jsosTHK0r6CtNdEi": "Unbewaffnet",        // Unarmed
  // Mumie (mystische Pakete Architekt/König + Mumienfäule). Core-Machtnamen exakt wie
  // argas-swade-translation-german/swade-core-rules.swade-powers; Horror-Mächte wie im
  // powers-Pack (DE-PDF-Kap. „Magie").
  "Compendium.swade-core-rules.swade-powers.Item.7NIb4wEEMXV5tRQd": "Barriere",                     // Barrier
  "Compendium.swade-core-rules.swade-powers.Item.BZrNgowPgJsa2zhV": "Arkanes entdecken/verbergen",  // Detect/Conceal Arcana
  "Compendium.swade-core-rules.swade-powers.Item.NlhNCYkXrUDrCkra": "Telekinese",                   // Telekinesis
  "Compendium.swade-core-rules.swade-powers.Item.TPcYlGDTi3S42xbu": "Flächenschlag",                // Blast
  "Compendium.swade-core-rules.swade-powers.Item.oo3oR3kVNYcSNApZ": "Strahl",                       // Burst
  "Compendium.swade-horror-companion.powers.Item.bRRttgoC4bQAibQ3": "Verriegeln/Entriegeln",        // Lock/Unlock (Horror-Macht)
  "Compendium.swade-horror-companion.powers.Item.vYRruElrebSPv3qM": "Tücke",                        // Spite (Horror-Macht)
  "Compendium.swade-horror-companion.abilities.Item.mummyROT00000000": "Mumienfäule",               // Mummy Rot (abilities-Item „Mumienfäule")
  // Phantom (mystische Pakete Poltergeist/Schatten/Todesalb). Core-Machtnamen exakt wie
  // argas-swade-translation-german/swade-core-rules.swade-powers; Horror-Mächte wie im
  // powers-Pack. Blind = Core-Hindrance (grant), Bullet-Liste nennt die Macht
  // „Blenden" (Blind-Power) – Abweichung des Originals.
  "Compendium.swade-core-rules.swade-powers.Item.PlzAtBsLefvaGE3S": "Chaos",                        // Havoc
  "Compendium.swade-horror-companion.powers.Item.aLzYqtyEQ7xiYqQf": "Illusionäre Schrecken",        // Illusionary Horrors (Horror-Macht)
  "Compendium.swade-core-rules.swade-powers.Item.v1LPqc5as5XoP9cg": "Geräusch/Stille",              // Sound/Silence
  "Compendium.swade-core-rules.swade-powers.Item.Ewds3tTHCxbtl6i9": "Verwirrung",                   // Confusion
  "Compendium.swade-core-rules.swade-powers.Item.tvkJEXvT34m8Xx9c": "Elementarmanipulation",        // Elemental Manipulation
  "Compendium.swade-core-rules.swade-hindrances.Item.6JQGOwz8OrGf4VMX": "Blind",                    // Blind (Core-Hindrance)
  "Compendium.swade-core-rules.swade-powers.Item.AkdBstIqWvUAzJbl": "Licht/Dunkelheit",             // Light/Darkness
  "Compendium.swade-core-rules.swade-powers.Item.zCMcQuzYNvkEiw1r": "Trägheit/Beschleunigung",      // Sloth/Speed (mutation „Sloth" → „Trägheit")
  "Compendium.swade-core-rules.swade-powers.Item.YqwqnsbNoQQQTLt6": "Betäuben",                     // Stun
  // Kap. 4 Arkane Hintergründe: grants der 10 AB-Basistalente. Arkane Fertigkeiten =
  // Core-Namen (argas-swade-translation-german); Horror-Hindrances (Verderbnis/Material-
  // komponenten) = DE-PDF-Name wie im hindrances-Pack; The Sight/Alchemie = abilities-Pack.
  "Compendium.swade-core-rules.swade-skills.Item.Ii5r0pBeYHQvdYIp": "Zaubern",                      // Spellcasting (Core-Fertigkeit)
  "Compendium.swade-core-rules.swade-skills.Item.bkrB9AajSCSA6eIY": "Psionik",                      // Psionics (Core-Fertigkeit)
  "Compendium.swade-core-rules.swade-skills.Item.5qXzjDHdjaeYnBod": "Glaube",                       // Faith (Core-Fertigkeit)
  "Compendium.swade-core-rules.swade-skills.Item.3urCcNYxoelufQwp": "Fokus",                        // Focus (Core-Fertigkeit; Verdorbener)
  "Compendium.swade-horror-companion.hindrances.Item.yYujuyMwqvag7pX3": "Verderbnis",               // Corruption (Horror-Handicap)
  "Compendium.swade-horror-companion.abilities.Item.og6kTZ4ys42DFNzW": "Alchemie",                  // Alchemy (abilities-Item)
  "Compendium.swade-horror-companion.abilities.Item.4x8nwHCpH0q9dZEk": "Die Sicht",                 // The Sight (Wahrsager-Fähigkeit, abilities-Item)
  "Compendium.swade-horror-companion.edges.Item.Z15pj1k9A06qSwAk": "Bevorzugte Macht",             // Favored Powers → gewährt das Talent „Bevorzugte Macht" (Verdorbener)
};

// Grant-Anzeigenamen per EN-Namen (hat Vorrang vor der uuid-Auflösung). Nötig,
// wenn dasselbe Core-Item unter verschiedenen Anzeigenamen gewährt wird: der
// Dämonische Biss gewährt „Natural Bite" (uuid → „Biss"), benennt es aber via
// mutation in „Fangs" um → DE „Reißzähne" (DE-PDF).
const argaGrantNameByEn = {
  "Fangs": "Reißzähne",         // Dämonischer Biss (Core „Natural Bite" → hier „Reißzähne")
  "Wing Strike": "Flügelschlag", // Flügelschlag benennt die gewährte „Unarmed"-Waffe um
  "Boost Trait": "Eigenschaft erhöhen", // Engel-Tod-Paket: nur-Steigern-Variante von Boost/Lower Trait
  "Roar": "Gebrüll",            // Monster-Talente (Flickwerk/Werwolf/…): grant der Roar-Ability; 3 verschiedene uuids, daher per EN-Name (abilities-Item = „Gebrüll")
  "Electrical Discharge": "Elektrische Entladung", // Flickwerk „Entladen": gewährtes gear-Item, Name wie im gear-Pack
  "Chilling Touch": "Schaurige Berührung", // Phantom „Schaurige Berührung": benennt die gewährte „Unarmed"-Waffe um (Muster wie Wing Strike→Flügelschlag)
  "Death Touch": "Todesberührung", // Wiedergänger „Todesberührung": benennt die gewährte „Unarmed"-Waffe um (Muster wie Chilling Touch)
  // Kap. 4: Hexer/Hexe „Components" und Voodoopraktiker „Gris-Gris" gewähren dasselbe
  // Handicap (uuid 4TTjJ2BbG9gWqoxM = Materialkomponenten), tragen aber verschiedene
  // Flavor-Namen -> per EN-Name auflösen (Vorrang vor uuid). DE = DE-PDF-Bullet-Namen.
  "Components": "Komponenten",  // Hexer/Hexe
  "Gris-Gris": "Gris-Gris",     // Voodoopraktiker (Eigenname, unverändert)
};

// mutation.name innerhalb von grants[] (falls das Original Items beim
// Gewähren umbenennt).
const argaGrantMutationNameByEn = {
  "Clueless": "Verpeilt",  // Todesdunst benennt das gewährte Verpeilt um
  "Feed": "Hunger",        // Vampir-Hunger benennt die gewährte Angewohnheit um
  "Sloth": "Trägheit",     // Phantom-Todesalb: Sloth/Speed-grant, via mutation auf „Trägheit" beschränkt
  "Charm": "Bezaubern",    // Vampir-Bezaubern: gewährte „Marionette"/Puppet-Macht wird via mutation in „Bezaubern" umbenannt
};

// Alle deutschen Werte der drei Grant-Tabellen. Kein EN-Schlüssel ist zugleich
// ein abweichender DE-Wert, die Menge erkennt also eindeutig „schon übersetzt“.
const argaGrantDeutscheNamen = new Set([
  ...Object.values(argaGrantNameByUuid),
  ...Object.values(argaGrantNameByEn),
  ...Object.values(argaGrantMutationNameByEn),
]);

// system.notes eingebetteter Actor-Items (Kurznotizen wie "Reach 1",
// Talent-Voraussetzungszeilen, Gear-Anmerkungen). Schlüssel = EN-Text mit
// normalisiertem Weißraum.
const argaItemNoteByEn = {
  // gear-Pack: die beiden einzigen befüllten system.notes.
  "AP 2.": "PB 2.",
  "It doesn’t roll damage, but instead destroys what it hits, completely and forever. Unless the shot hits with a raise, a target may attempt to Evade the fateful bullet but even if successful is Stunned by the near miss.":
    "Sie richtet keinen Schaden an, sondern zerstört alles, was sie trifft, vollständig und für immer. Wenn der Schuss nicht mit einer Steigerung trifft, kann das Ziel versuchen, vor der schicksalshaften Kugel wegzuspringen, aber selbst wenn es gelingt, wird es durch den Beinahetreffer Betäubt.",
  // archetypes › Vampir › Macht „Bezaubern“: Kurzform des Talents Bezaubern.
  "No Power Modifiers": "Keine Machtmodifikatoren",
};

// Namen von Zusatz-Aktionen (system.actions.additional[].name).
const argaActionNameByEn = {
  // abilities-Pack
  "The Sight": "Die Sicht",              // Wahrsager-Makrobutton (Item bereits übersetzt)
  "Resist Roar": "Widerstehen (Gebrüll)",
  "Resist Rot": "Widerstehen (Fäule)",
  "Binding": "Bindung",
  "Hasty Binding": "Hastige Bindung",
  "Elaborate Binding": "Aufwendige Bindung",
  "Custom Binding": "Sonderanfertigung",
  "Imperfect Ward": "Unvollkommener Schutzzauber",
  "Ward": "Schutzzauber",
  "Fear Check (loyal)": "Furchtprobe (Loyal)",
  "Fear Roll": "Wurf auf Furchttabelle",   // wortgleich mit Core- und Fantasy-Modul
  "Fear Check": "Furchtprobe",
  "Slippery": "Rutschig",
  // gear-Pack. „Frenzy" wie im Core-Modul („Schneller Angriff"),
  // „Evade" = SWADE-DE „Wegspringen".
  "Frenzy": "Schneller Angriff",
  "Evade": "Wegspringen",
  "Enraged Bite": "Wütender Biss",
  "Damage to Women": "Schaden gegen Frauen",
  "2d4": "2W4",
  "Resist boom stone": "Widerstehen (Donnerstein)",
  "Entangled": "Festgehalten",
  // powers-Pack. „Status anwenden“ exakt wie im Core-Modul
  // (argas-swade-translation-german), beide Buttons rufen dessen Makro auf.
  // „Resist Dantour“ ist ein Tippfehler des EN-Originals (Erzulie Dantor).
  "Resist Exorcism": "Widerstehen (Exorzismus)",
  "Resist Scrying": "Widerstehen (Ausspähung)",
  "Resist Shroud": "Widerstehen (Grabtuch)",
  "Resist Sanctuary": "Widerstehen (Zuflucht)",
  "Resist Curse": "Widerstehen (Fluch)",
  "Resist Dantour": "Widerstehen (Dantor)",
  "Resist Kalfu": "Widerstehen (Kalfu)",
  "Marinette Attack": "Marinette-Angriff",
  "Marinette Attack (Raise)": "Marinette-Angriff (Steigerung)",
  "Spite Damage": "Tücke-Schaden",
  "Undead Damage": "Schaden an Untoten",
  "Undead Resist": "Untoten-Widerstand",
  "Apply Status": "Status anwenden",
  "Apply Status Effects": "Statuseffekte anwenden",
};

// Eigenschafts-/Fertigkeitsnamen für Aktions-Overrides (system.actions.trait
// bzw. actions.additional[].override). SWADE vergleicht diese Werte wortgenau mit
// den Attributnamen der System-Sprachdatei – daher „Geschick“ (SWADE.AttrAgi),
// nicht „Geschicklichkeit“ wie in den Regeltexten.
const argaTraitByEn = {
  "Agility": "Geschick",
  "Smarts": "Verstand",
  "Spirit": "Willenskraft",
  "Strength": "Stärke",
  "Vigor": "Konstitution",
  // Fertigkeiten als Aktions-Trait (abilities-Pack). Namen exakt wie
  // im Core-Modul, damit der Wurf die deutsche Fertigkeit des Charakters findet.
  "Intimidation": "Einschüchtern",
  "Occult": "Okkultismus",
  // gear-Pack: Aktions-Traits der Waffen-Items. „Atheltics" ist ein
  // Tippfehler des EN-Originals (Höllenfeuer) und wird mit übersetzt.
  "Fighting": "Kämpfen",
  "Shooting": "Schießen",
  "Athletics": "Athletik",
  "Atheltics": "Athletik",
  // Arkane Fertigkeiten der eingebetteten Mächte (archetypes/bestiary) und
  // Core-Aktionen der Archetypen (Wunden behandeln, Netzwerken).
  "Faith": "Glaube",
  "Spellcasting": "Zaubern",
  "Psionics": "Psionik",
  "Weird Science": "Verrückte Wissenschaft",
  "Alchemy": "Alchemie",
  "Healing": "Heilen",
  "Persuasion": "Überreden",
};

// Statblock-Felder der Mächte (system.rank / system.range / system.duration).
// Schreibweisen wie im Core-Modul (argas-swade-translation-german), damit die
// Statblock-Zeilen beider Module zusammenpassen („Eine Stunde“ statt der
// PDF-Schreibweise „1 Stunde“; Malzeichen „×2“). Der Pack-Rückgriff von Babele
// erreicht nur eingebettete Mächte mit der Kennung der GRW-Macht; Mächte mit
// eigener Kennung brauchen die Kurzformen („Sm“) hier.
const argaPowerRankByEn = {
  "Novice": "Anfänger",
  "Seasoned": "Fortgeschritten",
  "Veteran": "Veteran",
  "Heroic": "Heroisch",
  "Legendary": "Legendär",
};
const argaPowerRangeByEn = {
  "Smarts": "Verstand",
  "Sm": "Verstand",
  "Sm x2": "Verstand ×2",
  "Sm x 2": "Verstand ×2",
  "Sm ×2": "Verstand ×2",
  "Sight": "Sicht",
  "Self": "Selbst",
  "Touch": "Berührung",
  "Unlimited": "Unbegrenzt",
};
const argaPowerDurationByEn = {
  "Instant": "Sofort",
  "One hour": "Eine Stunde",
  "One Hour": "Eine Stunde",
  "One minute": "Eine Minute",
  "10 minutes": "10 Minuten",
  "Five rounds": "Fünf Runden",
  "30 minutes": "30 Minuten",
  "One night": "Eine Nacht",
  "One day": "Ein Tag",
  "24 hours": "24 Stunden",
  "One week": "Eine Woche",
  "No more than one week": "Nicht länger als eine Woche",
  "Permanent": "Permanent",
  // Das Feld ist reiner Text; die <em>-Marken des Originals würden im Bogen
  // als Zeichen angezeigt und entfallen deshalb in der deutschen Fassung.
  "Permanent (<em>lock</em>); Instant (<em>unlock</em>)": "Permanent (Verriegeln); Sofort (Entriegeln)",
  "Special": "Speziell",
  "5 (boost); Instant (lower)": "5 (Erhöhen); Sofort (Senken)",
};

// Voraussetzungen der Talente (system.requirements[].label), getrennt nach type.
// Fertigkeits-/Talentnamen exakt wie im Core-Modul (argas-swade-translation-german),
// damit der SWADE-Voraussetzungs-Check die deutschen Items des Charakters findet.
const argaRequirementSkillByEn = {
  "Taunt": "Provozieren",
  "Persuasion": "Überreden",
  "Occult": "Okkultismus",
  "arcane skill": "arkane Fertigkeit",   // Freitext (Bevorzugte Macht)
  // Kap. 4 Arkane Hintergründe: arkane Fertigkeiten als Talent-Voraussetzung.
  // Namen exakt wie im Core-Modul (argas-swade-translation-german).
  "Faith": "Glaube",
  "Psionics": "Psionik",
  "Alchemy": "Alchemie",
};
const argaRequirementEdgeByEn = {
  "Command": "Anführer",                                    // Core-Talent
  "Occultist": "Okkultist",                                // Horror-AB-Talent (edges-Pack)
  "Summon Swarm": "Schwarmrufer",                          // Mumie: Mächtiger Schwarmrufer setzt Schwarmrufer voraus
  "Hellfire": "Höllenfeuer",                               // Dämon: Versengendes Höllenfeuer setzt Höllenfeuer voraus
  "Toughness": "Engelsgleiche Zähigkeit",                  // Engel: Gottgleiche Zähigkeit setzt Engelsgleiche Zähigkeit voraus
  "Holy Light": "Heiliges Licht",                          // Engel: Versengender Flächenschlag setzt Heiliges Licht voraus
  // EN-Artefakte: das Original hat die AB-Liste von „Bevorzugte Macht" über drei
  // getrennte edge-Requirements zerrissen -> Klammern sind unvollständig.
  "Arcane Background (Blighted": "Arkaner Hintergrund (Verdorbener",
  "Warlock/Witch)": "Hexer/Hexe)",
  // Kap. 4: Voraussetzung der 18 AB-Ausbautalente = der zugehörige AB. Nur Anzeige-
  // Label; die Mechanik hängt an type/selector/value. DE = AB-Name (DE-PDF-Überschrift).
  "Arcane Background (Alchemist)": "Arkaner Hintergrund (Alchemist)",
  "Arcane Background (Demonologist)": "Arkaner Hintergrund (Dämonologe)",
  "Arcane Background (Fortune Teller)": "Arkaner Hintergrund (Wahrsager)",
  "Arcane Background (Medium)": "Arkaner Hintergrund (Medium)",
  "Arcane Background (Occultist)": "Arkaner Hintergrund (Okkultist)",
  "Arcane Background (Priest)": "Arkaner Hintergrund (Priester)",
  "Arcane Background (Psychic Investigator)": "Arkaner Hintergrund (Übersinnlicher Ermittler)",
  "Arcane Background (Voodooist)": "Arkaner Hintergrund (Voodoopraktiker)",
  "Arcane Background (Warlock/Witch)": "Arkaner Hintergrund (Hexer/Hexe)",
  // Freitext-Voraussetzung (Final Girl/Guy).
  "a generally “virtuous” person relative to the setting": "eine allgemein „tugendhafte“ Person für das Setting",
};
const argaRequirementHindranceByEn = {
};
// Abstammungs-Voraussetzungen der Monster-Talente (type 'ancestry'). Namen exakt
// wie die Abstammungs-Items im ancestries-Pack.
const argaRequirementAncestryByEn = {
  "Angel": "Engel",
  "Demon": "Dämon",
  "Mummy": "Mumie",
  "Patchwork Monster": "Flickwerk",
  "Phantom": "Phantom",
  "Revenant": "Wiedergänger",
  "Vampire": "Vampir",
  "Werewolf": "Werwolf",
};
const argaRequirementOtherByEn = {
  "Arcane Background (Any)": "Arkaner Hintergrund (beliebig)",
};

Hooks.once('babele.init', (babele) => {
  argaRegisterSettings();
  // Ohne aktives Originalmodul KEINE Übersetzung registrieren (Voraussetzung).
  if (argaModuleDisabled() || !originalActive()) return;

  // Jeder Converter gibt NUR zurück, was er wirklich übersetzt
  // hat – bei Unbekanntem `undefined` (Babele lässt das Feld dann weg, der Originalwert
  // bleibt ohnehin stehen), bei Objektfeldern nur ein Teilobjekt mit den geänderten
  // Einträgen. Die Converter unten sind typweit registriert (Item.weapon, Item.gear,
  // Item.power …) und laufen damit auch in den Packs der Nachbarmodule; ein Echo des
  // Originalwerts löschte dort je nach Ladereihenfolge die fertige Übersetzung.
  // Die Lookups fassen fremde Packs außerdem gar nicht an (Wache
  // argaEigenesPack): Auch ein korrekter Lookup überschriebe dort bewusste Eintrags-
  // Entscheidungen des Nachbarmoduls (Core-Speer: Probe „Kämpfen“, nicht „Athletik“).
  babele.registerConverters({
    // Voraussetzungen der Talente ins Deutsche übersetzen. Nur `label` wird ersetzt,
    // type/selector/value bleiben unangetastet – die Regelmechanik (Prüfung, ob ein
    // Charakter die Voraussetzung erfüllt) hängt allein an diesen Feldern.
    horrorRequirements: (original) => {
      if (!Array.isArray(original)) return undefined;
      let geaendert = false;
      const result = original.map((req) => {
        if (!req || typeof req !== 'object') return req;
        if (typeof req.label !== 'string' || req.label === '') return req;
        let de;
        switch (req.type) {
          case 'skill':     de = argaRequirementSkillByEn[req.label]; break;
          case 'edge':      de = argaRequirementEdgeByEn[req.label]; break;
          case 'hindrance': de = argaRequirementHindranceByEn[req.label]; break;
          case 'ancestry':  de = argaRequirementAncestryByEn[req.label]; break;
          // Im Freitextfeld stehen teils reine Talentnamen.
          case 'other':     de = argaRequirementOtherByEn[req.label] ?? argaRequirementEdgeByEn[req.label]; break;
          default: return req;
        }
        if (!de) return req;
        geaendert = true;
        return { ...req, label: de };
      });
      return geaendert ? result : undefined;
    },
    horrorGrants: (original, _translation, _source, kompendium) => {
      if (!Array.isArray(original)) return undefined;
      if (!argaEigenesPack(kompendium)) return undefined;   // fremdes Pack: nicht anfassen
      const result = JSON.parse(JSON.stringify(original));
      let geaendert = false;
      for (const g of result) {
        const byEn = argaGrantNameByEn[g?.name];      // EN-Anzeigename hat Vorrang
        const byUuid = argaGrantNameByUuid[g?.uuid];
        // Der Welt-Konverter wendet den Converter auch auf bereits deutsche Items an:
        // ein schon deutscher Wert darf nicht durch den UUID-Namen ersetzt werden
        // (sonst „Flügelschlag“ → „Unbewaffnet“, „Reißzähne“ → „Biss“).
        const dn = byEn ?? (argaGrantDeutscheNamen.has(g?.name) ? undefined : byUuid);
        if (dn) { g.name = dn; geaendert = true; }
        if (typeof g?.mutation?.name === 'string' && !argaGrantDeutscheNamen.has(g.mutation.name)) {
          const mut = argaGrantMutationNameByEn[g.mutation.name] ?? argaGrantNameByEn[g.mutation.name];
          if (mut) {
            // Explizite Umbenennung des gewährten Items (z. B. Feed→Hunger,
            // Clueless→Verpeilt aus dem abilities-Pack; Fangs→Reißzähne).
            g.mutation.name = mut;
            geaendert = true;
          } else if (byUuid) {
            // Abstammungen: jeder grant benennt das gewährte Item
            // beim Anwenden auf seinen DE-Namen um. Auflösung per UUID, weil derselbe
            // EN-Name je Abstammung auf verschiedene Items zeigen kann.
            g.mutation.name = byUuid;
            geaendert = true;
          }
        }
      }
      return geaendert ? result : undefined;
    },
    // Quellenangabe (system.source), sichtbar im Kopf jedes Item-Blatts – auch bei
    // den in archetypes/bestiary eingebetteten Kopien. Werte fremder Module stehen
    // wortgleich wie in deren register.js. „Monstrous Ancestry"
    // tragen nur die drei Monster-Angriffs-Items des gear-Packs.
    horrorSource: (source, translation) => {
      if (typeof translation === 'string' && translation) return translation;
      if (typeof source !== 'string') return undefined;
      const map = {
        "Horror Companion": "Horror-Kompendium",
        "Monstrous Ancestry": "Monströse Abstammung",
        "SWADE Core Rules": "Grundregelwerk",
        "Savage Worlds Adventure Edition": "Grundregelwerk",
        "Fantasy Companion": "Fantasy-Kompendium",
        "Science Fiction Companion": "Science-Fiction-Kompendium",
      };
      return map[source];
    },
    // Ladungs-Namen (system.charges.charges[].name), wortgleich mit dem
    // chargeNames-Converter des GRW-Moduls. Arrays kann Babele nicht teilweise
    // mischen, deshalb nur eigene Packs anfassen und ohne Ersetzung `undefined`.
    horrorCharges: (charges, _translation, _source, kompendium) => {
      if (!Array.isArray(charges)) return undefined;
      if (!argaEigenesPack(kompendium)) return undefined;
      let geaendert = false;
      const ersetzt = charges.map((c) => {
        if (c && typeof c === 'object' && c.name === 'Charges') {
          geaendert = true;
          return { ...c, name: 'Ladungen' };
        }
        return c;
      });
      return geaendert ? ersetzt : undefined;
    },
    // Item-Kategorien (system.category), z. B. Zwischenüberschriften der
    // Kompendiumsansicht.
    horrorCategory: (category, _translation, _source, kompendium) => {
      if (typeof category !== 'string') return undefined;
      if (!argaEigenesPack(kompendium)) return undefined;
      const map = {
        // abilities-Pack: Kategorien der Ahnen-/Sammelgruppen.
        "Ability": "Fähigkeit",
        "Angel": "Engel",
        "Demon": "Dämon",
        "Mummy": "Mumie",
        "Patchwork Monster": "Flickwerk",
        "Phantom": "Phantom",
        "Revenant": "Wiedergänger",
        "Setting Rules": "Settingregeln",
        "Vampire": "Vampir",
        "Werewolf": "Werwolf",
        // edges-Pack (Talent-Kategorien = PDF-Zwischenüberschriften Kap. 1).
        // Schreibweise wie Core-/scifi-Modul (Konsistenz auf dem Charakterbogen).
        "Background": "Hintergrund",
        "Leadership": "Anführer",
        "Social": "Sozial",
        "Weird": "Übersinnlich",
        "Power": "Macht",
        "Professional": "Experte",
        // edges-Pack (Monster-Talente Kap. 1). Ancestry-Kategorien (Angel/Demon/…)
        // sind oben bereits über den abilities-Pack abgedeckt.
        "Monstrous": "Monströs",
        // edges-Pack (Kap. 4 Arkane Hintergründe). "Arcane Background" ist die
        // Kategorie der 10 AB-Basistalente; die AB-Namen sind die Kategorien der
        // je 2 Ausbautalente. Namen exakt wie die DE-PDF-Überschriften.
        "Arcane Background": "Arkaner Hintergrund",
        "Alchemist": "Alchemist",
        "Demonologist": "Dämonologe",
        "Fortune Teller": "Wahrsager",
        "Medium": "Medium",
        "Occultist": "Okkultist",
        "Priest": "Priester",
        "Psychic Investigator": "Übersinnlicher Ermittler",
        "Voodooist": "Voodoopraktiker",
        "Warlock/Witch": "Hexer/Hexe",
        // gear-Pack. Namen = Zwischenüberschriften des dt. PDF
        // (Kap. 2 „Ausrüstung", Kap. 5 „Arkane Gegenstände"). „Special" ist eine
        // modul-eigene Kategorie ohne PDF-Pendant (die drei Monster-Angriffs-
        // Items Höllenfeuer/Heiliges Licht/Elektrische Entladung) -> „Spezial".
        "Arcane Items": "Arkane Gegenstände",
        "Alchemical Items": "Alchemistische Gegenstände",
        "Ammunition": "Munition",
        "Melee Weapons": "Nahkampfwaffen",
        "Ranged Weapons": "Fernkampfwaffen",
        "Special Gear": "Spezialausrüstung",
        "Special": "Spezial",
      };
      return map[category];
    },
    // system.notes eingebetteter Items: Map-Lookup mit normalisiertem
    // Weißraum; unbekannte Texte bleiben unverändert (undefined → Feld bleibt).
    horrorItemNotes: (notes, _translation, _source, kompendium) => {
      if (typeof notes !== 'string') return undefined;
      if (!argaEigenesPack(kompendium)) return undefined;
      const key = notes.replace(/\s+/g, ' ').trim();
      return argaItemNoteByEn[key];
    },
    // Zusatz-Aktionen (system.actions.additional): name + override übersetzen,
    // alle mechanischen Felder unverändert lassen. Liefert nur ein Teilobjekt mit
    // den geänderten Einträgen (Babele mischt rekursiv).
    horrorActionButtons: (additional, _translation, _source, kompendium) => {
      if (!additional || typeof additional !== 'object' || Array.isArray(additional)) return undefined;
      if (!argaEigenesPack(kompendium)) return undefined;
      const patch = {};
      for (const [key, val] of Object.entries(additional)) {
        const t = {};
        if (val?.name && argaActionNameByEn[val.name]) t.name = argaActionNameByEn[val.name];
        if (val?.override && argaTraitByEn[val.override]) t.override = argaTraitByEn[val.override];
        if (Object.keys(t).length) patch[key] = t;
      }
      return Object.keys(patch).length ? patch : undefined;
    },
    // Trait-Verweis einer Item-Aktion (system.actions.trait).
    horrorActionTrait: (trait, _translation, _source, kompendium) => {
      if (typeof trait !== 'string') return undefined;
      if (!argaEigenesPack(kompendium)) return undefined;
      return argaTraitByEn[trait];
    },

    // Statblock-Felder der Mächte. Lookups mit Fallthrough – greifen damit auch
    // für eingebettete power-Items in den eigenen Actor-Packs. Ein im Pack-Eintrag
    // hinterlegter Wert (2. Converter-Argument) hat Vorrang.
    // system.trapping wird NICHT per Converter übersetzt, sondern je Entry.
    horrorPowerRank: (rank, translation, _source, kompendium) => {
      if (typeof translation === 'string' && translation) return translation;
      if (!argaEigenesPack(kompendium)) return undefined;
      return argaPowerRankByEn[rank];
    },
    horrorPowerRange: (range, translation, _source, kompendium) => {
      if (typeof translation === 'string' && translation) return translation;
      if (!argaEigenesPack(kompendium)) return undefined;
      return argaPowerRangeByEn[range];
    },
    horrorPowerDuration: (duration, translation, _source, kompendium) => {
      if (typeof translation === 'string' && translation) return translation;
      if (!argaEigenesPack(kompendium)) return undefined;
      return argaPowerDurationByEn[duration];
    },

    // Bild und Token-Bild der Kreaturen (bestiary-Pack): Der Pack-Eintrag nennt das
    // Buchstaben-Token zum deutschen Namen. Es ersetzt ausschließlich ein Buchstaben-Token
    // des Originals; trägt die Kreatur dort ein anderes Bild, bleibt dieses stehen.
    // `extract` hält den Originalpfad im Schnappschuss fest – ohne ihn kann der
    // Welt-Konverter des Grundregelwerk-Moduls das Bild nicht zuordnen.
    horrorBuchstabenBild: Object.assign(
      (original, translation) => {
        if (typeof translation !== 'string' || !translation) return undefined;
        if (typeof original !== 'string' || !ARGA_BUCHSTABEN_TOKEN.test(original)) return undefined;
        return translation;
      },
      { extract: (original) => (typeof original === 'string' && original ? original : undefined) },
    ),

    // Aufstiegs-Notizen der Actor-Packs (system.advances.list, archetypes-Pack).
    // Die deutschen Texte stehen als Array im Pack-Eintrag
    // (gleiche Reihenfolge wie die EN-Liste); ersetzt wird ausschließlich
    // `notes`, die mechanischen Felder (id, rank, sort, type, planned) bleiben
    // unangetastet. Stimmen die Längen nicht überein (Modul-Update), bleibt
    // die Liste englisch, statt Notizen zu verwürfeln.
    horrorAdvanceNotes: (original, translation) => {
      if (!Array.isArray(original) || !Array.isArray(translation)) return undefined;
      if (original.length !== translation.length) return undefined;
      const result = JSON.parse(JSON.stringify(original));
      let geaendert = false;
      for (let i = 0; i < result.length; i++) {
        if (typeof translation[i] === 'string' && result[i] && typeof result[i].notes === 'string') {
          result[i].notes = translation[i];
          geaendert = true;
        }
      }
      return geaendert ? result : undefined;
    },

    // Changelog-Seite des book-Packs: Der Originaltext bleibt absichtlich englisch,
    // damit kommende Update-Informationen des Originals sichtbar bleiben; der im
    // Pack-Eintrag hinterlegte Hinweis wird ihm vorangestellt. Ohne Eintrag (alle
    // anderen Journalseiten, auch fremder Module) bleibt das Feld unangetastet.
    horrorChangelogHinweis: (original, translation) => {
      if (typeof original !== 'string') return undefined;
      if (typeof translation !== 'string' || translation === '') return undefined;
      return translation + '\n' + original;
    },
  });

  // ActiveEffect.changes: Standard-"structured"-Converter durch einfaches
  // Pfad-Mapping ersetzen. Der structured-Converter baut aus changes ein nach den
  // change-keys benanntes Objekt; bei präfix-kollidierenden Keys scheitert das
  // mergeObject → Babele bricht die Übersetzung des Dokuments ab.
  // changes sind reine Mechanik, nichts Übersetzbares.
  babele.registerMapping({
    ActiveEffect: {
      changes: 'changes',
    },
  });

  // TableResult.documentUuid übersetzbar machen (tables-Pack).
  //
  // Babeles Default-Mapping für TableResult kennt nur name und description. Die
  // Tabelle „Zufällige Psychosen (schwer)“ des Originals zeigt aber bei Ergebnis 9
  // („Ruthless“) auf das Item von „Timid“ – dasselbe Ziel wie Ergebnis 12.
  // Ohne dieses Feld ließe sich das Fehlziel nicht umbiegen und
  // „Skrupellos“ könnte nie gezogen werden.
  //
  // Der Feldname trägt das "horror"-Präfix, damit er nicht mit einem gleichnamigen
  // Schlüssel eines anderen Übersetzungsmoduls kollidiert. Wo eine
  // Übersetzungsdatei den Schlüssel nicht setzt, bleibt das Feld unangetastet
  // (PrimitiveConverter liefert dann undefined, es wird nichts gemerged).
  babele.registerMapping({
    TableResult: {
      horrorResultUuid: 'documentUuid',
    },
  });

  // Journalseiten: Feld für den Changelog-Hinweis (Converter oben). Präfix "horror",
  // damit der Name nicht mit Feldern anderer Übersetzungsmodule kollidiert.
  babele.registerMapping({
    JournalEntryPage: {
      horrorChangelog: { path: 'text.content', converter: 'horrorChangelogHinweis' },
    },
  });

  // Quellenangabe und Ladungs-Namen aller Item-Typen als Basis-Zuordnung, damit sie auch für die in
  // Actor-Packs eingebetteten Items greift (Pack-Dateien tragen kein eigenes Feld dafür).
  babele.registerMapping({
    Item: {
      horrorSource: { path: 'system.source', converter: 'horrorSource' },
      horrorCharges: { path: 'system.charges.charges', converter: 'horrorCharges' },
    },
  });

  // Eingebettete Items in Actor-Packs (archetypes/bestiary): SWADE speichert die
  // Beschreibung als String unter system.description (nicht .value wie im
  // Babele-Default). Feld-Schlüssel mit "horror"-Präfix, damit sie nicht mit
  // gleichnamigen Feldern anderer Module (argas-swade-translation-german)
  // kollidieren – die Converter sind reine Lookups und vertragen sich.
  babele.registerMapping({
    'Item.skill':     { description: 'system.description' },
    'Item.ability': {
      description: 'system.description',
      // abilities-Pack: Kategorie (Kompendium-Zwischenüberschrift)
      // und grants[] (gewährte Handicaps/Waffen) übersetzen. Reine Converter –
      // greifen auch für eingebettete ability-Items in Actor-Packs (Fallthrough).
      horrorCategory: { path: 'system.category', converter: 'horrorCategory' },
      horrorGrants:   { path: 'system.grants',   converter: 'horrorGrants' },
    },
    // ancestries-Pack: Abstammungen tragen description + grants[].
    // Als globales Mapping registriert, damit auch in Actor-Packs (archetypes)
    // eingebettete ancestry-Items übersetzt werden (Fallthrough der Converter).
    'Item.ancestry': {
      description: 'system.description',
      horrorGrants: { path: 'system.grants', converter: 'horrorGrants' },
    },
    'Item.hindrance': { description: 'system.description' },
    'Item.gear': {
      description: 'system.description',
      horrorNotes: { path: 'system.notes', converter: 'horrorItemNotes' },
      horrorActions: { path: 'system.actions.additional', converter: 'horrorActionButtons' },
      horrorTrait: { path: 'system.actions.trait', converter: 'horrorActionTrait' },
    },
    'Item.consumable': {
      description: 'system.description',
      horrorNotes: { path: 'system.notes', converter: 'horrorItemNotes' },
    },
    'Item.armor': {
      description: 'system.description',
      horrorNotes: { path: 'system.notes', converter: 'horrorItemNotes' },
    },
    'Item.shield': {
      description: 'system.description',
      horrorNotes: { path: 'system.notes', converter: 'horrorItemNotes' },
      horrorActions: { path: 'system.actions.additional', converter: 'horrorActionButtons' },
      horrorTrait: { path: 'system.actions.trait', converter: 'horrorActionTrait' },
    },
    'Item.weapon': {
      description: 'system.description',
      horrorNotes: { path: 'system.notes', converter: 'horrorItemNotes' },
      horrorActions: { path: 'system.actions.additional', converter: 'horrorActionButtons' },
      horrorTrait: { path: 'system.actions.trait', converter: 'horrorActionTrait' },
    },
    'Item.action': {
      description: 'system.description',
      horrorCategory: { path: 'system.category', converter: 'horrorCategory' },
      horrorActions: { path: 'system.actions.additional', converter: 'horrorActionButtons' },
      horrorTrait: { path: 'system.actions.trait', converter: 'horrorActionTrait' },
    },
    'Item.edge': {
      description: 'system.description',
      horrorNotes: { path: 'system.notes', converter: 'horrorItemNotes' },
      horrorActions: { path: 'system.actions.additional', converter: 'horrorActionButtons' },
      horrorTrait: { path: 'system.actions.trait', converter: 'horrorActionTrait' },
    },
    'Item.power': {
      description: 'system.description',
      horrorNotes: { path: 'system.notes', converter: 'horrorItemNotes' },
      horrorActions: { path: 'system.actions.additional', converter: 'horrorActionButtons' },
      horrorTrait: { path: 'system.actions.trait', converter: 'horrorActionTrait' },
      // Statblock-Felder per Lookup (wirkt auch auf eingebettete power-Items);
      // die Ausprägung kommt je Eintrag über das Pack-Mapping. system.arcane
      // bleibt bewusst unübersetzt (Machtpunkte-Pool-Schlüssel).
      rank: { path: 'system.rank', converter: 'horrorPowerRank' },
      range: { path: 'system.range', converter: 'horrorPowerRange' },
      duration: { path: 'system.duration', converter: 'horrorPowerDuration' },
    },
  });

  babele.register({
    module: MODULE_ID,
    lang: 'de',
    dir: 'compendiums',
  });
});

// ---------------------------------------------------------------------------
// Kompendium-Banner nach Position statt nach Pack.
//
// Die 14 Banner des Originals (assets/banner) sind waagerechte Streifen EINES
// Bildes; erst untereinander in der Reihenfolge 01…14 ergeben sie das Motiv.
// Foundry hängt jedes Banner jedoch fest an sein Pack (module.json → "banner").
// Sobald die Kompendien anders sortiert werden – alphabetisch nach den
// deutschen Labels oder von Hand umsortiert –, stehen die Streifen kreuz und
// quer und das Bild zerfällt. Im Original ist das genauso.
//
// Die Streifen werden deshalb beim Zeichnen der Kompendienleiste nach der
// ANGEZEIGTEN POSITION neu aufgehängt: 1. Zeile → Streifen 01, 2. Zeile → 02 usw.
// Das Motiv liest sich damit immer von oben nach unten durch, egal wie sortiert
// wird.
//
// Der Eingriff ist rein kosmetisch: Er ändert nur das src-Attribut des <img>
// im Sidebar-DOM. An den Packs, ihrer Sortierung und den Moduldaten ändert sich
// nichts; bei deaktiviertem Modul, fehlendem Original oder englischer
// Oberfläche passiert gar nichts.
const ARGA_BANNER_DIR = `modules/${ORIGINAL_ID}/assets/banner`;
const ARGA_BANNER_COUNT = 14;

function argaBannerSrc(pos) {
  const n = Math.min(pos, ARGA_BANNER_COUNT);
  return `${ARGA_BANNER_DIR}/banner_${String(n).padStart(2, '0')}.webp`;
}

function argaResortHorrorBanners(root) {
  let pos = 0;
  for (const row of root.querySelectorAll(`li[data-pack^="${ORIGINAL_ID}."]`)) {
    const img = row.querySelector('img.compendium-banner');
    if (!img) continue;
    pos += 1;
    const src = argaBannerSrc(pos);
    if (img.getAttribute('src') !== src) img.setAttribute('src', src);
  }
}

// ---------------------------------------------------------------------------
// Alphabetische Sortierung nach den DEUTSCHEN Labels.
//
// Foundry sortiert die Kompendien alphabetisch nach `pack.metadata.label`
// (CompendiumPacks._sortAlphabetical). Babele setzt dieses Label zwar auf den
// deutschen Text, baut aber den Sortierbaum der Sidebar nicht neu auf – der ist
// zu diesem Zeitpunkt längst mit den ENGLISCHEN Labels gebaut. Ergebnis:
// angezeigt werden deutsche Namen, sortiert wird nach den englischen.
//
// Die Zeilen werden daher beim Zeichnen im DOM nach dem angezeigten deutschen
// Namen sortiert (mit Intl.Collator, also mit korrekter Umlaut-Behandlung),
// „Regeln“ danach an den Anfang und die beiden Abenteuer ans Ende gestellt.
// Das gilt nur, wenn für die betroffene Ebene „alphabetisch“ eingestellt ist –
// bei manueller Sortierung bleibt die vom Nutzer gezogene Reihenfolge
// unangetastet. Der Ordner des Originals steht ab Werk auf „manuell“; er wird
// deshalb einmalig auf „alphabetisch“ voreingestellt (argaVoreinstellungOrdner-
// Sortierung), danach gilt die Wahl des Nutzers. Rein kosmetisch: Es ordnet
// <li>-Elemente um, nichts sonst.
function argaHorrorSortsAlphabetically(row) {
  const folderId = row.closest('li.folder[data-folder-id]')?.dataset?.folderId;
  if (folderId) {
    const folder = game.folders?.get(folderId);
    if (folder) return folder.sorting === 'a';
  }
  try { return game.packs?.sortingMode === 'a'; } catch (e) { return false; }
}

// Einmalige Voreinstellung „alphabetisch“ für den Kompendium-Ordner des
// Originals (Werkszustand „manuell“ aus dessen module.json). Nur der SL darf
// Ordner ändern; der Merker ist eine Welteinstellung, damit eine spätere
// Umstellung auf „manuell“ durch den Nutzer nicht wieder überschrieben wird.
async function argaVoreinstellungOrdnerSortierung() {
  try {
    if (!game.user?.isGM) return;
    if (game.settings.get(MODULE_ID, 'ordnerSortierungVoreingestellt') === true) return;
    const folder = game.packs?.get(`${ORIGINAL_ID}.book`)?.folder;
    if (folder && folder.sorting !== 'a') await folder.update({ sorting: 'a' });
    await game.settings.set(MODULE_ID, 'ordnerSortierungVoreingestellt', true);
    ui.compendium?.render();
  } catch (e) {
    console.warn(`${MODULE_ID} | Ordner-Sortierung konnte nicht voreingestellt werden`, e);
  }
}

function argaSortHorrorDirectory(root) {
  const collator = new Intl.Collator(game.i18n.lang);
  const titleOf = (li) => (li.querySelector('.compendium-name, .entry-name')?.textContent ?? '').trim();

  // Zeilen nach ihrem Elternelement gruppieren (Ordner bzw. Wurzelebene).
  const byParent = new Map();
  for (const row of root.querySelectorAll(`li[data-pack^="${ORIGINAL_ID}."]`)) {
    if (!row.parentElement) continue;
    if (!argaHorrorSortsAlphabetically(row)) continue;
    if (!byParent.has(row.parentElement)) byParent.set(row.parentElement, []);
    byParent.get(row.parentElement).push(row);
  }

  for (const [parent, items] of byParent) {
    if (items.length < 2) continue;
    if (items.some((li) => !titleOf(li))) continue;
    const sorted = items.slice().sort((a, b) => collator.compare(titleOf(a), titleOf(b)));
    if (items.every((li, i) => li === sorted[i])) continue;   // steht schon richtig
    // An genau der Stelle wieder einsetzen, an der die Gruppe stand – Packs
    // anderer Module in derselben Liste bleiben dadurch, wo sie sind.
    const anchor = items[0].previousSibling;
    for (const li of items) li.remove();
    const ref = anchor ? anchor.nextSibling : parent.firstChild;
    for (const li of sorted) parent.insertBefore(li, ref);
  }
}

// Eigene Packs derselben Liste (Packs anderer Module bleiben, wo sie sind).
function argaHorrorSiblings(parent) {
  return Array.from(parent.children).filter((li) => li.matches?.(`li[data-pack^="${ORIGINAL_ID}."]`));
}

// „Regeln“ immer an den Anfang – alphabetisch stünde das Pack unter „R“ mitten
// in der Liste.
function argaMoveHorrorRulesFirst(root) {
  for (const book of root.querySelectorAll(`li[data-pack="${ORIGINAL_ID}.book"]`)) {
    const parent = book.parentElement;
    if (!parent || !argaHorrorSortsAlphabetically(book)) continue;
    const first = argaHorrorSiblings(parent)[0];
    if (first && first !== book) parent.insertBefore(book, first);
  }
}

// Die beiden Abenteuer immer ans Ende, in dieser Reihenfolge.
const ARGA_ADVENTURE_PACKS = ['huntleyhouse', 'patientzero'];

function argaMoveHorrorAdventuresLast(root) {
  for (const name of ARGA_ADVENTURE_PACKS) {
    for (const adv of root.querySelectorAll(`li[data-pack="${ORIGINAL_ID}.${name}"]`)) {
      const parent = adv.parentElement;
      if (!parent || !argaHorrorSortsAlphabetically(adv)) continue;
      const sibs = argaHorrorSiblings(parent);
      const last = sibs[sibs.length - 1];
      if (last && last !== adv) parent.insertBefore(adv, last.nextSibling);
    }
  }
}

Hooks.on('renderCompendiumDirectory', (app, html) => {
  if (!argaActive()) return;
  const root = html instanceof HTMLElement ? html
             : html?.[0] instanceof HTMLElement ? html[0]
             : app?.element instanceof HTMLElement ? app.element
             : null;
  if (!root) return;
  argaSortHorrorDirectory(root);          // erst die Reihenfolge …
  argaMoveHorrorRulesFirst(root);         // … „Regeln“ an den Anfang …
  argaMoveHorrorAdventuresLast(root);     // … die Abenteuer ans Ende …
  argaResortHorrorBanners(root);          // … dann die Banner auf die neuen Positionen
});

// ---------------------------------------------------------------------------
// Deutsche Fassung der Modul-JS-Dialoge.
//
// Das Originalmodul hat kein i18n („languages": []): Alle Dialog-, Chat- und
// Einstellungstexte seines gebündelten `dist/index.js` stehen hart englisch im
// Code und sind für Babele unerreichbar. Betroffen sind die drei
// Freizeit-Funktionen (`api.carouse` / `api.earn` / `api.rest`, die das
// Kompendium-Makro „Freizeit“ aufruft), die Erweiterte Furcht-Tabelle samt
// Folgedialogen, der Wahrsager-Dialog „Die Sicht“ und die Welteinstellung
// „Slaughter Rules“.
//
// Sie werden hier auf Deutsch nachgebaut und zur Laufzeit überschrieben. Der
// Eingriff folgt demselben Muster wie die Banner- und Sortier-Eingriffe weiter
// oben: Er ersetzt Verhalten des Originals von außen, ändert aber weder dessen
// Dateien noch Daten und greift nur, wenn `argaActive()` zutrifft.
//
// Warum nicht einfach die drei deutschen Einzel-Makros aufrufen? Die Makro-
// Kopien im Kompendium sind nachweislich der ältere Stand: Die Makro-Fassung
// von „Ausruhen“ verlinkt noch das falsche Pack, sie benutzen die abgekündigte
// V1-`Dialog`-API und jQuery. Die Funktionen hier
// bilden den AKTUELLEN Stand des Originals nach, nur eben deutsch.
//
// ALTERUNGSSICHERUNG (Kernpunkt): Vor jeder Überschreibung wird der Quelltext
// des Originals über Länge und Prüfsumme mit dem Stand verglichen, gegen den
// übersetzt wurde (`scripts/original-pruefwerte.mjs`). Weicht er ab – etwa nach einem Modul-Update –,
// unterbleibt die Überschreibung, es erscheint eine Konsolenwarnung und die
// englische Fassung bleibt aktiv. Es wird also nie stillschweigend eine
// veraltete Logik eingefroren.
//
// Die Anzeigetexte sind zeichengleich mit denen des `macros`-Packs.
// ---------------------------------------------------------------------------

// Erreichbare Funktion: Quelltext direkt vergleichen. Schlägt auch an, wenn ein
// anderes Modul die Funktion bereits ersetzt hat – dann Finger weg.
function argaUnveraendert(name, funktion) {
  if (typeof funktion !== 'function') return false;
  return argaPasstAufPruefwert(argaNormQuelltext(funktion.toString()), ORIGINAL_PRUEFWERTE[name]);
}

// Modulinterne Funktionen (rollFear, gainPsychosis, …) sind von außen nicht
// greifbar. Für sie wird das gebündelte Original als Text geladen und geprüft,
// ob an einem Fundort des Suchankers ein Ausschnitt mit passendem
// Prüfwert steht.
let argaOriginalDateiCache;
async function argaOriginalDatei() {
  if (argaOriginalDateiCache !== undefined) return argaOriginalDateiCache;
  try {
    const antwort = await fetch(`modules/${ORIGINAL_ID}/dist/index.js`);
    argaOriginalDateiCache = antwort.ok ? argaNormQuelltext(await antwort.text()) : '';
  } catch (fehler) {
    argaOriginalDateiCache = '';
  }
  return argaOriginalDateiCache;
}

async function argaImOriginalUnveraendert(...namen) {
  const quelle = await argaOriginalDatei();
  if (!quelle) return false;
  return namen.every((name) => argaImQuelltextEnthalten(quelle, ORIGINAL_PRUEFWERTE[name]));
}

function argaBleibtEnglisch(was) {
  console.warn(`${MODULE_ID} | „${was}“ hat sich im Originalmodul geändert – die deutsche Fassung bleibt aus, es gilt weiter die englische.`);
}

// ---------------------------------------------------------------------------
// Freizeit (Original: src/downtime.mjs → api.carouse / api.rest / api.earn)
// ---------------------------------------------------------------------------

function argaCarouse(actor) {
  if (!actor) {
    ui.notifications.warn('Bitte wähle einen Charakter oder NSC aus');
    return;
  }
  const rang = actor.system.advances.rank;
  const betrag = 50 * 2 ** CONFIG.SWADE.ranks.findIndex((r) => r === rang);
  const kasse = actor.system.details.currency;
  // Fehler um eins wie im Original: Wer genau den Betrag besitzt, kann nicht
  // feiern. Spiellogik des Originals wird nicht repariert.
  if (betrag < kasse) {
    ChatMessage.create({
      flavor: 'Freizeit: Feiern',
      speaker: { actor },
      content: `<p>Nachdem $${betrag} ausgegeben wurden, erhält ${actor.name} eine lokale Gunst, die er jederzeit einfordern kann. Je höher sein Rang und sein allgemeines Ansehen in der Gemeinschaft ist (SL-Entscheidung), desto größer ist die Gunst.</p>`,
    });
    actor.update({ 'system.details.currency': kasse - betrag });
  } else {
    ChatMessage.create({
      flavor: 'Feiern fehlgeschlagen',
      speaker: { actor },
      content: `<p>Du hast nicht genug Geld ($${betrag}), um zu feiern</p>`,
    });
  }
}

async function argaRest(actor) {
  if (!actor) {
    ui.notifications.warn('Bitte wähle einen Charakter oder NSC aus');
    return;
  }
  ChatMessage.create({
    flavor: 'Ausruhen',
    content: 'Der Charakter erhält die Vorteile der Regeln für @UUID[Compendium.swade-core-rules.swade-actions.Item.YVraD4ql4093i6rV]{Natürliche Heilung}, einschließlich der Unterstützung durch Heiler, andere Verbündete oder angeheuerte Fachleute. Der Charakter legt außerdem eine um -2 erschwerte Verstandsprobe ab, um eine Psychose zu entfernen. Ein Erfolg entfernt eine Psychose und eine Steigerung zwei. Darüber hinaus erhält der Charakter einen Benny.',
    speaker: { actor },
  });
  const probe = await actor.rollAttribute('smarts', {
    flavor: 'Psychose entfernen',
    additionalMods: [{ label: 'Freizeit: Ausruhen', value: '-2' }],
  });
  const psychosen = actor.itemTypes.hindrance.filter((h) => h.getFlag(ORIGINAL_ID, 'psychosis'));
  const heilbar = Math.min(probe.successes, 2);
  if (heilbar <= 0) return;
  if (heilbar >= psychosen.length) {
    ChatMessage.create({
      flavor: 'Psychose geheilt',
      content: `Dieser Charakter ist von seinen Psychosen ${psychosen.map((h) => h.name).join(', ')} geheilt`,
    });
    // Das Original benutzt hier eine undeklarierte Laufvariable;
    // in einem ES-Modul wäre das ein ReferenceError, deshalb `const`.
    for (const psychose of psychosen) psychose.delete();
    return;
  }
  const optionen = psychosen.map((h) => ({ value: h.id, label: h.name }));
  const felder = foundry.applications.fields;
  // Dasselbe <select> wird in beide Formulargruppen gegeben; das geht, weil der
  // erste Block vorher als Zeichenkette gesichert wird (wie im Original).
  const auswahl = felder.createSelectInput({ options: optionen, name: 'psychRest' });
  let inhalt = felder.createFormGroup({
    input: auswahl,
    label: 'Wähle eine Psychose zum Entfernen',
    classes: ['first', 'stacked'],
  }).outerHTML;
  if (heilbar === 2) {
    inhalt += felder.createFormGroup({
      input: auswahl,
      label: 'Wähle eine zweite Psychose zum Entfernen',
      classes: ['second', 'stacked'],
    }).outerHTML;
  }
  const gewaehlt = await foundry.applications.api.DialogV2.prompt({
    window: { title: 'Psychosen zum Heilen wählen' },
    content: inhalt,
    ok: {
      label: 'Ausgewählte Psychosen heilen',
      callback: (event, button) => {
        const { FormDataExtended } = foundry.applications.ux;
        const werte = new FormDataExtended(button.form).object.psychRest;
        return typeof werte === 'string' ? [werte] : werte;
      },
    },
    rejectClose: false,
  });
  if (!gewaehlt) return;
  const aufzaehlung = game.i18n.getListFormatter();
  ChatMessage.create({
    flavor: 'Psychose geheilt',
    content: `Dieser Charakter ist von seinen Psychosen ${aufzaehlung.format(gewaehlt.map((id) => actor.items.get(id).name))} geheilt`,
  });
  actor.deleteEmbeddedDocuments('Item', gewaehlt);
}

async function argaEarn(actor) {
  if (!actor) {
    ui.notifications.warn('Bitte wähle einen Charakter oder NSC aus');
    return;
  }
  const startgeld = game.settings.get('swade', 'pcStartingCurrency');
  const optionen = [
    ...Object.keys(actor.system.attributes).map((schluessel) => ({
      value: schluessel,
      label: CONFIG.SWADE.attributes[schluessel].long,
    })),
    ...actor.itemTypes.skill.map((fertigkeit) => ({
      value: fertigkeit.id,
      label: fertigkeit.name,
    })),
  ];
  const auswahl = foundry.applications.fields.createSelectInput({ options: optionen, name: 'downtimeEarn' });
  const wurf = await foundry.applications.api.DialogV2.prompt({
    window: { title: 'Freizeit — Geld verdienen' },
    content: foundry.applications.fields.createFormGroup({ input: auswahl, label: 'Eigenschaft' }).outerHTML,
    ok: {
      icon: 'fa-solid fa-dice-d20',
      label: 'Eigenschaft würfeln',
      callback: (event, button) => {
        // Attributschlüssel sind kurz, Fertigkeits-IDs 16 Zeichen lang – so
        // unterscheidet das Original die beiden Fälle.
        const eigenschaft = button.form.elements.downtimeEarn.value;
        return eigenschaft.length < 16 ? actor.rollAttribute(eigenschaft) : actor.rollSkill(eigenschaft);
      },
    },
  });
  const chatDaten = { flavor: 'Ergebnis: Geld verdienen', speaker: { actor } };
  switch (wurf.successes) {
    case -1:
      // `[[/r 1d4]]` ist eine Foundry-Würfelformel und bleibt unverändert –
      // angezeigt wird ohnehin nur das Ergebnis.
      chatDaten.content = '<p>Der Charakter verdient kein Geld, erleidet 1 Stufe Erschöpfung und [[/r 1d4]] Wunden, wenn der Job gefährlich war.</p>';
      actor.update({ 'system.fatigue.value': actor.system.fatigue.value + 1 });
      break;
    case 0:
      chatDaten.content = '<p>Der Charakter verdient kein Geld und blamiert sich irgendwie.</p>';
      break;
    case 1:
      chatDaten.content = `<p>Der Charakter erhält $${startgeld}</p>`;
      actor.update({ 'system.details.currency': actor.system.details.currency + startgeld });
      break;
    default:
      chatDaten.content = `<p>Der Charakter erhält $${2 * startgeld}</p>`;
      actor.update({ 'system.details.currency': actor.system.details.currency + 2 * startgeld });
  }
  ChatMessage.create(chatDaten);
}

// ---------------------------------------------------------------------------
// Erweiterte Furcht-Tabelle (Original: src/expandedFear.mjs)
//
// Nur `window.horrorFearDialog` ist von außen erreichbar; alles, was danach
// kommt (Würfeln auf der Tabelle, Psychosen, Herzinfarkt, psychotischer
// Zusammenbruch, der „Total Snap“-Dialog im createChatMessage-Hook), steckt in
// modulinternen Funktionen. Deshalb ist die ganze Kette nachgebaut – sonst
// bliebe alles ab dem Würfelwurf englisch.
// ---------------------------------------------------------------------------

const ARGA_FURCHT_TABELLE = 'Compendium.swade-horror-companion.tables.RollTable.RxXEmrCHDoaSb0jt';
const ARGA_PSYCHOSEN_SCHWER = 'Compendium.swade-horror-companion.tables.RollTable.FXkFTcINac3fj0XR';
const ARGA_PSYCHOSEN_LEICHT = 'Compendium.swade-horror-companion.tables.RollTable.NBdx29VImjNaG98N';

function argaStatusEffektDaten(id) {
  const effekte = CONFIG.SWADE.statusEffects;
  return effekte[id] ?? Object.values(effekte).find((e) => e.id === id);
}

async function argaSetzeStatus(id, actor) {
  await actor.toggleActiveEffect(argaStatusEffektDaten(id), { active: true });
}

// „Zusammenbruch“ (dt. PDF S. 43): mehr als drei furchtbedingte Psychosen gibt
// es nicht – die vierte wird zum psychotischen Zusammenbruch.
function argaHatDreiPsychosen(actor) {
  return actor.itemTypes.hindrance
    .reduce((summe, h) => (h.getFlag(ORIGINAL_ID, 'psychosis') ? 1 + summe : summe), 0) >= 3;
}

async function argaErhaltePsychose(actor, schwer) {
  const tabelle = await fromUuid(schwer ? ARGA_PSYCHOSEN_SCHWER : ARGA_PSYCHOSEN_LEICHT);
  const optionen = tabelle.results.map((ergebnis) => ({
    value: ergebnis.documentUuid,
    label: ergebnis.name,
  }));
  const auswahl = foundry.applications.fields.createSelectInput({ name: 'choosePsychosis', options: optionen });
  const gewaehlt = await foundry.applications.api.DialogV2.wait({
    window: { title: 'Psychose erhalten' },
    content: foundry.applications.fields.createFormGroup({
      input: auswahl,
      label: `Würfle oder wähle eine ${schwer ? 'schwere' : 'leichte'} Psychose für ${actor.name}`,
      classes: ['stacked'],
    }).outerHTML,
    buttons: [{
      action: 'roll',
      icon: 'fa-solid fa-dice-d20',
      label: 'Würfeln',
      callback: async () => (await tabelle.draw()).results[0].documentUuid,
    }, {
      action: 'choose',
      icon: 'fa-regular fa-circle-check',
      label: 'Wählen',
      callback: (event, button) => {
        const uuid = button.form.choosePsychosis.value;
        ChatMessage.create({
          flavor: 'Psychose',
          content: `${actor.name} erhält die ${schwer ? 'schwere' : 'leichte'} Psychose @UUID[${uuid}]`,
        });
        return uuid;
      },
    }],
    rejectClose: true,
  });
  const daten = (await fromUuid(gewaehlt)).toObject();
  foundry.utils.mergeObject(daten, {
    'system.major': schwer,
    'flags.swade-horror-companion.psychosis': true,
  });
  actor.createEmbeddedDocuments('Item', [daten]);
}

async function argaHerzinfarkt(actor) {
  const probe = await actor.rollAttribute('vigor', {
    additionalMods: [{ label: 'Herzinfarkt', value: -2 }],
  });
  if (probe.total < 4) {
    if (!actor.status.isIncapacitated) await argaSetzeStatus('incapacitated', actor);
    const effekt = CONFIG.SWADE.statusEffects.find((e) => e.id === 'heart-attack');
    const runden = new Roll('2d6');
    await runden.toMessage();
    effekt.duration = { rounds: runden.total };
    await actor.toggleActiveEffect(effekt, { active: true });
  } else if (!actor.status.isStunned) {
    await argaSetzeStatus('stunned', actor);
  }
}

async function argaPsychotischerZusammenbruch(actor, melden) {
  // Bewusst nicht abgewartet – wie im Original, damit die Chatnachricht sofort
  // erscheint und nicht erst nach dem Psychose-Dialog.
  if (!argaHatDreiPsychosen(actor)) argaErhaltePsychose(actor, true);
  if (!melden) return;
  ChatMessage.create({
    flavor: 'Psychotischer Zusammenbruch',
    content: `<p>${actor.name} wird zu einem NSC unter der Kontrolle der SL, bis er gefangen und rehabilitiert werden kann. Während dieser Zeit kann er katatonisch, gewalttätig, mörderisch etc. sein, abhängig vom Auslöser, seinem Wesen, dem Setting und den Umständen des Wahnsinns.</p>`,
    speaker: { actor },
  });
}

async function argaWuerfleFurcht(malus, actor) {
  const tabelle = await fromUuid(ARGA_FURCHT_TABELLE);
  const ergebnis = (await tabelle.draw({ roll: new Roll(`1d20 + ${malus}`) })).roll.total;
  if (!actor) return;
  const kaempfer = game.combats?.active?.getCombatantsByActor(actor)?.[0];
  switch (true) {
    case ergebnis < 4:
      kaempfer?.setJoker(true);
      break;
    case ergebnis < 7:
      if (!actor.status.isDistracted) argaSetzeStatus('distracted', actor);
      break;
    case ergebnis < 10:
      if (!actor.status.isVulnerable) argaSetzeStatus('vulnerable', actor);
      break;
    case ergebnis < 13:
      if (!actor.status.isShaken) argaSetzeStatus('shaken', actor);
      break;
    case ergebnis === 13:
      if (!actor.status.isStunned) argaSetzeStatus('stunned', actor);
      break;
    case ergebnis < 16:
      // Durchfall wie im Original: Ist die Figur schon „Verängstigt“, greift
      // stattdessen der Zweig darunter (Angeschlagen + Laufwürfel).
      if (!actor.statuses.has('frightened')) {
        argaSetzeStatus('frightened', actor);
        break;
      }
      // fällt durch
    case ergebnis < 18:
      if (!actor.status.isShaken) argaSetzeStatus('shaken', actor);
      actor.rollRunningDie();
      break;
    case ergebnis < 22:
      // Ebenfalls Durchfall wie im Original: Wer schon drei Psychosen hat,
      // bekommt keine vierte, sondern den psychotischen Zusammenbruch.
      if (!argaHatDreiPsychosen(actor)) {
        argaErhaltePsychose(actor, ergebnis > 19);
        break;
      }
      // fällt durch
    default:
      if (actor.statuses.has('heart-attack') || ergebnis < 22) argaPsychotischerZusammenbruch(actor, true);
  }
}

async function argaFurchtDialog(actor, optionen = {}) {
  const feld = foundry.applications.fields.createNumberInput({
    value: optionen.penalty ?? 0,
    name: 'fearPenalty',
    min: 0,
    step: 1,
  });
  const malus = await foundry.applications.api.DialogV2.confirm({
    window: { title: 'Modifikator der Furcht-Tabelle' },
    content: foundry.applications.fields.createFormGroup({
      input: feld,
      label: 'Furchtmalus der Kreatur',
      hint: '(positive Zahl)',
    }).outerHTML,
    yes: {
      label: 'Würfeln',
      icon: 'fa-solid fa-dice-d10',
      callback: (event, button) => button.form.fearPenalty.value,
    },
    no: { label: 'Abbrechen' },
  });
  if (malus) argaWuerfleFurcht(malus, actor);
}

// Ergebnis 22+ der Furcht-Tabelle: Die SL wählt zwischen Herzinfarkt und
// psychotischem Zusammenbruch; der nicht gewählte Absatz wird aus der
// Chatnachricht entfernt.
async function argaTotalSnapHook(nachricht, optionen, benutzerId) {
  const actor = nachricht.speakerActor;
  if (!actor
    || game.user !== game.users.activeGM
    || !nachricht.isRoll
    || nachricht.getFlag('core', 'RollTable') !== 'RxXEmrCHDoaSb0jt'
    || nachricht.significantRoll?.total < 22) return true;
  const absaetze = nachricht.content.split('<p>');
  const gewaehlt = await foundry.applications.api.DialogV2.wait({
    window: { title: 'Völliger Zusammenbruch' },
    content: '',
    buttons: [{
      action: 'ha',
      icon: 'fa-solid fa-heart-pulse',
      label: 'Herzinfarkt',
      callback: () => {
        if (benutzerId === game.userId) argaHerzinfarkt(actor);
        else game.modules.get(ORIGINAL_ID).api.socket.triggerHeartAttack(actor.id, benutzerId);
        return 3;
      },
    }, {
      action: 'pb',
      icon: 'fa-solid fa-brain',
      label: 'Psychotischer Zusammenbruch',
      callback: () => {
        if (benutzerId === game.userId) argaPsychotischerZusammenbruch(actor, false);
        else game.modules.get(ORIGINAL_ID).api.socket.triggerPsychoticBreak(actor.id, benutzerId);
        return 2;
      },
    }],
  });
  absaetze.splice(gewaehlt, 1);
  nachricht.update({ content: absaetze.join('<p>') });
  return true;
}

// ---------------------------------------------------------------------------
// Wahrsager – Die Sicht (Original: src/fortuneTellerTheSight.js)
// ---------------------------------------------------------------------------

async function argaWahrsagerDieSicht(actor) {
  const kampf = game.combats.active;
  if (!kampf) {
    ui.notifications.error('Kein aktiver Kampf!');
    return;
  }
  if (kampf.combatants.some((k) => k.initiative === null && !k.getFlag('swade', 'turnLost'))) {
    ui.notifications.error('Es wurden noch nicht alle Aktionskarten ausgeteilt!');
    return;
  }
  const verbuendete = kampf.combatants.filter((k) => k.token?.disposition === CONST.TOKEN_DISPOSITIONS.FRIENDLY
    && k.initiative && k.cardString);
  if (!verbuendete?.length) {
    ui.notifications.error('Keine Verbündeten gefunden');
    return;
  }
  if (verbuendete.length === 1) {
    ui.notifications.warn('Nur ein Verbündeter im Kampf hat eine Karte!');
    return;
  }
  if (foundry.utils.getProperty(actor, 'system.bennies.value') > 0) await actor.spendBenny();
  else {
    ui.notifications.warn('Die Sicht erfordert das Ausgeben eines Bennys!');
    return;
  }
  const karten = verbuendete.map((k) => ({
    value: kampf.findCard(k.cardValue, k.suitValue)?.id,
    label: k.cardString,
  }));
  // Erklärabsatz zeichengleich mit dem abilities-Pack (4x8nwHCpH0q9dZEk).
  const inhalt = `<p>Nachdem alle Aktionskarten ausgeteilt und abgehandelt wurden, kann ein Wahrsager einen Benny ausgeben, um die Aktionskarten aller willigen Verbündeten einzusammeln und sie nach Belieben neu zu verteilen.</p><ol style="list-style: none; padding: 0">${verbuendete.reduce((html, kaempfer, i) => {
    const feld = foundry.applications.fields.createSelectInput({
      name: 'newCard',
      options: karten,
      value: karten[i].value,
    });
    const gruppe = foundry.applications.fields.createFormGroup({ input: feld, label: kaempfer.name });
    return html + gruppe.outerHTML;
  }, '')}</ol>`;
  const { FormDataExtended } = foundry.applications.ux;
  const neueKarten = await foundry.applications.api.DialogV2.wait({
    window: { title: 'Die Sicht' },
    position: { width: 400 },
    content: inhalt,
    buttons: [{
      action: 'default',
      label: 'Initiative ändern',
      icon: 'fa-solid fa-check',
      callback: (event, button) => new FormDataExtended(button.form)?.object.newCard ?? [],
    }, {
      action: 'cancel',
      label: 'Abbrechen',
      icon: 'fa-solid fa-xmark',
      callback: () => {
        actor.getBenny();
        return false;
      },
    }],
    // Solange zwei Verbündete dieselbe Karte hätten, bleibt „Initiative ändern“ gesperrt.
    render: (event, dialog) => {
      for (const feld of dialog.element.querySelectorAll('select')) {
        feld.addEventListener('change', () => {
          const werte = new FormDataExtended(dialog.element.querySelector('form')).object.newCard;
          const schaltflaeche = dialog.element.querySelector('button[data-action="default"]');
          schaltflaeche.disabled = new Set(werte).size !== werte.length;
        });
      }
    },
    rejectClose: false,
  });
  if (!neueKarten) return;
  const aenderungen = neueKarten.map((kartenId, i) => {
    const karte = kampf.actionDeck.cards.get(kartenId);
    return {
      _id: verbuendete[i].id,
      initiative: karte.value + karte.system.suit / 10,
      flags: {
        swade: {
          cardValue: karte.value,
          suitValue: karte.system.suit,
          hasJoker: karte.system.isJoker,
          cardString: karte.description,
        },
      },
    };
  });
  if (game.user === game.users.activeGM) {
    const jokerWild = game.settings.get('swade', 'jokersWild');
    if (jokerWild) await game.settings.set('swade', 'jokersWild', false);
    await kampf.updateEmbeddedDocuments('Combatant', aenderungen);
    if (jokerWild) await game.settings.set('swade', 'jokersWild', true);
  } else game.modules.get(ORIGINAL_ID).api.socket.activateTheSight(aenderungen);
}

// ---------------------------------------------------------------------------
// Zusammenschalten – erst prüfen, dann überschreiben.
// ---------------------------------------------------------------------------

async function argaUebersetzeModulJs() {
  const api = game.modules.get(ORIGINAL_ID)?.api;

  // 1) Freizeit: NUR die drei Schlüssel einzeln zuweisen. `api.socket` muss
  //    unangetastet bleiben, sonst brechen die Spieler-SL-Übertragungen.
  const freizeit = { carouse: argaCarouse, earn: argaEarn, rest: argaRest };
  for (const [name, deutsch] of Object.entries(freizeit)) {
    if (argaUnveraendert(name, api?.[name])) api[name] = deutsch;
    else argaBleibtEnglisch(`Freizeit: api.${name}`);
  }

  // 2) Furcht-Kette. Der Einstiegsdialog wird nur dann ersetzt, wenn auch der
  //    „Total Snap“-Hook ersetzt werden kann – sonst gäbe es einen deutschen
  //    Dialog mit englischer Fortsetzung.
  const furchtTeile = ['horrorFearDialog', 'rollFear', 'getStatusEffectData', 'applyStatus',
    'breakdown', 'gainPsychosis', 'heartAttack', 'psychoticBreak', 'createChatMessageHook'];
  if (argaUnveraendert('horrorFearDialog', window.horrorFearDialog)
    && await argaImOriginalUnveraendert(...furchtTeile)) {
    const eintraege = Hooks.events?.createChatMessage ?? Hooks._hooks?.createChatMessage ?? [];
    const original = eintraege.find((e) => argaPasstAufPruefwert(
      argaNormQuelltext(e?.fn ?? ''), ORIGINAL_PRUEFWERTE.createChatMessageHook));
    if (original) {
      Hooks.off('createChatMessage', original.fn);
      Hooks.on('createChatMessage', argaTotalSnapHook);
      window.horrorFearDialog = argaFurchtDialog;
      // Wird der Wurf von einem Spieler ausgelöst, schickt die SL das Ergebnis
      // per Socket zurück – auch dort muss die deutsche Fassung laufen.
      if (api?.socket) {
        api.socket._onHeartAttack = (daten) => {
          if (game.userId === daten.userId) argaHerzinfarkt(game.actors.get(daten.actorId));
        };
        api.socket._onPsychoticBreak = (daten) => {
          if (game.userId === daten.userId) argaPsychotischerZusammenbruch(game.actors.get(daten.actorId), false);
        };
      }
    } else argaBleibtEnglisch('Erweiterte Furcht-Tabelle (Total-Snap-Dialog nicht gefunden)');
  } else argaBleibtEnglisch('Erweiterte Furcht-Tabelle');

  // 3) Wahrsager – Die Sicht (in sich abgeschlossen, nur window-Zuweisung).
  if (argaUnveraendert('horrorFortuneTellerTheSight', window.horrorFortuneTellerTheSight)) {
    window.horrorFortuneTellerTheSight = argaWahrsagerDieSicht;
  } else argaBleibtEnglisch('Wahrsager - Die Sicht');

  // 4) Welteinstellung „Schlächterregeln“. Sie ist im init-Hook des Originals
  //    registriert; hier wird nur ihr Anzeigename im Einstellungsregister
  //    ersetzt – Schlüssel, Bereich und Wert bleiben unberührt.
  if (await argaImOriginalUnveraendert('slaughterRulesSetting')) {
    const eintrag = game.settings.settings.get(`${ORIGINAL_ID}.slaughterRules`);
    if (eintrag) {
      eintrag.name = 'Schlächterregeln';
      eintrag.hint = 'Reduziert die maximale Wundenzahl neu erstellter Charaktere auf 1';
    } else argaBleibtEnglisch('Schlächterregeln (Einstellung nicht gefunden)');
  } else argaBleibtEnglisch('Schlächterregeln');
}


// ---------------------------------------------------------------------------
// Begrüßungsfenster (Gestaltung: styles/welcome.css)
//
// Voraussetzung: Die laufende GRW-Übersetzung (argas-swade-translation-german).
// Was dort übersetzt wird – GRW-Inhalte in eingebetteten Items, Fertigkeiten,
// Talente, Mächte, auf die die hiesigen Texte verweisen –, wird hier bewusst
// nicht noch einmal belegt, weil zwei Module denselben Datenpfad nicht mit
// abweichenden Werten füllen dürfen. Ist die GRW-Übersetzung abgeschaltet,
// bleiben diese Stellen englisch. Deshalb wird bei jedem Weltstart geprüft und
// das Fenster in diesem Fall auch gezeigt, wenn „Nicht mehr anzeigen“ gesetzt ist.
//
// Laufen GRW- und SciFi-Modul mit, öffnen sich bis zu drei Begrüßungsfenster.
// Dieses legt sich hinter die anderen und ist breiter als sie, damit es an den
// Rändern hervorschaut. Ein Klick holt es wie jedes Fenster nach vorn.
// ---------------------------------------------------------------------------

const ARGA_GRW_ID = 'argas-swade-translation-german';
const ARGA_GRW_TITEL = "Arga's SWADE Translation (German)";
const ARGA_SCIFI_ID = 'argas-swade-scifi-companion-german';
// Breiten der anderen Fenster: GRW 520, SciFi 620.
const ARGA_WELCOME_WIDTH = 620;
const ARGA_WELCOME_WIDTH_HINTER_SCIFI = 720;
const ARGA_ANDERE_WELCOME_DIALOGE = '.arga-welcome-dialog:not(.minimized), .arga-scifi-welcome:not(.minimized)';

let argaWelcomeOpen = false;

// Kreaturen, deren Umriss in der Schließ-Animation erscheint (Klassen `arga-hc-monster-…`
// in welcome.css). Jedes Öffnen des Fensters nimmt die nächste der Reihe.
const ARGA_WELCOME_SCHATTEN = ['werwolf', 'ichthynit', 'werjaguar', 'teufelsartige', 'stacheldaemon', 'kutscher'];

function argaModulVersion() {
  try { return String(game.modules.get(MODULE_ID)?.version ?? ''); } catch (e) { return ''; }
}

// Das Ausblenden gilt nur für die Modulversion, bei der es gesetzt wurde. Bei jeder anderen
// Version wird der Haken zurückgenommen, damit die Moduleinstellung den Zustand zeigt.
function argaWelcomeAusgeblendet() {
  if (game.settings.get(MODULE_ID, 'welcomeDismissed') !== true) return false;
  if (game.settings.get(MODULE_ID, 'welcomeDismissedVersion') === argaModulVersion()) return true;
  game.settings.set(MODULE_ID, 'welcomeDismissed', false);
  return false;
}

function argaNaechsterSchatten() {
  let stelle = 0;
  try {
    stelle = Number(game.settings.get(MODULE_ID, 'welcomeSchatten')) || 0;
    game.settings.set(MODULE_ID, 'welcomeSchatten', (stelle + 1) % ARGA_WELCOME_SCHATTEN.length);
  } catch (e) {}
  return ARGA_WELCOME_SCHATTEN[stelle % ARGA_WELCOME_SCHATTEN.length];
}

// Foundry liest die Liste "styles" aus module.json nur beim Serverstart. Nach einem
// Modul-Update mit bloßem Neuladen der Welt fehlte die Datei sonst. Auf das Laden wird
// gewartet, weil Foundry das Fenster beim Öffnen anhand seiner Höhe platziert.
function argaEnsureStylesheet(datei) {
  const pfad = `modules/${MODULE_ID}/styles/${datei}`;
  try {
    const da = Array.from(document.styleSheets).some((s) => (s.href ?? '').includes(pfad));
    if (da) return Promise.resolve();
    if (document.querySelector(`link[href*="${pfad}"]`)) return Promise.resolve();
    return new Promise((fertig) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = pfad;
      link.addEventListener('load', () => fertig());
      link.addEventListener('error', () => fertig());
      document.head.appendChild(link);
      setTimeout(fertig, 2000);
    });
  } catch (e) {
    return Promise.resolve();
  }
}

function argaGrwModulAktiv() {
  try { return game.modules.get(ARGA_GRW_ID)?.active === true; } catch (e) { return false; }
}

// Die Einstellung „Modul deaktivieren“ des GRW-Moduls zählt wie ein abgeschaltetes
// Modul; sie ist nur registriert, wenn das Modul läuft.
function argaGrwUebersetzungAktiv() {
  if (!argaGrwModulAktiv()) return false;
  try { return game.settings.get(ARGA_GRW_ID, 'moduleDisabled') !== true; } catch (e) { return true; }
}

function argaScifiWelcomeErwartet() {
  try {
    if (game.modules.get(ARGA_SCIFI_ID)?.active !== true) return false;
    if (game.settings.get(ARGA_SCIFI_ID, 'moduleDisabled') === true) return false;
    return game.settings.get(ARGA_SCIFI_ID, 'welcomeDismissed') !== true;
  } catch (e) {
    return false;
  }
}

async function argaShowWelcomeDialog() {
  if (argaWelcomeOpen) return;
  if (argaModuleDisabled() || !originalActive()) return;

  const grwAktiv = argaGrwUebersetzungAktiv();
  if (grwAktiv) {
    try {
      if (argaWelcomeAusgeblendet()) return;
    } catch (e) {
      return;
    }
  }
  await argaEnsureStylesheet('welcome.css');

  const LOGO = `modules/${MODULE_ID}/assets/icons/Savage-Worlds-Fanprodukt-Logo.webp`;
  const istSL = game.user?.isGM === true;
  const grwInstalliert = !!game.modules.get(ARGA_GRW_ID);
  // Ein nur per Einstellung abgeschaltetes Modul kann jeder für sich wieder einschalten,
  // ein in der Modulverwaltung abgeschaltetes nur die Spielleitung, ein nicht
  // installiertes niemand.
  const kannGrwEinschalten = grwInstalliert && (argaGrwModulAktiv() || istSL);

  const hinweis = grwAktiv ? '' : `
      <hr>
      <div class="arga-hc-center" style="font-weight:bold;">Prüfung der Voraussetzung</div>
      <div class="arga-hc-center"><span class="arga-hc-ok">•</span> Arga's SWADE Translation (German) übersetzt
        <span class="arga-hc-fehlt" style="font-weight:bold;font-size:1.2em;">✗</span></div>
      <div class="arga-hc-fehlt">Arga's Übersetzung des Horror Companions funktioniert nur vollständig mit Arga's
        Übersetzung des Grundregelwerks. Liegt diese nicht vor, bleiben auch Teile der Horror-Texte englisch.</div>
      ${kannGrwEinschalten ? '' : `<div class="arga-hc-fehlt">${grwInstalliert
        ? 'Zuschalten kann das Modul nur der Spielleiter.'
        : 'Das Modul ist nicht installiert und muss zuerst installiert werden.'}</div>`}`;

  // Wortlaut wie im Impressum des Regeln-Packs (book, Seite „Horror-Kompendium“).
  const content = `
    <div class="arga-hc-panel">
      <img src="${LOGO}" alt="" width="436" height="255" style="width:150px;height:auto;">
      <div class="arga-hc-center">Danke für das Installieren von</div>
      <div class="arga-hc-title">Arga's S<span class="arga-hc-eng">W</span>ADE Horror Companion (German)</div>
      <div class="arga-hc-strich"></div>
      <div>Es handelt sich um ein Fan-Produkt, welches mit ausdrücklicher Genehmigung von Ulisses Spiele das kostenpflichtige englische Originalmodul</div>
      <div class="arga-hc-original">Savage Worlds Horror Companion (swade-horror-companion)</div>
      <div>mittels des Moduls <strong>Babele</strong> ins Deutsche übersetzt. Die Originaldateien werden dabei nicht verändert. Items, die bei aktivem Modul erstellt wurden, bleiben allerdings dauerhaft deutsch.</div>
      <div class="arga-hc-konverter" style="margin-top:0.4rem;">Englische Inhalte, die schon in deiner Spielwelt liegen, überträgt der Konverter des Moduls <strong><em>${ARGA_GRW_TITEL}</em></strong> bei Bedarf dauerhaft ins Deutsche (zu finden in den Moduleinstellungen).</div>
      <div class="arga-hc-center" style="margin-top:0.4rem;">Viel Spaß – Arga.</div>
      ${hinweis}
      <hr>
      <label class="arga-hc-dismiss">
        <input type="checkbox" name="dismiss"> Begrüßungsfenster nicht mehr anzeigen
      </label>
    </div>
  `;

  // DialogV2 setzt Knopfbeschriftungen über `innerText`; "\n" wird zum Zeilenumbruch.
  const buttons = [];
  if (!grwAktiv && kannGrwEinschalten) {
    buttons.push({
      action: 'grwAn',
      label: "Arga's SWADE Translation\nAKTIVIEREN",
      callback: async () => {
        let weltGeaendert = false;
        if (!argaGrwModulAktiv()) {
          // Gleicher Weg wie die Modulverwaltung: vorhandene Konfiguration kopieren und
          // nur diesen einen Eintrag setzen.
          try {
            const cfg = foundry.utils.deepClone(game.settings.get('core', 'moduleConfiguration') ?? {});
            cfg[ARGA_GRW_ID] = true;
            await game.settings.set('core', 'moduleConfiguration', cfg);
            weltGeaendert = true;
          } catch (e) {
            ui.notifications?.warn(`${ARGA_GRW_TITEL} konnte nicht zugeschaltet werden – bitte in der Modulverwaltung aktivieren.`);
          }
        } else {
          try { await game.settings.set(ARGA_GRW_ID, 'moduleDisabled', false); } catch (e) {}
        }
        if (weltGeaendert) {
          try { if (game.user?.can('SETTINGS_MODIFY')) game.socket?.emit('reload'); } catch (e) {}
        }
        location.reload();
      },
    });
  }
  if (!grwAktiv) {
    buttons.push({
      action: 'horrorAus',
      label: "Arga's SWADE Horror Companion\nDEAKTIVIEREN",
      callback: async () => {
        try { await game.settings.set(MODULE_ID, 'moduleDisabled', true); } catch (e) {}
        location.reload();
      },
    });
  }
  buttons.push({ action: 'close', label: 'Schließen', default: true });

  const einrichten = (app) => {
    const el = app.element;
    if (!el) return;

    const dismiss = el.querySelector('input[name="dismiss"]');
    if (dismiss) {
      dismiss.addEventListener('change', () => {
        try { game.settings.set(MODULE_ID, 'welcomeDismissed', dismiss.checked); } catch (e) {}
      });
    }

    el.classList.add('arga-hc-zentriert');
    el.classList.add(`arga-hc-monster-${argaNaechsterSchatten()}`);

    // Hinter das hinterste der anderen Begrüßungsfenster legen. Diese erscheinen zum
    // Teil später und ordnen sich untereinander selbst, deshalb mehrfach nachsehen –
    // aber nur, solange das Fenster nicht angeklickt oder verschoben wurde.
    let unberuehrt = true;
    el.addEventListener('pointerdown', () => { unberuehrt = false; }, { capture: true });
    const hinterAndere = () => {
      if (!unberuehrt) return;
      try {
        const werte = Array.from(document.querySelectorAll(ARGA_ANDERE_WELCOME_DIALOGE))
          .map((d) => Number.parseInt(window.getComputedStyle(d).zIndex, 10))
          .filter(Number.isFinite);
        if (werte.length) el.style.zIndex = String(Math.max(0, Math.min(...werte) - 1));
      } catch (e) {}
    };
    hinterAndere();
    setTimeout(hinterAndere, 400);
    setTimeout(hinterAndere, 1500);

    // Zum Verschieben muss die Zentrierung weichen; die aktuelle Lage wird vorher als
    // feste Angabe übernommen, damit das Fenster nicht springt.
    const kopf = el.querySelector('.window-header');
    if (kopf) {
      kopf.addEventListener('pointerdown', () => {
        if (!el.classList.contains('arga-hc-zentriert')) return;
        const b = el.getBoundingClientRect();
        const l = Math.round(b.left);
        const o = Math.round(b.top);
        el.classList.remove('arga-hc-zentriert');
        el.style.left = `${l}px`;
        el.style.top = `${o}px`;
        try { Object.assign(app.position, { left: l, top: o }); } catch (e) {}
      }, { capture: true });
    }
  };

  argaWelcomeOpen = true;
  try {
    // Selbst erzeugt statt über DialogV2.wait, damit die Instanz für die Platzierung
    // zur Verfügung steht.
    const dialog = new foundry.applications.api.DialogV2({
      window: { title: "Arga's SWADE Horror Companion (German)" },
      classes: ['arga-horror-welcome'],
      position: { width: argaScifiWelcomeErwartet() ? ARGA_WELCOME_WIDTH_HINTER_SCIFI : ARGA_WELCOME_WIDTH },
      content,
      buttons,
    });
    dialog.addEventListener('close', () => { argaWelcomeOpen = false; }, { once: true });
    await dialog.render({ force: true });
    einrichten(dialog);
  } catch (e) {
    argaWelcomeOpen = false;
    console.error(`${MODULE_ID} | Begrüßungsfenster konnte nicht geöffnet werden`, e);
  }
}

Hooks.once('ready', () => {
  // Vor dem Öffnen der Fenster, weil Nachbarmodule die Einstellung `welcomeDismissed` lesen,
  // um ihr eigenes Fenster auszurichten.
  try { argaWelcomeAusgeblendet(); } catch (e) {}

  // Kurz warten: GRW- und SciFi-Modul laden alphabetisch nach diesem; ihre
  // Begrüßungsfenster gäbe es beim sofortigen Öffnen noch nicht.
  setTimeout(() => { argaShowWelcomeDialog(); }, 700);
});

// Wird die GRW-Übersetzung im laufenden Spiel abgeschaltet, ist die Voraussetzung
// sofort wieder offen. Client-Einstellungen melden Änderungen über
// 'clientSettingChanged'.
Hooks.on('clientSettingChanged', (key) => {
  if (key !== `${ARGA_GRW_ID}.moduleDisabled`) return;
  if (argaGrwUebersetzungAktiv()) return;
  argaShowWelcomeDialog();
});

// Bogen-Design des Originalmoduls für die Einstellung „Design der Bögen" des
// GRW-Moduls. Das Original meldet einen Charakterbogen und einen
// Gegenstandsbogen an; der Gegenstandsbogen gilt für alle Gegenstandstypen.
// Ein Eintrag mit einem nicht angemeldeten Bogen wird vom GRW-Modul als Ganzes
// verworfen. Das GRW-Modul ruft den Hook in seinem „ready"-Hook auf; die
// Anmeldung muss deshalb schon beim Laden des Skripts stehen.
const ARGA_BOGEN_GEGENSTANDSTYPEN = ['weapon', 'armor', 'ancestry', 'shield', 'gear', 'edge', 'hindrance', 'skill',
  'power', 'ability', 'consumable', 'action'];

Hooks.on('argasBogenDesigns', (designs) => {
  if (!Array.isArray(designs) || !argaActive()) return;
  designs.push({
    id: 'horror',
    label: 'Horror',
    modul: ORIGINAL_ID,
    sheetClasses: {
      Actor: { character: 'swade.SWADEHC' },
      Item: Object.fromEntries(ARGA_BOGEN_GEGENSTANDSTYPEN.map((typ) => [typ, 'swade.SWADEHCItem'])),
    },
  });
});

// Häkchen „Psychose" an Handicaps im Gegenstandsbogen des Originalmoduls; es
// kennzeichnet ein Handicap als durch Furcht erworbene Psychose. Die Fassung
// des Originals greift auf `object` und jQuery zu, die ein Bogen der neuen
// Fensterart nicht hat, und bricht bei jedem Öffnen mit einem Fehler ab. Sie
// wird deshalb abgemeldet. Das Feld trägt keinen Namen und speichert selbst,
// damit das Formular des Bogens es nicht zusätzlich verarbeitet.
const ARGA_PSYCHOSE_HOOK = 'renderSWADEHCItem';

function argaPsychoseHaekchen(app, element) {
  if (!argaActive()) return;
  const item = app?.document;
  if (item?.type !== 'hindrance') return;
  const wurzel = (element instanceof HTMLElement) ? element : app?.element;
  const ziel = wurzel?.querySelector?.('.additional-stats');
  if (!ziel || ziel.querySelector('.arga-psychose')) return;

  const zeile = document.createElement('div');
  zeile.className = 'form-group arga-psychose';
  const beschriftung = document.createElement('label');
  beschriftung.textContent = 'Psychose';
  const felder = document.createElement('span');
  felder.className = 'form-fields';
  const feld = document.createElement('input');
  feld.type = 'checkbox';
  feld.checked = Boolean(item.getFlag(ORIGINAL_ID, 'psychosis'));
  feld.disabled = app.isEditable === false;
  feld.addEventListener('change', (ereignis) => {
    ereignis.stopPropagation();
    item.setFlag(ORIGINAL_ID, 'psychosis', feld.checked);
  });
  felder.append(feld);
  zeile.append(beschriftung, felder);
  ziel.prepend(zeile);
}

Hooks.on(ARGA_PSYCHOSE_HOOK, argaPsychoseHaekchen);

// Beim Hook „setup" sind die Skripte aller Module geladen, die Fassung des
// Originals ist also angemeldet.
Hooks.once('setup', () => {
  if (!argaActive()) return;
  for (const eintrag of [...(Hooks.events?.[ARGA_PSYCHOSE_HOOK] ?? [])]) {
    const quelle = String(eintrag.fn);
    if (eintrag.fn !== argaPsychoseHaekchen && quelle.includes('.object.') && quelle.includes('psychosis')) {
      Hooks.off(ARGA_PSYCHOSE_HOOK, eintrag.id);
    }
  }
});
