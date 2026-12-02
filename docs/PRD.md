# PRD — TOEFL ITP Tryout Simulator ("For Denissa")

| | |
|---|---|
| **Owner** | Nafis |
| **Primary user** | Denissa |
| **Status** | Draft v1 |
| **Date** | 2026-12-02 |

---

## 1. Summary

A personal web app that simulates a full **TOEFL ITP (Level 1) / "TOEFL Prediction"** test so Denissa can take realistic tryouts at home, see an estimated score (310–677), and review every answer with explanations.

It runs **locally only** (`npm run dev`). The code is on GitHub so anyone (Denissa) can clone it and run their own copy. It's a gift too: the app greets Denissa with a note from Nafis and has a soft pink, heart-accented look while keeping a clean, focused exam interface.

## 2. Goals

1. **Realistic practice.** The structure, question types, timing and rules match TOEFL ITP closely enough that a tryout score is a useful estimate.
2. **Learn from mistakes.** After each attempt, every question can be reviewed with the correct answer, an explanation and (for Listening) the script.
3. **Track progress.** Score history shows improvement over time.
4. **Feels personal.** A welcome page and small touches make it clear the app was made for Denissa by Nafis.
5. **Zero-friction setup.** Clone, `npm install`, `npm run dev`, and it works, with no accounts, keys or cloud services.

## 3. Non-goals (v1)

- Question authoring or admin panel (planned for a future version)
- TOEFL iBT, Speaking or Writing tasks
- User accounts, login, multiple profiles (single user per install)
- Hosting or deployment, payments
- Mobile or tablet layouts (laptop and desktop only)
- Using real ETS questions or ETS branding; all content is original

## 4. Test format

One full test = **140 questions, ~115 minutes**, in three sections taken in fixed order.

| # | Section | Parts | Questions | Time |
|---|---|---|---|---|
| 1 | **Listening Comprehension** | Part A: short dialogs (30 × 1 Q)<br>Part B: long conversations (2 × 4 Q)<br>Part C: talks/lectures (3 × 4 Q) | 50 | ~35 min (audio-paced) |
| 2 | **Structure & Written Expression** | Structure: sentence completion (15)<br>Written Expression: error identification, 4 underlined parts A–D (25) | 40 | 25 min |
| 3 | **Reading Comprehension** | 5 passages × 10 Q | 50 | 55 min |

All questions are 4-option multiple choice (A–D).

## 5. Modes

### 5.1 Full Test (strict exam mode)
- Sections run in order: Listening → Structure → Reading.
- **Listening is audio-paced.** Each item's audio plays **once** with no replay or pause control. After the spoken question there is a **12-second answer window**, then the test moves to the next item automatically. A **Next** button lets the user move on early (selecting an answer alone does not advance, so a misclick can still be corrected). As on the real paper test, only the answer options appear on screen; the question itself is spoken.
- **Structure and Reading:** section countdown timer, free navigation **within** the section (question navigator grid, "flag for review"), changeable answers.
- A section ends when its timer reaches 0 or the user confirms "Finish section". **No returning** to a finished section.
- A short **break screen** between sections, which the user ends with a click.
- **No feedback during the test.** Results only at the end.

### 5.2 Section Practice (timed)
- Pick one section (Listening, Structure or Reading) from the test.
- Structure and Reading: same rules and real timer as in Full Test mode.
- **Listening practice works differently from the strict full test.** It uses the same CBT layout as Structure and Reading: Previous / Next are always available, the number panel is clickable, and questions can be flagged. Each question has its **own audio player** (play button, elapsed time, progress bar, length). Nothing plays automatically. Pressing play plays the item (Part A: dialog + question; Parts B/C: the conversation or talk + that question), and pressing it again replays it. There's no time limit; the time spent is shown and recorded. Because browser speech doesn't report its length, the player shows an estimate. The full test stays audio-paced and play-once.
- Ends with that section's converted score and a full review.

### 5.3 Resume
- Answers, current position and remaining time are saved to the DB on every change (and every ~5 s for the timer).
- If the tab is closed or refreshed, the dashboard shows **"Continue your test"** and the attempt resumes at the same point. **The timer is paused while the app is closed.**
- Listening resumes at the start of the current item (its audio replays once from the beginning).
- **Several attempts can be in progress at once.** Starting a new full test or practice never affects unfinished ones. Home lists every unfinished attempt (most recent first), each with **Continue** and **Discard** (with confirmation).

### 5.4 Leave test (all modes)
- Every test screen in **every mode** (Full Test, including strict mode, and Section Practice) has a **"Leave test"** button in the top bar. This includes Listening, instructions, break and section-intro screens.
- Clicking it **pauses the timer** (and stops any Listening audio), then opens a dialog:
  - **Save & leave:** saves progress and goes to Home. The attempt stays `in_progress` and can be resumed under §5.3 (Listening resumes at the start of the current item).
  - **Discard attempt:** a second confirmation ("This attempt will be deleted and won't count in your history"), then the attempt is marked `abandoned` and the user goes to Home.
  - **Cancel:** closes the dialog and resumes the test and timer exactly where it was.
