/*
 * Colombia (America/Bogota) está en UTC−5 todo el año, sin horario de verano:
 * la hora se calcula con aritmética. Un Intl.DateTimeFormat con zona horaria
 * carga los datos de zonas en el arranque de cada página pública (~30 ms de
 * hilo principal en un móvil medio) solo para pintar HH:MM.
 */
const UTC_OFFSET_MS = -5 * 60 * 60 * 1000;

const pad = (n: number) => String(n).padStart(2, "0");

/** Hora de Cali en formato 24 h, "HH:MM". */
export function formatCaliTime(now: number) {
  const d = new Date(now + UTC_OFFSET_MS);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
