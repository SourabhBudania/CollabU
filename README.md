# CollabU

CollabU is a peer collaboration platform for students to post project ideas, find missing skills, and build real things together.

## Current Build

- React + Vite frontend
- Pages: Landing, Discover, Find Skills, Dashboard
- Local sample data for projects, student profiles, messages, and notifications
- Ready to connect to Supabase for auth, database, storage, and realtime chat

## Run Locally

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

## Next Backend Step

Create a Supabase project and replace the local data in `src/data.js` with Supabase queries for projects, skills, users, applications, messages, and notifications.

## Backend Setup With Supabase

1. Create a project at `https://supabase.com`.
2. Open `SQL Editor` in Supabase and run `supabase/schema.sql`.
3. Open `Project Settings` > `API` and copy:
   - Project URL
   - anon public key
4. Create `.env.local` in this project using `.env.example`:

```bash
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

5. Restart the dev server:

```bash
npm run dev
```

The Supabase client is available at `src/lib/supabase.js`. The current UI still uses local sample data, but this project is now ready for replacing login/signup, projects, applications, messages, and notifications with real Supabase calls.

## Make It Live

Recommended hosting: Vercel.

1. Push the project to GitHub.
2. Go to `https://vercel.com/new`.
3. Import the GitHub repo.
4. Add these environment variables in Vercel project settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy.

Build command:

```bash
npm run build
```

Output directory:

```bash
dist
```
