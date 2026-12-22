/**
 * Importa una sola vez el calendario local a la base de datos.
 *   npm run calendario:importar -- <carpeta del calendario> [--aplicar]
 * Sin --aplicar solo muestra el resumen. Si ya hay datos, se detiene.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseLocal, type LocalStage, type LocalTracking } from "@/lib/content/parse-local";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertEnv, fail } from "../empleo/shared";
import { uploadLightVideo } from "./video";

const TABLES = ["content_posts", "content_tasks", "content_story_weeks", "content_guide"] as const;

async function main() {
  assertEnv();
  const args = process.argv.slice(2);
  const folder = args.find((a) => !a.startsWith("--"));
  if (!folder) fail("Uso: npm run calendario:importar -- <carpeta> [--aplicar]");

  const tracking = JSON.parse(readFileSync(join(folder, "seguimiento.json"), "utf8")) as LocalTracking;
  const videos = join(folder, tracking.carpetaVideos);
  if (!existsSync(videos)) fail("No encuentro la carpeta de los videos: las etapas saldrían mal.");
  const stageOf = (project: string): LocalStage => {
    const base = join(videos, project);
    if (!existsSync(base)) fail(`No encuentro el proyecto ${project}.`);
    const has = (...files: string[]) => files.some((f) => existsSync(join(base, f)));
    if (has("out/video.mp4")) return { status: "realizado", stage: null };
    if (has("voz.mp3", "storyboard.json")) return { status: "en_proceso", stage: "produccion" };
    if (has("guion.txt")) return { status: "en_proceso", stage: "guion" };
    if (has("brief.md")) return { status: "en_proceso", stage: "idea" };
    return { status: "pendiente", stage: null };
  };
  const data = parseLocal(readFileSync(join(folder, "CALENDARIO.md"), "utf8"), tracking, stageOf);
  const withVideo = data.posts.filter(
    (p) => p.projectFolder && existsSync(join(videos, p.projectFolder, "out", "video.mp4")),
  );
  console.log(
    `${data.posts.filter((p) => p.type === "video").length} videos, ` +
      `${data.posts.filter((p) => p.type === "carrusel").length} carruseles, ${data.weeks.length} semanas de historias, ` +
      `${data.tasks.length} tareas, ${withVideo.length} videos terminados, guía de ${data.guide.length} caracteres.`,
  );
  if (!args.includes("--aplicar")) return console.log("Vista previa. Añade --aplicar para importar.");

  const supabase = createAdminClient();
  for (const table of TABLES) {
    const { count, error } = await supabase.from(table).select("*", { count: "exact", head: true });
    if (error) throw error;
    if (count) fail(`La tabla ${table} ya tiene datos. No importo para no pisar lo editado en la página.`);
  }

  const { data: rows, error } = await supabase
    .from("content_posts")
    .insert(
      data.posts.map((p) => ({
        code: p.code, type: p.type, title: p.title, scheduled_on: p.scheduledOn, schedule_note: p.scheduleNote,
        pillar: p.pillar, pain: p.pain, detail: p.detail, cta: p.cta, status: p.status, stage: p.stage,
        project_folder: p.projectFolder,
      })),
    )
    .select("id,code");
  if (error) throw error;
  const ids = new Map((rows as { id: string; code: string }[]).map((r) => [r.code, r.id]));

  const inserts = await Promise.all([
    supabase.from("content_post_networks").insert(
      data.posts.flatMap((p) =>
        p.networks.map((n) => ({ post_id: ids.get(p.code), network: n.network, published_at: n.publishedAt })),
      ),
    ),
    supabase.from("content_tasks").insert(
      data.tasks.map((t, i) => ({
        post_id: t.postCode ? ids.get(t.postCode) : null, text: t.text, done: t.done, sort_order: i,
      })),
    ),
    supabase.from("content_story_weeks").insert(
      data.weeks.map((w) => ({
        label: w.label, starts_on: w.startsOn, ends_on: w.endsOn, goal: w.goal, min_days: w.minDays,
        max_days: w.maxDays, detail: w.detail, cta: w.cta, done_days: w.doneDays,
      })),
    ),
    supabase.from("content_guide").insert({ body: data.guide }),
  ]);
  const failed = inserts.find((r) => r.error);
  if (failed?.error) {
    // Todo o nada: así se puede corregir y repetir. Las tablas estaban vacías al empezar.
    await supabase.from("content_posts").delete().in("id", [...ids.values()]);
    await supabase.from("content_tasks").delete().is("post_id", null);
    await supabase.from("content_story_weeks").delete().in("label", data.weeks.map((w) => w.label));
    await supabase.from("content_guide").delete().eq("id", true);
    throw failed.error;
  }
  console.log("✓ Datos importados.");

  for (const post of withVideo) {
    const bytes = await uploadLightVideo(ids.get(post.code)!, join(videos, post.projectFolder!, "out", "video.mp4"));
    console.log(`✓ Video ${post.code}: copia de ${(bytes / 1e6).toFixed(1)} MB`);
  }
}

main().catch((error) => fail(error?.message ?? String(error)));
