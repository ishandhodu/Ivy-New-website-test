-- Contact form inbox for ivy-dev.com (ADR-0027).
-- Run in a Supabase project's SQL editor, then set SUPABASE_URL and
-- SUPABASE_ANON_KEY (Project Settings → API) in .env.local and on Vercel.
-- The site inserts server-side via the REST API with the anon key; RLS lets
-- anon INSERT and nothing else, so the key can't read submissions back.

create table if not exists public.ivdevs_contact_inquiries (
  id            bigint generated always as identity primary key,
  created_at    timestamptz not null default now(),
  name          text not null check (char_length(name) between 1 and 120),
  email         text not null check (char_length(email) between 3 and 180),
  project_type  text not null check (project_type in
                  ('automation', 'landing', 'website', 'webapp', 'saas', 'threed', 'portfolio')),
  message       text not null check (char_length(message) between 10 and 600),
  display_ref   text not null
);

alter table public.ivdevs_contact_inquiries enable row level security;

drop policy if exists "anon can submit inquiries" on public.ivdevs_contact_inquiries;
create policy "anon can submit inquiries"
  on public.ivdevs_contact_inquiries
  for insert
  to anon
  with check (true);

-- Read submissions in the Supabase dashboard (Table editor) or with the
-- service-role key — never ship that key to the site.
