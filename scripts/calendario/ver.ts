/**
 * Muestra el calendario de la página.
 *   npm run calendario:ver              → resumen por fecha y tareas abiertas
 *   npm run calendario:ver -- <código>  → una pieza completa
 *   npm run calendario:ver -- --guia    → reglas y objetivos
 */
import { byDate, byDue, dueLabel, postName, statusLabel, todayInBogota } from "@/lib/content/rules";
import { getContentCalendar } from "@/lib/data/content-queries";
import { assertEnv, fail } from "../empleo/shared";

async function main() {
  assertEnv();
  const [arg] = process.argv.slice(2);
  const { posts, tasks, storyWeeks, guide } = await getContentCalendar();
  if (arg === "--guia") return console.log(guide);
  if (arg) {
    const post = posts.find((p) => p.code === arg);
    if (!post) fail(`No existe la pieza ${arg}.`);
    return console.log(JSON.stringify({ ...post, tasks: tasks.filter((t) => t.postId === post.id) }, null, 2));
  }
  const today = todayInBogota();
  for (const p of [...posts].sort(byDate))
    console.log([p.scheduledOn ?? "sin fecha ", postName(p), statusLabel(p), dueLabel(p, today), p.title].filter(Boolean).join(" · "));
  console.log("\nTareas por hacer:");
  for (const t of tasks.filter((t) => !t.done).sort(byDue))
    console.log(`- [${posts.find((p) => p.id === t.postId)?.code ?? "general"}] ${t.text}${t.dueOn ? ` · para el ${t.dueOn}` : ""} (${t.id})`);
  console.log("\nHistorias:");
  for (const w of storyWeeks) console.log(`- ${w.label} (${w.startsOn}): ${w.doneDays} de ${w.minDays} a ${w.maxDays} días`);
}

main().catch((error) => fail(error?.message ?? String(error)));
