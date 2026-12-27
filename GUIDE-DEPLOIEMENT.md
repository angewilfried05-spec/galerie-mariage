# Guide de déploiement — pas à pas pour débutant

Ce guide suppose que vous n'avez jamais utilisé Supabase, Cloudflare ni
Vercel. Comptez environ **45 minutes**. Tout est gratuit pour ce projet
(voir « Coûts » à la fin).

## 0. Prérequis

Créez gratuitement un compte sur :

- [github.com](https://github.com) — code hébergé (dépôt **privé**)
- [supabase.com](https://supabase.com) — base de données + connexion mariés
- [cloudflare.com](https://cloudflare.com) — stockage des photos (R2)
- [vercel.com](https://vercel.com) — hébergement du site (inscrivez-vous
  avec votre compte GitHub, c'est plus simple)

## 1. Mettre le code sur GitHub (dépôt privé)

```bash
cd C:\APP\galerie-mariage
git remote add origin https://github.com/VOTRE-USER/galerie-mariage.git
git push -u origin master
```

Créez d'abord le dépôt sur github.com → *New repository* → nom
`galerie-mariage` → **Private** → *Create*. Ne jamais commiter de
`.env.local` : c'est déjà exclu par `.gitignore`.

## 2. Supabase : base de données + compte marié

1. supabase.com → *New project* → nom `galerie-mariage`, mot de passe de
   base de données (notez-le), région proche de vous → *Create*
2. Menu **SQL Editor** → *New query* → copiez tout le contenu de
   `supabase/schema.sql` → *Run* → les tables et sécurités sont créées
3. Menu **Authentication → Users** → *Add user* → *Create new user* :
   votre e-mail + un mot de passe solide → cochez **Auto Confirm User**
   → *Create*. Le profil admin est créé automatiquement.
4. Menu **Project Settings → API** : notez
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - clé `anon public` (ou `publishable`) → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - clé `service_role` (**secrète**) → `SUPABASE_SERVICE_ROLE_KEY`

## 3. Cloudflare R2 : stockage des photos

1. cloudflare.com → menu **R2 Object Storage** → *Create bucket* → nom
   `mariage-photos` → *Create*
2. R2 → *Manage R2 API Tokens* → *Create API token* :
   - Permissions : **Object Read & Write**
   - Bucket : `mariage-photos` uniquement
   - *Create* → notez `Access Key ID` et `Secret Access Key`
   - L'**Account ID** est visible en haut de la page R2 (ou dans l'URL)
3. CORS (obligatoire sinon le navigateur refuse les envois) :
   bucket `mariage-photos` → *Settings* → *CORS Policy* → *Add CORS policy* :

```json
[
  {
    "AllowedOrigins": ["https://VOTRE-SITE.vercel.app", "http://localhost:3000"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["content-type"],
    "ExposeHeaders": ["etag"],
    "MaxAgeSeconds": 3600
  }
]
```

(Remettez le vrai domaine Vercel une fois connu à l'étape 4, puis
revenez ajuster cette règle.)

## 4. Vercel : mise en ligne

1. vercel.com → *Add New…* → *Project* → *Import* le dépôt
   `galerie-mariage`
2. Avant de déployer, ouvrez **Environment Variables** et ajoutez :

| Variable | Valeur |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | (étape 2.4) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | (étape 2.4) |
| `SUPABASE_SERVICE_ROLE_KEY` | (étape 2.4 — secret) |
| `R2_ACCOUNT_ID` | (étape 3.2) |
| `R2_ACCESS_KEY_ID` | (étape 3.2) |
| `R2_SECRET_ACCESS_KEY` | (étape 3.2 — secret) |
| `R2_BUCKET_NAME` | `mariage-photos` |
| `SESSION_SECRET` | 64 caractères aléatoires (`openssl rand -hex 32`) |
| `CRON_SECRET` | 64 caractères aléatoires différents |

3. *Deploy* → après ~2 minutes le site est en ligne sur
   `https://galerie-mariage-xxx.vercel.app`
4. Revenez à l'étape 3.3 pour mettre ce domaine dans le CORS du bucket.

La purge de la corbeille tourne automatiquement chaque jour à 3 h UTC
(`vercel.json`, route `/api/cron/purge` protégée par `CRON_SECRET`).

## 5. Première utilisation

1. `https://votre-site.vercel.app/connexion` → connectez-vous avec le
   compte créé à l'étape 2.3
2. **Réglages** : définissez le **code invité** (ex. `soungassi-2026`)
   et l'option téléchargement invités
3. **Albums** : touchez les suggestions (Préparatifs, Cérémonie, Dot,
   Famille, Réception, Sélection du photographe)
4. **Envoi de photos** : glissez le dossier complet
   (`wilfriedanddolores-photo-download-1of1`) — la vidéo `.mp4` sera
   refusée automatiquement ; les fichiers déjà envoyés sont ignorés
5. Partagez aux invités : l'adresse du site + le code invité

## 6. Coûts — ce qui est gratuit et les limites

| Service | Gratuit | Risque de dépassement |
|---|---|---|
| Vercel Hobby | Largement suffisant (les photos ne passent pas par Vercel) | Réservé à l'usage **non commercial** — OK ici |
| Cloudflare R2 | **10 Go** + 1 M d'opérations/mois, téléchargements gratuits | Vos ~643 photos ≈ **8,5 Go** → dans le gratuit, mais peu de marge. Au-delà : ~0,02 $/Go/mois (quelques centimes) |
| Supabase | 500 Mo de base (métadonnées seulement) | ⚠️ Projet **mis en pause après ~7 jours sans visite** — le cron quotidien le maintient éveillé ; en cas de pause, rouvrez le projet sur supabase.com |

## 7. Mettre à jour le site

Modifier le code puis :

```bash
git add -A && git commit -m "..." && git push
```

Vercel redéploie automatiquement. Les migrations SQL éventuelles sont
dans `supabase/migrations/` (à rejouer dans le SQL Editor).
