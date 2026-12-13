/* Engineering equation tools, built on MathLive (engineering/vendor/mathlive, MIT licence).
   - makeEditor(): one continuous multi-line equation box. Enter starts the next step on a
     new line underneath, with the = signs lined up. Shortcuts: / fraction, ^ power,
     _ subscript, sqrt root, Greek names (alpha, theta...).
   - render(): the same equations as read-only math, used on cards, in review and in quizzes.
   - symbolsIn(): the variables used in some equations, for the card's Variables list. */
(function () {
  const MF = window.MathfieldElement;
  if (MF) {
    MF.soundsDirectory = null;
    MF.keypressSound = null;
    MF.plonkSound = null;
  }
  const BEGIN = '\\begin{align}', END = '\\end{align}', MARK = '\\maltese';
  const RELS = ['\\approx', '\\leq', '\\geq', '\\neq', '\\le', '\\ge', '\\ne', '\\equiv', '=', '<', '>'];

  /* ---- reading and writing the multi-line value ---- */
  // Walk a latex string at the top level (outside {} and nested environments), calling fn(i, depth).
  function scanTop(s, fn) {
    let depth = 0, env = 0;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === '\\') {
        if (s.startsWith('\\begin{', i)) env++;
        else if (s.startsWith('\\end{', i)) env--;
        else if (depth === 0 && env === 0 && s[i + 1] === '\\') { if (fn(i, 'row') === false) return; i++; continue; }
        else if (depth === 0 && env === 0) { const r = fn(i, 'cmd'); if (r === false) return; }
        i++; continue;   // skip the escaped character, e.g. \{ or \&
      }
      if (ch === '{') depth++;
      else if (ch === '}') depth--;
      else if (depth === 0 && env === 0) { if (fn(i, ch === '&' ? 'cell' : 'char') === false) return; }
    }
  }
  function parse(v) {
    let s = String(v || '').trim();
    if (s.startsWith(BEGIN) && s.endsWith(END)) s = s.slice(BEGIN.length, -END.length);
    else if (s.startsWith('\\begin{aligned}') && s.endsWith('\\end{aligned}')) s = s.slice(15, -13);
    const rows = [[]]; let last = 0;
    const cut = (i, kind) => {
      rows[rows.length - 1].push(s.slice(last, i));
      if (kind === 'row') { rows.push([]); last = i + 2; } else last = i + 1;
    };
    scanTop(s, (i, kind) => { if (kind === 'row' || kind === 'cell') cut(i, kind); });
    rows[rows.length - 1].push(s.slice(last));
    return rows.map(r => [(r[0] || '').trim(), r.slice(1).join(' & ').trim()]);
  }
  const build = rows => BEGIN + rows.map(r => r[0] + ' & ' + r[1]).join('\\\\ ') + END;
  // Where the first =, ≈, ≤ ... sits at the top level of a line, or -1.
  function relAt(s) {
    let at = -1;
    scanTop(s, (i, kind) => {
      if (kind === 'char' && (s[i] === '=' || s[i] === '<' || s[i] === '>')) { at = i; return false; }
      if (kind === 'cmd') { const r = RELS.find(x => x[0] === '\\' && s.startsWith(x, i) && !/[a-zA-Z]/.test(s[i + x.length] || '')); if (r) { at = i; return false; } }
    });
    return at;
  }
  const startsWithRel = s => { const t = s.trim(); return RELS.some(r => t.startsWith(r) && !(r[0] === '\\' && /[a-zA-Z]/.test(t[r.length] || ''))); };
  // A line typed all on the left ("F = ma") is split at its = so it lines up with the steps below.
  function splitRow(r) {
    if (!r[0].trim() && r[1].trim()) {          // everything ended up on the right: "& F = ma"
      const at = relAt(r[1]);
      return at > 0 ? [r[1].slice(0, at).trim(), r[1].slice(at).trim()] : r;
    }
    if (r[1].trim()) return r;
    const at = relAt(r[0]);
    return at > 0 ? [r[0].slice(0, at).trim(), r[0].slice(at).trim()] : r;
  }
  // Tidy a stored value: always the multi-line form, = signs lined up.
  function normalize(v) {
    const s = String(v || '').trim();
    if (!s) return BEGIN + END;
    return build(parse(s).map(splitRow));
  }
  const isBlank = v => parse(v).every(r => !r[0].trim() && !r[1].trim());
  // Plain lines for prompts and search: "F = ma", "= 5 \cdot 2".
  const lines = v => parse(v).map(r => (r[0] + ' ' + r[1]).trim()).filter(Boolean);

  /* ---- the editor ---- */
  function setWithCursor(mf, rows) {
    mf.value = build(rows);
    const m = mf._mathfield && mf._mathfield.model;
    if (m) for (let i = 0; i <= mf.lastOffset; i++) {
      if (m.at(i) && m.at(i).command === MARK) { mf.position = i; mf.executeCommand('deleteBackward'); return; }
    }
    mf.value = build(rows.map(r => r.map(c => c.replace(MARK, ''))));   // fallback: lose the cursor, keep the maths
  }
  // Enter: the rest of the line moves down, the new line starts with "=" under the one above.
  function newStep(mf) {
    mf.insert(MARK, { selectionMode: 'after', format: 'latex' });
    const rows = parse(mf.value);
    let r = -1, c = -1;
    rows.forEach((row, i) => row.forEach((cell, j) => { if (r < 0 && cell.includes(MARK)) { r = i; c = j; } }));
    if (r < 0) { mf.executeCommand('deleteBackward'); return; }
    const cell = rows[r][c], k = cell.indexOf(MARK);
    let before = cell.slice(0, k).trim(), after = cell.slice(k + MARK.length).trim();
    // Enter inside a fraction, power, root...: finish the whole line and start the next one
    let depth = 0; for (let i = 0; i < k; i++) { if (cell[i] === '\\') { i++; continue; } if (cell[i] === '{') depth++; else if (cell[i] === '}') depth--; }
    if (depth > 0 || /\\left[^]*$/.test(before) && !/\\right/.test(before.slice(before.lastIndexOf('\\left')))) { before = (before + ' ' + after).trim(); after = ''; }
    let next;
    if (c === 0) {
      if (after) { next = [after, rows[r][1]]; rows[r] = [before, '']; }
      else { rows[r] = [before, rows[r][1]]; next = ['', '']; }
    } else { rows[r] = [rows[r][0], before]; next = ['', after]; }
    rows[r] = splitRow(rows[r]);
    if (next[0].trim()) next[0] = MARK + next[0];
    else {
      const rel = RELS.find(x => next[1].trim().startsWith(x));
      if (rel && startsWithRel(next[1])) next[1] = rel + MARK + next[1].trim().slice(rel.length);
      else next[1] = '=' + MARK + next[1];
    }
    rows.splice(r + 1, 0, next);
    setWithCursor(mf, rows);
    mf.dispatchEvent(new Event('input', { bubbles: true }));
  }
  // Backspace at the very start of a line joins it onto the line above.
  function joinUp(mf) {
    const m = mf._mathfield && mf._mathfield.model; if (!m) return false;
    const sel = mf.selection; if (sel && sel.ranges && sel.ranges[0] && sel.ranges[0][0] !== sel.ranges[0][1]) return false;
    const a = m.at(mf.position); if (!a || a.type !== 'first') return false;
    const arr = a.parent; if (!arr || arr.type !== 'array' || arr.environmentName !== 'align' || !a.parentBranch) return false;
    const [row, col] = a.parentBranch; if (row < 1) return false;
    const rows = parse(mf.value); if (!rows[row]) return false;
    if (col === 1 && rows[row][0].trim()) return false;            // let MathLive step back into the left part
    const cur = rows[row], prev = rows[row - 1];
    const tail = (cur[0] + ' ' + cur[1]).trim();
    rows[row - 1] = prev[1].trim() || !prev[0].trim() ? [prev[0], prev[1] + MARK + tail] : [prev[0] + MARK + tail, prev[1]];
    rows.splice(row, 1);
    setWithCursor(mf, rows);
    mf.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }

  function makeEditor(value, onChange) {
    const mf = new MF();
    mf.className = 'e-mf';
    mf.smartFence = true;
    mf.mathModeSpace = '\\,';
    mf.setAttribute('math-virtual-keyboard-policy', 'auto');
    mf.value = normalize(value);
    mf.addEventListener('beforeinput', e => {
      if (e.inputType === 'insertLineBreak') { e.preventDefault(); newStep(mf); }
    });
    mf.addEventListener('keydown', e => {
      // Enter handled right here (not later) so fast typing after it lands on the new line
      if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing && mf.mode === 'math') { e.preventDefault(); e.stopPropagation(); newStep(mf); return; }
      if (e.key === 'Backspace' && !e.ctrlKey && !e.metaKey && !e.altKey && mf.mode === 'math' && joinUp(mf)) { e.preventDefault(); e.stopPropagation(); }
    }, { capture: true });
    mf.addEventListener('input', () => onChange && onChange(mf.value));
    mf.addEventListener('change', () => onChange && onChange(mf.value));
    // Typing "F = ma" on the left then clicking away still lines it up.
    mf.addEventListener('focusout', () => { const n = normalize(mf.value); if (n !== mf.value && !isBlank(n)) { mf.value = n; onChange && onChange(n); } });
    return mf;
  }

  /* ---- read-only rendering ---- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function render(latex, display) {
    if (!latex || !String(latex).trim()) return '';
    try { return window.MathLive ? MathLive.convertLatexToMarkup(String(latex), { defaultMode: display ? 'math' : 'inline-math' }) : `<code>${esc(latex)}</code>`; }
    catch (e) { return `<code>${esc(latex)}</code>`; }
  }
  const renderBlock = v => isBlank(v) ? '' : `<div class="e-eq">${render(normalize(v), true)}</div>`;
  // Text with $...$ or \( ... \) maths in it (notes, quiz questions).
  function renderText(t) {
    const parts = String(t ?? '').split(/(\$[^$\n]+\$|\\\(.+?\\\))/g);
    return parts.map(p => {
      if (/^\$[^$]+\$$/.test(p)) return render(p.slice(1, -1));
      if (/^\\\(.+\\\)$/.test(p)) return render(p.slice(2, -2));
      return esc(p);
    }).join('');
  }
  function renderNotes(t) {
    const out = []; let list = [];
    const flush = () => { if (list.length) out.push('<ul>' + list.map(x => `<li>${renderText(x)}</li>`).join('') + '</ul>'); list = []; };
    // Keep blank lines the user typed to space text out (only the ones at the very start and end are dropped).
    String(t || '').replace(/^\s*\n|\n\s*$/g, '').split('\n').forEach(line => { const m = line.match(/^\s*[-*•]\s+(.*)/); if (m) list.push(m[1]); else { flush(); out.push(line.trim() ? `<p>${renderText(line)}</p>` : '<p class="gap"><br></p>'); } });
    flush(); return out.join('');
  }

  /* ---- variables used in equations ---- */
  const GREEK = 'alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi rho varrho sigma varsigma tau upsilon phi varphi chi psi omega Gamma Delta Theta Lambda Xi Sigma Upsilon Phi Psi Omega ell'.split(' ');
  const ACCENTS = { dot: 1, ddot: 1, bar: 1, overline: 1, hat: 1, widehat: 1, vec: 1, tilde: 1, overrightarrow: 1 };
  const SKIP_ARG = { mathrm: 1, text: 1, textrm: 1, textit: 1, textbf: 1, operatorname: 1, mathbf: 1, mbox: 1, unit: 1, begin: 1, end: 1, color: 1, textcolor: 1 };
  function tokens(s) {
    const out = [];
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === '\\') {
        const m = s.slice(i + 1).match(/^[a-zA-Z]+/);
        if (m) { out.push({ c: m[0] }); i += m[0].length; } else { out.push({ x: s[i + 1] || '' }); i++; }
      } else if (/\s/.test(ch)) continue;
      else out.push({ x: ch });
    }
    return out;
  }
  // Read one argument starting at tokens[i]: a {group} or a single token. Returns [tokenList, nextIndex].
  function arg(tk, i) {
    if (!tk[i]) return [[], i];
    if (tk[i].x === '{') {
      let d = 1, j = i + 1;
      for (; j < tk.length; j++) { if (tk[j].x === '{') d++; else if (tk[j].x === '}' && --d === 0) break; }
      return [tk.slice(i + 1, j), j + 1];
    }
    return [[tk[i]], i + 1];
  }
  const OPWORDS = { max: 'max', min: 'min', sup: 'sup', inf: 'inf', lim: 'lim', log: 'log', ln: 'ln', exp: 'exp', sin: 'sin', cos: 'cos', tan: 'tan', det: 'det' };
  function subText(tk) {
    // write a subscript back as latex, dropping \mathrm{} wrappers and operator backslashes: \max -> max
    let s = '';
    for (let i = 0; i < tk.length; i++) {
      const t = tk[i];
      if (t.c && SKIP_ARG[t.c] && t.c !== 'begin' && t.c !== 'end') { const [a, n] = arg(tk, i + 1); s += subText(a); i = n - 1; }
      else if (t.c) s += OPWORDS[t.c] ? t.c : '\\' + t.c + (/[a-zA-Z]/.test((tk[i + 1] || {}).x || '') ? ' ' : '');
      else s += t.x;
    }
    return s;
  }
  // Read one symbol (letter or Greek letter, optional accent and subscript) at tk[i]: [key, next] or null.
  function readSym(tk, i) {
    const t = tk[i]; if (!t) return null;
    let base = null, j = i + 1;
    if (t.c && ACCENTS[t.c]) {
      const [a, n] = arg(tk, i + 1);
      if (a.length === 1 && (a[0].x && /^[a-zA-Z]$/.test(a[0].x) || a[0].c && GREEK.includes(a[0].c))) { base = `\\${t.c === 'overline' ? 'bar' : t.c}{${a[0].c ? '\\' + a[0].c : a[0].x}}`; j = n; }
      else return null;
    } else if (t.c && GREEK.includes(t.c)) base = '\\' + t.c;
    else if (t.x && /^[a-zA-Z]$/.test(t.x)) base = t.x;
    if (!base) return null;
    if (tk[j] && tk[j].x === '_') {
      const [a, n] = arg(tk, j + 1);
      const sub = subText(a).trim();
      if (sub) base += sub.length === 1 ? '_' + sub : '_{' + sub + '}';
      j = n;
    }
    return [base, j];
  }
  function symbolsIn(latexList) {
    const found = [];
    const add = k => { if (k && !found.includes(k)) found.push(k); };
    function walk(tk) {
      for (let i = 0; i < tk.length; i++) {
        const t = tk[i], nx = tk[i + 1] || {};
        if (t.c && SKIP_ARG[t.c]) { i = arg(tk, i + 1)[1] - 1; continue; }
        if (t.c && ACCENTS[t.c] && !readSym(tk, i)) { const [a, n] = arg(tk, i + 1); walk(a); i = n - 1; continue; }
        if (t.x === 'd' && (nx.x && /^[a-zA-Z]$/.test(nx.x) || nx.c && GREEK.includes(nx.c))) continue;   // dx, dt, dθ
        if (t.x === 'e' && nx.x === '^') continue;                                                         // e^x
        if (t.c === 'pi') continue;                                                                        // the constant
        const r = readSym(tk, i); if (!r) continue;
        let [key, j] = r;
        if (key === '\\Delta' || key === '\\Sigma') {        // ΔT, ΣF: the change in / sum of the next symbol
          const r2 = readSym(tk, j);
          if (r2) { key = key + ' ' + r2[0]; j = r2[1]; }
        }
        add(key); i = j - 1;
      }
    }
    for (const v of latexList) {
      const s = String(v || '').replace(/\\(begin|end)\{[a-z*]+\}/g, ' ').replace(/\\\\/g, ' ').replace(/&/g, ' ').replace(/\\maltese/g, ' ');
      walk(tokens(s));
    }
    return found;
  }

  // Suggested meaning and unit for a symbol on a card in this topic.
  function suggest(sym, topic) {
    const D = window.ENG_DATA, own = (D.VARS[topic] || {}), gen = D.GENERAL;
    if (own[sym]) return own[sym];
    if (gen[sym] && !/_/.test(sym)) return gen[sym];
    const m = sym.match(/^(\\Delta|\\Sigma) (.+)$/);
    if (m) { const s = suggest(m[2], topic); return s ? [(m[1] === '\\Delta' ? 'change in ' : 'sum of ') + s[0], s[1]] : null; }
    const u = sym.match(/^(.+?)_(?:\{(.+)\}|(.))$/);
    if (u) {
      const b = own[u[1]] || gen[u[1]], sub = u[2] || u[3];
      if (b) { const w = D.SUB_WORDS[sub]; return [b[0] + (w ? ', ' + w : ' (' + sub.replace(/\\/g, '') + ')'), b[1]]; }
    }
    const acc = sym.match(/^\\(dot|ddot|bar|hat|vec|tilde)\{(.+)\}$/);
    if (acc) {
      const b = own[acc[2]] || gen[acc[2]];
      if (b) return [{ dot: 'rate of ', ddot: 'second derivative of ', bar: 'average ', hat: 'estimated ', vec: '', tilde: '' }[acc[1]] + b[0] + (acc[1] === 'vec' ? ' (vector)' : ''), acc[1] === 'dot' && b[1] ? b[1] + '/s' : b[1]];
    }
    return gen[sym] || null;
  }

  /* Labels: an equation box can be split into parts, each with an optional label line above it.
     block.parts = [{ label: text | null, latex }]; block.latex always holds all the lines together,
     so variables, search and older code keep working. No parts = one unlabelled part. */
  const partsOf = b => Array.isArray(b.parts) && b.parts.length ? b.parts : [{ label: null, latex: b.latex || '' }];
  const joinParts = parts => build(parts.flatMap(p => parse(p.latex || '')).filter(r => r[0].trim() || r[1].trim()));
  // which line of the box the cursor is on (0 = first)
  function cursorRow(mf) {
    const m = mf._mathfield && mf._mathfield.model; if (!m) return 0;
    let a = m.at(mf.position), n = 0;
    while (a && n++ < 50) { if (a.parent && a.parent.type === 'array' && a.parentBranch) return a.parentBranch[0] || 0; a = a.parent; }
    return 0;
  }
  function renderParts(b) {
    const ps = partsOf(b).filter(p => (p.label || '').trim() || !isBlank(p.latex));
    if (!ps.some(p => (p.label || '').trim())) return renderBlock(b.latex);
    return ps.map(p => `${(p.label || '').trim() ? `<div class="e-eqlbl">${renderText(p.label)}</div>` : ''}${renderBlock(p.latex)}`).join('');
  }
  function partLines(b) {
    return partsOf(b).flatMap(p => ((p.label || '').trim() ? ['[' + p.label.trim() + ']'] : []).concat(lines(p.latex || '')));
  }
  window.EngMath = { partsOf, joinParts, cursorRow, renderParts, partLines, newStep: mf => { if (mf.position == null) mf.position = mf.lastOffset; newStep(mf); }, makeEditor, render, renderBlock, renderText, renderNotes, symbolsIn, suggest, normalize, isBlank, lines, parse, build };
})();
