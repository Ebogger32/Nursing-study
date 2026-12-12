/* Engineering practice quizzes, made free with your own Claude chat (same idea as the Nursing side,
   but separate code so changes here never touch Nursing).
   buildPrompt() turns only the chosen cards into a prompt with references (C1, C1.B2).
   parseReply() reads Claude's JSON and keeps only questions that cite one of those cards.
   Question types: mc (one answer), sata (select all), num (numeric answer with a tolerance). */
(function () {
  const TYPES = { mc: 'Multiple choice', sata: 'Select all that apply', num: 'Numeric answer (calculate)' };
  const LEVELS = ['', 'Very easy', 'Easy', 'Medium', 'Hard', 'Very hard'];
  const DIFF = {
    mc: ['', 'recall one definition or which equation applies; obviously wrong distractors',
      'identify the right equation, variable or unit; distractors from other cards',
      'one-step concept or setup question in FE style; plausible distractors (common sign, unit or formula mistakes)',
      'two-step reasoning in FE style; distractors are the results of typical mistakes',
      'FE-exam level: combine ideas from the card; every option plausible'],
    sata: ['', '4 options, 2 correct, clearly stated on the card', '4-5 options, 2-3 correct', '5 options, 2-4 correct, plausible wrong options',
      '5-6 options, mixed number correct, wrong options closely related', '6 options, each must be judged against the card'],
    num: ['', 'plug numbers straight into one equation from the card, nice round numbers', 'one equation, one unit conversion at most',
      'one or two steps, realistic FE-style numbers and units', 'multi-step calculation using two equations from the card, with unit conversions',
      'FE-exam level multi-step problem using the card\'s equations, SI or USCS units']
  };
  const M = () => window.EngMath;

  function refs(cards) {
    const map = {}, list = [];
    cards.forEach((c, i) => {
      const cref = 'C' + (i + 1), blocks = [];
      map[cref] = { cardId: c.id, blockId: null };
      c.blocks.forEach((b, j) => {
        const txt = b.kind === 'eq' ? (M().partLines ? M().partLines(b) : M().lines(b.latex)).join('\n') : (b.body || '').trim();
        if (!txt) return;
        const r = cref + '.B' + (j + 1);
        map[r] = { cardId: c.id, blockId: b.id };
        blocks.push({ ref: r, heading: b.heading || (b.kind === 'eq' ? 'Equations' : 'Notes'), kind: b.kind, text: txt });
      });
      const vars = (c.vars || []).filter(v => v.meaning && v.meaning.trim());
      if (blocks.length) list.push({ ref: cref, title: (c.title || '').trim() || 'Untitled card', topic: c.topic, blocks, vars });
    });
    return { map, list };
  }
  const topicName = id => ((window.ENG_DATA.TOPICS.find(t => t.id === id) || {}).name || 'Engineering');

  function buildPrompt(cards, count, o) {
    const { list } = refs(cards);
    const types = o.types.length ? o.types : ['mc'];
    const notes = list.map(c => `### ${c.ref}: ${c.title} (${topicName(c.topic)})\n` +
      c.blocks.map(b => `[${b.ref}] ${b.heading}${b.kind === 'eq' ? ' (LaTeX, one step per line; [labels] in brackets)' : ''}\n${b.text}`).join('\n\n') +
      (c.vars.length ? `\nVariables: ${c.vars.map(v => `${v.sym} = ${v.meaning.trim()}${v.unit && v.unit.trim() ? ' (' + v.unit.trim() + ')' : ''}`).join('; ')}` : '')).join('\n\n');
    const typeLines = types.map(t => `- ${TYPES[t]} ("${t}"), difficulty ${o.diff[t]}/5 (${LEVELS[o.diff[t]]}): ${DIFF[t][o.diff[t]]}.` +
      (t === 'mc' ? ' Exactly one correct option.' : t === 'sata' ? ' Two or more correct options.'
        : ' Give the numeric answer as a plain number in "answer", its unit in "unit" (or "" if none), and an acceptable percent error in "tolerance" (use 1 unless rounding needs more). Work it out step by step yourself first and double-check the arithmetic; show the working in "rationale".')).join('\n');
    const ex = [];
    if (types.includes('mc')) ex.push('{"type":"mc","stem":"...","options":["...","...","...","..."],"answer":[1],"rationale":"...","source":"C1.B1"}');
    if (types.includes('sata')) ex.push('{"type":"sata","stem":"... Select all that apply.","options":["...","...","...","...","..."],"answer":[0,2,3],"rationale":"...","source":"C1.B2"}');
    if (types.includes('num')) ex.push('{"type":"num","stem":"A ... of \\\\(2.5\\\\,\\\\mathrm{kg}\\\\) ... Find ...","answer":24.5,"unit":"N","tolerance":1,"rationale":"\\\\(F = ma = (2.5)(9.81) = 24.5\\\\,\\\\mathrm{N}\\\\)","source":"C1.B1"}');
    return `You are writing FE exam (Fundamentals of Engineering, Other Disciplines) practice questions for an engineering student. Use ONLY the study cards below.

Question types and difficulty:
${typeLines}
${types.length > 1 ? 'Spread the questions across these types.\n' : ''}
Rules:
- Write up to ${count} questions.
- Every question must be answerable with the equations, facts and variables on ONE card, and cite where it came from: a block like "C1.B2", or the whole card like "C1".
- Do not rely on equations or facts that are not on the cards. You may make up realistic numbers for calculations.
- Write all maths in LaTeX inside \\( and \\), e.g. \\(\\sigma = \\frac{P}{A}\\). Remember that in JSON every backslash is written twice: "\\\\(\\\\frac{P}{A}\\\\)".
- Do not repeat the same idea in two questions.
- If the cards support fewer than ${count} distinct questions, write fewer and explain why in "shortfallReason". Otherwise set it to null.
- Keep each rationale short (for numeric questions, the key steps).

Reply with ONLY this JSON, no other text:
{"questions":[${ex.join(',')}],"shortfallReason":null}
For "mc" and "sata", "answer" lists the zero-based indexes of the correct options.

STUDY CARDS
${notes}`;
  }

  // "1,250", "1.25e3", "1.25 × 10^3", "1.25x10^3", "-0.5" -> number, or NaN
  function parseNum(s) {
    let t = String(s ?? '').trim().replace(/[\s,]/g, '').replace(/−/g, '-');
    const m = t.match(/^([-+]?[\d.]+)(?:[×x*]10\^?\(?([-+]?\d+)\)?)$/i);
    if (m) return parseFloat(m[1]) * Math.pow(10, +m[2]);
    t = t.replace(/[a-zA-Zµ°/%²³·()]+$/, '');   // a unit typed after the number
    return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? parseFloat(t) : NaN;
  }
  function checkNum(given, q) {
    const g = parseNum(given); if (!isFinite(g)) return false;
    const tol = Math.max(0.1, Math.min(10, +q.tolerance || 1)) / 100;
    return Math.abs(g - q.answer) <= Math.max(Math.abs(q.answer) * tol, 1e-9);
  }

  // Double any lone backslash that starts LaTeX (\frac, \theta), keeping real JSON escapes like \" and \n.
  function fixSlashes(s) {
    let out = '';
    for (let i = 0; i < s.length; i++) {
      if (s[i] !== '\\') { out += s[i]; continue; }
      const n = s[i + 1] || '';
      if (n === '\\') { out += '\\\\'; i++; continue; }
      const latex = /[a-zA-Z]/.test(n) && /[a-zA-Z]/.test(s[i + 2] || '') || !/["\/bfnrtu]/.test(n);
      out += latex ? '\\\\' : '\\';
    }
    return out;
  }
  function parseReply(text, cards) {
    const { map } = refs(cards);
    const a = text.indexOf('{'), b = text.lastIndexOf('}');
    if (a < 0 || b <= a) throw new Error('No quiz found in that reply. Paste Claude’s whole answer, including the { } braces.');
    let data;
    const raw = text.slice(a, b + 1);
    try { data = JSON.parse(raw); }
    catch (e) {   // the usual slip: single backslashes in LaTeX
      try { data = JSON.parse(fixSlashes(raw)); }
      catch (e2) { throw new Error('That reply isn’t valid quiz data. Ask Claude to “reply with only the JSON” and paste again.'); }
    }
    const list = Array.isArray(data) ? data : data.questions;
    if (!Array.isArray(list) || !list.length) throw new Error(data && data.shortfallReason ? 'Claude wrote no questions: ' + data.shortfallReason : 'The reply has no questions.');
    const ok = [], dropped = [];
    list.forEach((q, i) => {
      const ref = String(q.source || '').trim(), src = map[ref] || map[ref.split('.')[0]];
      const type = q.type === 'sata' ? 'sata' : q.type === 'num' ? 'num' : 'mc';
      let why = !src ? 'its source isn’t one of your chosen cards' : !q.stem || !q.rationale ? 'it is missing the question or the working' : null;
      if (!why && type === 'num') {
        const ans = typeof q.answer === 'number' ? q.answer : parseNum(Array.isArray(q.answer) ? q.answer[0] : q.answer);
        why = !isFinite(ans) ? 'its answer isn’t a number' : null;
        if (!why) ok.push({ type, stem: String(q.stem), answer: ans, unit: String(q.unit || ''), tolerance: Math.max(0.1, Math.min(10, +q.tolerance || 1)), rationale: String(q.rationale), src });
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
    if (!ok.length) throw new Error('None of the questions could be matched to your cards. ' + dropped.slice(0, 3).join(' '));
    return { questions: ok, shortfallReason: data.shortfallReason || null, dropped };
  }

  window.EngQuiz = { TYPES, LEVELS, buildPrompt, parseReply, checkNum, parseNum };
})();
