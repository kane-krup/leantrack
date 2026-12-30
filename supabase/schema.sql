-- ============================================================
-- Lean Calorie & Sodium Tracker - Supabase PostgreSQL Schema
-- ============================================================
-- ออกแบบให้ทำงานได้ทันทีแบบไม่ต้องเปิด Auth (single-user / MVP)
-- และเตรียมคอลัมน์ user_id (nullable) ไว้รองรับ Supabase Auth ในอนาคต

-- 1. ตาราง goals: เก็บเป้าหมายรายวัน
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  daily_calories integer not null default 1800 check (daily_calories > 0),
  daily_protein integer not null default 120 check (daily_protein >= 0),
  daily_sodium integer not null default 2000 check (daily_sodium > 0),
  updated_at timestamptz not null default now()
);

-- 2. ตาราง meal_logs: เก็บรายการอาหารรายวัน (ไม่เก็บรูปเพื่อประหยัด Storage)
create table if not exists public.meal_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  log_date date not null default current_date,
  food_name text not null,
  calories integer not null default 0 check (calories >= 0),
  protein numeric(6, 1) not null default 0 check (protein >= 0),
  sodium integer not null default 0 check (sodium >= 0),
  note text,
  created_at timestamptz not null default now()
);

-- Index เพื่อเพิ่มความเร็วในการดึงข้อมูลย้อนหลังตามวันที่
create index if not exists idx_meal_logs_log_date on public.meal_logs (log_date desc, created_at desc);

-- Trigger อัปเดต updated_at อัตโนมัติเมื่อแก้ไขเป้าหมาย
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_goals_updated_at on public.goals;
create trigger set_goals_updated_at
  before update on public.goals
  for each row
  execute function public.handle_updated_at();

-- ใส่ค่าเป้าหมายเริ่มต้น 1 แถว (หากยังไม่มี)
insert into public.goals (daily_calories, daily_protein, daily_sodium)
select 1800, 120, 2000
where not exists (select 1 from public.goals);

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================
-- โหมด MVP (ยังไม่เปิด Auth): ปิดการบล็อกเพื่อให้ anon key อ่าน/เขียนได้
-- หากต้องการเปิด Auth ในอนาคต ให้เปลี่ยนไปใช้ policy ที่เช็ก auth.uid() = user_id
alter table public.goals enable row level security;
alter table public.meal_logs enable row level security;

drop policy if exists "Allow public read/write goals (MVP)" on public.goals;
create policy "Allow public read/write goals (MVP)"
  on public.goals
  for all
  using (true)
  with check (true);

drop policy if exists "Allow public read/write meal_logs (MVP)" on public.meal_logs;
create policy "Allow public read/write meal_logs (MVP)"
  on public.meal_logs
  for all
  using (true)
  with check (true);
