-- =========================================================
-- CALENDARIO DE CONTENIDO (privado, solo panel)
-- Publicaciones, redes, tareas e historias. RLS activado SIN políticas: solo
-- se accede con la service role desde el servidor, tras verificar ADMIN_EMAILS.
-- El contenido no va aquí (repo público): lo carga scripts/calendario.
-- =========================================================

create table if not exists content_posts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  type text not null check (type in ('video', 'carrusel')),
  title text not null,
  scheduled_on date,
  schedule_note text,
  pillar text,
  pain text,
  detail text,
  cta text,
  -- "publicado" no se guarda: se deduce de content_post_networks.
  status text not null default 'pendiente'
    check (status in ('pendiente', 'en_proceso', 'realizado', 'programado')),
  stage text check (stage in ('idea', 'guion', 'produccion')),
  project_folder text,
  video_path text,
  created_at timestamptz not null default now(),
  constraint content_posts_stage_matches_status check ((status = 'en_proceso') = (stage is not null))
);

create index if not exists content_posts_scheduled_idx on content_posts (scheduled_on);

-- Una fila por red elegida; published_at vacío = aún no publicada en esa red.
create table if not exists content_post_networks (
  post_id uuid not null references content_posts(id) on delete cascade,
  network text not null check (network in ('instagram', 'tiktok', 'youtube')),
  published_at timestamptz,
  primary key (post_id, network)
);

create table if not exists content_tasks (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references content_posts(id) on delete cascade,
  text text not null,
  done boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists content_tasks_post_idx on content_tasks (post_id);

create table if not exists content_story_weeks (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  starts_on date not null,
  ends_on date not null,
  goal text,
  min_days int not null default 3 check (min_days between 1 and 14),
  max_days int not null default 4,
  detail text,
  cta text,
  done_days int not null default 0 check (done_days between 0 and 14),
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on),
  check (max_days between min_days and 14)
);

-- Un solo registro con las reglas y objetivos del plan.
create table if not exists content_guide (
  id boolean primary key default true check (id),
  body text not null default '',
  updated_at timestamptz not null default now()
);

alter table content_posts enable row level security;
alter table content_post_networks enable row level security;
alter table content_tasks enable row level security;
alter table content_story_weeks enable row level security;
alter table content_guide enable row level security;

-- Sin políticas: anon y authenticated no pueden leer ni escribir.
revoke all on content_posts, content_post_networks, content_tasks, content_story_weeks, content_guide
  from anon, authenticated;
grant select, insert, update, delete
  on content_posts, content_post_networks, content_tasks, content_story_weeks, content_guide
  to service_role;

-- Copias livianas de los videos: espacio privado, se ven con enlace temporal.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('content-videos', 'content-videos', false, 20971520, array['video/mp4'])
on conflict (id) do nothing;
