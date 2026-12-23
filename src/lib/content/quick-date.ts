import { addDays } from "./rules";

const WEEKDAYS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const LEAD = "(?:para\\s+)?(?:el\\s+|este\\s+)?";
const MONTH =
  "(ene(?:ro)?|feb(?:rero)?|mar(?:zo)?|abr(?:il)?|may(?:o)?|jun(?:io)?|jul(?:io)?|ago(?:sto)?|sep(?:tiembre)?|oct(?:ubre)?|nov(?:iembre)?|dic(?:iembre)?)";

/** Día y mes en el año actual, o en el siguiente si ya pasó. null si la fecha no existe. */
function nextOccurrence(day: number, month: number, today: string): string | null {
  const year = Number(today.slice(0, 4));
  for (const y of [year, year + 1]) {
    const date = new Date(Date.UTC(y, month - 1, day));
    if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) continue;
    const iso = date.toISOString().slice(0, 10);
    if (iso >= today) return iso;
  }
  return null;
}

const RULES: [RegExp, (match: RegExpMatchArray, today: string) => string | null][] = [
  [/(?:para\s+)?hoy$/, (_, today) => today],
  [/(?:para\s+)?pasado\s+manana$/, (_, today) => addDays(today, 2)],
  [/(?:para\s+)?manana$/, (_, today) => addDays(today, 1)],
  [/en\s+(\d{1,2})\s+dias?$/, (m, today) => addDays(today, Number(m[1]))],
  [
    new RegExp(`${LEAD}(${WEEKDAYS.join("|")})$`),
    (m, today) => {
      const from = new Date(`${today}T00:00:00Z`).getUTCDay();
      // El mismo día de la semana es el de la próxima; para hoy existe "hoy".
      return addDays(today, (WEEKDAYS.indexOf(m[1]) - from + 7) % 7 || 7);
    },
  ],
  [
    new RegExp(`${LEAD}(\\d{1,2})\\s+(?:de\\s+)?${MONTH}$`),
    (m, today) => nextOccurrence(Number(m[1]), MONTHS.indexOf(m[2].slice(0, 3)) + 1, today),
  ],
];

/**
 * Lee una fecha escrita al final de la tarea: "Grabar video mañana", "Editar el viernes",
 * "Publicar 15 de enero". Solo al final, para no confundir el texto con una fecha.
 */
export function parseQuickDate(input: string, today: string): { text: string; dueOn: string } | null {
  const text = input.trim();
  // Sin tildes y con el mismo largo, para recortar por posición.
  const plain = text
    .toLowerCase()
    .replace(/[áéíóúüñ]/g, (c) => "aeiouun"["áéíóúüñ".indexOf(c)]);
  if (plain.length !== text.length) return null;
  for (const [pattern, resolve] of RULES) {
    const match = plain.match(pattern);
    if (!match?.index || !/\s/.test(plain[match.index - 1])) continue;
    const before = plain.slice(0, match.index).trimEnd();
    // "Medir los resultados del lunes" o "Grabar en la mañana" no son fechas límite.
    if (/(?:^|\s)(?:de|del|la|los|cada|por|y|a|al)$/.test(before)) return null;
    const dueOn = resolve(match, today);
    if (dueOn) return { text: text.slice(0, before.length), dueOn };
  }
  return null;
}
