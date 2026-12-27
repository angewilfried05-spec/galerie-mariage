# Galerie privée — Wilfried & Dolores

Site privé pour conserver et revoir les photos du mariage traditionnel,
célébré le 15 août 2026 à Soungassi (Dimbokro, Côte d'Ivoire).

## Stack

- **Next.js** (App Router) · TypeScript · Tailwind CSS
- **Supabase** : authentification (mariés) + base de données (métadonnées)
- **Cloudflare R2** : stockage privé des photos, accès par URLs signées
- **Vercel** : hébergement
- **Vitest** : tests unitaires (droits d'accès notamment)

## Principes

- Les photos ne transitent **jamais** par Vercel : le navigateur
  téléverse/télécharge directement vers R2 via des URLs signées
  générées côté serveur après vérification des droits.
- Les miniatures et versions web (WebP, sans données GPS/EXIF) sont
  générées **dans le navigateur** avant l'envoi — l'original reste intact.
- Invités : code d'accès partagé (hashé, jamais stocké en clair),
  session par cookie signé, limitation des tentatives.
- Mariés : compte administrateur Supabase (e-mail + mot de passe).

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

## Tests

```bash
npm test        # Vitest — matrice des droits, helpers de stockage
npm run build   # vérification production
```

## Avancement

- [x] Étape 1 — fondations : schéma + RLS, auth admin, design system
- [x] Étape 2 — code d'accès invité (hash scrypt, limite d'essais, cookie signé)
- [x] Étape 3 — albums (créer, renommer, réordonner, supprimer)
- [x] Étape 4 — envoi par lots (dérivés client, URLs signées, reprise)
- [x] Étape 5 — galerie (grille, plein écran, swipe, diaporama)
- [x] Étape 6 — favoris + téléchargements ZIP
- [x] Étape 7 — corbeille 30 jours + purge cron
- [ ] Étape 8 — export complet + guide de déploiement
