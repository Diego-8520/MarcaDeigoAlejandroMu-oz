"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ContentError, changeStatus, markNetwork, updatePost, updateTask } from "@/lib/content/store";
import { requireDashboardUser } from "@/lib/integrations/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  dateSchema,
  doneOnSchema,
  guideSchema,
  idSchema,
  networkSchema,
  postSchema,
  stageSchema,
  statusSchema,
  storyWeekSchema,
  taskSchema,
  type PostInput,
  type StoryWeekInput,
} from "@/lib/validation/content";

export type ContentActionResult = { ok: true } | { ok: false; message: string };

const BUCKET = "content-videos";

function messageFor(error: unknown): string {
  if (error instanceof ContentError) return error.message;
  if (error instanceof z.ZodError) return error.issues[0]?.message ?? "Revisa los datos.";
  if ((error as { code?: string } | null)?.code === "23505") return "Ya hay una publicación con ese código. Usa otro.";
  if (error instanceof Error && error.message === "No autorizado.") return "Tu sesión terminó. Vuelve a entrar.";
  console.error("[calendario]", error);
  return "No se pudo guardar. Intenta de nuevo.";
}

async function run(work: () => Promise<void>): Promise<ContentActionResult> {
  try {
    await requireDashboardUser();
    await work();
  } catch (error) {
    return { ok: false, message: messageFor(error) };
  }
  revalidatePath("/dashboard/calendario");
  return { ok: true };
}

export async function savePost(id: string | null, input: PostInput): Promise<ContentActionResult> {
  return run(async () => {
    const post = postSchema.parse(input);
    const supabase = createAdminClient();
    const values = {
      code: post.code,
      type: post.type,
      title: post.title,
      scheduled_on: post.scheduledOn,
      schedule_note: post.scheduleNote,
      pillar: post.pillar,
      pain: post.pain,
      detail: post.detail,
      cta: post.cta,
    };

    if (id === null) {
      const { data, error } = await supabase.from("content_posts").insert(values).select("id").single();
      if (error) throw error;
      const postId = (data as { id: string }).id;
      const added = await supabase
        .from("content_post_networks")
        .insert(post.networks.map((network) => ({ post_id: postId, network })));
      if (added.error) {
        await supabase.from("content_posts").delete().eq("id", postId);
        throw added.error;
      }
      return;
    }

    const postId = idSchema.parse(id);
    await updatePost(postId, values);
    // Las redes que siguen conservan su marca de publicado.
    const added = await supabase.from("content_post_networks").upsert(
      post.networks.map((network) => ({ post_id: postId, network })),
      { onConflict: "post_id,network", ignoreDuplicates: true },
    );
    if (added.error) throw added.error;
    const removed = await supabase
      .from("content_post_networks")
      .delete()
      .eq("post_id", postId)
      .not("network", "in", `(${post.networks.join(",")})`);
    if (removed.error) throw removed.error;
  });
}

export async function movePost(id: string, date: string | null): Promise<ContentActionResult> {
  return run(() => updatePost(idSchema.parse(id), { scheduled_on: dateSchema.nullable().parse(date) }));
}

export async function setPostStatus(
  id: string,
  status: string,
  stage: string | null = null,
): Promise<ContentActionResult> {
  return run(() =>
    changeStatus(idSchema.parse(id), statusSchema.parse(status), stageSchema.nullable().parse(stage)),
  );
}

export async function setNetworkPublished(
  id: string,
  network: string,
  published: boolean,
): Promise<ContentActionResult> {
  return run(() => markNetwork(idSchema.parse(id), networkSchema.parse(network), z.boolean().parse(published)));
}

export async function deletePost(id: string): Promise<ContentActionResult> {
  return run(async () => {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("content_posts")
      .delete()
      .eq("id", idSchema.parse(id))
      .select("video_path");
    if (error) throw error;
    const path = (data?.[0] as { video_path: string | null } | undefined)?.video_path;
    if (!path) return;
    // La pieza ya no existe: si el archivo falla, queda huérfano pero nada se rompe.
    const removed = await supabase.storage.from(BUCKET).remove([path]);
    if (removed.error) console.error("[calendario] video huérfano", path, removed.error);
  });
}

