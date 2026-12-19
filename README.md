# Marginalia

A multilingual commonplace book. Save quotes, ideas and words in any language, get one old entry back every day, and write back to your past self in the margin.

**Stack:** MongoDB (Mongoose) · Express · React (Vite) · Node. UI and API live in one repo and deploy to Vercel as one project.

## What makes it different

- **Daily return.** Each day one older entry resurfaces (the ones that have rested longest come first). Tap *Show another* if you want a different one.
- **Margin notes.** Reply to an entry later, right beside it. Your notes build up into a conversation with yourself.
- **Highlighter syntax.** Wrap words in `==double equals==` to mark them.
- **Entries keep their own language.** The UI can be in Hindi while an entry is in French; each entry gets the right font. Hindi is auto-detected from the script, and the language can be changed.
- **12-week activity strip and day streak**, tags, search, favourites, and Markdown export.
- **Shortcuts:** `n` new entry, `/` search.

## Features checklist

| Requirement | How |
| --- | --- |
| Register / login | JWT in an `httpOnly` cookie, bcrypt hashing, zod validation, rate-limited auth routes |
| Light / dark mode | CSS variables, no flash on load, follows the OS until you choose, synced to your account |
| Multilingual | English, हिन्दी, Français. Saved to your account |
| Smooth UI | Framer Motion for dialogs, list changes and the theme icon; `prefers-reduced-motion` respected; keyboard and screen-reader friendly |
| Vercel-ready | `api/index.js` serverless function + static client, cached Mongo connection |

## Project structure

```
api/index.js          Vercel serverless entry (wraps the Express app)
server/
  app.js              Express app (shared by local + Vercel)
  index.js            Local dev server (also serves client/dist if built)
  config/db.js        Cached MongoDB connection (serverless-safe)
  models/             User, Entry
  controllers/        auth, entries (CRUD, margins, return, stats)
  routes/ middleware/ utils/
client/               React app (Vite)
  src/i18n/locales/   en, hi, fr
  src/context/        Auth, Theme, Toast
  src/components/ pages/ styles/
vercel.json
```

## Run locally

1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas) and copy the connection string. Under **Network Access** allow your IP (for Vercel, allow `0.0.0.0/0`).
2. Set up env and install:

   ```bash
   cp .env.example .env        # fill in MONGODB_URI and JWT_SECRET
   npm run install:all
   npm run dev                 # API on :5000, client on :5173
   ```

3. Open http://localhost:5173. Vite proxies `/api` to Express, so cookies stay same-origin.

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Deploy to Vercel

1. Push this folder to a GitHub repo.
2. On [vercel.com/new](https://vercel.com/new), import the repo. Leave the root directory as `/`. The settings in `vercel.json` are picked up automatically (install, build, output `client/dist`).
3. Add **Environment Variables** (Production, Preview and Development):
   - `MONGODB_URI`
   - `JWT_SECRET`
4. Deploy. Your site and API are served from the same domain, so no CORS setup is needed.

Or with the CLI: `npm i -g vercel && vercel` (then `vercel --prod`).

Notes:
- Atlas must accept connections from Vercel's IPs (`0.0.0.0/0` on the free tier).
- Rate limiting uses in-memory counters per serverless instance. For strict limits, back it with a shared store such as Upstash Redis.
- If you host the client on a different origin from the API, set `CLIENT_URL` and change the cookie to `sameSite: 'none'` in `server/utils/token.js`.

## API

All routes are under `/api`. Errors return `{ code }` (for example `INVALID_CREDENTIALS`), and the client translates the code.

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/auth/register` · `/auth/login` · `/auth/logout` | Account session |
| GET | `/auth/me` | Current user, or `{ user: null }` |
| PATCH | `/auth/preferences` | Save language and theme |
| GET / POST | `/entries` | List (`q, kind, tag, favorite, page`) / create |
| PATCH / DELETE | `/entries/:id` | Update / delete |
| POST / DELETE | `/entries/:id/margins[/:marginId]` | Margin notes |
| GET | `/entries/return?day=YYYY-MM-DD` | Today's return |
| POST | `/entries/return/another` | Pick a different one |
| GET | `/entries/stats?tz=…` | Totals, streak, 12-week activity, top tags |
| GET | `/entries/export` | All entries (used for Markdown export) |

## Adding a language

1. Copy `client/src/i18n/locales/en.json` to `xx.json` and translate it.
2. Register it in `client/src/i18n/index.js` (resources and `LANGUAGES`).
3. Add the code to `LOCALES` in `server/models/User.js` and `ENTRY_LANGS` in `server/models/Entry.js`.
