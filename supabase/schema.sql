create extension if not exists pgcrypto;

create table if not exists director_plans (
  id uuid primary key default gen_random_uuid(),
  client_id text not null,
  idea text not null,
  style text not null,
  storyboard jsonb not null,
  camera_design jsonb not null,
  video_prompt text not null,
  music_suggestion text not null,
  created_at timestamptz not null default now()
);

alter table director_plans add column if not exists client_id text;
update director_plans set client_id = 'legacy' where client_id is null;
alter table director_plans alter column client_id set not null;

create index if not exists director_plans_client_created_at_idx on director_plans (client_id, created_at desc);
