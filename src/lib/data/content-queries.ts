import type {
  ContentCalendar,
  ContentPost,
  Network,
  PostType,
  Stage,
  StoredStatus,
} from "@/lib/content/types";
import { NETWORKS } from "@/lib/content/types";
import { createAdminClient } from "@/lib/supabase/admin";

type PostRow = {
  id: string;
  code: string;
  type: PostType;
  title: string;
  scheduled_on: string | null;
  schedule_note: string | null;
  pillar: string | null;
  pain: string | null;
  detail: string | null;
  cta: string | null;
  status: StoredStatus;
  stage: Stage | null;
  project_folder: string | null;
  video_path: string | null;
  content_post_networks: { network: Network; published_at: string | null }[];
};
type TaskRow = {
  id: string;
  post_id: string | null;
  text: string;
  done: boolean;
  due_on: string | null;
  done_on: string | null;
};
type WeekRow = {
  id: string;
  label: string;
  starts_on: string;
  ends_on: string;
  goal: string | null;
  min_days: number;
  max_days: number;
  detail: string | null;
  cta: string | null;
  done_days: number;
};

function mapPost(row: PostRow): ContentPost {
  return {
    id: row.id,
    code: row.code,
    type: row.type,
    title: row.title,
    scheduledOn: row.scheduled_on,
    scheduleNote: row.schedule_note,
    pillar: row.pillar,
    pain: row.pain,
    detail: row.detail,
    cta: row.cta,
    status: row.status,
    stage: row.stage,
    projectFolder: row.project_folder,
    hasVideo: row.video_path !== null,
    networks: row.content_post_networks
      .map((n) => ({ network: n.network, publishedAt: n.published_at }))
      .sort((a, b) => NETWORKS.indexOf(a.network) - NETWORKS.indexOf(b.network)),
  };
}

/** Todo el calendario. Solo desde el servidor, en rutas ya protegidas. */
export async function getContentCalendar(): Promise<ContentCalendar> {
  const supabase = createAdminClient();
  const [posts, tasks, weeks, guide] = await Promise.all([
    supabase
      .from("content_posts")
      .select(
        "id,code,type,title,scheduled_on,schedule_note,pillar,pain,detail,cta,status,stage,project_folder,video_path,content_post_networks(network,published_at)",
      ),
    supabase.from("content_tasks").select("id,post_id,text,done,due_on,done_on").order("sort_order").order("created_at"),
    supabase.from("content_story_weeks").select("*").order("starts_on"),
    supabase.from("content_guide").select("body").maybeSingle(),
  ]);
  const error = posts.error ?? tasks.error ?? weeks.error ?? guide.error;
  if (error) throw new Error(`No se pudo leer el calendario: ${error.message}`);

  return {
    posts: (posts.data as unknown as PostRow[]).map(mapPost),
    tasks: (tasks.data as TaskRow[]).map((t) => ({
      id: t.id,
      postId: t.post_id,
      text: t.text,
      done: t.done,
      dueOn: t.due_on,
      doneOn: t.done_on,
    })),
    storyWeeks: (weeks.data as WeekRow[]).map((w) => ({
      id: w.id,
      label: w.label,
      startsOn: w.starts_on,
      endsOn: w.ends_on,
      goal: w.goal,
      minDays: w.min_days,
      maxDays: w.max_days,
      detail: w.detail,
      cta: w.cta,
      doneDays: w.done_days,
    })),
    guide: (guide.data as { body: string } | null)?.body ?? "",
  };
}
