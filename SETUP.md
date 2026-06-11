# Supabase Setup — Phase 1

Follow these steps once to configure the backend. Everything is done in the
[Supabase Dashboard](https://supabase.com/dashboard) — no CLI required.

## 1. Create a Supabase project

1. Go to the dashboard and click **New project**.
2. Pick an organization, set a name (e.g. `hl-finance`), and a database password
   (save it somewhere safe — you won't need it for the app).
3. Choose the region closest to you and create the project. Wait ~2 minutes for
   it to provision.

## 2. Run the database migration

1. In your project, open **SQL Editor** (left sidebar) → **New query**.
2. Open `supabase/migrations/0001_initial_schema.sql` from this repo, copy its
   **entire** contents, and paste into the editor.
3. Click **Run**. You should see `Success. No rows returned`.
4. Verify under **Table Editor** that these 7 tables exist:
   `customers`, `discount_steps`, `products`, `transactions`,
   `transaction_items`, `bonus_grants`, `settlements`.

> The migration enables Row Level Security on every table with a policy that
> only allows **authenticated** users. Without a logged-in session, no data is
> readable or writable — this is intentional.

## 3. Create the single user account

This app has exactly one user and **no self-registration** (AC-1.2).

1. Open **Authentication** → **Users** → **Add user** → **Create new user**.
2. Enter the email and password the owner will use to log in.
3. Tick **Auto Confirm User** so the account is active immediately.
4. Click **Create user**.

> Optional: under **Authentication → Providers → Email**, turn **Allow new users
> to sign up** OFF to guarantee no one else can register.

## 4. Get your API keys

1. Open **Project Settings** → **API**.
2. Copy the **Project URL** and the **anon public** key.
3. In the repo, create `.env.local` (copy from `.env.example`) and fill in:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
   ```

## 5. Run the app

```bash
npm install
npm run dev
```

Open http://localhost:3000. (The login page arrives in Phase 2.)

## 6. Vercel deployment (later)

When deploying to Vercel, add the same two environment variables
(`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) under
**Project → Settings → Environment Variables**.