- Abandoned attempts are not shown in History or used in scoring.

## 6. Scoring

- Raw score per section = number correct (no penalty for wrong answers).
- Raw → converted score through a **conversion table** stored in `content/scoring/itp-conversion.json`, based on the commonly published ITP Level 1 estimate table:
  - Listening 31–68, Structure 31–68, Reading 31–67.
- **Total = round((L + S + R) × 10 / 3)**, range 310–677.
- The UI labels it **"Estimated score"**, because it's an approximation and not an official ETS score.
- Section practice shows only that section's converted score.
- Optional CEFR hint on the results page (e.g. 627+ ≈ C1, 543+ ≈ B2, 460+ ≈ B1), labelled approximate.

## 7. Results & review

**Results page**
- Encouraging line for Denissa based on the score band (see §9.4).
- Estimated total score (large), plus converted and raw score for each section (e.g. "Listening 52 · 38/50").
- Breakdown by part (Part A/B/C, Structure vs Written Expression, each reading passage) to show weak areas.
- Time used per section.
- Buttons: **Review answers**, **Back to home**.

**Review page**
- Every question in order, filterable by **All / Wrong / Flagged / Unanswered**.
- Shows the user's answer, the correct answer and an **English explanation**.
- Listening: shows the **transcript**, with a button to replay the audio (allowed in review only).
- Written Expression: highlights the incorrect underlined part and shows the corrected sentence.
- Reading: shows the passage next to the question.

**History page**
- List of all completed attempts (date, mode, total and section scores).
- Simple line chart of total score over time (full tests only).

## 8. Audio (Listening)

- Uses the **browser's Web Speech API** (`speechSynthesis`), so no audio files, keys or internet are needed.
- Each script line has a speaker (`man`, `woman`, `narrator`). Speakers are mapped to different English (en-US) voices. If the machine has only one voice, speakers are told apart by pitch and rate.
- **Audio check screen** before Listening: plays a sample sentence with a "I can hear it" button and a volume reminder.
- Recommended browsers: **Chrome or Edge**, which have the best voice selection. The README says this.
- Audio playback is the source of truth for pacing: the 12-second answer window starts when the TTS `onend` event fires.

## 9. Personal touches & visual design

### 9.1 Design principles
- **Simple and clean first.** White or very light background, plenty of spacing, one readable sans-serif font.
- **Pink as the accent color** (e.g. rose/pink ~`#E8457C`, with a light tint ~`#FDE7EF` for backgrounds and highlights). Neutral grays for text.
- **Hearts as small accents.** Use an icon library heart (e.g. lucide `Heart`), never a busy pattern.
- Original design, no ETS logos, fonts or trade dress.

### 9.2 Where the theme appears
| Screen | Treatment |
|---|---|
| Welcome, Home, Results, History | Pink accents, small hearts in headings and decorations |
| Test screens | Classic exam layout. Pink only on the timer, primary buttons and selected answer, plus **one tiny heart** in the header. Nothing that moves or distracts. |
| Review | Clean. Correct = green and wrong = red as usual, pink for UI chrome. |

### 9.3 Welcome page
- Shown **every time the app opens** (route `/`). One click goes to Home.
- Content:
  - Heading: **"Hi Denissa ❤"**
  - A short note from Nafis, e.g. a draft:
    > *"I made this little place for you to practice. Take your time, do your best, and remember: whatever the score says, I'm already proud of you. You've got this!"*
    > — **Nafis**
  - Button: **"Let's start ❤"**
- All names and text come from one editable file: `src/config/personal.ts`.

### 9.4 Encouraging lines on results
Chosen by total (or section) score band and defined in `personal.ts`, for example:

| Band | Example line |
|---|---|
| < 450 | "Every test makes you stronger. Keep going, Denissa ❤" |
| 450–499 | "Look at you improving! Proud of you ❤" |
| 500–549 | "Amazing work, Denissa! You're getting so close ❤" |
| 550+ | "WOW. Proud of you, superstar ❤" |

## 10. Screens & routes

| Route | Screen |
|---|---|
| `/` | Welcome page |
| `/home` | Dashboard: "Start Full Test", "Section Practice", "Continue your test" (if any), last score, link to History |
| `/practice` | Choose a section to practice |
| `/attempt/new?mode=full\|section&section=…` | Instructions screen (rules, timing) + audio check, then creates the attempt |
| `/attempt/[id]` | Test runner (section intro → questions → section end → break → …) |
| `/attempt/[id]/results` | Results |
| `/attempt/[id]/review` | Review |
| `/history` | Score history |

