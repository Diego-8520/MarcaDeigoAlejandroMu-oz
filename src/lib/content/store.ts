/** Cambios de estado del calendario, compartidos por las acciones del panel y los scripts. */
import { createAdminClient } from "@/lib/supabase/admin";
import type { Network, PostStatus, Stage } from "./types";

/** Error con un mensaje pensado para mostrarse tal cual. */
export class ContentError extends Error {}

export async function updatePost(id: string, values: Record<string, unknown>) {
  const { data, error } = await createAdminClient().from("content_posts").update(values).eq("id", id).select("id");
  if (error) throw error;
  if (!data?.length) throw new ContentError("Esa publicación ya no existe.");
}

export async function changeStatus(id: string, status: PostStatus, stage: Stage | null) {
  const supabase = createAdminClient();
  if (status === "publicado") {
    const { data, error } = await supabase
      .from("content_post_networks")
      .update({ published_at: new Date().toISOString() })
      .eq("post_id", id)
      .is("published_at", null)
      .select("network");
    if (error) throw error;
    if (!data?.length) throw new ContentError("Esa publicación ya estaba publicada o ya no existe.");
    return;
  }

  const { data: networks, error } = await supabase
    .from("content_post_networks")
    .select("published_at")
    .eq("post_id", id);
  if (error) throw error;
  await updatePost(id, { status, stage: status === "en_proceso" ? (stage ?? "idea") : null });

  // Sale de "Publicado": se borran las marcas. Con marcas parciales se conservan.
  if (networks?.length && networks.every((n) => (n as { published_at: string | null }).published_at)) {
    const cleared = await supabase.from("content_post_networks").update({ published_at: null }).eq("post_id", id);
    if (cleared.error) throw cleared.error;
  }
}

export async function markNetwork(id: string, network: Network, published: boolean) {
  const { data, error } = await createAdminClient()
    .from("content_post_networks")
    .update({ published_at: published ? new Date().toISOString() : null })
    .eq("post_id", id)
    .eq("network", network)
    .select("network");
  if (error) throw error;
  if (!data?.length) throw new ContentError("Esa red ya no está en la publicación.");
}

export async function updateTask(id: string, values: Record<string, unknown>) {
  const { data, error } = await createAdminClient().from("content_tasks").update(values).eq("id", id).select("id");
  if (error) throw error;
  if (!data?.length) throw new ContentError("Esa tarea ya no existe.");
}
