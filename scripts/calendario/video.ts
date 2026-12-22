import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createAdminClient } from "@/lib/supabase/admin";

const BUCKET = "content-videos";
const MAX_BYTES = 20 * 1024 * 1024;

/** Crea una copia liviana (el original no se toca), la sube y la liga a la pieza. */
export async function uploadLightVideo(postId: string, source: string): Promise<number> {
  const dir = mkdtempSync(join(tmpdir(), "calendario-"));
  try {
    const output = join(dir, "video.mp4");
    const result = spawnSync(
      "ffmpeg",
      ["-y", "-loglevel", "error", "-i", source, "-vf", "scale=720:-2", "-c:v", "libx264", "-preset", "slow",
        "-crf", "27", "-maxrate", "1000k", "-bufsize", "2000k", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", output],
      { encoding: "utf8" },
    );
    if (result.error) throw new Error(`No pude ejecutar ffmpeg: ${result.error.message}`);
    if (result.status !== 0) throw new Error(`ffmpeg falló: ${result.stderr}`);
    const bytes = readFileSync(output);
    if (bytes.length > MAX_BYTES) throw new Error("La copia liviana pasa de 20 MB.");

    const supabase = createAdminClient();
    const path = `${postId}.mp4`;
    const upload = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: "video/mp4", upsert: true });
    if (upload.error) throw upload.error;
    const { error } = await supabase.from("content_posts").update({ video_path: path }).eq("id", postId);
    if (error) throw error;
    return bytes.length;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
