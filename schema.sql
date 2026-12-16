create table public.bookclub_registrations (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 name varchar(120) not null check (name ~ '\S'),
 email varchar(254) not null check (email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
 phone varchar(40), notes varchar(2000)
);
alter table public.bookclub_registrations enable row level security;
revoke all on public.bookclub_registrations from public, anon, authenticated;
grant insert(name,email,phone,notes) on public.bookclub_registrations to anon;
create policy register on public.bookclub_registrations for insert to anon with check (length(trim(name)) > 0);
