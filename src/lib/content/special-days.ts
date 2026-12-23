/** Festivos y fechas especiales de Colombia y el mundo. Se calculan por reglas: sirven para cualquier año. */

export const DAY_KINDS = ["festivo", "comercial", "celebracion", "profesion", "mundial"] as const;
export type DayKind = (typeof DAY_KINDS)[number];
export const DAY_KIND_LABELS: Record<DayKind, string> = {
  festivo: "Festivos",
  comercial: "Comerciales",
  celebracion: "Celebraciones",
  profesion: "Profesiones",
  mundial: "Días mundiales",
};

export type SpecialDay = { date: string; name: string; kind: DayKind };

const DAY = 86_400_000;
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);
const at = (year: number, month: number, day: number) => Date.UTC(year, month - 1, day);

/** Domingo de Pascua (algoritmo gregoriano anónimo). */
function easter(year: number): number {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return at(year, Math.floor(n / 31), (n % 31) + 1);
}

/** El mismo día si es lunes; si no, el lunes siguiente (Ley 51 de 1983). */
const toMonday = (time: number) => time + ((8 - new Date(time).getUTCDay()) % 7) * DAY;

/** N-ésimo día de la semana del mes (0 = domingo). */
function nth(year: number, month: number, weekday: number, n: number): number {
  const first = at(year, month, 1);
  return first + (((weekday - new Date(first).getUTCDay() + 7) % 7) + (n - 1) * 7) * DAY;
}

/** Último día de la semana del mes (0 = domingo). */
function last(year: number, month: number, weekday: number): number {
  const end = at(year, month + 1, 0);
  return end - ((new Date(end).getUTCDay() - weekday + 7) % 7) * DAY;
}

type Fixed = [month: number, day: number, name: string];

