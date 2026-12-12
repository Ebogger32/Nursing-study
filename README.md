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
- `js/mode.js`, `css/mode.css`: the Nursing | Engineering switch at the top
- `engineering/`: everything for the Engineering (FE exam) side, kept separate from Nursing
- `engineering-setup.sql`: one-time setup so Engineering cards save to your account

## Extras (each can be switched off in features.js)

- **Review mode**: a switch at the top of the sidebar (top bar on phones). While it's on, tapping a class, folder or card studies it as flip cards, and the editing buttons are hidden. It's remembered on that device only and doesn't change your saved cards.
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

## Engineering (FE exam, Other Disciplines)

The switch at the top of the page flips between **Nursing** (the app above, unchanged) and **Engineering**. The Engineering code is only downloaded the first time you switch to it, and it has its own cards, topics, quizzes, export/import and saved data. Nothing is shared with Nursing except the sign-in. Changes to the Engineering side should only touch these files:

- `engineering/topics.js`: the 14 FE topics, the symbol bar (common row and one set per topic), the suggested meanings and units for the Variables list, and the exam outline per topic. Plain data, safe to edit.
- `engineering/mathedit.js`: the equation box (MathLive), drawing equations on cards and in quizzes, and finding the variables in an equation.
- `engineering/app.js`: the screens (topic buttons, card list, card editor, review, quizzes).
- `engineering/quiz.js`: the free copy-and-paste quiz prompt for your Claude chat, and checking the reply. Types: multiple choice, select all, numeric answer (with a tolerance).
- `engineering/store.js`: saving. This browser: `engineering-study:v1`. Signed in: the Supabase table `engineering_state`.
- `engineering/sample.js`: sample cards and a sample quiz, clearly labelled.
- `engineering/sketch.js`: sketch boxes (drawing with an Apple Pencil, finger or mouse).
- `engineering/eng.css`: styles, all scoped to `#eng`.
- `engineering/vendor/mathlive/`: MathLive 0.111.4 (MIT licence), the equation editor.

**Equation boxes** are one continuous multi-line area. Enter starts the next step on a new line with the = signs lined up (Enter inside a fraction or power finishes the line). Backspace at the start of a line joins it to the line above. Shortcuts: `/` fraction, `^` power, `_` subscript, `sqrt` root, Greek names such as `theta`. Equations are stored as LaTeX (`\begin{align} F & =ma \\ & =98.1 \end{align}`) and drawn the same way on cards, in review and in quizzes. In Notes boxes, put maths between `$` signs.

**Variables**: each card lists the symbols in its equations with a suggested meaning and unit for the card's topic (grey until you change them). Symbols with no suggestion are left blank for you to fill in, and ✕ hides anything that isn't a variable.

**Equation labels**: + Label in an equation box puts a label line above the line you're on (the box splits there), only where you want one. ✕ removes a label and joins those lines back to the part above. Stored as `parts:[{label, latex}]` on the box; `latex` still holds all the lines.

**Sketch boxes**: + Sketch box adds a drawing area on graph paper for working out examples with an Apple Pencil, a finger or a mouse. Pen in 3 colours and 3 line weights, a highlighter, an eraser (touch a line to remove it), undo/redo and more room. Drawings are saved as strokes in the card (`{ kind:'draw', h, strokes:[{t,c,w,p[]}] }`, on a page 1000 units wide) and appear in review and previews.

**Folders**: inside each topic you can make folders and subfolders (+ Folder, or ⋯ on a topic or folder). Drag a card onto a folder with the mouse, or use ⋯ > Move to… (also on phones), or the Folder menu at the top of a card. Folders can be reviewed, quizzed, renamed, moved and deleted, like on the Nursing side.

**Review mode**: the switch at the top of the Engineering sidebar (top bar on phones) turns the whole side into flip cards. Tapping a topic, folder or card studies it, and editing buttons are hidden until you switch it off. It stays on after a reload.

**Two devices**: before each save, the app checks whether another device saved in the meantime and combines the two (the newer edit of each card or folder wins, deletions are remembered in `deleted[]`).

**Saving to your account**: run `engineering-setup.sql` once in the Supabase SQL Editor. It only creates the new `engineering_state` table with the same privacy rules as `study_state`, and does not touch Nursing data. Until then, Engineering cards are saved on the device they were made on and are sent to your account automatically once the table exists.

Engineering data:
```
{ version, cards[], folders[], quizzes[], deleted[], ui{} }
folder  = { id, topic, parentId|null, name, created, updated }
card    = { id, topic, folderId|null, title, tags[], blocks[], vars[], varIgnore[], created, updated }
block   = { id, kind:'eq', heading, latex } | { id, kind:'text', heading, body }
var     = { sym (LaTeX), meaning, unit, auto (still the suggestion?) }
question= { id, type:'mc'|'sata'|'num', stem, options[], answer[indexes] | answer(number), unit, tolerance(%), rationale, src:{cardId, blockId} }
```
