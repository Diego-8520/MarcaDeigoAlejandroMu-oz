/**
 * Cambia una pieza del calendario de la página.
 *   npm run calendario:actualizar -- <código> [opciones]
 *     --estado pendiente|en_proceso|realizado|programado|publicado
 *     --etapa idea|guion|produccion      (implica en_proceso)
 *     --fecha AAAA-MM-DD   --proyecto <carpeta>   --video <archivo.mp4>
 *     --tarea "texto nuevo"              --tarea-hecha <id>
 */
import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { changeStatus, updatePost } from "@/lib/content/store";
import { postName } from "@/lib/content/rules";
import { getContentCalendar } from "@/lib/data/content-queries";
import { createAdminClient } from "@/lib/supabase/admin";
import { dateSchema, stageSchema, statusSchema, taskSchema } from "@/lib/validation/content";
import { assertEnv, fail } from "../empleo/shared";
import { uploadLightVideo } from "./video";

async function main() {
  assertEnv();
  const text = { type: "string" } as const;
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { estado: text, etapa: text, fecha: text, proyecto: text, video: text, tarea: text, "tarea-hecha": text },
  });
  const [code] = positionals;
  if (!code || !Object.keys(values).length) fail("Uso: npm run calendario:actualizar -- <código> --estado realizado");

  const { posts, tasks } = await getContentCalendar();
  const post = posts.find((p) => p.code === code);
  if (!post) fail(`No existe la pieza ${code}.`);

  // Se valida todo antes de cambiar algo.
  const stage = values.etapa ? stageSchema.parse(values.etapa) : null;
  const status = values.estado ? statusSchema.parse(values.estado) : stage ? "en_proceso" : null;
  if (stage && status !== "en_proceso") fail("La etapa solo aplica con el estado en_proceso.");
  const date = values.fecha ? dateSchema.parse(values.fecha) : null;
  const newTask = values.tarea ? taskSchema.parse({ text: values.tarea, postId: post.id }) : null;
  const doneTask = values["tarea-hecha"];
  if (doneTask && !tasks.some((t) => t.id === doneTask && t.postId === post.id)) fail("Esa tarea no es de esta pieza.");
  if (values.video && !existsSync(values.video)) fail(`No encuentro ${values.video}.`);

  const fields = { ...(date && { scheduled_on: date }), ...(values.proyecto && { project_folder: values.proyecto }) };
  if (Object.keys(fields).length) await updatePost(post.id, fields);
  if (values.video) await uploadLightVideo(post.id, values.video);
  if (status) await changeStatus(post.id, status, stage);
  const table = () => createAdminClient().from("content_tasks");
  if (newTask) {
    const { error } = await table().insert({ text: newTask.text, post_id: post.id, sort_order: 1000 });
    if (error) throw error;
  }
  if (doneTask) {
    const { error } = await table().update({ done: true }).eq("id", doneTask);
    if (error) throw error;
  }
  console.log(`✓ ${postName(post)} actualizado.`);
}

main().catch((error) => fail(error?.message ?? String(error)));
