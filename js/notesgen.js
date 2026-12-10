/* Cards from pasted notes, free, no API key (same copy-and-paste idea as quizzes).
   1. buildPrompt() wraps the pasted lecture notes in instructions for a normal Claude chat.
   2. The user pastes Claude's reply back; parseReply() reads the JSON and returns clean cards.
   Nothing is sent anywhere by the app itself. Remove this file and set fromNotes:false to take it out. */
(function () {
  const LIMITS = { cards: 40, sections: 12, title: 200, heading: 80, body: 4000, tags: 5 };

  function buildPrompt(notes, o) {
    const split = o.split === 'one'
      ? 'Make exactly ONE card that covers all of the notes.'
      : 'Make one card per distinct topic (a disease, drug, procedure, concept or term). Group related facts on the same card instead of making tiny cards.';
    return `You are turning a nursing student's lecture notes into flashcards. Use ONLY the notes below.

${split}

For every card:
- "title": the topic, term or question, short (for example "Heart failure" or "Furosemide").
- "tags": 1 to 3 short lowercase tags (for example "cardiac", "pharm").
- "sections": the back of the card, split into headed sections. Prefer these headings when they fit: ${o.headings.join(', ')}. Use a different short heading only when none fits.
- Each section "body" is plain text. Put each fact on its own line starting with "- ".

Rules:
- Never add facts, doses, lab values or details that are not in the notes. Keep the student's wording where you can.
- Leave out headings that the notes say nothing about.
- Keep symbols and abbreviations from the notes (↑, ↓, →, mEq/L and so on).

Reply with ONLY this JSON, no other text:
{"cards":[{"title":"...","tags":["..."],"sections":[{"heading":"...","body":"- ...\\n- ..."}]}]}

NOTES
${notes.trim()}`;
  }

  function extractJSON(text) {
    let t = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b < a) throw new Error('No cards found. Paste Claude’s whole reply, starting with { and ending with }.');
    try { return JSON.parse(t.slice(a, b + 1)); }
    catch (e) { throw new Error('Claude’s reply was cut off or isn’t valid JSON. Ask Claude to “reply with only the JSON”, then paste again.'); }
  }
  const str = (v, n) => (typeof v === 'string' ? v : v == null ? '' : String(v)).replace(/\r\n?/g, '\n').trim().slice(0, n);

  function parseReply(text) {
    const d = extractJSON(text);
    const list = Array.isArray(d) ? d : Array.isArray(d.cards) ? d.cards : null;
    if (!list) throw new Error('The reply has no "cards" list. Ask Claude to use the exact format in the prompt.');
    const cards = [];
    for (const c of list.slice(0, LIMITS.cards)) {
      if (!c || typeof c !== 'object') continue;
      const title = str(c.title, LIMITS.title);
      const sections = (Array.isArray(c.sections) ? c.sections : []).slice(0, LIMITS.sections)
        .map(s => ({ heading: str(s && s.heading, LIMITS.heading) || 'Notes', body: str(s && (s.body ?? s.text), LIMITS.body) }))
        .filter(s => s.body);
      if (!title && !sections.length) continue;
      const tags = (Array.isArray(c.tags) ? c.tags : []).map(t => str(t, 40)).filter(Boolean).slice(0, LIMITS.tags);
      cards.push({ title, tags, sections });
    }
    if (!cards.length) throw new Error('The reply had no usable cards.');
    return cards;
  }

  // Two-column layout for new sections, heights guessed from the amount of text.
  function layout(sections) {
    const col = [0, 0];
    return sections.map((s, i) => {
      const lines = s.body.split('\n').reduce((n, ln) => n + Math.max(1, Math.ceil(ln.length / 42)), 0);
      const h = Math.max(120, Math.min(420, Math.round((60 + lines * 23) / 8) * 8));
      const k = sections.length === 1 ? 0 : col[0] <= col[1] ? 0 : 1;
      const out = { x: sections.length === 1 ? 0 : k ? 52 : 0, y: col[k], w: sections.length === 1 ? 100 : 48, h };
      col[k] += h + 16; if (sections.length === 1) col[1] = col[0];
      return Object.assign({}, s, out);
    });
  }

  window.NotesGen = { buildPrompt, parseReply, layout };
})();
