/* Free practice-quiz generation, no API key.
   1. buildPrompt() turns ONLY the selected cards into a prompt with short references (C1, C1.S2).
   2. The user pastes it into their own Claude chat and pastes the reply back.
   3. parseReply() reads the JSON, maps references back to real card/section ids, and drops
      anything that does not point at a selected, non-empty section.
   Nothing is sent anywhere by the app itself. */
(function () {
  function refs(cards) {
    const map = {}, text = {}, list = [];
    cards.forEach((c, i) => {
      const cref = 'C' + (i + 1), secs = [];
      const full = s => [s.body, ...(Array.isArray(s.subs) ? s.subs : []).filter(u => u.body.trim()).map(u => (u.heading.trim() || 'More') + ':\n' + u.body)].filter(x => x.trim()).join('\n');
      c.sections.filter(s => full(s).trim()).forEach((s, j) => {
        const sref = cref + '.S' + (j + 1);
        map[sref] = { cardId: c.id, sectionId: s.id };
        text[sref] = c.title + '\n' + s.heading + '\n' + full(s);
        secs.push({ ref: sref, heading: s.heading, text: full(s).trim() });
      });
      if (secs.length) list.push({ ref: cref, title: c.title.trim() || 'Untitled card', secs });
    });
    return { map, text, list };
  }

  const TYPES = { mc: 'Multiple choice', sata: 'Select all that apply', fib: 'Fill in the blank' };
  const LEVELS = ['', 'Very easy', 'Easy', 'Medium', 'Hard', 'Very hard'];
  const DIFF = {
    mc: ['', 'direct recall of one fact, worded almost as in the notes; obviously wrong distractors',
      'recall of one fact in your own words; distractors from unrelated parts of the notes',
      'apply one fact to a short patient scenario; plausible distractors drawn from the notes',
      'scenario that needs two related facts from the same card; close distractors from the notes',
      'NCLEX-style priority or "what should the nurse do first" scenario; every option plausible, only one supported by the notes'],
    sata: ['', '4 options, 2 correct, clearly listed together in the notes',
      '4-5 options, 2-3 correct, wrong options from unrelated notes',
      '5 options, 2-4 correct, wrong options plausible and drawn from the notes',
      '5-6 options, mixed number correct, wrong options closely related to the right ones',
      '6 options, scenario-based, requires judging each option against the notes'],
    fib: ['', 'blank terms that are bolded-style key words; leave lots of context and use short, plain sentences',
      'blank key terms; keep most of the original wording as context',
      'blank key terms; rephrase the sentence so it is not copied word for word',
      'blank key terms in a short clinical scenario built only from the notes',
      'blank the terms that require the deepest understanding (mechanisms, priorities, critical values); minimal hints']
  };

  function buildPrompt(cards, count, o) {
    const { list } = refs(cards);
    const types = o.types.length ? o.types : ['mc'];
    const notes = list.map(c => `### ${c.ref}: ${c.title}\n` + c.secs.map(s => `[${s.ref}] ${s.heading}\n${s.text}`).join('\n\n')).join('\n\n');
    const typeLines = types.map(t => `- ${TYPES[t]} ("${t}"), difficulty ${o.diff[t]}/5 (${LEVELS[o.diff[t]]}): ${DIFF[t][o.diff[t]]}.` +
      (t === 'mc' ? ' Exactly one correct option.' : t === 'sata' ? ' Two or more correct options.' :
        ` Each question has EXACTLY ${o.blanks} blank${o.blanks > 1 ? 's' : ''}. Blank the MOST IMPORTANT terms a nursing student must learn from that section (key signs, drugs, values, actions), never filler words. Each blank is one key term: a single word where possible, or a short fixed term like "apical pulse". Mark each blank in "stem" as ___ (three underscores). Each blank's first accepted answer must appear in the cited section exactly as written.`)).join('\n');
    const ex = [];
    if (types.includes('mc')) ex.push('{"type":"mc","stem":"...","options":["...","...","...","..."],"answer":[1],"rationale":"...","source":"C1.S2"}');
    if (types.includes('sata')) ex.push('{"type":"sata","stem":"... Select all that apply.","options":["...","...","...","...","..."],"answer":[0,2,3],"rationale":"...","source":"C1.S1"}');
    if (types.includes('fib')) ex.push(`{"type":"fib","stem":"${Array.from({ length: o.blanks }, () => '... ___').join(' ')} ...","blanks":[${Array.from({ length: o.blanks }, () => '["term","accepted synonym or abbreviation"]').join(',')}],"rationale":"...","source":"C2.S1"}`);
    return `You are writing practice questions for a nursing student. Use ONLY the notes below.

Question types and difficulty:
${typeLines}
${types.length > 1 ? `Spread the questions across these types.\n` : ''}
Rules:
- Write up to ${count} questions.
- Every question, correct answer and rationale must be directly supported by ONE section of the notes. Cite that section's reference, like "C1.S2".
- Never invent or add medication doses, lab values, clinical details or rationale that are not stated in the notes. Wrong answer options must be clearly wrong based on the notes, not on outside facts.
- Do not repeat the same fact in two questions.
- If the notes support fewer than ${count} distinct questions, write fewer and explain why in "shortfallReason". Otherwise set it to null.
- Keep each rationale to one or two sentences.

Reply with ONLY this JSON, no other text:
{"questions":[${ex.join(',')}],"shortfallReason":null}
For "mc" and "sata", "answer" lists the zero-based indexes of the correct options.${types.includes('fib') ? ' For "fib", "blanks" has one list of accepted answers per ___ in order, most exact answer first.' : ''}

NOTES
${notes}`;
  }

  // Forgiving answer matching for fill in the blank.
  const norm = s => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[-_/]/g, ' ').replace(/[^a-z0-9.% ]/g, '').replace(/\s+/g, ' ').trim().replace(/^(the|a|an) /, '').replace(/\.$/, '');
  function near(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, e = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++e > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return e + (a.length - i) + (b.length - j) <= 1;
  }
  // Returns 'exact', 'close' (one-letter typo on a word of 5+ letters) or false.
  function checkBlank(given, accepted) {
    const g = norm(given); if (!g) return false;
    for (const a of accepted) { const n = norm(a); if (n && g === n) return 'exact'; }
    for (const a of accepted) { const n = norm(a); if (n.length >= 5 && /[a-z]/.test(n) && !/\d/.test(n) && near(g, n)) return 'close'; }
    return false;
  }

  function parseReply(text, cards) {
    const { map, text: srcText } = refs(cards);
    const a = text.indexOf('{'), b = text.lastIndexOf('}');
    if (a < 0 || b <= a) throw new Error('No quiz found in that reply. Paste Claude’s whole answer, including the { } braces.');
    let data;
    try { data = JSON.parse(text.slice(a, b + 1)); } catch (e) { throw new Error('That reply isn’t valid quiz data. Ask Claude to “reply with only the JSON” and paste again.'); }
    const raw = Array.isArray(data) ? data : data.questions;
    if (!Array.isArray(raw) || !raw.length) throw new Error(data.shortfallReason ? 'Claude wrote no questions: ' + data.shortfallReason : 'The reply has no questions.');
    const ok = [], dropped = [];
    raw.forEach((q, i) => {
      const ref = String(q.source || '').trim(), src = map[ref];
      const type = q.type === 'sata' ? 'sata' : q.type === 'fib' ? 'fib' : 'mc';
      let why = !src ? 'its source isn’t one of your selected sections' : !q.stem || !q.rationale ? 'it is missing the question or rationale' : null;
      if (!why && type === 'fib') {
        const blanks = Array.isArray(q.blanks) ? q.blanks.map(x => (Array.isArray(x) ? x : [x]).map(String).filter(s => s.trim())) : [];
        const holes = (String(q.stem).match(/_{3,}/g) || []).length;
        const hay = norm(srcText[ref]);
        why = !blanks.length || blanks.some(x => !x.length) ? 'it has no answers for its blanks'
          : holes !== blanks.length ? 'its number of blanks doesn’t match its answers'
          : blanks.length > 5 ? 'it has more than 5 blanks'
          : blanks.some(x => !hay.includes(norm(x[0]))) ? 'a blanked term isn’t in the cited notes' : null;
        if (!why) ok.push({ type, stem: String(q.stem).replace(/_{3,}/g, '___'), blanks, rationale: String(q.rationale), src });
      } else if (!why) {
        const opts = Array.isArray(q.options) ? q.options.map(String) : [];
        const ans = Array.isArray(q.answer) ? [...new Set(q.answer.map(Number))] : [];
        why = opts.length < 2 ? 'it has too few options'
          : !ans.length || ans.some(n => !Number.isInteger(n) || n < 0 || n >= opts.length) ? 'its answer doesn’t match the options'
          : type === 'mc' && ans.length !== 1 ? 'a multiple-choice question had more than one answer' : null;
        if (!why) ok.push({ type, stem: String(q.stem), options: opts, answer: ans.sort((x, y) => x - y), rationale: String(q.rationale), src });
      }
      if (why) dropped.push(`Question ${i + 1} was skipped because ${why}.`);
    });
    if (!ok.length) throw new Error('None of the questions could be checked against your cards. ' + dropped.slice(0, 3).join(' '));
    return { questions: ok, shortfallReason: data.shortfallReason || null, dropped };
  }

  window.QuizGen = { buildPrompt, parseReply, checkBlank, TYPES, LEVELS };
})();
