# Nursing study cards

A flashcard and practice-quiz app for nursing class notes. Plain HTML, CSS and JavaScript with no build step.

## Files

- `index.html`: page shell and `STUDY_CONFIG` (deployment switches)
- `css/app.css`: all styles, including the phone layout
- `js/store.js`: storage layer. `LocalStore` (this browser) today, `ApiStore` (server, per user) later
- `js/quizgen.js`: free quiz flow. Builds a prompt from only the selected cards, then checks and imports the pasted reply
- `js/sample.js`: sample cards and a sample quiz, clearly labelled, for testing
- `js/app.js`: the app (sidebar, card editor, review, quizzes, export/import)

## Run it locally

Open `index.html` through any static server, for example `python3 -m http.server` in this folder, then visit http://localhost:8000.

## Practice quizzes (free, no API key)

"Practice quiz" builds a prompt from only the selected cards, with short references such as C1.S2 for each section. Paste it into a normal Claude chat and paste the reply back. The app reads the JSON, maps each reference to the real card and section, skips any question that cites something outside the selection or has a broken answer, and saves the quiz so retakes never need Claude again.

Question types: multiple choice, select all that apply, and fill in the blank (tick several to mix). Each type has its own 1-5 difficulty slider, and fill in the blank has a 1-5 missing-words slider; all of these are written into the prompt and remembered. Fill-in-the-blank answers are checked forgivingly (case, spacing, hyphens, accepted synonyms, and one-letter typos on longer words), and every blanked term must appear in the cited section or the question is skipped.

## Data

Everything is one JSON document per person:

```
{ version, classes[], folders[], cards[], quizzes[], customTypes[], ui{} }
card    = { id, classId, folderId|null, title, tags[], sections[], created, updated }
section = { id, type, heading, body, x(% of width), y(px), w(% of width), h(px) }
quiz    = { id, name, sample, created, questions[], attempts[] }
question= { id, type:'mc'|'sata'|'fib', stem, options[], answer[indexes] | blanks[[accepted answers]], rationale, src:{cardId, sectionId} }
```

Section positions are stored as the desktop layout. Phones show sections in one column sorted by position and never write back, so the desktop layout is kept.

Export gives this document as JSON. Import replaces the current document with it, so a backup from the prototype loads into the published site unchanged.

## Publishing for two people (what still needs setup)

1. **Hosting with one stable URL.** Any host that serves static files plus a small backend (for example Cloudflare Pages + Workers, Vercel, Netlify Functions, or Render). Deploying a new version only replaces these files; user data lives in the database, so it is kept.
2. **Login.** Each person signs in (an auth provider such as Clerk, Auth0, Supabase Auth, or Cloudflare Access with two allowed emails). The backend reads the user id from the session, never from the browser's request body.
3. **Per-user storage.** One row per user holding the JSON document above (Supabase/Postgres, Cloudflare D1 or KV, etc.).
   - `GET /api/state` returns the signed-in user's document (or an empty one).
   - `PUT /api/state` saves it.
   Then set `STUDY_CONFIG.storage = 'server'` in `index.html`. Nothing else in the app changes.
4. **Bring your work over.** Export in the prototype, sign in to the published site, Import.
