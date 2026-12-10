# Nursing study cards

A flashcard and practice-quiz app for nursing class notes. Plain HTML, CSS and JavaScript with no build step.

## Files

- `index.html`: page shell
- `config.js`: your Supabase URL and publishable key
- `features.js`: on/off switches for the extras below, and the symbol bar's symbols
- `css/app.css`: all styles, including the phone layout
- `js/store.js`: storage layer. `LocalStore` (this browser) today, `ApiStore` (server, per user) later
- `js/quizgen.js`: free quiz flow. Builds a prompt from only the selected cards, then checks and imports the pasted reply
- `js/sample.js`: sample cards and a sample quiz, clearly labelled, for testing
- `js/app.js`: the app (sidebar, card editor, review, quizzes, export/import)
- `js/images.js`: pictures in sections (compress, save, show)
- `js/notesgen.js`: cards from pasted notes (prompt and reply checking)
- `js/symbols.js`: the hand-drawn pictures on the symbol bar buttons
- `supabase-images-setup.sql`: one-time setup for picture storage

## Extras (each can be switched off in features.js)

- **Symbol bar**: next to the card title. Tap a symbol and it is typed where your cursor is, in the title or whichever section you're editing. Buttons are hand-drawn; the typed symbol is normal text. Edit the `symbols` list in features.js to add or reorder symbols.
- **Pictures in sections**: paste a screenshot into a section (Ctrl+V / ⌘V), drag a picture onto it, or use the picture button in its heading. Pasting with no section selected makes a new "Picture" section. Pictures are shrunk to 1600px and compressed (usually 50-250 KB). Signed in, they are stored in the private Supabase Storage bucket `card-images`, one folder per person; run `supabase-images-setup.sql` once in the Supabase SQL Editor to switch this on. Without Supabase, they're kept inside the card in this browser. Export saves the picture links, not the pictures.
- **Duplicate card**: card ⋯ menu. Copies sections, layout, tags and pictures.
- **Templates**: card ⋯ › Save as template, then start cards from it (▾ next to + New card, a folder's ⋯ menu, or the blank back of a card). Disease and Medication starters are included and can be deleted.
- **Linked cards**: under the card. Links go both ways and show in review.
- **Quick add**: Alt+N (Option+N on Mac) makes a new card in the folder you're in.
- **Cards from pasted notes**: ▾ next to + New card. Same free copy-and-paste flow as quizzes; you check the cards before they're added.

Turning a feature off hides it but never deletes data.

## Run it locally

Open `index.html` through any static server, for example `python3 -m http.server` in this folder, then visit http://localhost:8000.

## Practice quizzes (free, no API key)

"Practice quiz" builds a prompt from only the selected cards, with short references such as C1.S2 for each section. Paste it into a normal Claude chat and paste the reply back. The app reads the JSON, maps each reference to the real card and section, skips any question that cites something outside the selection or has a broken answer, and saves the quiz so retakes never need Claude again.

Question types: multiple choice, select all that apply, and fill in the blank (tick several to mix). Each type has its own 1-5 difficulty slider, and fill in the blank has a 1-5 missing-words slider; all of these are written into the prompt and remembered. Fill-in-the-blank answers are checked forgivingly (case, spacing, hyphens, accepted synonyms, and one-letter typos on longer words), and every blanked term must appear in the cited section or the question is skipped.

## Data

Everything is one JSON document per person:

```
{ version, classes[], folders[], cards[], quizzes[], customTypes[], ui{} }
card    = { id, classId, folderId|null, title, tags[], sections[], links[cardId]?, created, updated }
section = { id, type, heading, body, images[{ id, w, h, path | data }]?, x(% of width), y(px), w(% of width), h(px) }
template= { id, name, sections[{ type, heading, body, x, y, w, h }] }   (in templates[])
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
