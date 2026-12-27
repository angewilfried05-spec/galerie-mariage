-- Migration 001 : suppression douce des albums (corbeille)
-- À exécuter dans le SQL Editor si le schéma initial est déjà appliqué.

alter table public.albums add column if not exists deleted_at timestamptz;
