# TOEFL Tryout · for Denissa ❤

A TOEFL ITP–style practice test that runs on your own computer. It has a full timed test, single-section practice, an estimated score (310–677), a review of every answer with explanations, and a score history.

> Scores are **estimates** based on a commonly published conversion table. This project isn't affiliated with ETS, and all the questions are original.

## What you need

- **Node.js 20.9 or newer** (the LTS version from [nodejs.org](https://nodejs.org) is fine)
- **Google Chrome or Microsoft Edge.** The listening audio uses the browser's built-in voices, and these two have the best ones.

## Run it

```bash
git clone <this repo>
cd toefl-denissa
npm install
npm run dev
```

Then open **http://localhost:3000**.

The first time the app runs, it creates a small database in `data/`. There's nothing else to set up. Each computer keeps its own history.

**Using an AI assistant (Claude Code, Codex, Cursor…)?** Open this folder in it and say *"set up and run this app for me"*. It will follow the step-by-step guide in [AGENTS.md](AGENTS.md).

## What's inside

| | |
|---|---|
| **Full Test** | Listening (50) → Structure & Written Expression (40) → Reading (50), with the real section timers, audio that plays once, and no going back to a finished section |
| **Section Practice** | Any one section, with its real timer |
| **Leave test** | Available on every screen. *Save & leave* pauses the timer so you can continue later, and *Discard* deletes the attempt |
| **Results** | An estimated total, scores per section and per part, and a rough CEFR level |
| **Review** | Your answer, the correct answer, an explanation, listening transcripts with replay, and corrected sentences |
| **History** | Every finished attempt, plus a chart of full-test scores |

Keyboard shortcuts in Structure and Reading: **A–D** to answer, **← / →** to move between questions.

## Make it yours

- **Names, welcome message and cheer lines:** edit [`src/config/personal.ts`](src/config/personal.ts).
- **Questions:** stored as JSON in [`content/tests/test-1/`](content/tests/test-1). After editing, run `npm run content:check` to validate them. A Written Expression sentence marks its four underlined parts with `[brackets]`.
- **Score table:** [`content/scoring/itp-conversion.json`](content/scoring/itp-conversion.json).

## Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the app at http://localhost:3000 |
| `npm run db:reset` | Delete all attempts and history (stop the app first) |
| `npm run content:check` | Validate the question files (counts, IDs, answer keys) |
| `npm test` | Run the automated tests |
| `npm run build && npm start` | Run an optimized production build |

## Troubleshooting

- **No sound in Listening:** use Chrome or Edge, check your volume, and run the audio check on the start screen. If a recording stops, press *Leave test → Cancel* to replay the current item.
- **Unfinished tests:** they're all listed on Home, each with Continue and Discard. You can start a new test anytime without losing them.
