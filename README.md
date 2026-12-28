# Galerie privée — Wilfried & Dolores

Site privé pour conserver et revoir les photos du mariage traditionnel,
célébré le 15 août 2026 à Soungassi (Dimbokro, Côte d'Ivoire).

## Stack

- **Next.js** (App Router) · TypeScript · Tailwind CSS — déployé via **vinext** (réimplémentation de l'API Next sur Vite)
- **Supabase** : authentification (mariés) + base de données (métadonnées)
- **Cloudflare R2** : stockage privé des photos, accès par URLs signées
- **Cloudflare Workers** : hébergement (`galerie-mariage.mariage-wd-2026.workers.dev`) ; un mini-Worker `galerie-purge-cron` appelle `/api/cron/purge` chaque jour à 3 h UTC
- **Vitest** : tests unitaires (droits d'accès notamment)

## Fonctionnalités

- **Accès privé** : compte admin pour les mariés, code d'accès pour les
  invités (hashé scrypt, 5 essais puis blocage 15 min, session 72 h)
- **Albums** : créer, renommer, réordonner, supprimer (corbeille)
- **Envoi par lots** : glisser-déposer de centaines de photos,
  progression, reprise (doublons ignorés automatiquement)
- **Dérivés automatiques** : WebP web (~1920px) + miniature (~400px)
  générés dans le navigateur — **EXIF/GPS supprimés** des versions
  partagées, original intact
- **Galerie** : grille lazy, visionneuse plein écran, balayage tactile,
  diaporama, favoris
- **Téléchargements** : photo seule ou album en ZIP assemblé dans le
  navigateur (original pour les mariés, web pour les invités si activé)
- **Corbeille** : restauration 30 jours, purge automatique (cron Vercel)
- **Export complet** des originaux rangés par album

## Principes

- Les photos ne transitent **jamais** par Vercel : le navigateur
  téléverse/télécharge directement vers R2 via des URLs signées
  générées côté serveur après vérification des droits.
- Aucune photo accessible sans authentification : bucket privé,
  URLs courtes, matrice des droits dans `src/lib/authorization.ts`.
- Aucune clé secrète dans le dépôt ; aucune vraie photo dans le dépôt.

## Démarrage en local

```bash
npm install
cp .env.example .env.local   # puis remplir les valeurs
npm run dev
```

Variables requises : voir `.env.example` (aucune clé secrète dans le
dépôt — le fichier `.env.local` est ignoré par Git).

Base de données : exécuter `supabase/schema.sql` dans le SQL Editor
Supabase, puis créer l'utilisateur admin (Authentication > Users).

### CORS du bucket R2 (obligatoire pour les envois)

Le navigateur envoie les fichiers directement vers R2 : le bucket doit
autoriser le domaine du site. Dans Cloudflare → R2 → votre bucket →
Settings → CORS Policy :

```json
[
  {
    "AllowedOrigins": [
      "https://votre-domaine.vercel.app",
      "http://localhost:3000"
    ],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["content-type"],
    "ExposeHeaders": ["etag"],
    "MaxAgeSeconds": 3600
  }
]
```

## Déploiement

Le site est déployé sur **Cloudflare Workers** via vinext :

```bash
npm run dev:vinext      # dev vinext (port 3001)
npm run build:vinext    # build de production
npm run deploy:vinext   # build + déploiement (nécessite `npx cf auth login`)
```

Les secrets du Worker sont gérés dans Cloudflare (Workers → Settings →
Variables and Secrets). `vercel.json` reste présent pour un éventuel
déploiement Vercel alternatif.

Guide complet pour débutant (comptes, clés, CORS, premier envoi,
coûts) : **[GUIDE-DEPLOIEMENT.md](GUIDE-DEPLOIEMENT.md)**

## Tests

```bash
npm test        # Vitest — droits, codes, albums, envoi, galerie, corbeille
npm run build   # vérification production
npm run lint
```

## Structure

```
src/
  app/            pages (/, /connexion, /galerie, /admin/*) + routes API
  components/     UI client (galerie, visionneuse, envoi, corbeille…)
  lib/            logique : env, auth, session, invite, albums, upload,
                  r2, storage, zip, corbeille, authorization (droits)
supabase/         schema.sql + migrations/
tests/            tests Vitest des fonctions pures
```

## Avancement

- [x] Étape 1 — fondations : schéma + RLS, auth admin, design system
- [x] Étape 2 — code d'accès invité (hash scrypt, limite d'essais, cookie signé)
- [x] Étape 3 — albums (créer, renommer, réordonner, supprimer)
- [x] Étape 4 — envoi par lots (dérivés client, URLs signées, reprise)
- [x] Étape 5 — galerie (grille, plein écran, swipe, diaporama)
- [x] Étape 6 — favoris + téléchargements ZIP
- [x] Étape 7 — corbeille 30 jours + purge cron
- [x] Étape 8 — export complet + guide de déploiement
