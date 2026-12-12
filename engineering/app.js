/* Engineering side of the study site (FE exam, Other Disciplines).
   Everything here lives inside <div id="eng"> and has its own cards, quizzes and saving
   (engineering/store.js). It never reads or changes the Nursing data or code.
   Loaded by js/mode.js the first time someone switches to Engineering. */
(function () {
  const D = window.ENG_DATA, M = window.EngMath, Q = window.EngQuiz, ST = window.EngStore, SAMPLE = window.ENG_SAMPLE;
  const root = document.getElementById('eng');
  const $ = (s, r = root) => r.querySelector(s);
  const $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mobile = matchMedia('(max-width:760px)');
  const topic = id => D.TOPICS.find(t => t.id === id);
  const topicName = id => (topic(id) || { name: 'No topic' }).name;
  const untitled = c => (c.title || '').trim() || 'Untitled card';

  let S = EngStoreUtil.emptyState();
  const UI = { view: { type: 'home' }, search: '', select: false, selected: new Set() };
  const card = id => S.cards.find(c => c.id === id);
  const quiz = id => S.quizzes.find(q => q.id === id);
  // folders: each belongs to one topic and can hold subfolders; a card's folderId is null at the top of its topic
  const fol = id => S.folders.find(f => f.id === id);
  const byName = (a, b) => a.localeCompare(b, undefined, { numeric: true });
  const cardFolder = c => { const f = c.folderId && fol(c.folderId); return f && f.topic === c.topic ? f.id : null; };
  const subfolders = (t, pid) => S.folders.filter(f => f.topic === t && (f.parentId || null) === (pid || null)).sort((a, b) => byName(a.name, b.name));
  const cardsIn = (t, fid) => S.cards.filter(c => c.topic === t && cardFolder(c) === (fid || null)).sort((a, b) => byName(untitled(a), untitled(b)));
  function descFolders(fid) { const out = [fid]; for (let i = 0; i < out.length; i++) S.folders.filter(f => f.parentId === out[i]).forEach(f => out.push(f.id)); return out; }
  const cardsUnderFolder = fid => { const ids = new Set(descFolders(fid)); return S.cards.filter(c => ids.has(cardFolder(c))); };
  function folderPath(fid) { const p = []; let f = fol(fid), n = 0; while (f && n++ < 50) { p.unshift(f.name); f = fol(f.parentId); } return p; }
  function openParents(fid) { let f = fol(fid), n = 0; while (f && n++ < 50) { S.ui.expanded[f.id] = true; f = fol(f.parentId); } }
  const cardWhere = c => [(topic(c.topic) || {}).name || '?', ...(cardFolder(c) ? folderPath(cardFolder(c)) : [])].join(' / ');
  const curTopic = () => S.ui.topic && topic(S.ui.topic) ? S.ui.topic : 'all';

  /* ---------- saving ---------- */
  let saveT = null, pending = false;
  const status = (t, err) => { const el = $('.e-status'); if (el) { el.textContent = t; el.classList.toggle('err', !!err); } };
  const tableNote = 'Engineering cards are saved on this device until the one-time database step is done (run engineering-setup.sql in Supabase). Then they go to your account automatically.';
  function save() {
    pending = true; clearTimeout(saveT); status('Saving…');
    saveT = setTimeout(async () => {
      pending = false;
      try { await ST.save(S); status(ST.kind === 'server' ? 'Saved to your account' : 'Saved in this browser'); }
      catch (e) { status(e.table ? 'Saved on this device (account saving not set up yet)' : e.offline ? 'Offline: saved on this device, will sync' : e.message, !e.table && !e.offline); renderFootNote(); }
    }, 500);
  }
  function flush() { if (pending) { clearTimeout(saveT); pending = false; try { ST.saveNow(S); } catch (e) {} } }
  const touch = c => { c.updated = Date.now(); save(); };
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'hidden') return flush();
    if (ST.kind !== 'server' || !ST.user || pending) return;
    try { const fresh = await ST.newerOnServer(); if (fresh && !pending) { S = fresh; if (UI.view.type === 'card' && !card(UI.view.id)) UI.view = { type: 'home' }; renderAll(); status('Updated with changes from your other device'); } } catch (e) {}
  });

  /* ---------- shell ---------- */
  root.innerHTML = `
    <div class="e-topics" role="toolbar" aria-label="FE topics"></div>
    <div class="e-body">
      <aside class="e-side" aria-label="Engineering cards">
        <div class="e-side-top"><span class="e-brand"><span class="e-logo" aria-hidden="true"></span>FE study cards</span><button class="icon e-mob" data-act="closeSide" aria-label="Close">✕</button></div>
        <button class="e-rmode" data-act="reviewMode" role="switch" aria-checked="false" title="Review mode: tap a topic, folder or card to study it as flip cards. Editing is hidden until you turn it off."><span class="e-sw" aria-hidden="true"></span>Review mode</button>
        <button class="primary" data-act="new">+ New card</button>
        <input type="search" class="e-search" placeholder="Search titles, notes, equations" autocomplete="off" aria-label="Search Engineering cards">
        <div class="e-side-head"><span class="e-list-title">Cards</span><span class="e-head-btns"><button class="mini" data-act="newFolder" title="New folder">+ Folder</button><button class="mini" data-act="select" title="Select cards to review or quiz">Select</button></span></div>
        <div class="e-selbar" hidden></div>
        <div class="e-list"></div>
        <div class="e-side-head"><span>Saved quizzes</span></div>
        <div class="e-qlist"></div>
        <div class="e-foot">
          <div class="e-status" role="status">Loading…</div>
          <div class="e-btns"><button class="mini" data-act="export">Export</button><button class="mini" data-act="import">Import</button></div>
          <div class="e-account" hidden></div>
          <p class="fine e-note"></p>
        </div>
      </aside>
      <div class="e-scrim" hidden></div>
      <main class="e-main">
        <div class="e-mtop e-mob"><button class="icon" data-act="openSide" aria-label="Open card list">☰</button><span class="e-mtitle">Engineering</span><button class="e-rmode" data-act="reviewMode" role="switch" aria-checked="false" title="Review mode: tap a topic, folder or card to study it as flip cards. Editing is hidden until you turn it off."><span class="e-sw" aria-hidden="true"></span>Review mode</button></div>
        <div class="e-view"></div>
      </main>
    </div>
    <div class="e-modal" hidden><div class="e-modal-box" role="dialog" aria-modal="true"></div></div>
    <div class="e-menu" hidden></div>
    <input type="file" class="e-file" accept="application/json,.json" hidden>`;

  /* ---------- small dialogs ---------- */
  function modal(html, onMount) {
    const m = $('.e-modal'), box = $('.e-modal-box', m);
    box.innerHTML = html; m.hidden = false;
    const close = () => { m.hidden = true; box.innerHTML = ''; };
    m.onclick = e => { if (e.target === m) close(); };
    box.onkeydown = e => { if (e.key === 'Escape') close(); };
    onMount && onMount(box, close);
    const f = box.querySelector('[autofocus]') || box.querySelector('input,select,textarea,button'); f && f.focus();
  }
  function confirmBox(title, text, ok, run) {
    modal(`<h2>${title}</h2><p>${text}</p><div class="e-row"><button data-x>Cancel</button><button class="primary danger-bg" data-ok autofocus>${ok}</button></div>`,
      (b, close) => { $('[data-x]', b).onclick = close; $('[data-ok]', b).onclick = () => { close(); run(); }; });
  }
  function ask(title, value, run) {
    modal(`<h2>${title}</h2><input type="text" class="e-ask" value="${esc(value)}"><div class="e-row"><button data-x>Cancel</button><button class="primary" data-ok>Save</button></div>`, (b, close) => {
      const i = $('.e-ask', b); i.select();
      const go = () => { const v = i.value.trim(); if (v) { close(); run(v); } };
      $('[data-x]', b).onclick = close; $('[data-ok]', b).onclick = go; i.onkeydown = e => { if (e.key === 'Enter') go(); };
    });
  }
  function menu(anchor, items) {
    const m = $('.e-menu');
    m.innerHTML = items.map((it, i) => it.sep ? '<hr>' : `<button data-i="${i}" class="${it.danger ? 'danger' : ''}">${esc(it.label)}</button>`).join('');
    m.hidden = false;
    const r = anchor.getBoundingClientRect();
    m.style.left = Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8)) + 'px';
    m.style.top = (r.bottom + m.offsetHeight + 8 > innerHeight ? Math.max(8, r.top - m.offsetHeight - 4) : r.bottom + 4) + 'px';
    m.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { m.hidden = true; items[+b.dataset.i].run(); } };
  }
  root.addEventListener('pointerdown', e => { if (!e.target.closest('.e-menu') && !e.target.closest('[data-more]')) $('.e-menu').hidden = true; });
  root.addEventListener('keydown', e => { if (e.key === 'Escape') $('.e-menu').hidden = true; });

  /* ---------- topics row ---------- */
  function renderTopics() {
    const t = curTopic(), n = id => S.cards.filter(c => c.topic === id).length;
    $('.e-topics').innerHTML = `<button class="e-tb ${t === 'all' ? 'on' : ''}" data-topic="all" title="All topics">All <span>${S.cards.length}</span></button>` +
      D.TOPICS.map(x => `<button class="e-tb ${t === x.id ? 'on' : ''}" data-topic="${x.id}" title="${esc(x.name)}" aria-pressed="${t === x.id}">${esc(x.name)}${n(x.id) ? ` <span>${n(x.id)}</span>` : ''}</button>`).join('');
    const on = $('.e-tb.on'); if (on && on.scrollIntoView && !renderTopics.done) { on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); renderTopics.done = true; }
  }
  $('.e-topics').onclick = e => {
    const b = e.target.closest('[data-topic]'); if (!b) return;
    S.ui.topic = b.dataset.topic; UI.select = false; UI.selected.clear(); save();
    UI.view = { type: 'home' }; renderAll();
    if (S.ui.reviewMode) reviewScope();
  };

  /* ---------- sidebar ---------- */
  const textOf = c => [c.title, ...(c.tags || []), ...c.blocks.map(b => b.kind === 'eq' ? M.partLines(b).join(' ') : b.body || ''), ...(c.vars || []).map(v => v.meaning)].join(' ').toLowerCase();
  function listed() {
    const t = curTopic(), q = UI.search.trim().toLowerCase();
    return S.cards.filter(c => (t === 'all' || c.topic === t) && (!q || textOf(c).includes(q)))
      .sort((a, b) => untitled(a).localeCompare(untitled(b), undefined, { numeric: true }));
  }
  function renderSide() {
    const t = curTopic(), list = listed(), open = UI.view.type === 'card' ? UI.view.id : null;
    $('.e-list-title').textContent = t === 'all' ? 'All cards' : topic(t).name;
    const cardNode = (c, d, where) => `<div class="e-node ${c.id === open ? 'on' : ''}" style="padding-left:${8 + d * 14}px" data-card="${c.id}" data-drop="${c.topic}|${cardFolder(c) || ''}" tabindex="0">
        ${UI.select ? `<input type="checkbox" data-sel="${c.id}" ${UI.selected.has(c.id) ? 'checked' : ''} aria-label="Select ${esc(untitled(c))}">` : '<span class="e-tw"></span>'}
        <span class="e-node-t">${esc(untitled(c))}${c.sample ? ' <span class="e-badge">Sample</span>' : ''}</span>
        ${where ? `<span class="e-node-s" title="${esc(cardWhere(c))}">${esc(where)}</span>` : ''}
        <button class="e-more" data-more="card:${c.id}" aria-label="More for ${esc(untitled(c))}">⋯</button></div>`;
    const folderNodes = (tid, pid, d) => subfolders(tid, pid).map(f => {
      const isOpen = !!S.ui.expanded[f.id], n = cardsUnderFolder(f.id).length;
      return `<div class="e-node e-fold" style="padding-left:${8 + d * 14}px" data-toggle="${f.id}" data-drop="${tid}|${f.id}" tabindex="0" aria-expanded="${isOpen}">
        <span class="e-tw">${isOpen ? '▼' : '▶'}</span><span class="e-node-t">${esc(f.name)}</span>${n ? `<span class="e-node-s">${n}</span>` : ''}
        <button class="e-more" data-more="folder:${f.id}" aria-label="Folder options for ${esc(f.name)}">⋯</button></div>` +
        (isOpen ? folderNodes(tid, f.id, d + 1) + cardsIn(tid, f.id).map(c => cardNode(c, d + 1)).join('') : '');
    }).join('');
    let html;
    if (UI.search.trim()) {        // searching: a flat list, with where each card lives
      html = list.length ? list.map(c => cardNode(c, 0, (t === 'all' ? ((topic(c.topic) || {}).short || '') : '') + (cardFolder(c) ? (t === 'all' ? ' / ' : '') + folderPath(cardFolder(c)).slice(-1)[0] : ''))).join('') : '<p class="fine">No cards match.</p>';
    } else if (t !== 'all') {
      html = folderNodes(t, null, 0) + cardsIn(t, null).map(c => cardNode(c, 0)).join('');
      if (!html) html = '<p class="fine">No cards here yet. Use + New card, or + Folder to sort them.</p>';
    } else {
      const used = D.TOPICS.filter(x => S.cards.some(c => c.topic === x.id) || S.folders.some(f => f.topic === x.id));
      html = used.length ? used.map(x => {
        const key = 'T:' + x.id, isOpen = S.ui.expanded[key] !== false, n = S.cards.filter(c => c.topic === x.id).length;
        return `<div class="e-node e-topnode" data-toggle="${key}" data-drop="${x.id}|" tabindex="0" aria-expanded="${isOpen}">
          <span class="e-tw">${isOpen ? '▼' : '▶'}</span><span class="e-node-t">${esc(x.name)}</span><span class="e-node-s">${n}</span>
          <button class="e-more" data-more="topic:${x.id}" aria-label="Options for ${esc(x.name)}">⋯</button></div>` +
          (isOpen ? folderNodes(x.id, null, 1) + cardsIn(x.id, null).map(c => cardNode(c, 1)).join('') : '');
      }).join('') : '<p class="fine">No cards here yet.</p>';
    }
    $('.e-list').innerHTML = html;
    markDrag();
    const sb = $('.e-selbar');
    sb.hidden = !UI.select;
    if (UI.select) sb.innerHTML = `<span>${UI.selected.size} selected</span><button class="mini" data-act="selAll">All</button><button class="mini" data-act="selReview" ${UI.selected.size ? '' : 'disabled'}>Review</button><button class="mini" data-act="selQuiz" ${UI.selected.size ? '' : 'disabled'}>Quiz</button>`;
    $('[data-act="select"]').textContent = UI.select ? 'Done' : 'Select';
    const qs = S.quizzes.filter(x => t === 'all' || x.topic === t || (x.topics || []).includes(t));
    $('.e-qlist').innerHTML = qs.length ? qs.map(x => { const a = x.attempts[x.attempts.length - 1];
      return `<div class="e-node ${UI.view.quizId === x.id ? 'on' : ''}" data-quiz="${x.id}" tabindex="0"><span class="e-node-t">${x.sample ? '<span class="e-badge">Sample</span> ' : ''}${esc(x.name)}</span><span class="e-node-s">${a ? a.score + '/' + a.total : x.questions.length + ' Q'}</span></div>`; }).join('')
      : '<p class="fine">Quizzes you save show here.</p>';
  }
  function cardMenu(anchor, c) {
    menu(anchor, [
      { label: 'Open', run: () => openCard(c.id) },
      { label: 'Review this card', run: () => startReview([c.id], untitled(c)) },
      { label: 'Duplicate', run: () => duplicate(c) },
      { label: 'Move to…', run: () => moveDialog('card', c) },
      { sep: true },
      { label: 'Delete card', danger: true, run: () => deleteCard(c) }
    ]);
  }
  function folderMenu(anchor, f) {
    const ids = () => cardsUnderFolder(f.id).map(x => x.id);
    menu(anchor, [
      { label: 'New card here', run: () => newCard(f.topic, f.id) },
      { label: 'New subfolder', run: () => newFolder(f.topic, f.id) },
      { sep: true },
      { label: 'Review this folder', run: () => ids().length ? startReview(ids(), f.name) : note('This folder has no cards yet.') },
      { label: 'Practice quiz from this folder', run: () => ids().length ? quizSetup(ids(), f.name) : note('This folder has no cards yet.') },
      { sep: true },
      { label: 'Rename', run: () => ask('Rename folder', f.name, v => { f.name = v; f.updated = Date.now(); save(); renderAll(); }) },
      { label: 'Move to…', run: () => moveDialog('folder', f) },
      { label: 'Delete folder', danger: true, run: () => deleteFolder(f) }
    ]);
  }
  function topicMenu(anchor, tid) {
    const ids = () => S.cards.filter(c => c.topic === tid).map(x => x.id), name = topic(tid).name;
    menu(anchor, [
      { label: 'New card here', run: () => newCard(tid, null) },
      { label: 'New folder', run: () => newFolder(tid, null) },
      { sep: true },
      { label: 'Review this topic', run: () => ids().length ? startReview(ids(), name) : note('No cards in this topic yet.') },
      { label: 'Practice quiz from this topic', run: () => ids().length ? quizSetup(ids(), name) : note('No cards in this topic yet.') }
    ]);
  }
  const note = t => modal(`<p>${esc(t)}</p><div class="e-row"><button class="primary" data-x>OK</button></div>`, (b, close) => { $('[data-x]', b).onclick = close; });
  $('.e-side').addEventListener('click', e => {
    const t = e.target;
    const more = t.closest('[data-more]');
    if (more) {
      e.stopPropagation();
      const [k, id] = more.dataset.more.split(':');
      if (k === 'card' && card(id)) return cardMenu(more, card(id));
      if (k === 'folder' && fol(id)) return folderMenu(more, fol(id));
      if (k === 'topic') return topicMenu(more, id);
      return;
    }
    const tg = t.closest('[data-toggle]');
    if (tg && S.ui.reviewMode && !t.closest('.e-tw, input')) {     // review mode: tapping a folder or topic studies it
      const k = tg.dataset.toggle;
      if (k.startsWith('T:')) { const tid = k.slice(2); return startReview(orderedIds(tid, null), topic(tid).name); }
      const f = fol(k); if (f) { S.ui.expanded[f.id] = true; const ids = orderedIds(f.topic, f.id); return ids.length ? startReview(ids, f.name) : status('This folder has no cards yet.'); }
    }
    if (tg && !t.closest('input')) { const k = tg.dataset.toggle; S.ui.expanded[k] = k.startsWith('T:') ? S.ui.expanded[k] === false : !S.ui.expanded[k]; save(); return renderSide(); }
    const sel = t.closest('[data-sel]'); if (sel) { sel.checked ? UI.selected.add(sel.dataset.sel) : UI.selected.delete(sel.dataset.sel); return renderSide(); }
    const act = t.closest('[data-act]')?.dataset.act;
    if (act) return action(act, t.closest('[data-act]'));
    const n = t.closest('[data-card]'); if (n) { if (UI.select) { UI.selected.has(n.dataset.card) ? UI.selected.delete(n.dataset.card) : UI.selected.add(n.dataset.card); return renderSide(); } return openCard(n.dataset.card); }
    const qn = t.closest('[data-quiz]'); if (qn) return quizOverview(qn.dataset.quiz);
  });
  $('.e-side').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.e-node')) { e.preventDefault(); e.target.click(); } });
  $('.e-search').oninput = e => { UI.search = e.target.value; renderSide(); };
  $('.e-mtop').onclick = e => { if (e.target.closest('[data-act="openSide"]')) openSide(); else if (e.target.closest('[data-act="reviewMode"]')) setReviewMode(!S.ui.reviewMode); };
  $('.e-scrim').onclick = closeSide;
  function openSide() { root.classList.add('side-open'); $('.e-scrim').hidden = false; }
  function closeSide() { root.classList.remove('side-open'); $('.e-scrim').hidden = true; }
  function action(act, el) {
    if (act === 'new') return newCard(curTopic() === 'all' ? null : curTopic());
    if (act === 'newFolder') return curTopic() === 'all' ? pickTopic('New folder: which topic?', id => newFolder(id, null)) : newFolder(curTopic(), null);
    if (act === 'closeSide') return closeSide();
    if (act === 'reviewMode') return setReviewMode(!S.ui.reviewMode);
    if (act === 'select') { UI.select = !UI.select; if (!UI.select) UI.selected.clear(); return renderSide(); }
    if (act === 'selAll') { listed().forEach(c => UI.selected.add(c.id)); return renderSide(); }
    if (act === 'selReview') return startReview([...UI.selected], `${UI.selected.size} selected card${UI.selected.size === 1 ? '' : 's'}`);
    if (act === 'selQuiz') return quizSetup([...UI.selected], `${UI.selected.size} selected card${UI.selected.size === 1 ? '' : 's'}`);
    if (act === 'export') return exportData();
    if (act === 'import') return importData();
  }

  /* ---------- drag cards into folders (mouse or pen; on phones use ⋯ > Move to…) ---------- */
  let PD = null, noClick = false;
  function dropAt(x, y) {
    const el = document.elementFromPoint(x, y), n = el && el.closest('.e-list [data-drop]');
    if (!n) return null;
    const [t, fid] = n.dataset.drop.split('|');
    return { t, fid: fid || null, key: n.dataset.drop, node: $(`.e-list [data-toggle="${fid || 'T:' + t}"]`) || (fid ? n : null) };
  }
  function lightUp(d) { $$('.e-list .drop-on').forEach(n => n.classList.remove('drop-on')); if (d && d.node) d.node.classList.add('drop-on'); }
  function markDrag() { if (!PD || !PD.started) return; $$('.e-list [data-card]').forEach(n => { if (PD.ids.includes(n.dataset.card)) n.classList.add('dragging'); }); PD.target = dropAt(PD.mx, PD.my); lightUp(PD.target); }
  function endDrag() {
    if (!PD) return;
    clearTimeout(PD.openT); cancelAnimationFrame(PD.raf);
    if (PD.ghost) PD.ghost.remove();
    root.classList.remove('e-dragging');
    $$('.e-list .drop-on, .e-list .dragging').forEach(n => n.classList.remove('drop-on', 'dragging'));
    PD = null;
  }
  $('.e-list').addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    const n = e.target.closest('[data-card]');
    if (!n || e.target.closest('.e-more, input')) return;
    PD = { id: n.dataset.card, x: e.clientX, y: e.clientY, started: false, target: null };
  });
  document.addEventListener('pointermove', e => {
    if (!PD) return;
    if (!PD.started) {
      if (Math.hypot(e.clientX - PD.x, e.clientY - PD.y) < 6) return;
      PD.started = true;
      PD.ids = UI.select && UI.selected.has(PD.id) ? [...UI.selected].filter(card) : [PD.id];
      PD.ghost = document.createElement('div'); PD.ghost.className = 'e-ghost';
      PD.ghost.textContent = PD.ids.length > 1 ? `${PD.ids.length} cards` : untitled(card(PD.id));
      root.appendChild(PD.ghost); root.classList.add('e-dragging');
      window.getSelection()?.removeAllRanges();
    }
    e.preventDefault();
    PD.mx = e.clientX; PD.my = e.clientY;
    PD.ghost.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 10}px)`;
    markDrag();
    const d = PD.target;
    if ((d && d.key) !== PD.lastKey) {
      PD.lastKey = d && d.key; clearTimeout(PD.openT);
      const k = d && (d.fid || 'T:' + d.t);
      if (k && d.node && (k.startsWith('T:') ? S.ui.expanded[k] === false : !S.ui.expanded[k])) PD.openT = setTimeout(() => { if (!PD) return; S.ui.expanded[k] = true; renderSide(); }, 600);
    }
    const side = $('.e-side'), r = side.getBoundingClientRect();
    cancelAnimationFrame(PD.raf);
    const edge = e.clientY < r.top + 40 ? -8 : e.clientY > r.bottom - 40 ? 8 : 0;
    if (edge) { const step = () => { if (!PD) return; side.scrollTop += edge; PD.raf = requestAnimationFrame(step); }; PD.raf = requestAnimationFrame(step); }
  });
  document.addEventListener('pointerup', e => {
    if (!PD) return;
    const started = PD.started, ids = PD.ids, d = started ? dropAt(e.clientX, e.clientY) : null;
    endDrag();
    if (!started) return;
    noClick = true; setTimeout(() => { noClick = false; }, 0);
    if (!d) return;
    const moving = ids.map(card).filter(c => c && !(c.topic === d.t && cardFolder(c) === d.fid));
    if (!moving.length) return;
    moveCards(moving, d.t, d.fid); save(); renderAll();
    const where = d.fid ? folderPath(d.fid).join(' / ') : topic(d.t).name;
    setTimeout(() => status(`Moved ${moving.length === 1 ? '“' + untitled(moving[0]) + '”' : moving.length + ' cards'} to ${where}`), 700);
  });
  document.addEventListener('pointercancel', endDrag);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && PD) endDrag(); });
  $('.e-side').addEventListener('click', e => { if (noClick) { e.stopPropagation(); e.preventDefault(); noClick = false; } }, true);
  $('.e-list').addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('[data-card]')) e.preventDefault(); });

  /* ---------- cards ---------- */
  function newBlock(kind, heading) { if (kind === 'draw') return { id: uid(), kind: 'draw', heading: heading || 'Worked example', h: 500, strokes: [] }; return kind === 'eq' ? { id: uid(), kind: 'eq', heading: heading || '', latex: '' } : { id: uid(), kind: 'text', heading: heading || 'Notes', body: '' }; }
  function newCard(topicId, folderId) {
    const t = topicId || (curTopic() !== 'all' ? curTopic() : null);
    if (!t) return pickTopic('New card: which topic?', id => newCard(id));
    if (folderId === undefined) {   // + New card: goes in the folder of the card that is open, if it's in this topic
      const cur = UI.view.type === 'card' && card(UI.view.id);
      folderId = cur && cur.topic === t ? cardFolder(cur) : null;
    }
    const c = { id: uid(), topic: t, folderId: folderId || null, title: '', tags: [], blocks: [newBlock('eq'), newBlock('text')], vars: [], varIgnore: [], created: Date.now(), updated: Date.now() };
    if (folderId) openParents(folderId); S.ui.expanded['T:' + t] = true;
    S.cards.push(c); save(); openCard(c.id, true);
  }
  function newFolder(t, parentId) {
    ask(parentId ? `New folder inside “${esc(fol(parentId).name)}”` : `New folder in ${esc(topic(t).name)}`, '', name => {
      const f = { id: uid(), topic: t, parentId: parentId || null, name, created: Date.now(), updated: Date.now() };
      S.folders.push(f); openParents(f.id); S.ui.expanded['T:' + t] = true;
      save(); renderAll();
    });
  }
  // every place a card or folder can go: a topic's top level, or one of its folders
  function locationOptions(cur, skip) {
    const no = skip ? new Set(descFolders(skip)) : new Set();
    let html = '';
    for (const t of D.TOPICS) {
      html += `<option value="${t.id}|" ${cur === t.id + '|' ? 'selected' : ''}>${esc(t.name)}</option>`;
      const walk = (pid, d) => subfolders(t.id, pid).forEach(f => {
        if (no.has(f.id)) return;
        const v = t.id + '|' + f.id;
        html += `<option value="${v}" ${cur === v ? 'selected' : ''}>${'\u00a0\u00a0'.repeat(d)}${esc(t.short || t.name)} / ${esc(folderPath(f.id).join(' / '))}</option>`;
        walk(f.id, d + 1);
      });
      walk(null, 1);
    }
    return html;
  }
  function moveCards(cs, t, folderId) {
    for (const c of cs) {
      const topicChanged = c.topic !== t;
      c.topic = t; c.folderId = folderId || null; c.updated = Date.now();
      if (topicChanged) refreshSuggestions(c);
    }
    if (folderId) openParents(folderId); S.ui.expanded['T:' + t] = true;
  }
  function moveFolder(f, t, parentId) {
    const ids = new Set(descFolders(f.id));
    if (parentId && ids.has(parentId)) return;
    f.parentId = parentId || null;
    S.folders.forEach(x => { if (ids.has(x.id)) { x.topic = t; x.updated = Date.now(); } });
    S.cards.forEach(c => { if (ids.has(c.folderId) && c.topic !== t) { c.topic = t; c.updated = Date.now(); refreshSuggestions(c); } });
    openParents(f.id); S.ui.expanded['T:' + t] = true;
  }
  function deleteFolder(f) {
    const ids = new Set(descFolders(f.id)), cs = S.cards.filter(c => ids.has(cardFolder(c))), n = cs.length;
    const doIt = () => {
      const now = Date.now();
      S.cards = S.cards.filter(c => !cs.includes(c)); S.folders = S.folders.filter(x => !ids.has(x.id));
      cs.forEach(c => S.deleted.push({ id: c.id, at: now })); ids.forEach(id => S.deleted.push({ id, at: now }));
      if (UI.view.type === 'card' && !card(UI.view.id)) UI.view = { type: 'home' };
      save(); renderAll();
    };
    if (!n && ids.size === 1) return doIt();
    confirmBox('Delete folder and its cards?', `“${esc(f.name)}” contains <b>${n} card${n === 1 ? '' : 's'}</b>${ids.size > 1 ? ' and ' + (ids.size - 1) + ' subfolder' + (ids.size > 2 ? 's' : '') : ''}. They will all be deleted.`, 'Delete folder', doIt);
  }
  function pickTopic(title, run) {
    modal(`<h2>${title}</h2><div class="e-pick">${D.TOPICS.map(t => `<button data-t="${t.id}">${esc(t.name)}</button>`).join('')}</div><div class="e-row"><button data-x>Cancel</button></div>`,
      (b, close) => { $('[data-x]', b).onclick = close; $$('[data-t]', b).forEach(x => x.onclick = () => { close(); run(x.dataset.t); }); });
  }
  function moveDialog(kind, obj) {
    const cur = kind === 'card' ? obj.topic + '|' + (cardFolder(obj) || '') : obj.topic + '|' + (obj.parentId || '');
    modal(`<h2>Move ${kind === 'card' ? 'card' : 'folder'}</h2><p class="fine">${esc(kind === 'card' ? untitled(obj) : obj.name)}</p>
      <select class="e-dest" aria-label="Move to">${locationOptions(cur, kind === 'folder' ? obj.id : null)}</select>
      <div class="e-row"><button data-x>Cancel</button><button class="primary" data-ok>Move</button></div>`, (b, close) => {
      $('[data-x]', b).onclick = close;
      $('[data-ok]', b).onclick = () => {
        const [t, fid] = $('.e-dest', b).value.split('|'); close();
        if (kind === 'card') moveCards([obj], t, fid || null); else moveFolder(obj, t, fid || null);
        save(); renderAll();
      };
    });
  }
  function duplicate(c) {
    const d = JSON.parse(JSON.stringify(c)); d.id = uid(); d.title = (c.title || 'Untitled card') + ' (copy)'; d.created = d.updated = Date.now(); delete d.sample;
    d.blocks.forEach(b => b.id = uid()); S.cards.push(d); save(); openCard(d.id);
  }
  function deleteCard(c) {
    confirmBox('Delete card?', `“${esc(untitled(c))}” will be deleted. Saved quizzes keep their questions.`, 'Delete', () => {
      S.cards = S.cards.filter(x => x !== c); S.deleted.push({ id: c.id, at: Date.now() }); UI.selected.delete(c.id);
      if (UI.view.id === c.id) UI.view = { type: 'home' };
      save(); renderAll();
    });
  }
  function openCard(id, focusTitle, force) {
    if (!card(id)) return;
    if (S.ui.reviewMode && !focusTitle && !force) return reviewFrom(id);
    UI.view = { type: 'card', id }; S.ui.lastCardId = id; save(); closeSide(); renderSide(); renderView();
    if (focusTitle) setTimeout(() => $('.e-title')?.focus(), 30);
  }

  /* ---------- symbol bar ---------- */
  const symCache = new Map();
  function symFace(l) {
    if (!symCache.has(l)) symCache.set(l, M.render(l.replace(/#[?0@]/g, '\\square')));
    return symCache.get(l);
  }
  const symBtns = (list, set) => list.map((s, i) => `<button type="button" class="e-sym" data-set="${set}" data-i="${i}" title="${esc(s[1])}" aria-label="Insert ${esc(s[1])}">${symFace(s[0])}</button>`).join('');
  function symbarHTML(c) {
    const set = S.ui.symSet && D.SETS[S.ui.symSet] && S.ui.symSetFor === c.id ? S.ui.symSet : c.topic;
    return `<div class="e-symbar ${S.ui.symClosed ? 'closed' : ''}" role="toolbar" aria-label="Insert a symbol">
      <div class="e-symrow">${symBtns(D.COMMON, 'common')}</div>
      <div class="e-symset"><label><span class="fine">Topic symbols</span> <select class="e-setpick" aria-label="Topic symbol set">${D.TOPICS.map(t => `<option value="${t.id}" ${t.id === set ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
        <span class="e-symhint fine" role="status"></span><button type="button" class="mini e-symtoggle" aria-expanded="${!S.ui.symClosed}">${S.ui.symClosed ? 'Show' : 'Hide'} topic symbols</button></div>
      <div class="e-symrow e-symrow2" data-for="${set}">${symBtns(D.SETS[set] || [], set)}</div></div>`;
  }
  let lastTarget = null;   // the box you were typing in, so a symbol goes there
  root.addEventListener('focusin', e => {
    const t = e.target;
    if (t.closest && t.closest('.e-card') && (t.matches('math-field, textarea, input[type=text]'))) lastTarget = { el: t, id: t.dataset.bid || t.dataset.role || null, mf: t.tagName === 'MATH-FIELD', start: null, end: null };
  });
  root.addEventListener('focusout', e => { if (lastTarget && e.target === lastTarget.el && !lastTarget.mf) { lastTarget.start = e.target.selectionStart; lastTarget.end = e.target.selectionEnd; } });
  function insertSym(entry) {
    let el = lastTarget && document.contains(lastTarget.el) ? lastTarget.el : null;
    if (!el && lastTarget && lastTarget.id) el = $(`[data-bid="${lastTarget.id}"], [data-role="${lastTarget.id}"]`);
    if (!el) el = $('.e-card math-field');
    if (!el) { const h = $('.e-symhint'); if (h) { h.textContent = 'Click in a box first, then tap a symbol.'; setTimeout(() => h.textContent = '', 3000); } return; }
    if (el.tagName === 'MATH-FIELD') {
      el.focus();
      el.insert(entry[0], { format: 'latex', selectionMode: /#\?/.test(entry[0]) ? 'placeholder' : 'after', focus: true });
      el.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      const text = entry[2] || '$' + entry[0].replace(/#[?0@]/g, '') + '$';
      const focused = document.activeElement === el, mem = lastTarget && lastTarget.el === el && lastTarget.start != null;
      const a = focused ? el.selectionStart : mem ? lastTarget.start : el.value.length;
      const b = focused ? el.selectionEnd : mem ? (lastTarget.end ?? a) : a;
      if (!focused) el.focus({ preventScroll: true });
      el.setRangeText(text, a, Math.max(a, b), 'end');
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
  root.addEventListener('pointerdown', e => { if (e.target.closest('.e-sym, [data-bact="step"], [data-bact="label"]')) e.preventDefault(); });
  root.addEventListener('mousedown', e => { if (e.target.closest('[data-bact="step"], [data-bact="label"]')) e.preventDefault(); });   // keep the cursor where it is
  root.addEventListener('click', e => {
    const b = e.target.closest('.e-sym'); if (!b) return;
    const list = b.dataset.set === 'common' ? D.COMMON : D.SETS[b.dataset.set];
    if (list && list[+b.dataset.i]) insertSym(list[+b.dataset.i]);
  });

  /* ---------- card editor ---------- */
  const eqLatex = c => c.blocks.filter(b => b.kind === 'eq').map(b => b.latex);
  // Keep the Variables list in step with the equations. Returns true if the list of symbols changed.
  function syncVars(c) {
    const syms = M.symbolsIn(eqLatex(c)).filter(s => !c.varIgnore.includes(s));
    const before = c.vars.map(v => v.sym + (v.gone ? '!' : '')).join('|');
    const keep = [];
    for (const s of syms) {
      let v = c.vars.find(x => x.sym === s);
      if (!v) { const sg = M.suggest(s, c.topic); v = { sym: s, meaning: sg ? sg[0] : '', unit: sg ? sg[1] : '', auto: true, known: !!sg }; }
      delete v.gone; keep.push(v);
    }
    for (const v of c.vars) if (!syms.includes(v.sym) && !v.auto && (v.meaning || v.unit) && !c.varIgnore.includes(v.sym)) { v.gone = true; keep.push(v); }
    c.vars = keep;
    return before !== c.vars.map(v => v.sym + (v.gone ? '!' : '')).join('|');
  }
  function refreshSuggestions(c) {
    for (const v of c.vars) if (v.auto) { const sg = M.suggest(v.sym, c.topic); v.meaning = sg ? sg[0] : ''; v.unit = sg ? sg[1] : ''; v.known = !!sg; }
  }
  function varsHTML(c) {
    const rows = c.vars.map((v, i) => `<tr class="${v.auto ? 'auto' : ''} ${v.gone ? 'gone' : ''} ${!v.meaning ? 'blank' : ''}" data-v="${i}">
        <td class="e-vsym">${M.render(v.sym)}</td>
        <td><input type="text" data-role="vm-${i}" data-vm="${i}" value="${esc(v.meaning)}" placeholder="What is this? e.g. force" aria-label="Meaning of ${esc(v.sym)}"></td>
        <td><input type="text" data-role="vu-${i}" data-vu="${i}" value="${esc(v.unit)}" placeholder="unit" aria-label="Unit of ${esc(v.sym)}"></td>
        <td><button class="mini e-vx" data-vx="${i}" title="${v.gone ? 'Remove' : 'Not a variable: hide it'}" aria-label="Hide ${esc(v.sym)}">✕</button></td></tr>`).join('');
    return `<h3>Variables</h3>
      <p class="fine">Filled in from the symbols in your equations. Grey ones are suggestions for ${esc(topicName(c.topic))}: change any of them. Blank ones need you to say what they are. ✕ hides a symbol that isn't a variable, such as a unit typed as letters (the unit buttons in the topic symbols are never listed).</p>
      ${c.vars.length ? `<table class="e-vtable"><thead><tr><th>Symbol</th><th>Meaning</th><th>Unit</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="fine"><i>No variables yet. Type an equation above and they appear here.</i></p>'}
      ${c.varIgnore.length ? `<p class="fine">Hidden: ${c.varIgnore.map((s, i) => `<button class="mini e-unhide" data-unhide="${i}" title="Show again">${M.render(s)} ↺</button>`).join(' ')}</p>` : ''}`;
  }
  function drawVars(c) {
    const box = $('.e-vars'); if (!box) return;
    const f = document.activeElement && box.contains(document.activeElement) ? document.activeElement.dataset.role : null;
    box.innerHTML = varsHTML(c);
    if (f) $(`[data-role="${f}"]`, box)?.focus();
  }
  function blockHTML(b, i, n) {
    return `<div class="e-block" data-block="${b.id}">
      <div class="e-bh"><input type="text" class="e-bhead" data-role="h-${b.id}" value="${esc(b.heading)}" placeholder="${b.kind === 'eq' ? 'Equations (title optional)' : 'Title (optional)'}" aria-label="Box title (optional)">${b.kind === 'eq' ? '' : `<span class="e-kind">${b.kind === 'draw' ? 'Sketch' : 'Notes'}</span>`}${b.kind === 'eq' ? '<button class="mini" data-bact="label" title="Put a label line above the line you are on">+ Label</button><button class="mini" data-bact="step" title="Start the next step on a new line (same as Enter)">↵ New line</button>' : ''}
        <button class="mini" data-bact="up" ${i ? '' : 'disabled'} aria-label="Move up">↑</button><button class="mini" data-bact="down" ${i < n - 1 ? '' : 'disabled'} aria-label="Move down">↓</button><button class="mini" data-bact="del" aria-label="Delete box">✕</button></div>
      <div class="e-bb">${b.kind === 'eq' || b.kind === 'draw' ? '' : `<textarea rows="3" data-bid="${b.id}" placeholder="Notes. Start a line with - for a bullet. Put maths between $ signs: $\\frac{P}{A}$">${esc(b.body)}</textarea><div class="e-npre"></div>`}</div>
      ${b.kind === 'draw' ? '<p class="e-hint fine">Draw with an Apple Pencil, a finger or the mouse. With the Pencil your hand can rest on the screen. To scroll, drag outside the box. The box grows as you reach the bottom.</p>' : ''}
      ${b.kind === 'eq' ? '<p class="e-hint fine">Enter = next step on a new line (the = signs line up) · <b>/</b> fraction · <b>^</b> power · <b>_</b> subscript · <b>sqrt</b> root · type <b>theta</b>, <b>Delta</b>, <b>pi</b>… · Tab moves across the = · Backspace at the start of a line joins it to the one above</p>' : ''}
    </div>`;
  }
  function folderOptions(c) {
    const cur = cardFolder(c) || '';
    let html = `<option value="" ${cur ? '' : 'selected'}>None (top of topic)</option>`;
    const walk = (pid, d) => subfolders(c.topic, pid).forEach(f => { html += `<option value="${f.id}" ${cur === f.id ? 'selected' : ''}>${'\u00a0\u00a0'.repeat(d)}${esc(f.name)}</option>`; walk(f.id, d + 1); });
    walk(null, 0);
    return html + '<option value="+">+ New folder…</option>';
  }
  function renderCard(v) {
    const c = card(UI.view.id); if (!c) { UI.view = { type: 'home' }; return renderView(); }
    $('.e-mtitle').textContent = untitled(c);
    syncVars(c);
    v.innerHTML = `<div class="e-card">
      <div class="e-cardbar"><label class="fine">Topic <select class="e-ctopic">${D.TOPICS.map(t => `<option value="${t.id}" ${t.id === c.topic ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
        <label class="fine">Folder <select class="e-cfolder">${folderOptions(c)}</select></label>
        <span class="e-spacer"></span><button data-cact="review">Review this card</button><button class="e-more2" data-cact="more" aria-label="More">⋯</button></div>
      ${c.sample ? '<p class="e-warn">Sample card written in advance for trying things out. Edit or delete it freely.</p>' : ''}
      <label class="e-lbl" for="eTitle">Front</label>
      <input type="text" id="eTitle" class="e-title" data-role="title" value="${esc(c.title)}" placeholder="Card title, e.g. Bernoulli equation" autocomplete="off">
      <input type="text" class="e-tags" data-role="tags" value="${esc((c.tags || []).join(', '))}" placeholder="Tags (optional), separated by commas" aria-label="Tags">
      <div class="e-lbl">Back</div>
      ${symbarHTML(c)}
      <div class="e-blocks">${c.blocks.map((b, i) => blockHTML(b, i, c.blocks.length)).join('')}</div>
      <div class="e-addrow"><button data-cact="addEq">+ Equation box</button><button data-cact="addText">+ Notes box</button><button data-cact="addDraw">+ Sketch box</button></div>
      <div class="e-vars"></div>
    </div>`;
    // equation editors: one per part, each part can have a label line above it
    c.blocks.forEach(b => {
      if (b.kind !== 'eq') return;
      const parts = M.partsOf(b).map(p => ({ label: p.label == null ? null : String(p.label), latex: p.latex || '' }));
      let t = null;
      const sync = () => {
        if (parts.some(p => p.label != null)) b.parts = parts; else delete b.parts;
        b.latex = parts.length === 1 ? parts[0].latex : M.joinParts(parts);
        clearTimeout(t); t = setTimeout(() => { if (syncVars(c)) drawVars(c); touch(c); }, 350);
      };
      const bb = $(`[data-block="${b.id}"] .e-bb`, v), fields = [];
      parts.forEach((p, i) => {
        if (p.label != null) {
          const row = document.createElement('div'); row.className = 'e-eqlrow';
          row.innerHTML = `<input type="text" class="e-eqlabel" data-role="lbl-${b.id}-${i}" placeholder="Label, e.g. Sum of moments about A" aria-label="Label for the equations below" value="${esc(p.label)}"><button class="mini" data-lx="${i}" title="Remove this label" aria-label="Remove label">✕</button>`;
          $('input', row).oninput = e => { p.label = e.target.value; sync(); };
          $('input', row).onkeydown = e => { if (e.key === 'Enter' || (e.key === 'ArrowDown')) { e.preventDefault(); fields[i].focus(); } };
          $('button', row).onclick = () => {   // label gone: these lines join the part above
            if (i > 0) { const prev = parts[i - 1]; prev.latex = M.joinParts([prev, p]); parts.splice(i, 1); } else p.label = null;
            b.latex = M.joinParts(parts); fields.forEach(f => f._gone = true); sync(); touch(c); renderCard(v);
          };
          bb.appendChild(row);
        }
        const mf = M.makeEditor(p.latex, val => { if (mf._gone || !mf.isConnected) return; p.latex = val; sync(); });   // a box being redrawn mustn't write back
        mf.dataset.bid = b.id + ':' + i; mf.dataset.part = i;
        mf.setAttribute('aria-label', (p.label || b.heading || 'Equations') + ', equation editor');
        mf.addEventListener('move-out', e => {   // arrow keys go on to the next or previous part
          const d = e.detail && e.detail.direction;
          const j = d === 'downward' || d === 'forward' ? i + 1 : d === 'upward' || d === 'backward' ? i - 1 : -1;
          if (j < 0 || j >= fields.length) return;
          e.preventDefault();
          const lab = $(`[data-role="lbl-${b.id}-${Math.max(i, j)}"]`, bb);
          if (j > i && lab) lab.focus(); else { fields[j].focus(); fields[j].position = j > i ? 0 : fields[j].lastOffset; }
        });
        mf.addEventListener('focusin', () => { bb._last = i; });
        fields.push(mf); bb.appendChild(mf);
      });
      bb._label = () => {   // + Label: a label above the line you're on (or a new labelled part at the end)
        let fi = fields.indexOf(document.activeElement);
        if (fi < 0 && bb._last != null && fields[bb._last]) fi = bb._last;
        let at;
        if (fi < 0) { parts.push({ label: '', latex: '' }); at = parts.length - 1; }
        else {
          const r = M.cursorRow(fields[fi]), rows = M.parse(fields[fi].value), p = parts[fi];
          p.latex = fields[fi].value;
          if (r === 0 || rows.length < 2) { if (p.label == null) p.label = ''; at = fi; }
          else {
            const rest = rows.slice(r).map(x => x.slice());
            // a line that only continued the one above ("= ...") starts fresh under its label
            if (!rest[0][0].trim() && /^\s*=/.test(rest[0][1])) rest[0] = ['', rest[0][1].replace(/^\s*=/, '')];
            const nl = rest.every(x => !x[0].trim() && !x[1].trim()) ? '' : M.normalize(M.build(rest));
            parts.splice(fi + 1, 0, { label: '', latex: nl }); p.latex = M.build(rows.slice(0, r)); at = fi + 1;
          }
        }
        fields.forEach(f => f._gone = true); sync(); touch(c); renderCard(v);
        setTimeout(() => { const el = $(`[data-role="lbl-${b.id}-${at}"]`); el && (el.focus(), el.scrollIntoView({ block: 'center' })); }, 30);
      };
    });
    // sketch boxes
    const sp = S.ui.sketch = Object.assign({ tool: 'pen', ink: 0, size: 1 }, S.ui.sketch || {});
    Object.defineProperty(sp, 'save', { value: save, enumerable: false, configurable: true });
    c.blocks.forEach(b => {
      if (b.kind !== 'draw') return;
      $(`[data-block="${b.id}"] .e-bb`, v).appendChild(window.EngSketch.makeEditor(b, sp, () => touch(c)));
    });
    // notes boxes
    $$('.e-bb textarea', v).forEach(ta => {
      const b = c.blocks.find(x => x.id === ta.dataset.bid), pre = ta.nextElementSibling;
      const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.max(70, ta.scrollHeight + 2) + 'px'; };
      const show = () => { pre.innerHTML = /\$[^$\n]+\$/.test(b.body) ? `<span class="fine">Preview:</span> ${M.renderNotes(b.body)}` : ''; };
      ta.oninput = () => { b.body = ta.value; grow(); show(); touch(c); };
      ta.onkeydown = e => {   // Enter on a "- " line starts the next bullet
        if (e.key !== 'Enter' || e.shiftKey) return;
        const p = ta.selectionStart, line = ta.value.slice(0, p).split('\n').pop(), m = line.match(/^(\s*)([-*•])\s/);
        if (!m) return;
        e.preventDefault();
        if (line.trim() === m[2]) { ta.setRangeText('', p - line.length, p, 'end'); }
        else ta.setRangeText('\n' + m[1] + m[2] + ' ', p, ta.selectionEnd, 'end');
        ta.dispatchEvent(new Event('input'));
      };
      requestAnimationFrame(grow); show();
    });
    drawVars(c);
    // wiring
    const title = $('.e-title', v);
    title.oninput = () => { c.title = title.value; $('.e-mtitle').textContent = untitled(c); touch(c); clearTimeout(title._t); title._t = setTimeout(renderSide, 400); };
    title.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('.e-card math-field')?.focus(); } };
    $('.e-tags', v).onchange = e => { c.tags = e.target.value.split(',').map(x => x.trim()).filter(Boolean); touch(c); };
    $('.e-ctopic', v).onchange = e => { c.topic = e.target.value; c.folderId = null; S.ui.symSet = null; refreshSuggestions(c); touch(c); renderAll(); };
    $('.e-cfolder', v).onchange = e => {
      const val = e.target.value;
      if (val === '+') {
        e.target.value = cardFolder(c) || '';
        return ask(`New folder in ${esc(topic(c.topic).name)}`, '', name => {
          const f = { id: uid(), topic: c.topic, parentId: null, name, created: Date.now(), updated: Date.now() };
          S.folders.push(f); moveCards([c], c.topic, f.id); save(); renderSide(); $('.e-cfolder').innerHTML = folderOptions(c);
        });
      }
      moveCards([c], c.topic, val || null); save(); renderSide();
    };
    $('.e-setpick', v).onchange = e => {
      S.ui.symSet = e.target.value; S.ui.symSetFor = c.id; save();
      const row = $('.e-symrow2', v); row.dataset.for = e.target.value; row.innerHTML = symBtns(D.SETS[e.target.value] || [], e.target.value);
    };
    $('.e-symtoggle', v).onclick = e => { S.ui.symClosed = !S.ui.symClosed; save(); $('.e-symbar', v).classList.toggle('closed', S.ui.symClosed); e.target.textContent = (S.ui.symClosed ? 'Show' : 'Hide') + ' topic symbols'; e.target.setAttribute('aria-expanded', !S.ui.symClosed); };
    $$('.e-bhead', v).forEach(i => i.oninput = () => { const b = c.blocks.find(x => x.id === i.closest('[data-block]').dataset.block); b.heading = i.value; touch(c); });
    v.onclick = e => {
      const ca = e.target.closest('[data-cact]')?.dataset.cact;
      if (ca === 'review') return startReview([c.id], untitled(c));
      if (ca === 'more') return cardMenu(e.target.closest('[data-cact]'), c);
      if (ca === 'addEq' || ca === 'addText' || ca === 'addDraw') {
        const b = newBlock(ca === 'addEq' ? 'eq' : ca === 'addDraw' ? 'draw' : 'text'); c.blocks.push(b); touch(c); renderCard(v);
        setTimeout(() => { const el = $(`[data-block="${b.id}"] math-field, [data-block="${b.id}"] textarea`); el && el.focus(); $(`[data-block="${b.id}"]`)?.scrollIntoView({ block: 'center' }); }, 30);
        return;
      }
      const ba = e.target.closest('[data-bact]');
      if (ba) {
        const id = ba.closest('[data-block]').dataset.block, i = c.blocks.findIndex(x => x.id === id), b = c.blocks[i];
        if (ba.dataset.bact === 'label') { const bbx = $(`[data-block="${id}"] .e-bb`, v); return bbx && bbx._label && bbx._label(); }
        if (ba.dataset.bact === 'step') { const mf = $$(`[data-block="${id}"] math-field`, v).find(x => x === document.activeElement) || $$(`[data-block="${id}"] math-field`, v).pop(); if (mf) { if (document.activeElement !== mf) { mf.focus(); mf.position = mf.lastOffset; } M.newStep(mf); } return; }
        if (ba.dataset.bact === 'del') {
          const empty = b.kind === 'eq' ? M.isBlank(b.latex) && !(b.parts || []).some(p => (p.label || '').trim()) : b.kind === 'draw' ? window.EngSketch.isBlank(b) : !(b.body || '').trim();
          const go = () => { c.blocks.splice(i, 1); syncVars(c); touch(c); renderCard(v); };
          return empty ? go() : confirmBox('Delete this box?', `“${esc(b.heading || 'Untitled')}” and everything in it will be deleted.`, 'Delete', go);
        }
        const j = ba.dataset.bact === 'up' ? i - 1 : i + 1; if (j < 0 || j >= c.blocks.length) return;
        [c.blocks[i], c.blocks[j]] = [c.blocks[j], c.blocks[i]]; syncVars(c); touch(c); renderCard(v); return;
      }
      const vx = e.target.closest('[data-vx]');
      if (vx) { const vv = c.vars[+vx.dataset.vx]; if (!vv.gone) c.varIgnore.push(vv.sym); c.vars.splice(+vx.dataset.vx, 1); syncVars(c); touch(c); drawVars(c); return; }
      const un = e.target.closest('[data-unhide]');
      if (un) { c.varIgnore.splice(+un.dataset.unhide, 1); syncVars(c); touch(c); drawVars(c); }
    };
    $('.e-vars', v).oninput = e => {
      const t = e.target, i = +(t.dataset.vm ?? t.dataset.vu), vv = c.vars[i]; if (!vv) return;
      if (t.dataset.vm != null) vv.meaning = t.value; else vv.unit = t.value;
      vv.auto = false; t.closest('tr').classList.remove('auto'); t.closest('tr').classList.toggle('blank', !vv.meaning); touch(c);
    };
  }

  /* ---------- read-only card (review, quiz sources) ---------- */
  function backHTML(c, hiBlock) {
    const blocks = c.blocks.filter(b => b.kind === 'eq' ? !M.isBlank(b.latex) : b.kind === 'draw' ? !window.EngSketch.isBlank(b) : (b.body || '').trim());
    const vars = (c.vars || []).filter(v => !v.gone && (v.meaning || v.unit));
    if (!blocks.length && !vars.length) return '<p class="fine">Nothing on the back of this card yet.</p>';
    return blocks.map(b => `<section class="e-rblock ${b.id === hiBlock ? 'hi' : ''}">${(b.heading || '').trim() ? `<h4>${esc(b.heading)}</h4>` : ''}${b.kind === 'eq' ? M.renderParts(b) : b.kind === 'draw' ? window.EngSketch.render(b) : `<div class="e-notes">${M.renderNotes(b.body)}</div>`}</section>`).join('') +
      (vars.length ? `<section class="e-rblock"><h4>Variables</h4><ul class="e-rvars">${vars.map(v => `<li>${M.render(v.sym)} = ${esc(v.meaning || '?')}${v.unit ? ` <span class="muted">(${esc(v.unit)})</span>` : ''}</li>`).join('')}</ul></section>` : '');
  }
  function preview(c, blockId) {
    modal(`<h2>${esc(untitled(c))}</h2><p class="fine">${esc(topicName(c.topic))}</p><div class="e-pv">${backHTML(c, blockId)}</div>
      <div class="e-row"><button data-go>${UI.view.type === 'quiz' ? 'Go to card (leaves quiz)' : 'Open card'}</button><button class="primary" data-x autofocus>${UI.view.type === 'quiz' ? 'Back to question' : 'Close'}</button></div>`,
      (b, close) => { $('[data-x]', b).onclick = close; $('[data-go]', b).onclick = () => { close(); openCard(c.id); }; });
  }

  /* ---------- review ---------- */
  let RV = null;
  /* ---------- review mode: one switch for the whole Engineering side ---------- */
  // Cards in the order the sidebar shows them: each folder's subfolders and cards, then the loose cards.
  function orderedIds(t, pid) {
    if (t === 'all') return D.TOPICS.flatMap(x => orderedIds(x.id, null));
    return subfolders(t, pid).flatMap(f => orderedIds(t, f.id)).concat(cardsIn(t, pid).map(c => c.id));
  }
  const scopeLabel = () => curTopic() === 'all' ? 'All topics' : topic(curTopic()).name;
  function reviewScope(startId) {
    const ids = orderedIds(curTopic(), null);
    if (!ids.length) { UI.view = { type: 'home' }; renderAll(); return; }
    startReview(ids, scopeLabel());
    if (startId && ids.includes(startId)) { RV.i = ids.indexOf(startId); renderView(); }
  }
  function reviewFrom(id) {
    if (UI.view.type === 'review' && RV && RV.i < RV.ids.length && RV.ids.includes(id)) { RV.i = RV.ids.indexOf(id); RV.flipped = false; closeSide(); renderSide(); return renderView(); }
    const c = card(id);
    if (curTopic() !== 'all' && c.topic !== curTopic()) { S.ui.topic = c.topic; save(); renderTopics(); }
    reviewScope(id);
  }
  function paintReviewMode() {
    const on = !!S.ui.reviewMode;
    root.classList.toggle('e-rm', on);
    $$('.e-rmode').forEach(b => { b.setAttribute('aria-checked', on); b.classList.toggle('on', on); });
  }
  function setReviewMode(on) {
    S.ui.reviewMode = !!on; UI.select = false; UI.selected.clear(); save(); paintReviewMode();
    if (on) {
      const cur = UI.view.type === 'card' ? UI.view.id : null;
      if (UI.view.type !== 'review') reviewScope(cur); else renderSide();
      status('Review mode on: tap a topic, folder or card to study it');
    } else {
      const cur = UI.view.type === 'review' && RV && RV.ids[Math.min(RV.i, RV.ids.length - 1)];
      if (cur && card(cur)) openCard(cur, false, true); else { UI.view = { type: 'home' }; renderAll(); }
      status('Review mode off: editing is back');
    }
  }
  function startReview(ids, label) {
    ids = ids.filter(card); if (!ids.length) return;
    RV = { ids, i: 0, flipped: false, label, marks: {} };
    UI.view = { type: 'review' }; closeSide(); renderSide(); renderView();
  }
  function renderReview(v) {
    $('.e-mtitle').textContent = 'Review';
    if (RV.i >= RV.ids.length) {
      const again = RV.ids.filter(id => RV.marks[id] === 'again');
      v.innerHTML = `<div class="e-panel"><h2>Review done: ${esc(RV.label)}</h2><p>${RV.ids.length - again.length} got it · ${again.length} to go over again</p>
        <div class="e-row left">${again.length ? '<button class="primary" data-r="again">Review the ones to go over</button>' : ''}<button data-r="restart">Start over</button>${S.ui.reviewMode ? '' : '<button data-r="home">Done</button>'}</div></div>`;
      v.onclick = e => { const r = e.target.closest('[data-r]')?.dataset.r; if (r === 'again') startReview(again, RV.label + ' (again)'); else if (r === 'restart') startReview(RV.ids, RV.label); else if (r === 'home') { UI.view = { type: 'home' }; renderAll(); } };
      return;
    }
    const c = card(RV.ids[RV.i]); if (!c) { RV.ids.splice(RV.i, 1); return renderReview(v); }
    v.innerHTML = `<div class="e-review">
      <div class="e-rtop"><span><b>${RV.i + 1} of ${RV.ids.length}</b> <span class="muted">· ${esc(RV.label)}</span></span><span><button class="mini" data-r="shuffle">Shuffle</button> <button class="mini" data-r="edit">Edit card</button> <button class="mini" data-r="end">End</button></span></div>
      <div class="e-flash ${RV.flipped ? 'back' : ''}" data-r="flip" tabindex="0" aria-label="Card. Press space to flip.">
        ${RV.flipped ? `<div class="e-rtitle small">${esc(untitled(c))}</div>${backHTML(c)}` : `<div class="e-rtopic fine">${esc(topicName(c.topic))}</div><div class="e-rtitle">${esc(untitled(c))}</div><p class="fine">Recall the equations and what each symbol means, then flip.</p>`}
      </div>
      <div class="e-row center"><button data-r="prev" ${RV.i ? '' : 'disabled'}>← Back</button>${RV.flipped ? '<button data-r="again">Go over again</button><button class="primary" data-r="got">Got it</button>' : '<button class="primary" data-r="flip">Flip (space)</button>'}<button data-r="next">Skip →</button></div></div>`;
    v.onclick = e => {
      const r = e.target.closest('[data-r]')?.dataset.r; if (!r) return;
      if (r === 'flip') { RV.flipped = !RV.flipped; }
      else if (r === 'next') { RV.i++; RV.flipped = false; }
      else if (r === 'prev') { RV.i = Math.max(0, RV.i - 1); RV.flipped = false; }
      else if (r === 'got' || r === 'again') { RV.marks[c.id] = r; RV.i++; RV.flipped = false; }
      else if (r === 'shuffle') { for (let k = RV.ids.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [RV.ids[k], RV.ids[j]] = [RV.ids[j], RV.ids[k]]; } RV.i = 0; RV.flipped = false; }
      else if (r === 'edit') return openCard(c.id);
      else if (r === 'end') RV.i = RV.ids.length;
      renderView();
    };
  }
  // keys for review; only when the Engineering side is showing and nobody is typing
  addEventListener('keydown', e => {
    if (!document.body.classList.contains('mode-eng') || UI.view.type !== 'review' || !RV || RV.i >= RV.ids.length) return;
    if (e.target.closest && e.target.closest('input,textarea,select,math-field') || !$('.e-modal').hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    const b = k => $(`.e-view [data-r="${k}"]`);
    if (e.key === ' ') { e.preventDefault(); e.stopPropagation(); b('flip')?.click(); }
    else if (e.key === 'ArrowRight') { e.stopPropagation(); (b('got') || b('next'))?.click(); }
    else if (e.key === 'ArrowLeft') { e.stopPropagation(); b('prev')?.click(); }
  }, true);

  /* ---------- quizzes ---------- */
  let QS = null, QZ = null;
  const hasContent = c => c.blocks.some(b => b.kind === 'eq' ? !M.isBlank(b.latex) : (b.body || '').trim());
  function quizSetup(ids, label) {
    const pr = S.ui.quizPrefs = Object.assign({ types: ['mc', 'num'], diff: { mc: 3, sata: 3, num: 3 }, count: 10 }, S.ui.quizPrefs || {});
    QS = { ids: ids.filter(card), off: new Set(), count: pr.count, types: pr.types.slice(), diff: { ...pr.diff }, label, reply: '', err: '' };
    UI.view = { type: 'quizsetup' }; closeSide(); renderSide(); renderView();
  }
  function renderQuizSetup(v) {
    $('.e-mtitle').textContent = 'Practice quiz';
    const use = QS.ids.filter(id => !QS.off.has(id)).map(card).filter(c => c && hasContent(c));
    const mk = () => use.length ? Q.buildPrompt(use, QS.count, { types: QS.types, diff: QS.diff }) : '';
    const remember = () => { S.ui.quizPrefs = { types: QS.types.slice(), diff: { ...QS.diff }, count: QS.count }; save(); };
    v.innerHTML = `<div class="e-session">
      <div class="e-panel"><h2>Practice quiz: ${esc(QS.label)}</h2>
        <p class="muted">These cards will be used. Untick any to leave out.</p>
        <div class="e-srclist">${QS.ids.length ? QS.ids.map(id => { const c = card(id); return `<label><input type="checkbox" data-src="${id}" ${QS.off.has(id) ? '' : 'checked'}> <span>${esc(untitled(c))} <span class="muted">· ${esc((topic(c.topic) || {}).short || '')}${hasContent(c) ? '' : ' · empty'}</span></span></label>`; }).join('') : '<p class="muted">No cards chosen.</p>'}</div>
        <label class="e-inline">Questions <select class="e-qcount">${[5, 10, 15, 20].map(n => `<option ${n === QS.count ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <p class="muted" style="margin:12px 0 4px">Question types (tick more than one to mix)</p>
        <div class="e-qtypes">${Object.entries(Q.TYPES).map(([k, l]) => { const on = QS.types.includes(k);
          return `<div class="e-qtype ${on ? 'on' : ''}"><label><input type="checkbox" data-type="${k}" ${on ? 'checked' : ''}> ${l}</label>
            ${on ? `<label class="e-slider">Difficulty <input type="range" min="1" max="5" value="${QS.diff[k]}" data-diff="${k}" aria-label="${l} difficulty"><output>${QS.diff[k]} · ${Q.LEVELS[QS.diff[k]]}</output></label>` : ''}</div>`; }).join('')}</div>
      </div>
      <div class="e-panel"><h2>Make the quiz with your Claude chat (free)</h2>
        ${use.length ? `<ol class="e-steps"><li><b>Copy the prompt</b> and paste it into a new chat at claude.ai.
            <div class="e-row left"><button class="primary" data-q="copy">Copy prompt</button><span class="muted e-cpmsg" role="status"></span></div>
            <details><summary>See the prompt</summary><textarea class="e-prompt" readonly rows="8">${esc(mk())}</textarea></details></li>
          <li><b>Paste Claude's whole reply here</b>, then save.
            <textarea class="e-reply" rows="6" placeholder="Paste Claude's reply here">${esc(QS.reply)}</textarea>
            <div class="e-row left"><button class="primary" data-q="save" ${QS.reply.trim() ? '' : 'disabled'}>Check and save quiz</button></div></li></ol>
          ${QS.err ? `<p class="danger">${esc(QS.err)}</p>` : ''}` : '<p class="muted">None of the chosen cards have equations or notes yet.</p>'}
      </div>
      <div class="e-panel"><h2><span class="e-badge">Sample</span> Try the quiz screens now</h2>
        <p>Opens a sample quiz written in advance (not from your cards), with sample cards added to Dynamics, Fluids, Strength of Materials and Economics. Delete them whenever you like.</p>
        <button data-q="sample">Open sample quiz</button></div></div>`;
    $$('[data-src]', v).forEach(i => i.onchange = () => { i.checked ? QS.off.delete(i.dataset.src) : QS.off.add(i.dataset.src); renderView(); });
    $('.e-qcount', v).onchange = e => { QS.count = +e.target.value; remember(); renderView(); };
    $$('[data-type]', v).forEach(x => x.onchange = () => { QS.types = Object.keys(Q.TYPES).filter(k => k === x.dataset.type ? x.checked : QS.types.includes(k)); if (!QS.types.length) QS.types = [x.dataset.type]; remember(); renderView(); });
    $$('[data-diff]', v).forEach(r => r.oninput = () => { QS.diff[r.dataset.diff] = +r.value; r.nextElementSibling.textContent = r.value + ' · ' + Q.LEVELS[+r.value]; const p = $('.e-prompt', v); if (p) p.value = mk(); remember(); });
    const rb = $('.e-reply', v);
    rb && (rb.oninput = () => { QS.reply = rb.value; $('[data-q="save"]', v).disabled = !rb.value.trim(); });
    v.onclick = async e => {
      const a = e.target.closest('[data-q]')?.dataset.q; if (!a) return;
      if (a === 'copy') {
        try { await navigator.clipboard.writeText(mk()); $('.e-cpmsg', v).textContent = 'Copied. Paste it into Claude.'; }
        catch (x) { const d = $('details', v); d.open = true; $('.e-prompt', v).select(); $('.e-cpmsg', v).textContent = 'Copy was blocked here. The prompt is selected below: press Ctrl+C or ⌘C.'; }
      } else if (a === 'save') {
        try {
          const out = Q.parseReply(rb.value, use);
          const notes = [out.shortfallReason, ...out.dropped].filter(Boolean).join(' ');
          const topics = [...new Set(use.map(c => c.topic))];
          const q = { id: uid(), name: QS.label + ' quiz', topic: topics.length === 1 ? topics[0] : 'mixed', topics, created: Date.now(), cardIds: use.map(c => c.id), requested: QS.count,
            shortfall: notes || (out.questions.length < QS.count ? `Claude wrote ${out.questions.length} of the ${QS.count} questions requested.` : null),
            questions: out.questions.map(x => ({ id: uid(), ...x })), attempts: [] };
          S.quizzes.push(q); QS.reply = ''; QS.err = ''; save(); quizOverview(q.id);
        } catch (x) { QS.err = x.message; renderView(); }
      } else if (a === 'sample') sampleQuiz();
    };
  }
  function ensureSamples() {
    const map = {};
    for (const sc of SAMPLE.cards) {
      let c = S.cards.find(x => x.sampleKey === sc.key);
      if (!c) {
        c = { id: uid(), sample: true, sampleKey: sc.key, topic: sc.topic, title: sc.title, tags: ['sample'], blocks: sc.blocks.map(b => ({ id: uid(), ...b })), vars: [], varIgnore: [], created: Date.now(), updated: Date.now() };
        syncVars(c); S.cards.push(c);
      }
      map[sc.key] = c;
    }
    return map;
  }
  function sampleQuiz() {
    const map = ensureSamples();
    const q = { id: uid(), name: 'Sample quiz (not from your cards)', sample: true, topic: 'mixed', topics: [...new Set(SAMPLE.cards.map(c => c.topic))], created: Date.now(), requested: SAMPLE.questions.length,
      questions: SAMPLE.questions.map(x => { const c = map[x.src[0]], b = c.blocks[x.src[1]] || c.blocks[0];
        return { id: uid(), type: x.type, stem: x.stem, ...(x.type === 'num' ? { answer: x.answer, unit: x.unit, tolerance: x.tolerance } : { options: x.options.slice(), answer: x.answer.slice() }), rationale: x.rationale, src: { cardId: c.id, blockId: b.id } }; }), attempts: [] };
    S.quizzes.push(q); save(); quizOverview(q.id);
  }
  function quizOverview(id) { UI.view = { type: 'quizview', quizId: id }; closeSide(); renderSide(); renderView(); }
  function renderQuizView(v) {
    const q = quiz(UI.view.quizId); if (!q) { UI.view = { type: 'home' }; return renderView(); }
    $('.e-mtitle').textContent = q.name;
    const last = q.attempts[q.attempts.length - 1];
    v.innerHTML = `<div class="e-session"><div class="e-panel"><h2>${q.sample ? '<span class="e-badge">Sample</span> ' : ''}${esc(q.name)}</h2>
      ${q.sample ? '<p class="e-warn">Sample quiz written in advance for testing. These questions were not made from your cards.</p>' : ''}
      <p>${q.questions.length} question${q.questions.length === 1 ? '' : 's'} · saved ${new Date(q.created).toLocaleDateString()} · retakes use the same saved questions.</p>
      ${q.shortfall ? `<p class="e-note2">${esc(q.shortfall)}</p>` : ''}
      ${q.attempts.length ? `<p><b>Attempts:</b> ${q.attempts.slice(-5).map(a => `${a.score}/${a.total}`).join(', ')}</p>` : ''}
      <div class="e-row left"><button class="primary" data-q="take">${q.attempts.length ? 'Retake quiz' : 'Start quiz'}</button>${last && last.missed.length ? `<button data-q="missed">Review missed (${last.missed.length})</button>` : ''}<button data-q="ren">Rename</button><button class="danger" data-q="del">Delete</button></div></div></div>`;
    v.onclick = e => {
      const a = e.target.closest('[data-q]')?.dataset.q;
      if (a === 'take') takeQuiz(q);
      else if (a === 'missed') reviewMissed(q, last.missed);
      else if (a === 'ren') ask('Rename quiz', q.name, n => { q.name = n; save(); renderAll(); });
      else if (a === 'del') confirmBox('Delete quiz?', `“${esc(q.name)}” and its scores will be deleted. Your cards stay.`, 'Delete', () => { S.quizzes = S.quizzes.filter(x => x !== q); S.deleted.push({ id: q.id, at: Date.now() }); UI.view = { type: 'home' }; save(); renderAll(); });
    };
  }
  function takeQuiz(q) { QZ = { quizId: q.id, order: q.questions.map((_, i) => i), i: 0, picks: {}, done: {}, mode: 'take' }; UI.view = { type: 'quiz', quizId: q.id }; renderView(); }
  function reviewMissed(q, missed) {
    const last = q.attempts[q.attempts.length - 1];
    QZ = { quizId: q.id, order: missed.slice(), i: 0, picks: Object.fromEntries(missed.map(i => [i, (last.picks || {})[i] ?? []])), done: Object.fromEntries(missed.map(i => [i, true])), mode: 'missed' };
    UI.view = { type: 'quiz', quizId: q.id }; renderView();
  }
  const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  const isRight = (item, p) => item.type === 'num' ? Q.checkNum(p, item) : same(Array.isArray(p) ? p : [], item.answer);
  const fmtNum = n => Math.abs(n) >= 1e6 || (Math.abs(n) < 1e-3 && n !== 0) ? n.toExponential(3) : String(+n.toPrecision(6));
  function renderQuiz(v) {
    const q = quiz(QZ.quizId); if (!q) { UI.view = { type: 'home' }; return renderView(); }
    if (QZ.i >= QZ.order.length) return renderResult(v, q);
    const qi = QZ.order[QZ.i], item = q.questions[qi], done = !!QZ.done[qi], num = item.type === 'num', multi = item.type === 'sata';
    const picks = QZ.picks[qi] ?? (num ? '' : []);
    const c = card(item.src.cardId), blk = c && c.blocks.find(b => b.id === item.src.blockId);
    const right = done && isRight(item, picks);
    $('.e-mtitle').textContent = q.name;
    v.innerHTML = `<div class="e-session">
      <div class="e-rtop"><span><b>${QZ.mode === 'missed' ? 'Missed question' : 'Question'} ${QZ.i + 1} of ${QZ.order.length}</b> <span class="muted">· ${esc(q.name)}</span></span><button class="mini" data-q="exit">Exit</button></div>
      <div class="e-bar"><i style="width:${(QZ.i / QZ.order.length) * 100}%"></i></div>
      <div class="e-panel"><p class="muted" style="margin:0 0 4px">${num ? 'Calculate' : multi ? 'Select all that apply' : 'Choose one'}</p>
        <div class="e-stem">${M.renderText(item.stem)}</div>
        ${num ? `<div class="e-numrow"><input type="text" inputmode="decimal" class="e-num ${done ? (right ? 'right' : 'wrong') : ''}" value="${esc(picks)}" ${done ? 'disabled' : ''} placeholder="Your answer" aria-label="Your answer" autocomplete="off"><span class="e-unit">${esc(item.unit)}</span></div>`
          : `<div class="e-opts">${item.options.map((o, i) => { const sel = picks.includes(i), ok = item.answer.includes(i);
            return `<label class="e-opt ${done ? (ok ? 'right' : sel ? 'wrong' : '') : ''}"><input type="${multi ? 'checkbox' : 'radio'}" name="eans" value="${i}" ${sel ? 'checked' : ''} ${done ? 'disabled' : ''}><span>${M.renderText(o)}${done && ok ? ' <b>✓ correct</b>' : ''}</span></label>`; }).join('')}</div>`}
        ${done ? `<div class="e-note2"><p><b>${right ? 'Correct.' : 'Not quite.'}</b> Answer: ${num ? `${esc(fmtNum(item.answer))} ${esc(item.unit)} <span class="muted">(within ±${item.tolerance}%)</span>` : item.answer.map(i => M.renderText(item.options[i])).join('; ')}</p>
          <div><b>Working:</b> ${M.renderText(item.rationale)}</div>
          <p><b>Source:</b> ${c ? `${esc(untitled(c))} → ${esc(blk ? (blk.heading || (blk.kind === 'eq' ? 'Equations' : 'Notes')) : 'whole card')} <button class="mini" data-q="src">Open source card</button>` : 'the source card was deleted'}</p></div>` : ''}
        <div class="e-row left">${done ? `<button class="primary" data-q="next">${QZ.i + 1 < QZ.order.length ? 'Next question' : QZ.mode === 'missed' ? 'Finish review' : 'See score'}</button>` : `<button class="primary" data-q="submit" ${num ? (String(picks).trim() ? '' : 'disabled') : picks.length ? '' : 'disabled'}>Submit answer</button>`}</div></div></div>`;
    const ni = $('.e-num', v);
    if (ni && !done) { ni.focus(); ni.oninput = () => { QZ.picks[qi] = ni.value; $('[data-q="submit"]', v).disabled = !ni.value.trim(); }; ni.onkeydown = e => { if (e.key === 'Enter' && ni.value.trim()) $('[data-q="submit"]', v).click(); }; }
    $$('[name=eans]', v).forEach(i => i.onchange = () => { QZ.picks[qi] = $$('[name=eans]:checked', v).map(x => +x.value); $('[data-q="submit"]', v).disabled = !QZ.picks[qi].length; });
    v.onclick = e => {
      const a = e.target.closest('[data-q]')?.dataset.q;
      if (a === 'exit') quizOverview(q.id);
      else if (a === 'submit') { if (num && !isFinite(Q.parseNum(QZ.picks[qi]))) { ni.setCustomValidity('Enter a number, e.g. 24.5 or 2.45e3'); ni.reportValidity(); ni.setCustomValidity(''); return; } QZ.done[qi] = true; renderView(); }
      else if (a === 'next') { QZ.i++; if (QZ.i >= QZ.order.length && QZ.mode === 'take') { const missed = QZ.order.filter(i => !isRight(q.questions[i], QZ.picks[i])); q.attempts.push({ at: Date.now(), score: QZ.order.length - missed.length, total: QZ.order.length, missed, picks: { ...QZ.picks } }); save(); renderSide(); } renderView(); }
      else if (a === 'src' && c) preview(c, blk && blk.id);
    };
  }
  function renderResult(v, q) {
    if (QZ.mode === 'missed') return quizOverview(q.id);
    const a = q.attempts[q.attempts.length - 1];
    v.innerHTML = `<div class="e-session"><div class="e-panel"><h2>${esc(q.name)}</h2><p class="e-score">${a.score} / ${a.total}</p><p class="muted">${Math.round(a.score / a.total * 100)}% · saved with this quiz</p>
      <div class="e-row left">${a.missed.length ? `<button class="primary" data-q="rm">Review missed (${a.missed.length})</button>` : ''}<button data-q="rt">Retake quiz</button><button data-q="bk">Back to quiz</button></div></div></div>`;
    v.onclick = e => { const x = e.target.closest('[data-q]')?.dataset.q; if (x === 'rm') reviewMissed(q, a.missed); else if (x === 'rt') takeQuiz(q); else if (x === 'bk') quizOverview(q.id); };
  }

  /* ---------- home (topic overview) ---------- */
  function renderHome(v) {
    const t = curTopic(), cards = S.cards.filter(c => t === 'all' || c.topic === t);
    $('.e-mtitle').textContent = t === 'all' ? 'Engineering' : topic(t).short;
    const noSamples = !S.cards.some(c => c.sample);
    if (t === 'all') {
      v.innerHTML = `<div class="e-home"><h1>FE exam: Other Disciplines</h1>
        <p>Pick a topic above to see what the exam covers and your cards for it. You have ${S.cards.length} card${S.cards.length === 1 ? '' : 's'} across ${new Set(S.cards.map(c => c.topic)).size} topic${new Set(S.cards.map(c => c.topic)).size === 1 ? '' : 's'}.</p>
        <div class="e-row left"><button class="primary" data-h="new">+ New card</button>${cards.length ? `<button data-h="review">Review all (${cards.length})</button><button data-h="quiz">Practice quiz</button>` : ''}${noSamples ? '<button data-h="samples">Add sample cards</button>' : ''}</div>
        <table class="e-spec"><thead><tr><th>Topic</th><th>Exam questions</th><th>Your cards</th></tr></thead><tbody>
        ${D.TOPICS.map(x => `<tr><td><button class="e-link" data-goto="${x.id}">${esc(x.name)}</button></td><td>${D.SPEC[x.id][0]}</td><td>${S.cards.filter(c => c.topic === x.id).length || '–'}</td></tr>`).join('')}</tbody></table>
        <p class="fine">110 questions, 6 hours, closed book with the electronic FE Reference Handbook. SI and US Customary units.</p>
        ${ST.kind === 'local' && !ST.available ? '<p class="e-warn">Storage is blocked in this browser, so Engineering cards will be lost on reload. Export to keep them.</p>' : ''}</div>`;
    } else {
      const sp = D.SPEC[t];
      v.innerHTML = `<div class="e-home"><p class="fine">FE Other Disciplines · ${sp[0]} questions</p><h1>${esc(topic(t).name)}</h1>
        <div class="e-row left"><button class="primary" data-h="new">+ New card</button>${cards.length ? `<button data-h="review">Review these ${cards.length}</button><button data-h="quiz">Practice quiz</button>` : ''}${noSamples ? '<button data-h="samples">Add sample cards</button>' : ''}</div>
        <h3>What the exam covers</h3><ol class="e-cover" type="A">${sp[1].map(x => `<li>${esc(x)}</li>`).join('')}</ol>
        ${cards.length ? `<h3>Your cards</h3><div class="e-cardgrid">${cards.map(c => `<button class="e-cardtile" data-open="${c.id}"><b>${esc(untitled(c))}</b>${c.blocks.filter(b => b.kind === 'eq' && !M.isBlank(b.latex)).slice(0, 1).map(b => `<span class="e-tileeq">${M.render(M.lines(b.latex)[0] || '')}</span>`).join('')}</button>`).join('')}</div>` : '<p class="muted">No cards for this topic yet.</p>'}</div>`;
    }
    v.onclick = e => {
      const h = e.target.closest('[data-h]')?.dataset.h, label = t === 'all' ? 'All topics' : topic(t).name;
      if (h === 'new') newCard(t === 'all' ? null : t);
      else if (h === 'review') startReview(cards.map(c => c.id), label);
      else if (h === 'quiz') quizSetup(cards.map(c => c.id), label);
      else if (h === 'samples') { ensureSamples(); save(); renderAll(); }
      const g = e.target.closest('[data-goto]'); if (g) { S.ui.topic = g.dataset.goto; save(); renderAll(); }
      const o = e.target.closest('[data-open]'); if (o) openCard(o.dataset.open);
    };
  }

  /* ---------- export / import (Engineering only) ---------- */
  function exportData() {
    flush();
    const blob = new Blob([JSON.stringify({ app: 'engineering-study', exported: new Date().toISOString(), data: S }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `engineering-cards-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function importData() {
    const f = $('.e-file'); f.value = '';
    f.onchange = async () => {
      const file = f.files[0]; if (!file) return;
      try {
        const j = JSON.parse(await file.text());
        if (j.app !== 'engineering-study' || !j.data) throw new Error('That file is not an Engineering backup. (Nursing backups are imported on the Nursing side.)');
        const d = EngStoreUtil.migrate(j.data);
        confirmBox('Replace Engineering cards?', `This replaces your ${S.cards.length} Engineering card${S.cards.length === 1 ? '' : 's'} and ${S.quizzes.length} quiz${S.quizzes.length === 1 ? '' : 'zes'} with the ${d.cards.length} card${d.cards.length === 1 ? '' : 's'} in the backup. Nursing cards are not touched.`, 'Replace', () => { S = d; UI.view = { type: 'home' }; save(); renderAll(); });
      } catch (e) { modal(`<h2>Couldn't import</h2><p>${esc(e.message)}</p><div class="e-row"><button class="primary" data-x autofocus>OK</button></div>`, (b, close) => $('[data-x]', b).onclick = close); }
    };
    f.click();
  }

  /* ---------- account ---------- */
  function renderFootNote() {
    $('.e-note').textContent = ST.kind === 'server' ? (ST.tableMissing ? tableNote : 'Engineering cards are private to your account and saved online, separately from Nursing.') : 'Engineering cards are saved on this browser and device only, separately from Nursing. Export regularly to back them up.';
    const acc = $('.e-account');
    if (ST.kind !== 'server' || !ST.user) { acc.hidden = true; return; }
    acc.hidden = false;
    acc.innerHTML = `<span title="${esc(ST.user.email)}">${esc(ST.user.email)}</span><button class="mini" data-so>Sign out</button>`;
    $('[data-so]', acc).onclick = async () => {
      flush(); ST.forget(); S = EngStoreUtil.emptyState(); UI.view = { type: 'home' };
      const nb = document.getElementById('signOut');
      if (nb) nb.click(); else { try { await window.Store.signOut(); } catch (e) {} location.reload(); }
    };
  }

  /* ---------- views ---------- */
  function renderView() {
    const v = $('.e-view'); $('.e-menu').hidden = true; v.onclick = null;
    const t = UI.view.type;
    if (t === 'card') renderCard(v);
    else if (t === 'review') renderReview(v);
    else if (t === 'quizsetup') renderQuizSetup(v);
    else if (t === 'quizview') renderQuizView(v);
    else if (t === 'quiz') renderQuiz(v);
    else renderHome(v);
    if (t !== 'card') v.scrollTop = 0;
  }
  function renderAll() { paintReviewMode(); renderTopics(); renderSide(); renderView(); renderFootNote(); }

  /* ---------- start ---------- */
  let loadedFor = undefined;
  async function boot(user) {
    const who = user ? user.id : null;
    if (loadedFor === who && loadedFor !== undefined) return;
    loadedFor = who;
    status('Loading…');
    try {
      const r = await ST.load(user);
      S = r.state;
      status(ST.kind === 'server' ? (ST.tableMissing ? 'Saved on this device (account saving not set up yet)' : r.offline ? 'Offline: showing the copy on this device' : 'Saved to your account') : ST.available ? 'Saved in this browser' : 'Not saving: storage is blocked here');
    } catch (e) { S = EngStoreUtil.emptyState(); status(e.message, true); }
    UI.view = S.ui.lastCardId && card(S.ui.lastCardId) ? { type: 'card', id: S.ui.lastCardId } : { type: 'home' };
    renderAll();
    if (S.ui.reviewMode) reviewScope(S.ui.lastCardId);
  }
  renderAll();
  if (ST.kind === 'server') {
    ST.onSynced = () => status('Synced to your account');
    ST.onMerged = st => {   // another device saved changes in the meantime: show both sides' work
      S = st; if (UI.view.type === 'card' && !card(UI.view.id)) UI.view = { type: 'home' };
      if (!/quiz/.test(UI.view.type)) renderAll(); else { renderSide(); renderTopics(); }
      setTimeout(() => status('Combined with changes from your other device'), 0);
    };
    addEventListener('online', async () => { try { await ST.retry(); status('Synced to your account'); } catch (e) {} });
    window.Store.client.auth.onAuthStateChange((ev, session) => setTimeout(() => {
      if (ev === 'SIGNED_OUT') { ST.forget(); S = EngStoreUtil.emptyState(); loadedFor = undefined; UI.view = { type: 'home' }; renderAll(); }
      else if (session && session.user && (ev === 'INITIAL_SESSION' || ev === 'SIGNED_IN')) boot(session.user);
    }, 0));
  } else boot(null);
  mobile.addEventListener('change', () => { if (!mobile.matches) closeSide(); });

  window.EngApp = { renderAll, flush };
})();
