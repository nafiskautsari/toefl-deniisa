# Agent guide: setting up the TOEFL Tryout app for Denissa

This repository is a **local-only** TOEFL ITP practice app that Nafis made for Denissa. If you are an AI agent helping her, your job is usually to **get it running on her computer and open it in her browser**. She may not be technical, so do the work yourself, explain what you're doing in plain words, and ask before anything destructive.

There's no hosting, no accounts, no API keys and no `.env` file. Everything runs on `localhost`, and data is stored in a local SQLite file.

## 1. Check prerequisites

| Need | Check | If missing |
|---|---|---|
| Node.js **≥ 20.9** | `node -v` | Install the LTS version from https://nodejs.org (Windows: `winget install OpenJS.NodeJS.LTS`; macOS: `brew install node`). Open a new terminal afterward. |
| npm | `npm -v` | Comes with Node.js |
| git | `git --version` | Only needed for cloning (Windows: `winget install Git.Git`; macOS: `xcode-select --install`) |
| Browser | — | **Google Chrome or Microsoft Edge** are strongly recommended. The Listening section uses the browser's built-in speech voices, which are poor or missing in other browsers. |

## 2. Get the code

If the repo isn't on the computer yet:

```bash
git clone https://github.com/nafiskautsari/toefl-deniisa.git
cd toefl-deniisa
```

If the clone fails with a permission or "not found" error, the repo is private and Denissa's GitHub account needs collaborator access from Nafis. Tell her that; don't try to work around it.

## 3. Install and start

```bash
npm install
npm run dev
```

- `npm install` may print `npm warn install-scripts ... esbuild`. **That's expected and harmless**: the app doesn't need those scripts. Don't run `npm install-scripts approve` or `--force` because of it.
- `npm run dev` is a long-running server. Run it in the background or a separate terminal, and wait until it prints `Ready`. Then open **http://localhost:3000** in Chrome or Edge.
- The first request creates the database at `data/toefl.db` automatically. There's no migration or seed step.
- If port 3000 is busy, run `npm run dev -- -p 3001` and open that port instead.

**Check that it works:** the page at `/` shows **"Hi Denissa ❤"** with a note signed **"— Nafis"**. If it does, setup is done. Tell her to click **Let's start**.

Optional checks: `npm test` (all tests should pass) and `npm run content:check` (should print `✓ OK`).

## 4. Starting it again later

Every time she wants to practice: open a terminal in the project folder, run `npm run dev`, and open http://localhost:3000. Stop the server with `Ctrl + C`. Her progress and history are kept between runs. An unfinished test resumes from **Home → Continue your test**.

## 5. Getting updates from Nafis

```bash
git pull
npm install
```

Then start it as usual. This never touches her history: `data/` is git-ignored.

## Rules for agents

- **Never delete `data/` or run `npm run db:reset` unless Denissa explicitly asks.** Doing so permanently erases all her attempts and score history. (If she does ask, stop the dev server first, or Windows keeps the file locked.)
- **Never commit or push `data/`.** It's her personal history and is git-ignored on purpose.
- Don't change the test questions, scoring, or `src/config/personal.ts` (the welcome note from Nafis) unless she or Nafis asks.
- The app is meant for a laptop or desktop browser. Don't expose the dev server to the network or deploy it anywhere.
- Scores are estimates from a published conversion table and aren't official ETS scores. Say so if she asks about their accuracy.

## Troubleshooting

| Symptom | Fix |
|---|---|
| No sound in Listening | Use Chrome or Edge, check system volume, use **Play sample** on the start screen. If a recording stops mid-test: **Leave test → Cancel** replays the current item. |
| Only one robotic voice | The OS has few English voices installed. On Windows: Settings → Time & language → Speech → add English voices. Edge's online "Natural" voices sound best. |
| "You already have a test in progress" | Go to Home → **Continue** or **Discard**. Only one test can be in progress at a time. |
| `node: command not found` after installing | Open a new terminal (PATH is refreshed only for new shells). |
| `npm install` fails on `@libsql` | Check `node -v` ≥ 20.9 and that the machine is 64-bit. Delete `node_modules` and run `npm install` again. |
| Page shows a build error after `git pull` | Run `npm install` again, then restart `npm run dev`. |

## Project map (for code changes)

- `src/config/personal.ts`: names, welcome message, encouraging lines on results
- `content/tests/test-1/*.json`: the 140 questions (validate with `npm run content:check`)
- `content/scoring/itp-conversion.json`: raw → converted score table
- `src/lib/attempts.ts`: attempt lifecycle and scoring (server); `src/actions/attempt.ts`: server actions
- `src/components/runner/`: the test screens (timer, listening playback, Leave dialog)
- `docs/PRD.md`: product requirements

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