export async function createTask(
  text: string,
  postId: string | null,
  dueOn: string | null = null,
): Promise<ContentActionResult> {
  return run(async () => {
    const task = taskSchema.parse({ text, postId, dueOn });
    const { error } = await createAdminClient()
      .from("content_tasks")
      .insert({ text: task.text, post_id: task.postId, due_on: task.dueOn, sort_order: 1000 });
    if (error) throw error;
  });
}

/** `doneOn` es el día en que se cumplió; null la deja por hacer. */
export async function setTaskDone(id: string, doneOn: string | null): Promise<ContentActionResult> {
  return run(async () => {
    const date = doneOnSchema.nullable().parse(doneOn);
    await updateTask(idSchema.parse(id), { done: date !== null, done_on: date });
  });
}

/** Día en que se debería cumplir; null la deja sin fecha. */
export async function setTaskDue(id: string, dueOn: string | null): Promise<ContentActionResult> {
  return run(() => updateTask(idSchema.parse(id), { due_on: dateSchema.nullable().parse(dueOn) }));
}

/** Pasa varias tareas al mismo día, de una vez. */
export async function moveTasks(ids: string[], dueOn: string): Promise<ContentActionResult> {
  return run(async () => {
    const { error } = await createAdminClient()
      .from("content_tasks")
      .update({ due_on: dateSchema.parse(dueOn) })
      .in("id", z.array(idSchema).min(1).max(200).parse(ids));
    if (error) throw error;
  });
}

export async function deleteTask(id: string): Promise<ContentActionResult> {
  return run(async () => {
    const { error } = await createAdminClient().from("content_tasks").delete().eq("id", idSchema.parse(id));
    if (error) throw error;
  });
}

export async function saveStoryWeek(id: string | null, input: StoryWeekInput): Promise<ContentActionResult> {
  return run(async () => {
    const week = storyWeekSchema.parse(input);
    const values = {
      label: week.label,
      starts_on: week.startsOn,
      ends_on: week.endsOn,
      goal: week.goal,
      min_days: week.minDays,
      max_days: week.maxDays,
      detail: week.detail,
      cta: week.cta,
    };
    const table = createAdminClient().from("content_story_weeks");
    const { error } = id === null ? await table.insert(values) : await table.update(values).eq("id", idSchema.parse(id));
    if (error) throw error;
  });
}

export async function setStoryDays(id: string, days: number): Promise<ContentActionResult> {
  return run(async () => {
    const { error } = await createAdminClient()
      .from("content_story_weeks")
      .update({ done_days: z.number().int().min(0).max(14).parse(days) })
      .eq("id", idSchema.parse(id));
    if (error) throw error;
  });
}

export async function deleteStoryWeek(id: string): Promise<ContentActionResult> {
  return run(async () => {
    const { error } = await createAdminClient().from("content_story_weeks").delete().eq("id", idSchema.parse(id));
    if (error) throw error;
  });
}

export async function saveGuide(body: string): Promise<ContentActionResult> {
  return run(async () => {
    const { error } = await createAdminClient()
      .from("content_guide")
      .upsert({ id: true, body: guideSchema.parse(body), updated_at: new Date().toISOString() });
    if (error) throw error;
  });
}

/** Enlace temporal (1 hora) para reproducir la copia liviana. */
export async function getVideoUrl(id: string): Promise<{ url: string } | { message: string }> {
  try {
    await requireDashboardUser();
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("content_posts")
      .select("video_path")
      .eq("id", idSchema.parse(id))
      .maybeSingle();
    if (error) throw error;
    const path = (data as { video_path: string | null } | null)?.video_path;
    if (!path) return { message: "Esta publicación no tiene video." };
    const signed = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
    if (signed.error) throw signed.error;
    return { url: signed.data.signedUrl };
  } catch (error) {
    console.error("[calendario]", error);
    return { message: "No se pudo abrir el video. Intenta de nuevo." };
  }
}
