# THE CHAMPIONSHIP – Inter-Branch Sports Portal

[Open the SMVITM portal](https://inter-branch-championship-portal.netlify.app/)

AIML, AIDS, CSE, ECE, Mech and MBA compete on one overall leaderboard. Men’s, women’s and mixed events all count toward the same branch totals. Students can filter results by sport and gender without changing the championship standings.

## Run locally

Use Node.js 22.12 or later, npm and a Supabase project. From the repository root in PowerShell, run

```powershell
npm ci
Copy-Item .env.example .env
```

Skip the copy if you already have a `.env` file. Set these values in that file using your Supabase project URL and publishable key.

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_REPLACE_ME
```

Vite includes these values in the browser bundle. Never put a secret key, service role key, database password or user password in the frontend configuration. Keep `.env` out of Git.

### Prepare Supabase

1. For a new project, run [supabase-schema.sql](supabase-schema.sql) in the Supabase SQL Editor. It creates the tables, access policies, result function, six branches and an active season.
2. For an existing portal that only needs date ranges and optional rosters, run [optional-players.sql](optional-players.sql) instead. The full schema already includes these changes.
3. Create users in Supabase **Authentication → Users**. Confirm the email address before granting administrator access.
4. To promote an existing verified account, replace the example address below and run the query in the SQL Editor. Check that it returns exactly the intended account.

```sql
UPDATE auth.users
SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb)
  || '{"role":"admin"}'::jsonb
WHERE email = 'admin@example.org'
  AND email_confirmed_at IS NOT NULL
RETURNING email, raw_app_meta_data->>'role' AS role;
```

Sign out and back in after changing roles. The portal checks `app_metadata.role`. Only `admin` gets management controls. Other signed-in users get the read-only student dashboard.

**Data visibility:** Choose **Continue as Guest** for a read-only dashboard without credentials or **Continue as Admin** to sign in. The supplied database policies allow anonymous reads of championship data, including player records. Review those policies before storing private student information. Database writes require the admin role.

### Start the portal

```sh
npm run dev
```

Open the local URL printed by Vite. Restart the dev server after changing environment variables.

## Manage the championship

1. Open **Events → Add event**. Choose the sport, date range, type and gender. Select **Athletics** to enter a discipline or **Other** to type a custom sport.
2. Choose **Enter results**. Start with first place and assign each branch at most once. Leave unused lower positions blank.
3. Player information is optional. For individual medal records, enter one player per line in the format `Name | Branch | Men` or `Name | Branch | Women`. A team earns branch points once per placement regardless of roster size.
4. Use **Edit results** to correct placements. Deleting an event also removes its results.

### Point distribution

Open **Points → Point Distribution** as an administrator. Set first through fourth place values independently for Athletics and all other sports, then select **Save point distribution**.

| Category | First | Second | Third | Fourth |
| --- | ---: | ---: | ---: | ---: |
| Other sports, default | 30 | 20 | 15 | 10 |
| Athletics, before separate values are saved | 30 | 20 | 15 | 10 |

Athletics inherits the regular scale until an independent scale is saved. The active season stores both scales in `seasons.settings` under `points` and `athleticsPoints`. The dashboard recalculates all placements for the season, including earlier results, and adds any recorded adjustments. Fourth place earns points without a medal.

To verify a save, run this read-only query in Supabase.

```sql
SELECT name, settings->'points' AS regular_points,
       settings->'athleticsPoints' AS athletics_points
FROM public.seasons
WHERE active = true;
```

**Archiving:** The current archive button saves a snapshot in the browser’s local storage. It does not create a new database season or a cross-device backup.

## Test and build

```sh
node --test portal.test.js
npm run build
npm run preview
```

The automated tests simulate authentication and database calls. To verify persistence, use a separate test project, save a result as an admin and check the standings from a second student session.

## Deploy to Netlify

Connect this repository, select the `main` branch, use `npm run build` as the build command and publish `dist`. Set both environment variables above in Netlify before building. Redeploy after changing either value. Netlify deploys the frontend only. Apply database changes separately in Supabase.
