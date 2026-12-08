# RupeeTrack V1 — Personal Expense Tracker PWA

A zero-cost, cloud-synced Progressive Web App (PWA) for personal expense tracking, monthly budgets, custom categories, recurring bills, and interactive spending analytics.

## Tech Stack (Free-Tier Friendly)
- **Framework:** Next.js 16 (App Router, Server Actions, `proxy.ts`, Native Web Manifest) + TypeScript
- **Styling & Icons:** Tailwind CSS v4 + `lucide-react` + Zero-dependency interactive SVG analytics charts
- **Database & Auth:** Supabase (PostgreSQL + Row-Level Security + Email Auth)
- **Hosting & Cron:** Vercel Hobby Plan (Free HTTPS + Daily Cron for recurring subscriptions)

---

## Step-by-Step Setup (5 Minutes)

### 1. Create Your Free Supabase Database
1. Go to [supabase.com](https://supabase.com) and create a new free project.
2. In your Supabase dashboard, open **SQL Editor → New Query**.
3. Copy the entire contents of [`supabase/schema.sql`](./supabase/schema.sql), paste it into the editor, and click **Run**.
   - This creates `categories`, `transactions`, `budgets`, and `recurring_rules`, enables strict **Row-Level Security (RLS)** (`auth.uid() = user_id`), and sets up a trigger that automatically seeds default Indian-friendly categories on your first signup.
4. *(Optional convenience)* In **Authentication → Providers → Email**, toggle off **"Confirm email"** if you want instant signup without clicking a verification link.

### 2. Configure Local Environment Variables
Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in your project credentials from **Supabase → Project Settings → API**:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

*(Optional)* If you want Vercel's daily background cron job (`/api/cron/recurring`) to insert recurring bills even on weeks you don't open the app (which also prevents the free Supabase DB from pausing after 7 days of inactivity), add:

```env
SUPABASE_SERVICE_ROLE_KEY=your-service-role-secret-key
CRON_SECRET=any-long-random-string
```

### 3. Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and click **Create Personal Account**.

### 4. Lock Signups to Yourself Only
Once your personal account is created:
1. Go to **Supabase Dashboard → Authentication → Sign In / Providers** (or **User Signups**).
2. Toggle **OFF** *"Allow new users to sign up"*.
Now your personal expense tracker is strictly private to your account.

---

## Push to GitHub & Deploy Free on Vercel

```bash
git init
git add .
git commit -m "feat: initial RupeeTrack V1 personal expense tracker PWA"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

1. Import your GitHub repository on [vercel.com](https://vercel.com) (Hobby tier — free).
2. Add the same environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and optionally `SUPABASE_SERVICE_ROLE_KEY` + `CRON_SECRET`) in Vercel Project Settings.
3. Click **Deploy**.
4. Open your live Vercel HTTPS URL on your phone:
   - **Android (Chrome):** Tap the browser menu (`⋮`) → **Add to Home screen / Install app**.
   - **iOS (Safari):** Tap **Share** → **Add to Home Screen**.
