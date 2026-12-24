// What people really answer (麻烦事 and 办事, solve.ts / solveMore.ts), on normalize()d text: lower case, ä → ae, ß → ss.
// A line that only wants a yes, a thank-you or some comfort takes any of these, not one fixed phrase.

/** Yes, and what stands for it. „Nein, kein Problem“ is not one. */
export const YES =
  /^(?!.*\b(nein|leider nicht|geht (leider )?nicht|kann (ich )?(leider )?nicht|passt (mir )?(leider )?nicht)\b).*\b(ja|jawohl|klar|gern|gerne|natuerlich|sicher|genau|stimmt|richtig|doch|selbstverstaendlich|unbedingt|okay|ok|kein problem|auf jeden fall|in ordnung|mach ich|mache ich|passt)\b/;

/** No, and what stands for it. */
export const NO = /^(?!.*\bja\b).*\b(nein|nee|noe|nicht|leider|kein|keine|keinen)\b/;

/** Not open today. */
export const CLOSED =
  /\b(zu|geschlossen|dicht)\b|\bnicht (mehr )?(offen|auf|geoeffnet)\b|\bkein(en)? markt\b/;

/** Calming someone down. */
export const CALM =
  /\bkeine (sorge|sorgen|angst|panik|eile|gedanken)\b|\bruhig\b|\bkein(en)? stress\b|\bwird schon\b|\balles (wird )?gut\b|\bschaffen (sie|wir|du)\b|\bwir finden\b|\bnicht so schlimm\b/;

/** The answer to a thank-you. */
export const WELCOME =
  /\b(bitte|gern|gerne|kein problem|nichts zu danken|keine ursache|kein ding|schon (gut|okay|in ordnung)|jederzeit|dafuer nicht)\b/;

/** Being sorry with someone, or for something. */
export const SORRY =
  /\bleid\b|\bleider\b|entschuldig|\bsorry\b|\bschade\b|beileid|\boje\b|\boh nein\b/;