const FIXED: Record<DayKind, Fixed[]> = {
  festivo: [
    [1, 1, "Año Nuevo"],
    [5, 1, "Día del Trabajador"],
    [7, 20, "Independencia de Colombia"],
    [8, 7, "Batalla de Boyacá"],
    [12, 8, "Inmaculada Concepción"],
    [12, 25, "Navidad"],
  ],
  comercial: [
    [6, 30, "Último día para pagar la prima de junio"],
    [11, 11, "Día del Soltero (11.11)"],
    [12, 20, "Último día para pagar la prima de diciembre"],
  ],
  celebracion: [
    [1, 2, "Carnaval de Negros y Blancos (hasta el 7)"],
    [2, 2, "Virgen de la Candelaria"],
    [2, 14, "San Valentín"],
    [3, 8, "Día de la Mujer"],
    [3, 19, "Día del Hombre (Colombia)"],
    [3, 21, "Flores amarillas"],
    [4, 9, "Día de las Víctimas (Colombia)"],
    [5, 21, "Día de la Afrocolombianidad"],
    [6, 24, "San Juan"],
    [7, 16, "Virgen del Carmen y Día del Conductor"],
    [9, 21, "Flores amarillas"],
    [10, 31, "Halloween, Día de los Niños"],
    [11, 2, "Día de los Muertos"],
    [11, 14, "Día de la Mujer Colombiana"],
    [12, 7, "Noche de las Velitas"],
    [12, 16, "Empiezan las novenas"],
    [12, 24, "Nochebuena"],
    [12, 25, "Feria de Cali (hasta el 30)"],
    [12, 28, "Día de los Inocentes"],
    [12, 31, "Fin de Año"],
  ],
  profesion: [
    [2, 9, "Día del Periodista"],
    [3, 1, "Día del Contador"],
    [4, 26, "Día de la Secretaria"],
    [4, 27, "Día del Diseño Gráfico"],
    [5, 12, "Día de la Enfermería"],
    [5, 15, "Día del Maestro"],
    [6, 22, "Día del Abogado"],
    [7, 3, "Día del Economista"],
    [8, 17, "Día del Ingeniero"],
    [11, 4, "Día del Administrador"],
    [11, 20, "Día del Psicólogo"],
    [12, 3, "Día del Médico"],
  ],
  mundial: [
    [1, 24, "Día de la Educación"],
    [1, 28, "Día de la Protección de Datos"],
    [2, 4, "Día contra el Cáncer"],
    [2, 11, "Día de la Mujer en la Ciencia"],
    [2, 13, "Día de la Radio"],
    [3, 14, "Día de Pi"],
    [3, 15, "Día del Consumidor"],
    [3, 20, "Día de la Felicidad"],
    [3, 21, "Día del Síndrome de Down"],
    [3, 22, "Día del Agua"],
    [3, 27, "Día del Teatro"],
    [4, 1, "April Fools' Day"],
    [4, 2, "Día del Autismo"],
    [4, 7, "Día de la Salud"],
    [4, 13, "Día del Beso"],
    [4, 16, "Día del Emprendimiento"],
    [4, 21, "Día de la Creatividad y la Innovación"],
    [4, 22, "Día de la Tierra"],
    [4, 23, "Día del Libro y del Idioma"],
    [4, 29, "Día de la Danza"],
    [5, 3, "Día de la Libertad de Prensa"],
    [5, 4, "Día de Star Wars"],
    [5, 15, "Día de la Familia"],
    [5, 17, "Día de Internet"],
    [5, 25, "Día del Orgullo Friki"],
    [6, 3, "Día de la Bicicleta"],
    [6, 5, "Día del Medio Ambiente"],
    [6, 8, "Día de los Océanos"],
    [6, 14, "Día del Donante de Sangre"],
    [6, 21, "Día de la Música y del Yoga"],
    [6, 27, "Día de las Mipymes"],
    [6, 28, "Día del Orgullo LGBTIQ+"],
    [6, 30, "Día de las Redes Sociales"],
    [7, 7, "Día del Chocolate"],
    [7, 13, "Día del Rock"],
    [7, 17, "Día del Emoji"],
    [7, 30, "Día de la Amistad"],
    [8, 8, "Día del Gato"],
    [8, 9, "Día de los Pueblos Indígenas"],
    [8, 12, "Día de la Juventud"],
    [8, 19, "Día de la Fotografía"],
    [8, 26, "Día del Perro"],
    [8, 29, "Día del Gamer"],
    [9, 21, "Día de la Paz"],
    [9, 27, "Día del Turismo"],
    [9, 29, "Día del Corazón"],
    [9, 30, "Día del Pódcast"],
    [10, 1, "Día del Café"],
    [10, 4, "Día de los Animales"],
    [10, 5, "Día de los Docentes"],
    [10, 10, "Día de la Salud Mental"],
    [10, 16, "Día de la Alimentación"],
    [10, 19, "Día contra el Cáncer de Mama"],
    [11, 19, "Día Internacional del Hombre"],
    [11, 19, "Día de la Mujer Emprendedora"],
    [11, 20, "Día Universal del Niño"],
    [11, 22, "Día del Músico"],
    [11, 25, "Día contra la Violencia hacia la Mujer"],
    [11, 30, "Día de la Seguridad Informática"],
    [12, 1, "Día de la Lucha contra el Sida"],
    [12, 3, "Día de las Personas con Discapacidad"],
    [12, 5, "Día del Voluntariado"],
    [12, 10, "Día de los Derechos Humanos"],
  ],
};

/** Festivos que pasan al lunes. */
const MONDAY_HOLIDAYS: Fixed[] = [
  [1, 6, "Reyes Magos"],
  [3, 19, "San José"],
  [6, 29, "San Pedro y San Pablo"],
  [7, 9, "Virgen de Chiquinquirá"],
  [8, 15, "Asunción de la Virgen"],
  [10, 12, "Día de la Raza"],
  [11, 1, "Todos los Santos"],
  [11, 11, "Independencia de Cartagena"],
];

/** Primer año del festivo de Chiquinquirá (Ley 2578 de 2026). */
const CHIQUINQUIRA_FROM = 2026;

/** Fechas que cada año anuncia un gremio o un organizador: no siguen una regla, se agregan a mano. */
const ANNOUNCED: SpecialDay[] = [
  { date: "2026-02-17", name: "Año Nuevo Chino", kind: "mundial" },
  { date: "2026-03-16", name: "Hot Sale (hasta el 20)", kind: "comercial" },
  { date: "2026-06-11", name: "Empieza el Mundial de Fútbol", kind: "mundial" },
  { date: "2026-07-19", name: "Final del Mundial de Fútbol", kind: "mundial" },
  { date: "2026-10-19", name: "Hot Sale (hasta el 23)", kind: "comercial" },
  { date: "2027-02-06", name: "Año Nuevo Chino", kind: "mundial" },
];

