// Automatisch erzeugt – nicht von Hand ändern.
//
// Prüfwerte derjenigen Funktionen des Originalmoduls, die register.js
// deutsch nachbaut: je Funktion Länge und Prüfsumme des normalisierten
// Quelltexts, dazu ein kurzer Suchanker für den Fundort im gebündelten
// Original (`versatz`: Abstand vom Anker zum Anfang des Quelltexts). Vor jedem
// Überschreiben vergleicht register.js damit; weicht ein Prüfwert ab,
// etwa nach einem Update des Originals, bleibt die englische Fassung aktiv,
// statt stillschweigend eine veraltete deutsche Logik einzufrieren.
//
// Normalisierung: jede Weißraum-Folge wird zu einem Leerzeichen, das Ergebnis
// getrimmt. Andere Einrückung nach einem Neu-Bündeln schlägt so nicht an, eine
// Codeänderung schon.

export const ORIGINAL_PRUEFWERTE = {
  carouse: {"anker":"function carouse(","versatz":0,"laenge":694,"summe":"0baefa58376ef1"},
  rest: {"anker":"async function rest(","versatz":0,"laenge":2017,"summe":"1cc310c71f6433"},
  earn: {"anker":"async function earn(","versatz":0,"laenge":1487,"summe":"085221bedfb8c1"},
  horrorFearDialog: {"anker":"async function horrorFearDialog(","versatz":0,"laenge":551,"summe":"1638d26131594d"},
  rollFear: {"anker":"async function rollFear(","versatz":0,"laenge":955,"summe":"0a5699bf492020"},
  getStatusEffectData: {"anker":"function getStatusEffectData(","versatz":0,"laenge":128,"summe":"143e07b0e09dfc"},
  applyStatus: {"anker":"async function applyStatus(","versatz":0,"laenge":115,"summe":"1ea1aff5ec23b7"},
  breakdown: {"anker":"function breakdown(","versatz":0,"laenge":119,"summe":"0dc281a8e1d52b"},
  gainPsychosis: {"anker":"async function gainPsychosis(","versatz":0,"laenge":1249,"summe":"15865f6df558a3"},
  heartAttack: {"anker":"async function heartAttack(","versatz":0,"laenge":456,"summe":"0f5940e80df327"},
  psychoticBreak: {"anker":"async function psychoticBreak(","versatz":0,"laenge":439,"summe":"0632415e8709d0"},
  horrorFortuneTellerTheSight: {"anker":"async function horrorFortuneTellerTheSight(","versatz":0,"laenge":2672,"summe":"05cb2f356b6260"},
  createChatMessageHook: {"anker":"Hooks.on(\"createChatMessage\", ","versatz":30,"laenge":804,"summe":"0daf3f4bbc3681"},
  slaughterRulesSetting: {"anker":"\"slaughterRules\", {","versatz":-26,"laenge":213,"summe":"104677768bb320"},
};

export function argaNormQuelltext(quelltext) {
  return String(quelltext).replace(/\s+/g, ' ').trim();
}

export function argaPruefsumme(text) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i += 1) {
    const zeichen = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ zeichen, 2654435761);
    h2 = Math.imul(h2 ^ zeichen, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}

export function argaPasstAufPruefwert(text, pruefwert) {
  return Boolean(pruefwert) && text.length === pruefwert.laenge && argaPruefsumme(text) === pruefwert.summe;
}

export function argaImQuelltextEnthalten(quelle, pruefwert) {
  if (!pruefwert) return false;
  for (let i = quelle.indexOf(pruefwert.anker); i >= 0; i = quelle.indexOf(pruefwert.anker, i + 1)) {
    const start = i + pruefwert.versatz;
    if (start >= 0 && argaPasstAufPruefwert(quelle.slice(start, start + pruefwert.laenge), pruefwert)) return true;
  }
  return false;
}
