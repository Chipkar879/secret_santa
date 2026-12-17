create table writers (code text primary key check (char_length(code) = 7), id uuid not null default gen_random_uuid(),
  recipient text default '', body text default '', published boolean default false, slot int unique);
create table devices (id uuid primary key default gen_random_uuid(), device text);
create table settings (id int primary key, unlocked boolean default false);
insert into settings values (1, false);
alter table writers enable row level security;
alter table devices enable row level security;
alter table settings enable row level security;