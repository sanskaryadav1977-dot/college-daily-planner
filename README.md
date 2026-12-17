# college-daily-planner

A polished, responsive daily planning dashboard for college students.

## Features

- Morning-to-evening daily timeline
- College tasks and lecture schedule
- Weekly goal and habit progress
- Upcoming exam countdowns
- Personal development, health, and growth sections
- Task completion and category filtering
- Add daily tasks, exams, and update weekly goal progress
- Supabase account sign-in and per-user PostgreSQL persistence
- Row-level security keeps each account's data private
- Light and dark themes

## Set up the database

1. Create a project at [Supabase](https://supabase.com/).
2. In the Supabase SQL Editor, run the contents of `supabase-schema.sql`.
3. In `supabase-config.js`, set `SUPABASE_URL` and `SUPABASE_ANON_KEY` using the project's **Project URL** and **anon/public key** from Project Settings → API.
4. Do not put a `service_role` key in the browser app. The public key is safe to expose because row-level security is enabled and all planner tables are restricted to the signed-in user.
5. Start the app and create an account. The planner will create starter tasks, exams, and weekly goals in that account's database the first time it is used. Existing tasks saved by the earlier browser-only version are imported on first sign-in if that account has no saved tasks.

Email confirmation may need to be completed before the first sign-in, depending on the Supabase Auth settings.

## Run locally

The app uses browser ES modules, so serve it over HTTP rather than opening the file directly:

```bash
python3 -m http.server 4173
```

Then visit `http://localhost:4173`. Supabase project credentials must be configured for sign-in and database access.
