-- CoFinder database schema
-- Paste into Supabase > SQL Editor and click Run. Safe to re-run on an empty project.

-- ============================================================
-- Tables
-- ============================================================

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  bio         text not null default '',
  college     text not null default '',
  created_at  timestamptz not null default now()
);

create table if not exists public.user_skills (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  skill_name  text not null check (length(trim(skill_name)) > 0),
  level       text not null check (level in ('Beginner', 'Intermediate', 'Advanced')),
  type        text not null check (type in ('have', 'want')),
  created_at  timestamptz not null default now()
);
create unique index if not exists user_skills_unique
  on public.user_skills (user_id, lower(skill_name), type);

create table if not exists public.projects (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references public.profiles (id) on delete cascade,
  title        text not null check (length(trim(title)) > 0),
  description  text not null default '',
  category     text not null check (category in ('Hackathon', 'Academic', 'Personal')),
  team_size    int  not null check (team_size between 2 and 20), -- includes the owner
  status       text not null default 'open' check (status in ('open', 'closed')),
  created_at   timestamptz not null default now()
);

create table if not exists public.project_skills (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects (id) on delete cascade,
  skill_name  text not null check (length(trim(skill_name)) > 0),
  min_level   text not null check (min_level in ('Beginner', 'Intermediate', 'Advanced'))
);
create unique index if not exists project_skills_unique
  on public.project_skills (project_id, lower(skill_name));

create table if not exists public.applications (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references public.projects (id) on delete cascade,
  applicant_id  uuid not null references public.profiles (id) on delete cascade,
  message       text not null default '',
  status        text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at    timestamptz not null default now(),
  unique (project_id, applicant_id)
);

create table if not exists public.swap_requests (
  id           uuid primary key default gen_random_uuid(),
  sender_id    uuid not null references public.profiles (id) on delete cascade,
  receiver_id  uuid not null references public.profiles (id) on delete cascade,
  offer_skill  text not null, -- what the sender teaches
  want_skill   text not null, -- what the sender wants to learn
  message      text not null default '',
  status       text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at   timestamptz not null default now(),
  check (sender_id <> receiver_id)
);
-- only one pending swap request per direction between two students
create unique index if not exists swap_requests_one_pending
  on public.swap_requests (sender_id, receiver_id) where status = 'pending';

create index if not exists user_skills_user_idx      on public.user_skills (user_id);
create index if not exists projects_owner_idx        on public.projects (owner_id);
create index if not exists project_skills_proj_idx   on public.project_skills (project_id);
create index if not exists applications_project_idx  on public.applications (project_id);
create index if not exists applications_applicant_idx on public.applications (applicant_id);
create index if not exists swap_sender_idx           on public.swap_requests (sender_id);
create index if not exists swap_receiver_idx         on public.swap_requests (receiver_id);

-- ============================================================
-- Helper functions
-- ============================================================

-- Is the current user the owner of this project? (security definer avoids RLS recursion)
create or replace function public.is_project_owner(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.projects
    where id = p_project_id and owner_id = auth.uid()
  );
$$;

-- Create a profile row automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Applications: validate inserts and status changes.
create or replace function public.check_application()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  proj public.projects%rowtype;
  accepted_count int;
begin
  select * into proj from public.projects where id = new.project_id;

  if tg_op = 'INSERT' then
    if proj.owner_id = new.applicant_id then
      raise exception 'You cannot apply to your own project';
    end if;
    if proj.status <> 'open' then
      raise exception 'This project is no longer accepting applications';
    end if;
    new.status := 'pending';
    return new;
  end if;

  -- UPDATE: only the status may change
  if new.project_id <> old.project_id
     or new.applicant_id <> old.applicant_id
     or new.message <> old.message
     or new.created_at <> old.created_at then
    raise exception 'Only the application status can be changed';
  end if;

  if new.status = 'accepted' and old.status <> 'accepted' then
    select count(*) into accepted_count
    from public.applications
    where project_id = new.project_id and status = 'accepted';
    -- team = owner + accepted applicants
    if accepted_count + 1 >= proj.team_size then
      raise exception 'This team is already full';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists applications_check on public.applications;
create trigger applications_check
  before insert or update on public.applications
  for each row execute function public.check_application();

-- Close the project automatically when the team becomes full.
create or replace function public.close_full_project()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  accepted_count int;
  size int;
begin
  if new.status = 'accepted' then
    select team_size into size from public.projects where id = new.project_id;
    select count(*) into accepted_count
    from public.applications
    where project_id = new.project_id and status = 'accepted';

    if accepted_count + 1 >= size then
      update public.projects set status = 'closed' where id = new.project_id;
      -- anyone still waiting is turned down
      update public.applications
        set status = 'rejected'
        where project_id = new.project_id and status = 'pending';
    end if;
  end if;
  return null;
end;
$$;

drop trigger if exists applications_close_full on public.applications;
create trigger applications_close_full
  after update of status on public.applications
  for each row
  when (new.status = 'accepted' and old.status is distinct from 'accepted')
  execute function public.close_full_project();

