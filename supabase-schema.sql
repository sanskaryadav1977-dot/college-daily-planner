create table if not exists public.planner_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scheduled_date date not null,
  task_time time not null,
  title text not null,
  detail text not null default '',
  category text not null check (category in ('college', 'personal', 'health', 'growth')),
  duration text not null,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists planner_tasks_user_date_time_idx
  on public.planner_tasks (user_id, scheduled_date, task_time);

create table if not exists public.planner_exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  course_code text not null,
  exam_date date not null,
  exam_time time not null,
  created_at timestamptz not null default now()
);

create index if not exists planner_exams_user_date_idx
  on public.planner_exams (user_id, exam_date, exam_time);

create table if not exists public.planner_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  current_value numeric not null default 0 check (current_value >= 0),
  target_value numeric not null check (target_value > 0),
  unit text not null,
  week_start date not null,
  created_at timestamptz not null default now(),
  unique (user_id, name, week_start)
);

alter table public.planner_tasks enable row level security;
alter table public.planner_exams enable row level security;
alter table public.planner_goals enable row level security;

drop policy if exists "Users manage their own planner tasks" on public.planner_tasks;
create policy "Users manage their own planner tasks"
  on public.planner_tasks for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage their own planner exams" on public.planner_exams;
create policy "Users manage their own planner exams"
  on public.planner_exams for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage their own planner goals" on public.planner_goals;
create policy "Users manage their own planner goals"
  on public.planner_goals for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on public.planner_tasks to authenticated;
grant select, insert, update, delete on public.planner_exams to authenticated;
grant select, insert, update, delete on public.planner_goals to authenticated;
