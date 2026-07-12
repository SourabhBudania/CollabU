-- CollabU MVP schema for Supabase Postgres.
-- Run this in Supabase Dashboard > SQL Editor.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  bio text default '',
  avatar_url text,
  campus text default '',
  role text default '',
  availability text default 'Open to collaborate' check (availability in ('Open to collaborate', 'Weekends', 'Evenings', 'Open this week', 'Flexible', 'Not available')),
  portfolio_links text[] default '{}',
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists bio text default '';
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists campus text default '';
alter table public.profiles add column if not exists role text default '';
alter table public.profiles add column if not exists availability text default 'Open to collaborate';
alter table public.profiles add column if not exists portfolio_links text[] default '{}';

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, campus, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1), 'Student'),
    '',
    'Student builder'
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category text not null check (category in ('tech', 'design', 'marketing', 'writing', 'video_editing', 'other')),
  created_at timestamptz not null default now()
);

create table if not exists public.user_skills (
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  level text not null check (level in ('beginner', 'intermediate', 'advanced')),
  created_at timestamptz not null default now(),
  primary key (user_id, skill_id)
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null,
  category text not null,
  status text not null default 'recruiting' check (status in ('recruiting', 'open', 'ongoing', 'pending', 'completed')),
  stage text not null default 'idea',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_skills_needed (
  project_id uuid not null references public.projects(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  primary key (project_id, skill_id)
);

create table if not exists public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  role text not null,
  message text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  unique (project_id, applicant_id)
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  payload jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.skills enable row level security;
alter table public.user_skills enable row level security;
alter table public.projects enable row level security;
alter table public.project_skills_needed enable row level security;
alter table public.project_members enable row level security;
alter table public.applications enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;

create policy "Profiles are readable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "Skills are readable by authenticated users"
  on public.skills for select
  to authenticated
  using (true);

create policy "User skills are readable by authenticated users"
  on public.user_skills for select
  to authenticated
  using (true);

create policy "Users can manage their own skills"
  on public.user_skills for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Projects are readable by authenticated users"
  on public.projects for select
  to authenticated
  using (true);

create policy "Users can create projects"
  on public.projects for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "Owners can update projects"
  on public.projects for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "Owners can delete their own projects"
  on public.projects for delete
  to authenticated
  using (owner_id = auth.uid());

create policy "Project skill needs are readable"
  on public.project_skills_needed for select
  to authenticated
  using (true);

create policy "Owners can manage project skill needs"
  on public.project_skills_needed for all
  to authenticated
  using (
    exists (
      select 1 from public.projects
      where projects.id = project_skills_needed.project_id
      and projects.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.projects
      where projects.id = project_skills_needed.project_id
      and projects.owner_id = auth.uid()
    )
  );

create policy "Project members are readable"
  on public.project_members for select
  to authenticated
  using (true);

create policy "Owners can add project members"
  on public.project_members for insert
  to authenticated
  with check (
    exists (
      select 1 from public.projects
      where projects.id = project_members.project_id
      and projects.owner_id = auth.uid()
    )
  );

create policy "Users can create their own applications"
  on public.applications for insert
  to authenticated
  with check (applicant_id = auth.uid());

create policy "Applicants and project owners can read applications"
  on public.applications for select
  to authenticated
  using (
    applicant_id = auth.uid()
    or exists (
      select 1 from public.projects
      where projects.id = applications.project_id
      and projects.owner_id = auth.uid()
    )
  );

create policy "Project owners can update applications"
  on public.applications for update
  to authenticated
  using (
    exists (
      select 1 from public.projects
      where projects.id = applications.project_id
      and projects.owner_id = auth.uid()
    )
  );

create policy "Project members can read conversations"
  on public.conversations for select
  to authenticated
  using (
    project_id is null
    or exists (
      select 1 from public.project_members
      where project_members.project_id = conversations.project_id
      and project_members.user_id = auth.uid()
    )
  );

create policy "Project members can read messages"
  on public.messages for select
  to authenticated
  using (
    exists (
      select 1 from public.conversations
      join public.project_members on project_members.project_id = conversations.project_id
      where conversations.id = messages.conversation_id
      and project_members.user_id = auth.uid()
    )
  );

create policy "Authenticated users can send messages"
  on public.messages for insert
  to authenticated
  with check (sender_id = auth.uid());

create policy "Users can read their own notifications"
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users can update their own notifications"
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create or replace function public.handle_new_application()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.notifications (user_id, type, payload)
  select p.owner_id, 'new_application', jsonb_build_object(
    'project_id', new.project_id,
    'applicant_id', new.applicant_id,
    'message', 'A new application was submitted for your project'
  )
  from public.projects p
  where p.id = new.project_id;
  return new;
end;
$$;

create trigger on_application_created
  after insert on public.applications
  for each row
  execute function public.handle_new_application();
