import { z } from "zod";
import { todayInBogota } from "@/lib/content/rules";
import { NETWORKS, POST_STATUSES, POST_TYPES, STAGES } from "@/lib/content/types";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres.`)
    .nullable()
    .transform((v) => v || null);

export const dateSchema = z.iso.date("La fecha no es válida.");
export const idSchema = z.uuid("Identificador no válido.");
export const statusSchema = z.enum(POST_STATUSES);
export const stageSchema = z.enum(STAGES);
export const networkSchema = z.enum(NETWORKS);

export const postSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Escribe un código.")
    .max(12, "El código es muy largo.")
    .regex(/^[A-Za-z0-9-]+$/, "El código solo lleva letras, números y guiones."),
  type: z.enum(POST_TYPES),
  title: z.string().trim().min(1, "Escribe el título.").max(300, "El título es muy largo."),
  scheduledOn: dateSchema.nullable(),
  scheduleNote: optionalText(200),
  pillar: optionalText(100),
  pain: optionalText(1000),
  detail: optionalText(5000),
  cta: optionalText(1000),
  networks: z.array(networkSchema).min(1, "Elige al menos una red."),
});
export type PostInput = z.input<typeof postSchema>;

export const taskSchema = z.object({
  text: z.string().trim().min(1, "Escribe la tarea.").max(300, "La tarea es muy larga."),
  postId: idSchema.nullable(),
  dueOn: dateSchema.nullable(),
});

/** Una tarea se cumple hoy o antes, nunca en el futuro. */
export const doneOnSchema = dateSchema.refine(
  (date) => date <= todayInBogota(),
  "La fecha en que se cumplió no puede ser futura.",
);

export const storyWeekSchema = z
  .object({
    label: z.string().trim().min(1, "Escribe el nombre de la semana.").max(60),
    startsOn: dateSchema,
    endsOn: dateSchema,
    goal: optionalText(1000),
    minDays: z.number().int().min(1).max(14),
    maxDays: z.number().int().min(1).max(14),
    detail: optionalText(2000),
    cta: optionalText(500),
  })
  .refine((w) => w.endsOn >= w.startsOn, "La semana termina antes de empezar.")
  .refine((w) => w.maxDays >= w.minDays, "La meta máxima es menor que la mínima.");
export type StoryWeekInput = z.input<typeof storyWeekSchema>;

export const guideSchema = z.string().max(50_000, "La guía es muy larga.");
