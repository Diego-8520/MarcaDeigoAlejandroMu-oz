/** Tipos y etiquetas del calendario de contenido. Sin dependencias: lo usan servidor, cliente y scripts. */

export const POST_TYPES = ["video", "carrusel", "historia"] as const;
export type PostType = (typeof POST_TYPES)[number];
export const TYPE_LABELS: Record<PostType, string> = { video: "Video", carrusel: "Carrusel", historia: "Historia" };
/** Letra con la que empieza el código de cada tipo: 8, C3, H2. */
export const CODE_PREFIX: Record<PostType, string> = { video: "", carrusel: "C", historia: "H" };

export const NETWORKS = ["instagram", "tiktok", "youtube"] as const;
export type Network = (typeof NETWORKS)[number];
export const NETWORK_LABELS: Record<Network, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
};
export const DEFAULT_NETWORKS: Record<PostType, Network[]> = {
  video: ["instagram", "tiktok", "youtube"],
  carrusel: ["instagram"],
  historia: ["instagram"],
};

/** Estados que se guardan. "publicado" se deduce de las redes. */
export const STORED_STATUSES = ["pendiente", "en_proceso", "realizado", "programado"] as const;
export type StoredStatus = (typeof STORED_STATUSES)[number];
export const POST_STATUSES = [...STORED_STATUSES, "publicado"] as const;
export type PostStatus = (typeof POST_STATUSES)[number];
export const STATUS_LABELS: Record<PostStatus, string> = {
  pendiente: "Pendiente",
  en_proceso: "En proceso",
  realizado: "Realizado",
  programado: "Programado",
  publicado: "Publicado",
};

export const STAGES = ["idea", "guion", "produccion"] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_LABELS: Record<Stage, string> = { idea: "Idea", guion: "Guion", produccion: "Producción" };

export type PostNetwork = { network: Network; publishedAt: string | null };

export type ContentPost = {
  id: string;
  code: string;
  type: PostType;
  title: string;
  /** YYYY-MM-DD */
  scheduledOn: string | null;
  scheduleNote: string | null;
  pillar: string | null;
  pain: string | null;
  detail: string | null;
  cta: string | null;
  status: StoredStatus;
  stage: Stage | null;
  projectFolder: string | null;
  hasVideo: boolean;
  networks: PostNetwork[];
};

export type ContentTask = {
  id: string;
  postId: string | null;
  text: string;
  done: boolean;
  /** Día en que se debería cumplir, YYYY-MM-DD. */
  dueOn: string | null;
  /** Día en que se cumplió. Vacío en las hechas antes de que existiera la fecha. */
  doneOn: string | null;
};

export type StoryWeek = {
  id: string;
  label: string;
  startsOn: string;
  endsOn: string;
  goal: string | null;
  minDays: number;
  maxDays: number;
  detail: string | null;
  cta: string | null;
  doneDays: number;
};

export type ContentCalendar = {
  posts: ContentPost[];
  tasks: ContentTask[];
  storyWeeks: StoryWeek[];
  guide: string;
};