**Test runner layout (CBT style):** top bar (section name · question X of Y · timer · tiny heart · **Leave test**). Below it, the question area on the left (with Flag for review, Previous / Next) and a **question-number panel on the right**. The panel groups the numbers by part or passage, shows current / answered / not answered / flagged with a legend and answered count, and has the **Finish section** button. In Reading, the full passage sits above the question in a compact font with no inner scrolling (the page scrolls down to the question) and the panel stays on the right. Previous / Next are centered together under the question. In Listening the panel only shows progress: the numbers can't be clicked, because the section advances with the audio.

## 11. Technical design

| Concern | Choice |
|---|---|
| Framework | **Next.js (App Router) + TypeScript** |
| Styling | Tailwind CSS |
| Icons | lucide-react |
| DB | **SQLite** via `@libsql/client` (prebuilt binaries, so no compiler is needed on Windows) + **Drizzle ORM** |
| Charts | Recharts (history chart) |
| Audio | Web Speech API |

**Content in the repo** (source of truth, versioned in Git):
```
content/
  tests/test-1.json          # the full original test (140 Q)
  scoring/itp-conversion.json
```

**Test content is read directly from the JSON files** (validated with zod at load time), not copied into the database. This means there's no seeding step, and editing the content never touches attempt history.

**Database** (`data/toefl.db`, git-ignored, created automatically):
- `attempts` (mode, status: in_progress/completed/abandoned, current section/item, timestamps)
- `attempt_sections` (remaining_seconds, started/finished, raw & converted score)
- `answers` (attempt, question, choice, flagged, answered_at)

**Setup scripts**
- `npm install` → `npm run dev`. The DB is created automatically on first use.
- `npm run db:reset` deletes all attempts and history.
- `npm run content:check` validates the question files (ITP counts, unique IDs, answer keys).

**Server logic:** Next.js server actions or route handlers for creating attempts, saving answers, ticking the timer and finishing sections. Scoring is computed server-side when a section finishes.

**README:** setup steps for Windows and macOS (Node LTS version), recommended browser, how to edit `personal.ts`.

## 12. Content requirements (starter test)

- **1 complete original test, 140 questions**, written in TOEFL ITP style and difficulty.
- Each question has a correct answer and a **1–3 sentence English explanation**.
- Listening: full scripts with speaker tags. Part A dialogs are 2 lines plus a narrator question. Part B and C scripts are ~150–300 words.
- Written Expression: the sentence with 4 marked segments (A–D) and the corrected version.
- Reading: 5 passages (~250–350 words) on academic topics (science, history, social science, arts), covering the usual ITP question types (main idea, detail, vocabulary in context, reference, inference, NOT/EXCEPT).
- Grammar coverage for Structure/WE: subject-verb agreement, verb forms, parallelism, word form, articles, prepositions, reduced clauses, inversion, comparisons, pronouns, etc.

## 13. Acceptance criteria

1. A fresh clone runs with `npm install && npm run dev` on Windows with no manual DB steps.
2. Opening the app shows the welcome page greeting Denissa with Nafis's note, and the text is editable in one file.
3. A full test can be completed end-to-end: 140 questions in 3 sections, correct timers, Listening audio plays once per item and auto-advances.
4. Finished sections cannot be reopened, and no answer feedback is shown before the end.
5. Refreshing or closing mid-test and reopening resumes the same attempt with the same answers and remaining time.
6. Results show an estimated total (310–677), section scores and part breakdown, plus an encouraging line.
7. Review shows every question with the user's answer, correct answer, explanation and Listening transcript.
8. History lists past attempts and charts the total score.
9. Section practice works for each of the three sections.
10. Every test screen in every mode has a "Leave test" button. "Save & leave" resumes correctly later, "Discard" removes the attempt from history, and "Cancel" continues with the timer intact.
11. Test screens stay clean (pink accent + one tiny heart only), and other screens show pink/heart accents.
12. No ETS branding or real ETS questions anywhere.

## 14. Milestones

1. **Scaffold:** Next.js + Tailwind + Drizzle/SQLite, seed pipeline, theme tokens, `personal.ts`.
2. **Welcome + Home + layout shell.**
3. **Test runner:** Structure and Reading (timer, navigator, flags, persistence, resume).
4. **Listening runner:** TTS engine, voice mapping, audio check, audio-paced flow.
5. **Scoring, Results, Review, History.**
6. **Content:** write and validate the 140-question test (schema validation script).
7. **Polish & README,** then push to GitHub.

## 15. Future ideas (not v1)

- Question authoring / admin page and JSON import
- More full tests
- Untimed practice with instant feedback
- Pre-generated natural-sounding audio (MP3)
- Multiple profiles
- Vocabulary list from missed questions
