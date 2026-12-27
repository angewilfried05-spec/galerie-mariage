-- ═══════════════════════════════════════════════════════════════════
-- Galerie privée — Wilfried & Dolores
-- Schéma Supabase (à exécuter dans le SQL Editor du projet Supabase)
-- ═══════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ── Profils : uniquement les administrateurs (les mariés) ───────────
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  role         text not null default 'admin' check (role = 'admin'),
  created_at   timestamptz not null default now()
);

-- Crée automatiquement un profil admin pour chaque utilisateur Auth.
-- (On ne crée des utilisateurs que manuellement dans le tableau de bord.)
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Albums ──────────────────────────────────────────────────────────
create table public.albums (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 80),
  position   int  not null default 0,
  created_at timestamptz not null default now(),
  deleted_at timestamptz   -- suppression douce : photos gardées en corbeille
);

-- ── Photos ──────────────────────────────────────────────────────────
-- original_key/web_key/thumb_key : clés des objets dans le bucket R2.
-- deleted_at : corbeille (null = visible ; sinon purge après 30 jours).
create table public.photos (
  id           uuid primary key default gen_random_uuid(),
  album_id     uuid not null references public.albums (id) on delete cascade,
  position     int  not null default 0,
  file_name    text not null,
  original_key text not null,
  web_key      text not null,
  thumb_key    text not null,
  width        int,
  height       int,
  bytes        bigint,
  taken_at     timestamptz,
  uploaded_by  uuid references auth.users (id),
  created_at   timestamptz not null default now(),
  deleted_at   timestamptz
);

create index photos_album_position_idx on public.photos (album_id, position)
  where deleted_at is null;
create index photos_corbeille_idx on public.photos (deleted_at)
  where deleted_at is not null;

-- ── Sessions invités (code d'accès) ─────────────────────────────────
create table public.guest_sessions (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index guest_sessions_expiry_idx on public.guest_sessions (expires_at);

-- ── Tentatives de saisie du code (limitation anti force brute) ──────
create table public.access_attempts (
  id           bigint generated always as identity primary key,
  identifier   text not null,  -- adresse IP du visiteur
  success      boolean not null default false,
  attempted_at timestamptz not null default now()
);
create index access_attempts_idx
  on public.access_attempts (identifier, attempted_at);

-- ── Favoris ─────────────────────────────────────────────────────────
-- owner : 'user:<uuid>' pour un marié, 'guest:<uuid>' pour un invité.
create table public.favorites (
  id         uuid primary key default gen_random_uuid(),
  photo_id   uuid not null references public.photos (id) on delete cascade,
  owner      text not null,
  created_at timestamptz not null default now(),
  unique (photo_id, owner)
);

-- ── Paramètres ──────────────────────────────────────────────────────
create table public.settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.settings (key, value) values
  ('guest_code_hash',        'null'::jsonb),  -- défini via l'admin (étape 2)
  ('guest_can_download',     'true'::jsonb),
  ('slideshow_interval_ms',  '5000'::jsonb);

-- ── Sécurité : Row Level Security ───────────────────────────────────
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

alter table public.profiles        enable row level security;
alter table public.albums          enable row level security;
alter table public.photos          enable row level security;
alter table public.guest_sessions  enable row level security;
alter table public.access_attempts enable row level security;
alter table public.favorites       enable row level security;
alter table public.settings        enable row level security;

-- Admins : accès complet sur leurs données de gestion.
create policy "admin profils"   on public.profiles   for all using (public.is_admin());
create policy "admin albums"    on public.albums     for all using (public.is_admin());
create policy "admin photos"    on public.photos     for all using (public.is_admin());
create policy "admin favoris"   on public.favorites  for all using (public.is_admin());
create policy "admin réglages"  on public.settings   for all using (public.is_admin());

-- guest_sessions et access_attempts : AUCUNE politique.
-- Seul le service (clé service_role, côté serveur) y accède.
