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
alter table public.bookclub_registrations
 add column email_status text not null default 'prior',
 add column email_sent_at timestamptz;
alter table public.bookclub_registrations alter column email_status set default 'pending';
create table public.bookclub_mail_access (token_hash text primary key);
alter table public.bookclub_mail_access enable row level security;
revoke all on public.bookclub_mail_access from public, anon, authenticated;
grant select on public.bookclub_mail_access to service_role;
grant select, update(email_status,email_sent_at) on public.bookclub_registrations to service_role;
