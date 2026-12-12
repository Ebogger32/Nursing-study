/* Nursing | Engineering switch at the top of the page.
   Nursing is the existing app (#app) and is not changed by this file.
   Engineering lives in #eng and its code is only downloaded the first time you switch to it
   (engineering/*), so Nursing loads exactly as before. */
(function () {
  const KEY = 'study-mode';
  const ENG_CSS = ['engineering/vendor/mathlive/mathlive-static.css', 'engineering/eng.css?v=6'];
  const ENG_JS = ['engineering/vendor/mathlive/mathlive.min.js', 'engineering/topics.js?v=1', 'engineering/mathedit.js?v=3', 'engineering/store.js?v=3',
    'engineering/sketch.js?v=1', 'engineering/quiz.js?v=2', 'engineering/sample.js?v=1', 'engineering/app.js?v=6'];
  const bar = document.getElementById('modebar'), eng = document.getElementById('eng');
  let mode = 'nursing';
  try { if (localStorage.getItem(KEY) === 'eng') mode = 'eng'; } catch (e) {}

  bar.innerHTML = `<div class="mode-switch" role="tablist" aria-label="Subject">
    <button type="button" role="tab" data-mode="nursing">Nursing</button><button type="button" role="tab" data-mode="eng">Engineering</button></div>`;

  // Keys, pastes and focus inside Engineering stay inside Engineering, so the Nursing shortcuts
  // (Alt+N, review keys, pasting pictures, the symbol bar) never act on hidden Nursing cards.
  ['keydown', 'paste', 'focusin', 'focusout'].forEach(t => eng.addEventListener(t, e => e.stopPropagation()));
  ['keydown', 'paste'].forEach(t => document.addEventListener(t, e => {
    if (mode === 'eng' && (e.target === document.body || e.target === document.documentElement)) e.stopPropagation();
  }, true));

  let loading = null;
  function load() {
    if (loading) return loading;
    eng.innerHTML = '<p class="eng-loading">Loading Engineering…</p>';
    ENG_CSS.forEach(h => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; document.head.appendChild(l); });
    loading = ENG_JS.reduce((p, src) => p.then(() => new Promise((ok, bad) => {
      const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => bad(new Error(src)); document.body.appendChild(s);
    })), Promise.resolve()).catch(e => {
      eng.innerHTML = `<p class="eng-loading">Engineering could not load (${String(e.message).replace(/[<>&]/g, '')}). Check your connection and reload.</p>`;
      loading = null;
    });
    return loading;
  }
  function set(m) {
    mode = m;
    try { localStorage.setItem(KEY, m); } catch (e) {}
    document.body.classList.toggle('mode-eng', m === 'eng');
    eng.hidden = m !== 'eng';
    bar.querySelectorAll('[data-mode]').forEach(b => { const on = b.dataset.mode === m; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    if (m === 'eng') load();
    else if (window.EngApp) window.EngApp.flush();
  }
  bar.addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b && b.dataset.mode !== mode) set(b.dataset.mode); });
  set(mode);
  window.StudyMode = { get: () => mode, set };
})();
