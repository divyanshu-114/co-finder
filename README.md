# CoFinder

A mobile app that helps students collaborate, find teammates for projects and hackathons, and exchange skills with each other.

**Tech stack:** React Native (Expo SDK 58) · TypeScript · Expo Router · Supabase (PostgreSQL + Auth)

## Features

- **Sign up / log in** with email and password
- **Profile** with skills you have and skills you want to learn, each with a level (Beginner / Intermediate / Advanced)
- **Create projects** (Hackathon / Academic / Personal) with required skills and a minimum level
- **Home feed** of recommended projects, sorted by your **match score**
- **Explore**: search projects by title or skill, and students by skill and minimum level
- **Apply to join** a project; owners **accept or reject**; the project closes automatically when the team is full
- **Skill Swap**: finds students where the exchange works both ways, and lets you send swap requests
- **Requests**: all applications and swap requests (sent and received) in one place

## Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. In Supabase, open **SQL Editor**, paste the contents of `supabase/schema.sql`, and click **Run**.
3. In **Authentication → Sign In / Providers**, turn off **Confirm email** (for testing).
4. Copy `.env.example` to `.env.local` and fill in your Project URL and publishable key
   (**Project Settings → API Keys**).
5. Install and run:
   ```bash
   npm install
   npx expo start
   ```
6. Scan the QR code with the **Expo Go** app.

## Folder structure

```
src/app/                 Screens (Expo Router — every file is a route)
  _layout.tsx            Root navigator: login/sign-up vs. the logged-in app
  login.tsx, signup.tsx
  (tabs)/                Home, Explore, Skill Swap, Requests, Profile
  project/new.tsx        Create a project
  project/[id].tsx       Project details, apply, accept/reject
  student/[id].tsx       Student profile + swap request
  edit-profile.tsx       Edit profile and skills
src/components/          Reusable UI: AppButton, Input, Card, SkillChip, ProjectCard, StudentCard, …
src/context/AuthContext.tsx  Who is logged in (shared with every screen)
src/constants/           Colors, skill levels, categories, skill suggestions
src/lib/supabase.ts      Database connection
src/lib/api.ts           All database reads and writes
src/utils/matching.ts    Match score and skill-swap logic (+ tests)
supabase/schema.sql      Database tables, triggers and security rules
```

## Scripts

```bash
npm start            # start Expo (press i for iOS simulator, or scan the QR with Expo Go)
npm test             # matching logic tests
npm run typecheck    # TypeScript
npm run lint         # ESLint
```

## Database

| Table | Stores |
|---|---|
| `profiles` | One row per student |
| `user_skills` | Skills a student has (`have`) or wants to learn (`want`), with level |
| `projects` | Projects looking for teammates |
| `project_skills` | Skills each project needs, with minimum level |
| `applications` | Requests to join a project (`pending` / `accepted` / `rejected`) |
| `swap_requests` | "I teach you X, you teach me Y" requests |

Team members = the project owner + applications with status `accepted`.

## How matching works

- **Levels become numbers:** Beginner = 0, Intermediate = 1, Advanced = 2.
- A student **meets** a required skill if they have a skill with the same name (case doesn't matter) at a level ≥ the minimum.
- **Match score** = (required skills met ÷ total required skills) × 100.
- **Skill swap match:** they have a skill you want (at your wanted level) **and** you have a skill they want (at their wanted level).

## Security

Row Level Security (RLS) is on for every table: any logged-in user can read data, but users can only change their own rows. Only a project's owner can accept or reject its applications; an application is visible to the applicant and the project owner (accepted ones are public, as the team list). Swap requests are visible only to the two students involved. Database triggers enforce the rest: no applying to your own or a closed project, no accepting past the team size, and the project closes itself when the team is full.