/** Años en que Fenalco movió el Día del Padre. */
const FATHERS_DAY: Record<number, string> = { 2026: "2026-06-14" };

const MONTH_THEMES = [
  "Regreso a clases y propósitos de año nuevo",
  "Mes del amor (San Valentín) y carnavales",
  "Mes de la mujer",
  "Mes de los niños, del libro y del idioma",
  "Mes de las madres",
  "Mes del padre, del orgullo y de las fiestas de San Juan y San Pedro",
  "Mes de la independencia y vacaciones de mitad de año",
  "Mes de las cometas y Feria de las Flores en Medellín",
  "Mes del amor y la amistad",
  "Mes de Halloween y de la prevención del cáncer de mama",
  "Mes de Black Friday y Movember",
  "Mes de la Navidad: velitas, novenas y aguinaldos",
];

/** Tema del mes (YYYY-MM). */
export const monthTheme = (month: string) => MONTH_THEMES[Number(month.slice(5, 7)) - 1];

/** Todas las fechas especiales del año, en orden; en un mismo día, los festivos van primero. */
export function specialDays(year: number): SpecialDay[] {
  const days: SpecialDay[] = ANNOUNCED.filter((d) => d.date.startsWith(`${year}-`));
  const add = (kind: DayKind, time: number, name: string) => days.push({ date: iso(time), name, kind });

  for (const kind of DAY_KINDS) for (const [month, day, name] of FIXED[kind]) add(kind, at(year, month, day), name);

  for (const [month, day, name] of MONDAY_HOLIDAYS) {
    if (month === 7 && year < CHIQUINQUIRA_FROM) continue;
    const original = at(year, month, day);
    const observed = toMonday(original);
    add("festivo", observed, name);
    if (observed !== original) add("celebracion", original, `${name} (festivo el lunes)`);
  }

  const sunday = easter(year);
  const fromEaster = (kind: DayKind, offset: number, name: string) => add(kind, sunday + offset * DAY, name);
  fromEaster("celebracion", -50, "Carnaval de Barranquilla (hasta el martes)");
  fromEaster("celebracion", -46, "Miércoles de Ceniza");
  fromEaster("celebracion", -7, "Domingo de Ramos");
  fromEaster("festivo", -3, "Jueves Santo");
  fromEaster("festivo", -2, "Viernes Santo");
  fromEaster("celebracion", 0, "Domingo de Resurrección");
  fromEaster("festivo", 43, "Ascensión del Señor");
  fromEaster("festivo", 64, "Corpus Christi");
  fromEaster("festivo", 71, "Sagrado Corazón");

  add("mundial", nth(year, 1, 1, 3), "Blue Monday");
  add("mundial", nth(year, 2, 2, 2), "Día de Internet Segura");
  add("celebracion", last(year, 4, 6), "Día del Niño");
  add("mundial", nth(year, 5, 4, 1), "Día de la Contraseña");
  add("celebracion", nth(year, 5, 0, 2), "Día de la Madre");
  add("celebracion", FATHERS_DAY[year] ? Date.parse(FATHERS_DAY[year]) : nth(year, 6, 0, 3), "Día del Padre");
  add("celebracion", last(year, 8, 0), "Día del Adulto Mayor");
  add("profesion", at(year, 1, 256), "Día del Programador");
  add("celebracion", nth(year, 9, 6, 3), "Día del Amor y la Amistad");

  const thanksgiving = nth(year, 11, 4, 4);
  add("mundial", thanksgiving, "Acción de Gracias (EE. UU.)");
  add("comercial", thanksgiving + DAY, "Black Friday");
  add("comercial", thanksgiving + 4 * DAY, "Cyber Monday (Cyberlunes)");
  add("mundial", thanksgiving + 5 * DAY, "Giving Tuesday");

  return days.sort(
    (a, b) => a.date.localeCompare(b.date) || DAY_KINDS.indexOf(a.kind) - DAY_KINDS.indexOf(b.kind),
  );
}

/** Las fechas especiales de esos días, aunque crucen de año. */
export function specialDaysIn(dates: string[]): SpecialDay[] {
  const wanted = new Set(dates);
  const years = [...new Set(dates.map((d) => Number(d.slice(0, 4))))];
  return years.flatMap(specialDays).filter((d) => wanted.has(d.date));
}