-- Swap requests: only the status may change after sending.
create or replace function public.check_swap_request()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.status := 'pending';
    return new;
  end if;
  if new.sender_id <> old.sender_id
     or new.receiver_id <> old.receiver_id
     or new.offer_skill <> old.offer_skill
     or new.want_skill <> old.want_skill
     or new.message <> old.message then
    raise exception 'Only the swap request status can be changed';
  end if;
  return new;
end;
$$;

drop trigger if exists swap_requests_check on public.swap_requests;
create trigger swap_requests_check
  before insert or update on public.swap_requests
  for each row execute function public.check_swap_request();

-- ============================================================
-- Row Level Security
-- ============================================================

alter table public.profiles       enable row level security;
alter table public.user_skills    enable row level security;
alter table public.projects       enable row level security;
alter table public.project_skills enable row level security;
alter table public.applications   enable row level security;
alter table public.swap_requests  enable row level security;

-- profiles
drop policy if exists "profiles: read" on public.profiles;
create policy "profiles: read" on public.profiles
  for select to authenticated using (true);
drop policy if exists "profiles: insert own" on public.profiles;
create policy "profiles: insert own" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- user_skills
drop policy if exists "user_skills: read" on public.user_skills;
create policy "user_skills: read" on public.user_skills
  for select to authenticated using (true);
drop policy if exists "user_skills: insert own" on public.user_skills;
create policy "user_skills: insert own" on public.user_skills
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "user_skills: update own" on public.user_skills;
create policy "user_skills: update own" on public.user_skills
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "user_skills: delete own" on public.user_skills;
create policy "user_skills: delete own" on public.user_skills
  for delete to authenticated using (user_id = (select auth.uid()));

-- projects
drop policy if exists "projects: read" on public.projects;
create policy "projects: read" on public.projects
  for select to authenticated using (true);
drop policy if exists "projects: insert own" on public.projects;
create policy "projects: insert own" on public.projects
  for insert to authenticated with check (owner_id = (select auth.uid()));
drop policy if exists "projects: update own" on public.projects;
create policy "projects: update own" on public.projects
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
drop policy if exists "projects: delete own" on public.projects;
create policy "projects: delete own" on public.projects
  for delete to authenticated using (owner_id = (select auth.uid()));

-- project_skills (only the project owner can change them)
drop policy if exists "project_skills: read" on public.project_skills;
create policy "project_skills: read" on public.project_skills
  for select to authenticated using (true);
drop policy if exists "project_skills: owner insert" on public.project_skills;
create policy "project_skills: owner insert" on public.project_skills
  for insert to authenticated with check (public.is_project_owner(project_id));
drop policy if exists "project_skills: owner update" on public.project_skills;
create policy "project_skills: owner update" on public.project_skills
  for update to authenticated using (public.is_project_owner(project_id)) with check (public.is_project_owner(project_id));
drop policy if exists "project_skills: owner delete" on public.project_skills;
create policy "project_skills: owner delete" on public.project_skills
  for delete to authenticated using (public.is_project_owner(project_id));

-- applications
-- Visible to the applicant and the project owner; accepted ones are visible to everyone (team list).
drop policy if exists "applications: read" on public.applications;
create policy "applications: read" on public.applications
  for select to authenticated using (
    applicant_id = (select auth.uid())
    or status = 'accepted'
    or public.is_project_owner(project_id)
  );
drop policy if exists "applications: apply" on public.applications;
create policy "applications: apply" on public.applications
  for insert to authenticated with check (applicant_id = (select auth.uid()));
drop policy if exists "applications: owner decides" on public.applications;
create policy "applications: owner decides" on public.applications
  for update to authenticated
  using (public.is_project_owner(project_id))
  with check (public.is_project_owner(project_id));
drop policy if exists "applications: withdraw pending" on public.applications;
create policy "applications: withdraw pending" on public.applications
  for delete to authenticated using (applicant_id = (select auth.uid()) and status = 'pending');

-- swap_requests (only the two students involved)
drop policy if exists "swap_requests: read own" on public.swap_requests;
create policy "swap_requests: read own" on public.swap_requests
  for select to authenticated using ((select auth.uid()) in (sender_id, receiver_id));
drop policy if exists "swap_requests: send" on public.swap_requests;
create policy "swap_requests: send" on public.swap_requests
  for insert to authenticated with check (sender_id = (select auth.uid()));
drop policy if exists "swap_requests: receiver decides" on public.swap_requests;
create policy "swap_requests: receiver decides" on public.swap_requests
  for update to authenticated
  using (receiver_id = (select auth.uid()))
  with check (receiver_id = (select auth.uid()));
drop policy if exists "swap_requests: cancel pending" on public.swap_requests;
create policy "swap_requests: cancel pending" on public.swap_requests
  for delete to authenticated using (sender_id = (select auth.uid()) and status = 'pending');

-- ============================================================
-- API access (RLS above still decides which rows)
-- ============================================================

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;
grant execute on function public.is_project_owner(uuid) to authenticated;
