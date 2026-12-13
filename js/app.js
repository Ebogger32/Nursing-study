{
/* ---------- basics ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mobileMQ = matchMedia('(max-width:760px)');
const SECTION_TYPES = ['Symptoms', 'Assessment findings', 'Risk factors', 'Pathophysiology', 'Labs and diagnostics', 'Medications', 'Nursing interventions', 'Patient teaching', 'Example'];

// Optional extras, switched on and off in features.js. Each one is marked "feature:" below.
const FEAT = Object.assign({}, window.STUDY_FEATURES || {});
var RM = { on: false };   // feature: review mode (set up near the end of this file)
FEAT.images = !!(FEAT.images && window.CardImages);
FEAT.fromNotes = !!(FEAT.fromNotes && window.NotesGen);
FEAT.symbolBar = !!(FEAT.symbolBar && Array.isArray(FEAT.symbols) && FEAT.symbols.length);

let S = StoreUtil.emptyState();
const UI = { view: { type: 'welcome' }, face: 'front', search: '', tags: new Set(), tagMode: 'all', scope: 'all', selectMode: false, selected: new Set() };

/* ---------- saving ---------- */
let saveTimer = null, lastSaved = null, pending = false;
function setStatus(text, err) { const el = $('#saveStatus'); el.textContent = text; el.classList.toggle('err', !!err); }
function save() {
  setStatus('Saving…');
  clearTimeout(saveTimer); pending = true;
  saveTimer = setTimeout(async () => {
    pending = false;
    try { await Store.save(S); lastSaved = Date.now(); setStatus(Store.kind === 'local' ? 'Saved in this browser' : 'Saved to your account'); }
    catch (e) { e.offline ? setStatus('Saved on this device. Will sync when you’re back online.') : setStatus('Not saved: ' + (Store.kind === 'local' ? 'this browser blocked storage. Export to keep your work.' : e.message), true); }
  }, 350);
}
function flushSave() { if (pending) { clearTimeout(saveTimer); pending = false; try { Store.saveNow(S); } catch (e) {} } }
addEventListener('pagehide', flushSave);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSave(); });
function touch(card) { card.updated = Date.now(); save(); }

/* ---------- lookups ---------- */
const cls = id => S.classes.find(c => c.id === id);
const fol = id => S.folders.find(f => f.id === id);
const card = id => S.cards.find(c => c.id === id);
const quiz = id => S.quizzes.find(q => q.id === id);
const subfolders = (classId, parentId) => S.folders.filter(f => f.classId === classId && (f.parentId || null) === (parentId || null)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
const cardsIn = (classId, folderId) => S.cards.filter(c => c.classId === classId && (c.folderId || null) === (folderId || null)).sort((a, b) => (a.title || '').localeCompare(b.title || '', undefined, { numeric: true }));
function descFolders(fid) { const out = [fid]; for (let i = 0; i < out.length; i++) S.folders.filter(f => f.parentId === out[i]).forEach(f => out.push(f.id)); return out; }
function cardsUnderFolder(fid) { const ids = new Set(descFolders(fid)); return S.cards.filter(c => ids.has(c.folderId)); }
function folderPath(fid) { const p = []; let f = fol(fid); while (f) { p.unshift(f.name); f = fol(f.parentId); } return p; }
function cardPath(c) { return [cls(c.classId)?.name || '?', ...(c.folderId ? folderPath(c.folderId) : [])].join(' / '); }
function allTags(classId) { const t = new Set(); S.cards.forEach(c => { if (!classId || classId === 'all' || c.classId === classId) c.tags.forEach(x => t.add(x)); }); return [...t].sort(); }
const cleanTag = t => t.trim().replace(/^#+/, '').toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9\-_]/g, '');
const untitled = c => c.title.trim() || 'Untitled card';
const imgsOf = s => Array.isArray(s.images) ? s.images : [];
const subsOf = s => Array.isArray(s.subs) ? s.subs : [];
// Everything typed in a section, including its dropdowns, as plain text (search and quizzes).
const secText = s => [s.body, ...subsOf(s).filter(u => u.body.trim()).map(u => (u.heading.trim() || 'More') + ':\n' + u.body)].filter(x => x.trim()).join('\n');
const hasContent = s => !!(secText(s).trim() || imgsOf(s).length);
const linksOf = c => (Array.isArray(c.links) ? c.links : []).filter(id => id !== c.id && card(id));
// feature: images. Delete stored pictures that no remaining card uses.
const pathUsed = p => S.cards.some(c => c.sections.some(s => imgsOf(s).some(i => i.path === p)));
function releaseImages(images) { if (window.CardImages && images.length) CardImages.release(images, pathUsed); }
function releaseCards(cards) { releaseImages(cards.flatMap(c => c.sections.flatMap(imgsOf))); }
function unlinkDeleted() { const ids = new Set(S.cards.map(c => c.id)); S.cards.forEach(c => { if (Array.isArray(c.links)) c.links = c.links.filter(id => ids.has(id)); }); }

/* ---------- modal + menu ---------- */
function modal(html, onMount) {
  const m = $('#modal'), box = $('.modal-box', m);
  box.innerHTML = html; m.hidden = false;
  const close = () => { m.hidden = true; box.innerHTML = ''; };
  m.onclick = e => { if (e.target === m) close(); };
  m.onkeydown = e => { if (e.key === 'Escape') close(); };
  onMount && onMount(box, close);
  const f = box.querySelector('[autofocus]') || box.querySelector('input,select,textarea,button'); f && f.focus();
  return close;
}
function ask(title, value, onOk, okLabel = 'Save') {
  modal(`<h2>${esc(title)}</h2><form><input type="text" id="askIn" value="${esc(value)}" autofocus><div class="row"><button type="button" class="cancel">Cancel</button><button class="primary">${esc(okLabel)}</button></div></form>`, (b, close) => {
    const i = $('#askIn', b); i.select();
    $('.cancel', b).onclick = close;
    $('form', b).onsubmit = e => { e.preventDefault(); const v = i.value.trim(); if (!v) return i.focus(); close(); onOk(v); };
  });
}
function confirmBox(title, text, okLabel, onOk) {
  modal(`<h2>${esc(title)}</h2><p>${text}</p><div class="row"><button class="cancel">Cancel</button><button class="primary ok" autofocus>${esc(okLabel)}</button></div>`, (b, close) => {
    $('.cancel', b).onclick = close; $('.ok', b).onclick = () => { close(); onOk(); };
  });
}
function showMenu(anchor, items) {
  const m = $('#menu');
  m.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : `<button data-i="${i}" class="${it.danger ? 'danger' : ''}">${esc(it.label)}</button>`).join('');
  m.hidden = false;
  const r = anchor.getBoundingClientRect();
  const mh = m.offsetHeight, mw = m.offsetWidth;
  m.style.left = Math.max(8, Math.min(r.left, innerWidth - mw - 8)) + 'px';
  m.style.top = (r.bottom + mh + 8 > innerHeight ? Math.max(8, r.top - mh - 4) : r.bottom + 4) + 'px';
  m.onclick = e => { const b = e.target.closest('button'); if (!b) return; hideMenu(); items[+b.dataset.i].run(); };
  setTimeout(() => m.querySelector('button')?.focus(), 0);
}
function hideMenu() { $('#menu').hidden = true; }
document.addEventListener('pointerdown', e => { if (!e.target.closest('#menu')) hideMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') hideMenu(); });

/* ---------- create / rename / move / delete ---------- */
function newClass(then) {
  ask('Name your class', '', name => {
    const c = { id: uid(), name }; S.classes.push(c); S.ui.expanded[c.id] = true; save(); renderSide(); then && then(c);
  }, 'Create class');
}
function newFolder(classId, parentId) {
  ask('New folder', '', name => {
    const f = { id: uid(), classId, parentId: parentId || null, name };
    S.folders.push(f); S.ui.expanded[classId] = true; if (parentId) S.ui.expanded[parentId] = true; S.ui.expanded[f.id] = true;
    save(); renderSide();
  }, 'Create folder');
}
function newCard(classId, folderId, tpl) {
  if (!classId) {
    const cur = UI.view.type === 'card' && card(UI.view.id);
    if (cur) { classId = cur.classId; folderId = cur.folderId; }
    else if (UI.scope !== 'all' && cls(UI.scope)) classId = UI.scope;
    else if (S.classes.length) classId = S.classes[0].id;
    else return newClass(c => newCard(c.id, null, tpl));
  }
  const c = { id: uid(), classId, folderId: folderId || null, title: '', tags: [], sections: tpl ? tplSections(tpl) : [], created: Date.now(), updated: Date.now() };
  S.cards.push(c); S.ui.expanded[classId] = true; if (folderId) folderPath(folderId) && descParents(folderId).forEach(id => S.ui.expanded[id] = true);
  save(); openCard(c.id, 'front', true);
}
function descParents(fid) { const out = []; let f = fol(fid); while (f) { out.push(f.id); f = fol(f.parentId); } return out; }
function locationOptions(selected, excludeFolder) {
  const bad = excludeFolder ? new Set(descFolders(excludeFolder)) : new Set();
  let html = '';
  for (const c of S.classes) {
    html += `<option value="${c.id}|" ${selected === c.id + '|' ? 'selected' : ''}>${esc(c.name)}</option>`;
    const walk = (pid, depth) => subfolders(c.id, pid).forEach(f => {
      if (bad.has(f.id)) return;
      const v = c.id + '|' + f.id;
      html += `<option value="${v}" ${selected === v ? 'selected' : ''}>${'  '.repeat(depth)}${esc(c.name)} / ${esc(folderPath(f.id).join(' / '))}</option>`;
      walk(f.id, depth + 1);
    });
    walk(null, 1);
  }
  return html;
}
function moveCardTo(c, val) { const [classId, folderId] = val.split('|'); c.classId = classId; c.folderId = folderId || null; touch(c); renderSide(); }
function moveDialog(kind, obj) {
  const cur = kind === 'card' ? obj.classId + '|' + (obj.folderId || '') : obj.classId + '|' + (obj.parentId || '');
  modal(`<h2>Move ${kind === 'card' ? 'card' : 'folder'}</h2><p class="muted">${esc(kind === 'card' ? untitled(obj) : obj.name)}</p>
    <select id="dest">${locationOptions(cur, kind === 'folder' ? obj.id : null)}</select>
    <div class="row"><button class="cancel">Cancel</button><button class="primary ok">Move</button></div>`, (b, close) => {
    $('.cancel', b).onclick = close;
    $('.ok', b).onclick = () => {
      const v = $('#dest', b).value; close();
      if (kind === 'card') return moveCardTo(obj, v), renderView();
      const [classId, parentId] = v.split('|');
      const ids = new Set(descFolders(obj.id));
      obj.parentId = parentId || null;
      S.folders.forEach(f => { if (ids.has(f.id)) f.classId = classId; });
      S.cards.forEach(c => { if (ids.has(c.folderId)) c.classId = classId; });
      S.ui.expanded[classId] = true; save(); renderSide(); renderView();
    };
  });
}
function deleteCard(c) {
  confirmBox('Delete card?', `“${esc(untitled(c))}” will be deleted.`, 'Delete', () => {
    S.cards = S.cards.filter(x => x !== c); UI.selected.delete(c.id); releaseCards([c]); unlinkDeleted();
    if (UI.view.type === 'card' && UI.view.id === c.id) UI.view = { type: 'welcome' };
    save(); renderAll();
  });
}
function deleteFolder(f) {
  const n = cardsUnderFolder(f.id).length, ids = new Set(descFolders(f.id));
  const doIt = () => {
    const gone = S.cards.filter(c => ids.has(c.folderId));
    S.cards = S.cards.filter(c => !ids.has(c.folderId)); S.folders = S.folders.filter(x => !ids.has(x.id)); releaseCards(gone); unlinkDeleted();
    if (UI.view.type === 'card' && !card(UI.view.id)) UI.view = { type: 'welcome' };
    save(); renderAll();
  };
  if (!n) return doIt();
  confirmBox('Delete folder and its cards?', `“${esc(f.name)}” contains <b>${n} card${n > 1 ? 's' : ''}</b>${ids.size > 1 ? ' and ' + (ids.size - 1) + ' subfolder' + (ids.size > 2 ? 's' : '') : ''}. They will all be deleted.`, 'Delete folder', doIt);
}
function deleteClass(c) {
  const n = S.cards.filter(x => x.classId === c.id).length;
  const doIt = () => {
    const gone = S.cards.filter(x => x.classId === c.id);
    S.cards = S.cards.filter(x => x.classId !== c.id); releaseCards(gone); unlinkDeleted(); S.folders = S.folders.filter(x => x.classId !== c.id); S.classes = S.classes.filter(x => x !== c);
    if (UI.scope === c.id) UI.scope = 'all';
    if (UI.view.type === 'card' && !card(UI.view.id)) UI.view = { type: 'welcome' };
    save(); renderAll();
  };
  if (!n && !S.folders.some(f => f.classId === c.id)) return doIt();
  confirmBox('Delete class?', `“${esc(c.name)}” and everything in it${n ? ` (<b>${n} card${n > 1 ? 's' : ''}</b>)` : ''} will be deleted.`, 'Delete class', doIt);
}

/* ---------- sidebar ---------- */
function filteredCards() {
  const q = UI.search.trim().toLowerCase(), tags = [...UI.tags];
  return S.cards.filter(c => {
    if (UI.scope !== 'all' && c.classId !== UI.scope) return false;
    if (tags.length && !(UI.tagMode === 'all' ? tags.every(t => c.tags.includes(t)) : tags.some(t => c.tags.includes(t)))) return false;
    if (q) { const hay = (c.title + '\n' + c.sections.map(s => s.heading + '\n' + secText(s)).join('\n')).toLowerCase(); if (!hay.includes(q)) return false; }
    return true;
  });
}
function renderSide() {
  // scope
  const sc = $('#scope');
  if (UI.scope !== 'all' && !cls(UI.scope)) UI.scope = 'all';
  sc.innerHTML = `<option value="all">All classes</option>` + S.classes.map(c => `<option value="${c.id}" ${UI.scope === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  // tags
  const tags = allTags(UI.scope);
  [...UI.tags].forEach(t => { if (!tags.includes(t)) UI.tags.delete(t); });
  $('#tagFilter').innerHTML = tags.length ? tags.map(t => `<button class="chip ${UI.tags.has(t) ? 'on' : ''}" data-tag="${esc(t)}" aria-pressed="${UI.tags.has(t)}">#${esc(t)}</button>`).join('') +
    (UI.tags.size > 1 ? `<button class="chip" id="tagMode" title="How to combine tags">Match ${UI.tagMode}</button>` : '') : '';
  // results
  const filtering = UI.search.trim() || UI.tags.size;
  const res = $('#results');
  if (filtering) {
    const list = filteredCards();
    res.innerHTML = `<div class="res-head"><span>${list.length} matching card${list.length === 1 ? '' : 's'}</span>
      <span class="res-actions"><button class="mini" data-act="rv-res" ${list.length ? '' : 'disabled'}>Review</button><button class="mini" data-act="qz-res" ${list.length ? '' : 'disabled'}>Quiz</button><button class="mini" data-act="clear">Clear</button></span></div>` +
      list.map(c => `<div class="res" data-open="${c.id}" tabindex="0"><div class="t">${esc(untitled(c))}</div><div class="p">${esc(cardPath(c))}${c.tags.length ? ' · ' + c.tags.map(t => '#' + esc(t)).join(' ') : ''}</div></div>`).join('');
  } else res.innerHTML = '';
  // selection bar
  const sb = $('#selBar');
  sb.hidden = !UI.selectMode;
  $('#selectMode').textContent = UI.selectMode ? 'Done' : 'Select';
  if (UI.selectMode) sb.innerHTML = `<span>${UI.selected.size} selected</span><button class="mini" data-act="rv-sel" ${UI.selected.size ? '' : 'disabled'}>Review</button><button class="mini" data-act="qz-sel" ${UI.selected.size ? '' : 'disabled'}>Quiz</button>`;
  // tree
  const openId = UI.view.type === 'card' ? UI.view.id : null;
  const dnd = FEAT.dragCards;
  const cardNode = (c, d) => `<div class="node ${c.id === openId ? 'active' : ''}" style="padding-left:${4 + d * 14}px" data-card="${c.id}" tabindex="0"${dnd ? ` data-drop="${c.classId}|${c.folderId || ''}"` : ''}>
      ${UI.selectMode ? `<input type="checkbox" data-sel="${c.id}" ${UI.selected.has(c.id) ? 'checked' : ''} aria-label="Select card">` : '<span class="tw"></span>'}
      <span class="lbl">${esc(untitled(c))}</span><button class="more" data-more="card:${c.id}" aria-label="Card options">⋯</button></div>`;
  const folderNodes = (classId, pid, d) => subfolders(classId, pid).map(f => {
    const open = !!S.ui.expanded[f.id];
    return `<div class="node" style="padding-left:${4 + d * 14}px" data-toggle="${f.id}" tabindex="0" aria-expanded="${open}"${dnd ? ` data-drop="${classId}|${f.id}"` : ''}><span class="tw">${open ? '▼' : '▶'}</span><span class="lbl">${esc(f.name)}</span><button class="more" data-more="folder:${f.id}" aria-label="Folder options">⋯</button></div>` +
      (open ? folderNodes(classId, f.id, d + 1) + cardsIn(classId, f.id).map(c => cardNode(c, d + 1)).join('') : '');
  }).join('');
  $('#tree').innerHTML = S.classes.length ? S.classes.map(c => {
    const open = !!S.ui.expanded[c.id];
    return `<div class="node cls" data-toggle="${c.id}" tabindex="0" aria-expanded="${open}"${dnd ? ` data-drop="${c.id}|"` : ''}><span class="tw">${open ? '▼' : '▶'}</span><span class="lbl">${esc(c.name)}</span><button class="more" data-more="class:${c.id}" aria-label="Class options">⋯</button></div>` +
      (open ? folderNodes(c.id, null, 1) + cardsIn(c.id, null).map(x => cardNode(x, 1)).join('') +
        (!S.cards.some(x => x.classId === c.id) && !S.folders.some(f => f.classId === c.id) ? `<div class="empty-side" style="padding-left:22px">Empty. Use ⋯ to add a folder or card.</div>` : '') : '');
  }).join('') : `<div class="empty-side">No classes yet. Create one to start.</div>`;
  // quizzes
  $('#quizList').innerHTML = S.quizzes.length ? S.quizzes.slice().reverse().map(q => {
    const last = q.attempts[q.attempts.length - 1];
    return `<div class="node ${UI.view.quizId === q.id ? 'active' : ''}" data-quiz="${q.id}" tabindex="0"><span class="tw"></span><span class="lbl">${q.sample ? '<span class="badge sample">Sample</span>' : ''}${esc(q.name)}</span><span class="muted" style="font-size:12px">${last ? last.score + '/' + last.total : ''}</span></div>`;
  }).join('') : `<div class="empty-side">No saved quizzes yet.</div>`;
  if (typeof PD !== 'undefined' && PD && PD.started) markDrag();   // keep drag highlights if the tree redraws mid-drag
}
function sideClick(e) {
  const t = e.target;
  const more = t.closest('[data-more]');
  if (more) { e.stopPropagation(); return openNodeMenu(more); }
  const sel = t.closest('[data-sel]');
  if (sel) { sel.checked ? UI.selected.add(sel.dataset.sel) : UI.selected.delete(sel.dataset.sel); return renderSide(); }
  const chip = t.closest('[data-tag]');
  if (chip) { const g = chip.dataset.tag; UI.tags.has(g) ? UI.tags.delete(g) : UI.tags.add(g); return renderSide(); }
  if (t.id === 'tagMode') { UI.tagMode = UI.tagMode === 'all' ? 'any' : 'all'; return renderSide(); }
  const act = t.closest('[data-act]')?.dataset.act;
  if (act === 'clear') { UI.search = ''; $('#search').value = ''; UI.tags.clear(); return renderSide(); }
  if (act === 'rv-res') return startReview(filteredCards().map(c => c.id), 'Filtered cards');
  if (act === 'qz-res') return quizSetup(filteredCards().map(c => c.id), 'Filtered cards');
  if (act === 'rv-sel') return startReview([...UI.selected], 'Selected cards');
  if (act === 'qz-sel') return quizSetup([...UI.selected], 'Selected cards');
  if (RM.on) { const node = t.closest('[data-toggle]'); if (node && !t.closest('.tw, .more')) return RM.reviewNode(node.dataset.toggle); }
  const open = t.closest('[data-open],[data-card]');
  if (open) {
    const id = open.dataset.open || open.dataset.card;
    if (UI.selectMode && open.dataset.card) { UI.selected.has(id) ? UI.selected.delete(id) : UI.selected.add(id); return renderSide(); }
    return openCard(id, 'front');
  }
  const tg = t.closest('[data-toggle]');
  if (tg) { S.ui.expanded[tg.dataset.toggle] = !S.ui.expanded[tg.dataset.toggle]; save(); return renderSide(); }
  const qz = t.closest('[data-quiz]');
  if (qz) return quizOverview(qz.dataset.quiz);
}
function openNodeMenu(btn) {
  const [kind, id] = btn.dataset.more.split(':');
  if (kind === 'class') { const c = cls(id); return showMenu(btn, [
    { label: 'New card here', run: () => newCard(c.id, null) }, ...addMoreItems(c.id, null),
    { label: 'New folder', run: () => newFolder(c.id, null) }, '-',
    { label: 'Review this class', run: () => startReview(S.cards.filter(x => x.classId === c.id).map(x => x.id), c.name) },
    { label: 'Practice quiz from this class', run: () => quizSetup(S.cards.filter(x => x.classId === c.id).map(x => x.id), c.name) }, '-',
    { label: 'Rename', run: () => ask('Rename class', c.name, v => { c.name = v; save(); renderAll(); }) },
    { label: 'Delete class', danger: true, run: () => deleteClass(c) }]); }
  if (kind === 'folder') { const f = fol(id); return showMenu(btn, [
    { label: 'New card here', run: () => newCard(f.classId, f.id) }, ...addMoreItems(f.classId, f.id),
    { label: 'New subfolder', run: () => newFolder(f.classId, f.id) }, '-',
    { label: 'Review this folder', run: () => startReview(cardsUnderFolder(f.id).map(x => x.id), f.name) },
    { label: 'Practice quiz from this folder', run: () => quizSetup(cardsUnderFolder(f.id).map(x => x.id), f.name) }, '-',
    { label: 'Rename', run: () => ask('Rename folder', f.name, v => { f.name = v; save(); renderAll(); }) },
    { label: 'Move to…', run: () => moveDialog('folder', f) },
    { label: 'Delete folder', danger: true, run: () => deleteFolder(f) }]); }
  const c = card(id);
  showMenu(btn, [
    { label: 'Open', run: () => openCard(c.id, 'front') },
    { label: 'Review this card', run: () => startReview([c.id], untitled(c)) },
    { label: 'Rename', run: () => ask('Rename card', c.title, v => { c.title = v; touch(c); renderAll(); }) },
    { label: 'Move to…', run: () => moveDialog('card', c) }, ...cardExtraItems(c),
    { label: 'Delete card', danger: true, run: () => deleteCard(c) }]);
}

/* ---------- card editor ---------- */
function openCard(id, face = 'front', focusTitle = false) {
  const c = card(id); if (!c) return;
  if (RM.on && !focusTitle && !RM.forcing) return RM.from(id);   // review mode: study it instead of editing
  UI.view = { type: 'card', id }; UI.face = face; S.ui.lastCardId = id; save();
  closeSideMobile(); renderSide(); renderView();
  if (focusTitle) { $('#title')?.focus(); setTimeout(() => $('#title')?.focus(), 0); }
}
function renderCard(v) {
  const c = card(UI.view.id);
  if (!c) { UI.view = { type: 'welcome' }; return renderView(); }
  $('#mobileTitle').textContent = untitled(c);
  v.innerHTML = `<div class="cardbar">
      <select class="where" id="where" aria-label="Card location">${locationOptions(c.classId + '|' + (c.folderId || ''))}</select>
      <div class="tagbox" id="tagbox"></div>
      <div class="seg" role="group" aria-label="Card side"><button id="fFront" class="${UI.face === 'front' ? 'on' : ''}">Front</button><button id="fBack" class="${UI.face === 'back' ? 'on' : ''}">Back</button></div>
      <button id="rvOne">Review</button>
      <button class="icon" id="cardMore" aria-label="More card options">⋯</button>
    </div><div class="stage" id="stage"></div>`;
  $('#where').onchange = e => moveCardTo(c, e.target.value);
  $('#fFront').onclick = () => flip('front'); $('#fBack').onclick = () => flip('back');
  $('#rvOne').onclick = () => startReview([c.id], untitled(c));
  $('#cardMore').onclick = e => showMenu(e.currentTarget, [{ label: 'Move to…', run: () => moveDialog('card', c) }, ...cardExtraItems(c), { label: 'Delete card', danger: true, run: () => deleteCard(c) }]);
  renderTags(c); renderFace(c);
  v.style.setProperty('--cardbar-h', $('.cardbar', v).offsetHeight + 'px');
}
function flip(face) { UI.face = face; renderView(); }
function renderTags(c) {
  const box = $('#tagbox');
  box.innerHTML = c.tags.map(t => `<span class="tag">#${esc(t)}<button data-rm="${esc(t)}" aria-label="Remove tag ${esc(t)}">✕</button></span>`).join('') +
    `<input id="tagIn" placeholder="${c.tags.length ? 'Add tag' : 'Add tags, e.g. cardiac'}" aria-label="Add tag" autocomplete="off"><div class="sugg menu" hidden></div>`;
  const inp = $('#tagIn', box), sg = $('.sugg', box);
  const add = raw => { const t = cleanTag(raw); if (t && !c.tags.includes(t)) { c.tags.push(t); touch(c); } renderTags(c); renderSide(); $('#tagIn').focus(); };
  box.onclick = e => { const rm = e.target.closest('[data-rm]'); if (rm) { c.tags = c.tags.filter(x => x !== rm.dataset.rm); touch(c); renderTags(c); renderSide(); } };
  const suggest = () => {
    const q = cleanTag(inp.value);
    const opts = allTags('all').filter(t => !c.tags.includes(t) && (!q || t.startsWith(q))).slice(0, 8);
    if (q && !opts.includes(q)) opts.push({ create: q });
    if (!opts.length || document.activeElement !== inp) return sg.hidden = true;
    sg.innerHTML = opts.map(o => typeof o === 'string' ? `<button data-t="${esc(o)}">#${esc(o)}</button>` : `<button data-t="${esc(o.create)}">Create #${esc(o.create)}</button>`).join('');
    sg.hidden = false;
  };
  sg.onpointerdown = e => { const b = e.target.closest('[data-t]'); if (b) { e.preventDefault(); add(b.dataset.t); } };
  inp.oninput = suggest; inp.onfocus = suggest; inp.onblur = () => setTimeout(() => sg.hidden = true, 120);
  inp.onkeydown = e => {
    if ((e.key === 'Enter' || e.key === ',') && inp.value.trim()) { e.preventDefault(); add(inp.value); }
    else if (e.key === 'Backspace' && !inp.value && c.tags.length) { c.tags.pop(); touch(c); renderTags(c); renderSide(); $('#tagIn').focus(); }
  };
}
function autoGrow(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
function renderFace(c) {
  const st = $('#stage');
  if (UI.face === 'front') {
    st.innerHTML = `${FEAT.symbolBar ? `<div class="symrow">${symbolBarHTML()}</div>` : ''}<div class="front"><textarea id="title" rows="1" placeholder="Topic, term or question" aria-label="Card title">${esc(c.title)}</textarea></div>
      <div class="ctrls"><button class="primary" id="toBack">Flip to back</button></div>${linksHTML(c)}`;
    const t = $('#title'); autoGrow(t);
    let sideT; t.oninput = () => { c.title = t.value; autoGrow(t); touch(c); $('#mobileTitle').textContent = untitled(c); clearTimeout(sideT); sideT = setTimeout(renderSide, 250); };
    t.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); flip('back'); } };
    $('#toBack').onclick = () => flip('back');
    wireLinks(c);
    return;
  }
  st.innerHTML = `<div class="back"><div class="back-head"><span class="ttl">${esc(untitled(c))}</span>${FEAT.symbolBar ? symbolBarHTML() : ''}
      <span class="head-btns"><button id="toFront">Flip to front</button><button class="primary" id="addSec">+ Add section</button></span></div>
      <div class="canvas" id="canvas"></div></div>${linksHTML(c)}`;
  $('#toFront').onclick = () => flip('front');
  $('#addSec').onclick = e => sectionMenu(e.currentTarget, c);
  drawEditCanvas(c); wireLinks(c);
}
function bottomOf(secs) { return secs.reduce((m, s) => Math.max(m, s.y + s.h), 0); }
function findSpot(c, w, h) {
  const W = Math.max(320, ($('#canvas')?.clientWidth) || 900);
  const overl = (x, y) => c.sections.some(s => x < s.x + s.w && x + w > s.x && (y < s.y + s.h + 12) && (y + h + 12 > s.y));
  const maxY = bottomOf(c.sections) + 16;
  for (let y = 0; y <= maxY; y += 8) for (const x of [0, 100 - w]) if (!overl(x, y)) return { x, y };
  return { x: 0, y: maxY };
}
function sectionMenu(anchor, c) {
  const saved = S.customTypes;
  showMenu(anchor, [
    ...SECTION_TYPES.map(tp => ({ label: tp, run: () => addSection(c, tp) })), '-',
    ...saved.map(tp => ({ label: tp, run: () => addSection(c, tp, true) })), ...(saved.length ? ['-'] : []),
    { label: 'Custom section…', run: () => customSectionDialog(c) },
    ...(saved.length ? [{ label: 'Manage saved sections…', run: manageSavedSections }] : []),
    ...(FEAT.images ? ['-', { label: 'Picture section (paste or choose a picture)…', run: () => pickImages(c, null) }] : []),
    ...(FEAT.templates && S.templates?.length && !c.sections.length ? ['-', ...S.templates.map(t => ({ label: 'Template: ' + t.name, run: () => applyTemplate(c, t) }))] : [])
  ]);
}
function customSectionDialog(c) {
  modal(`<h2>Custom section</h2><form><label class="muted" for="csName">Heading</label><input type="text" id="csName" placeholder="e.g. Priority nursing diagnoses" autofocus>
    <label style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" id="csKeep" checked> Save as a permanent option in the “+ Add section” menu</label>
    <div class="row"><button type="button" class="cancel">Cancel</button><button class="primary">Add section</button></div></form>`, (b, close) => {
    $('.cancel', b).onclick = close;
    $('form', b).onsubmit = e => {
      e.preventDefault();
      const name = $('#csName', b).value.trim(); if (!name) return $('#csName', b).focus();
      if ($('#csKeep', b).checked && !SECTION_TYPES.includes(name) && !S.customTypes.some(t => t.toLowerCase() === name.toLowerCase())) S.customTypes.push(name);
      close(); addSection(c, name, true);
    };
  });
}
function manageSavedSections() {
  const draw = (b, close) => {
    b.innerHTML = `<h2>Saved section options</h2><p class="muted">Deleting an option only removes it from the menu. Sections already on your cards stay.</p>
      ${S.customTypes.length ? `<div class="srclist">${S.customTypes.map((t, i) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 0"><span>${esc(t)}</span><span style="display:flex;gap:4px"><button class="mini" data-ren="${i}">Rename</button><button class="mini danger" data-del="${i}">Delete</button></span></div>`).join('')}</div>` : '<p>No saved options left.</p>'}
      <div class="row"><button class="primary close">Done</button></div>`;
    $('.close', b).onclick = close;
    $$('[data-del]', b).forEach(x => x.onclick = () => { S.customTypes.splice(+x.dataset.del, 1); save(); draw(b, close); });
    $$('[data-ren]', b).forEach(x => x.onclick = () => { const i = +x.dataset.ren; ask('Rename option', S.customTypes[i], v => { S.customTypes[i] = v; save(); manageSavedSections(); }); });
  };
  modal('', draw);
}
function addSection(c, type, custom) {
  const w = 48, h = 180, p = findSpot(c, w, h);
  const s = { id: uid(), type: custom ? 'Custom' : type, heading: type, body: '', x: p.x, y: p.y, w, h };
  c.sections.push(s); touch(c); drawEditCanvas(c);
  const el = $(`.sec[data-id="${s.id}"]`);
  if (el) { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); $('textarea', el).focus(); }
}
// After a move or resize, the box you touched keeps its spot; boxes it now covers slide down below it.
function settle(c, moved) {
  const placed = [moved], gap = 16;
  for (const s of c.sections.filter(x => x !== moved).sort((a, b) => a.y - b.y || a.x - b.x)) {
    let hit = true;
    while (hit) { hit = false; for (const p of placed) if (s.x < p.x + p.w - 0.5 && s.x + s.w > p.x + 0.5 && s.y < p.y + p.h + 8 && s.y + s.h + 8 > p.y) { s.y = p.y + p.h + gap; hit = true; } }
    placed.push(s);
  }
}
function placeAll(c) { $$('#canvas .sec').forEach(el => { const s = c.sections.find(x => x.id === el.dataset.id); if (s) { el.style.left = s.x + '%'; el.style.top = s.y + 'px'; el.style.width = s.w + '%'; el.style.height = s.h + 'px'; } }); }
function sizeCanvas(cv, secs) { cv.style.height = Math.max(120, bottomOf(secs) + 24) + 'px'; }
function drawEditCanvas(c) {
  const cv = $('#canvas'); if (!cv) return;
  const stack = mobileMQ.matches;
  cv.className = 'canvas' + (stack ? ' stack' : '') + (c.sections.length ? '' : ' blank');
  if (!c.sections.length) {
    cv.style.height = '';
    cv.innerHTML = `<div>The back is blank.<br>Use “+ Add section” to add only the boxes you need.${FEAT.images ? '<br>You can also paste a screenshot here.' : ''}
      ${FEAT.templates && S.templates?.length ? `<div class="tplpick"><span class="muted">Or start from a template:</span> ${S.templates.map(t => `<button class="mini" data-tpl="${t.id}">${esc(t.name)}</button>`).join('')}</div>` : ''}</div>`;
    $$('[data-tpl]', cv).forEach(b => b.onclick = () => applyTemplate(c, S.templates.find(t => t.id === b.dataset.tpl)));
    return;
  }
  const secs = stack ? c.sections.slice().sort((a, b) => a.y - b.y || a.x - b.x) : c.sections;
  cv.innerHTML = secs.map(s => `<div class="sec" data-id="${s.id}" style="${stack ? '' : `left:${s.x}%;top:${s.y}px;width:${s.w}%;height:${s.h}px`}">
      <div class="sec-h"><button class="grip" aria-label="Drag to move section" title="Drag to move">⋮⋮</button>
      <input value="${esc(s.heading)}" aria-label="Section heading">${FEAT.subsections ? `<button class="addsub" aria-label="Add a dropdown inside this section" title="Add a dropdown inside this section (e.g. Drugs)">${SUB_ICON}</button>` : ''}${FEAT.images ? `<button class="pic" aria-label="Add a picture" title="Add a picture (or paste a screenshot)">${PIC_ICON}</button>` : ''}<button class="x" aria-label="Remove section" title="Remove section">✕</button></div>
      <div class="sec-b ${imgsOf(s).length || subsOf(s).length ? 'has-img' : ''}"><textarea placeholder="Notes. Start a line with - for a bullet.${FEAT.images ? ' Paste screenshots here too.' : ''}" aria-label="${esc(s.heading)} notes">${esc(s.body)}</textarea>${subsHTML(s, true)}${imgsHTML(s, true)}</div>
      <div class="rz" title="Drag to resize" aria-hidden="true"></div></div>`).join('');
  if (!stack) sizeCanvas(cv, c.sections); else cv.style.height = '';
  $$('.sec', cv).forEach(el => {
    const s = c.sections.find(x => x.id === el.dataset.id);
    const hi = $('input', el), ta = $('textarea', el);
    hi.oninput = () => { s.heading = hi.value; touch(c); };
    const grow = () => { if (imgsOf(s).length || subsOf(s).length) autoGrow(ta); };
    ta.oninput = () => { s.body = ta.value; touch(c); grow(); };
    ta.onkeydown = e => bulletKeys(e, ta, () => { s.body = ta.value; touch(c); });
    grow();
    if (FEAT.images) wireSectionImages(el, c, s);
    if (FEAT.subsections || subsOf(s).length) wireSubs(el, c, s);
    $('.x', el).onclick = () => {
      const rm = () => { c.sections = c.sections.filter(x => x !== s); releaseImages(imgsOf(s)); touch(c); drawEditCanvas(c); };
      if (!hasContent(s) && subsOf(s).length) return confirmBox('Remove section?', `“${esc(s.heading)}” and its dropdowns will be removed from this card.`, 'Remove', rm);
      hasContent(s) ? confirmBox('Remove section?', `“${esc(s.heading)}” and its ${imgsOf(s).length ? 'notes and pictures' : 'notes'} will be removed from this card.`, 'Remove', rm) : rm();
    };
    if (!stack) { dragify(el, $('.grip', el), c, s, 'move'); dragify(el, $('.rz', el), c, s, 'size'); }
  });
}
function bulletKeys(e, ta, done) {
  if (e.key !== 'Enter' || e.shiftKey) return;
  const pos = ta.selectionStart, before = ta.value.slice(0, pos), line = before.slice(before.lastIndexOf('\n') + 1);
  const m = line.match(/^(\s*)([-*•])\s/);
  if (!m) return;
  e.preventDefault();
  if (line.trim() === m[2]) { ta.value = before.slice(0, before.length - line.length) + ta.value.slice(pos); ta.selectionStart = ta.selectionEnd = pos - line.length; }
  else { const ins = '\n' + m[1] + m[2] + ' '; ta.setRangeText(ins, pos, ta.selectionEnd, 'end'); }
  done();
}
function dragify(el, handle, c, s, mode) {
  handle.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    const cv = $('#canvas'), W = cv.clientWidth;
    const sx = e.clientX, sy = e.clientY;
    const start = { l: s.x / 100 * W, t: s.y, w: s.w / 100 * W, h: s.h };
    let cur = { ...start };
    handle.setPointerCapture(e.pointerId); el.classList.add('drag');
    const move = ev => {
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (mode === 'move') {
        cur.l = Math.max(0, Math.min(W - start.w, start.l + dx)); cur.t = Math.max(0, start.t + dy);
        el.style.left = cur.l + 'px'; el.style.top = cur.t + 'px';
      } else {
        cur.w = Math.max(Math.min(160, W), Math.min(W - start.l, start.w + dx)); cur.h = Math.max(90, start.h + dy);
        el.style.width = cur.w + 'px'; el.style.height = cur.h + 'px';
      }
      cv.style.height = Math.max(parseFloat(cv.style.height) || 0, cur.t + cur.h + 24) + 'px';
    };
    const up = () => {
      handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up);
      el.classList.remove('drag');
      const snap = v => Math.round(v / 8) * 8;
      if (mode === 'move') { s.x = Math.round(cur.l / W * 1000) / 10; s.y = snap(cur.t); }
      else { s.w = Math.min(100 - s.x, Math.round(cur.w / W * 1000) / 10); s.h = snap(cur.h); }
      settle(c, s); placeAll(c); sizeCanvas(cv, c.sections); touch(c);
    };
    handle.addEventListener('pointermove', move); handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
  });
  if (mode === 'move') handle.addEventListener('keydown', e => {
    const k = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
    if (!k) return; e.preventDefault();
    s.x = Math.max(0, Math.min(100 - s.w, s.x + k[0])); s.y = Math.max(0, s.y + k[1]);
    settle(c, s); placeAll(c); sizeCanvas($('#canvas'), c.sections); touch(c);
  });
}

/* ---------- read-only back (review, source preview) ---------- */
function fmtBody(t) {
  const out = []; let list = [];
  const flush = () => { if (list.length) out.push('<ul>' + list.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>'); list = []; };
  // Keep blank lines the user typed to space text out (only the ones at the very start and end are dropped).
  for (const ln of String(t || '').replace(/^\s*\n|\n\s*$/g, '').split('\n')) { const m = ln.match(/^\s*[-*•]\s+(.*)/); if (m) list.push(m[1]); else { flush(); out.push(ln.trim() ? `<p>${esc(ln)}</p>` : '<p class="gap"><br></p>'); } }
  flush(); return out.join('');
}
function readBackHTML(c, highlight) {
  const vis = c.sections.filter(hasContent);
  if (!vis.length) return `<div class="canvas blank"><div>No notes on the back of this card yet.</div></div>`;
  const stack = mobileMQ.matches;
  const secs = stack ? vis.slice().sort((a, b) => a.y - b.y || a.x - b.x) : vis;
  return `<div class="canvas ${stack ? 'stack' : ''}" style="${stack ? '' : 'height:' + (bottomOf(vis) + 12) + 'px'}">` + secs.map(s =>
    `<div class="sec ro" data-id="${s.id}" style="${stack ? '' : `left:${s.x}%;top:${s.y}px;width:${s.w}%;height:${s.h}px`}${s.id === highlight ? ';outline:2px solid var(--acc)' : ''}"><h3>${esc(s.heading)}</h3><div class="body">${fmtBody(s.body)}${subsHTML(s, false)}${imgsHTML(s, false)}</div></div>`).join('') + '</div>';
}

/* ---------- review ---------- */
let RV = null;
function startReview(ids, label) {
  ids = ids.filter(card);
  if (!ids.length) return modal(`<h2>Nothing to review</h2><p>There are no cards here yet.</p><div class="row"><button class="primary" autofocus>OK</button></div>`, (b, close) => $('button', b).onclick = close);
  RV = { ids: ids.slice(), all: ids.slice(), i: 0, flipped: false, marks: {}, label };
  UI.view = { type: 'review' }; closeSideMobile(); renderSide(); renderView();
}
function renderReview(v) {
  $('#mobileTitle').textContent = 'Review';
  if (RV.i >= RV.ids.length) {
    const again = RV.ids.filter(id => RV.marks[id] === 'again'), got = RV.ids.filter(id => RV.marks[id] === 'got');
    v.innerHTML = `<div class="session"><div class="panel"><h2>Session complete</h2><p>${esc(RV.label)} · ${RV.ids.length} card${RV.ids.length > 1 ? 's' : ''}</p>
      <p><b>${got.length}</b> got it · <b>${again.length}</b> study again · ${RV.ids.length - got.length - again.length} unmarked</p>
      <div class="ctrls" style="justify-content:flex-start">${again.length ? `<button class="primary" id="rvAgain">Study again cards (${again.length})</button>` : ''}<button id="rvRestart">Restart all</button><button id="rvDone">Done</button></div></div></div>`;
    $('#rvAgain') && ($('#rvAgain').onclick = () => { RV.ids = again; RV.i = 0; RV.flipped = false; RV.marks = {}; renderView(); });
    $('#rvRestart').onclick = () => { RV.ids = RV.all.slice(); RV.i = 0; RV.flipped = false; RV.marks = {}; renderView(); };
    $('#rvDone').onclick = () => { UI.view = { type: 'welcome' }; renderView(); };
    return;
  }
  const c = card(RV.ids[RV.i]);
  if (!c) { RV.ids.splice(RV.i, 1); return renderView(); }
  const mk = RV.marks[c.id];
  v.innerHTML = `<div class="session">
    <div class="sess-top"><span><span class="prog">Card ${RV.i + 1} of ${RV.ids.length}</span> <span class="muted">· ${esc(RV.label)}</span> ${mk ? `<span class="mark">${mk === 'got' ? 'Got it' : 'Study again'}</span>` : ''}</span>
      <span style="display:flex;gap:6px"><button id="rvShuffle">Shuffle</button><button id="rvEdit">Edit card</button><button id="rvEnd">End</button></span></div>
    <div class="bar"><i style="width:${(RV.i / RV.ids.length) * 100}%"></i></div>
    ${RV.flipped ? `<div class="back"><div class="back-head"><span class="ttl">${esc(untitled(c))}</span></div>${readBackHTML(c)}</div>${linksHTML(c, true)}`
      : `<div class="front" id="rvFront" style="cursor:pointer"><div class="ttl">${esc(untitled(c))}</div></div><p class="flipnote">Try to recall the answer, then flip. Space flips, arrow keys move.</p>`}
    <div class="ctrls"><button id="rvPrev" ${RV.i ? '' : 'disabled'}>Previous</button><button class="primary" id="rvFlip">${RV.flipped ? 'Show front' : 'Flip card'}</button><button id="rvNext">Next</button></div>
    <div class="ctrls"><button class="again" id="rvBad">Study again</button><button class="got" id="rvGood">Got it</button></div></div>`;
  const go = d => { RV.i = Math.max(0, RV.i + d); RV.flipped = false; renderView(); };
  $('#rvPrev').onclick = () => go(-1); $('#rvNext').onclick = () => go(1);
  $('#rvFlip').onclick = () => { RV.flipped = !RV.flipped; renderView(); };
  $('#rvFront') && ($('#rvFront').onclick = $('#rvFlip').onclick);
  $('#rvGood').onclick = () => { RV.marks[c.id] = 'got'; go(1); };
  $('#rvBad').onclick = () => { RV.marks[c.id] = 'again'; go(1); };
  $('#rvShuffle').onclick = () => { for (let i = RV.ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [RV.ids[i], RV.ids[j]] = [RV.ids[j], RV.ids[i]]; } RV.i = 0; RV.flipped = false; renderView(); };
  $('#rvEdit').onclick = () => openCard(c.id, RV.flipped ? 'back' : 'front');
  $('#rvEnd').onclick = () => { RV.i = RV.ids.length; renderView(); };
  $$('[data-peek]', v).forEach(b => b.onclick = () => previewCard(card(b.dataset.peek)));
}
document.addEventListener('keydown', e => {
  if (UI.view.type !== 'review' || !RV || RV.i >= RV.ids.length || e.target.closest('input,textarea,select') || !$('#modal').hidden) return;
  if (e.key === ' ') { e.preventDefault(); $('#rvFlip')?.click(); }
  else if (e.key === 'ArrowRight') $('#rvNext')?.click();
  else if (e.key === 'ArrowLeft') $('#rvPrev')?.click();
});

/* ---------- quizzes ---------- */
let QS = null, QZ = null;
function quizSetup(ids, label) {
  const pr = S.ui.quizPrefs = Object.assign({ types: ['mc', 'sata'], diff: { mc: 3, sata: 3, fib: 3 }, blanks: 2, count: 10 }, S.ui.quizPrefs || {});
  QS = { ids: ids.filter(card), off: new Set(), count: pr.count, types: pr.types.slice(), diff: { ...pr.diff }, blanks: pr.blanks, label, reply: '', err: '' };
  UI.view = { type: 'quizsetup' }; closeSideMobile(); renderSide(); renderView();
}
function renderQuizSetup(v) {
  $('#mobileTitle').textContent = 'Practice quiz';
  const use = QS.ids.filter(id => !QS.off.has(id));
  const withNotes = use.map(card).filter(c => c.sections.some(s => s.body.trim()));
  const mkPrompt = () => withNotes.length ? QuizGen.buildPrompt(withNotes, QS.count, { types: QS.types, diff: QS.diff, blanks: QS.blanks }) : '';
  const prompt = mkPrompt();
  const rememberPrefs = () => { S.ui.quizPrefs = { types: QS.types.slice(), diff: { ...QS.diff }, blanks: QS.blanks, count: QS.count }; save(); };
  v.innerHTML = `<div class="session">
    <div class="panel"><h2>Practice quiz: ${esc(QS.label)}</h2>
      <p class="muted">These cards will be used. Untick any you want to leave out. Empty sections are never used.</p>
      <div class="srclist">${QS.ids.length ? QS.ids.map(id => { const c = card(id); const n = c.sections.filter(s => s.body.trim()).length;
        return `<label><input type="checkbox" data-id="${id}" ${QS.off.has(id) ? '' : 'checked'}> <span>${esc(untitled(c))} <span class="muted">· ${esc(cardPath(c))} · ${n} section${n === 1 ? '' : 's'} with notes</span></span></label>`; }).join('') : '<p class="muted">No cards selected.</p>'}</div>
      <div class="formrow"><label>Questions <select id="qCount">${[5, 10, 15, 20, 25].map(n => `<option ${n === QS.count ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
      <p class="muted" style="margin:10px 0 4px">Question types (tick more than one to mix them)</p>
      <div class="qtypes">${Object.entries(QuizGen.TYPES).map(([k, l]) => { const on = QS.types.includes(k);
        return `<div class="qtype ${on ? 'on' : ''}"><label class="qt-name"><input type="checkbox" data-type="${k}" ${on ? 'checked' : ''}> ${l}</label>
          ${on ? `<label class="slider">Difficulty <input type="range" min="1" max="5" step="1" value="${QS.diff[k]}" data-diff="${k}" aria-label="${l} difficulty"><output id="dv-${k}">${QS.diff[k]} · ${QuizGen.LEVELS[QS.diff[k]]}</output></label>` : ''}
          ${on && k === 'fib' ? `<label class="slider">Missing words <input type="range" min="1" max="5" step="1" value="${QS.blanks}" id="blanks" aria-label="Missing words per question"><output id="bv">${QS.blanks} per question</output></label><p class="fine" style="margin:0">Claude blanks the most important terms from your notes.</p>` : ''}</div>`; }).join('')}</div>
    </div>
    <div class="panel"><h2>Make the quiz with your Claude chat (free)</h2>
      ${withNotes.length ? `<p class="muted" style="margin-top:0">${withNotes.length} card${withNotes.length === 1 ? '' : 's'} with notes. The prompt tells Claude to use only these notes, cite the card and section for every question, never invent doses or clinical details, and write fewer questions if your notes don't support ${QS.count}.</p>
      <ol class="steps">
        <li><b>Copy the prompt</b> and paste it into a new chat at claude.ai.
          <div class="ctrls" style="justify-content:flex-start;margin-top:8px"><button class="primary" id="cpPrompt">Copy prompt</button><span class="muted" id="cpMsg" role="status"></span></div>
          <details><summary>See the prompt</summary><textarea id="promptBox" readonly rows="8">${esc(prompt)}</textarea></details></li>
        <li><b>Paste Claude's whole reply here</b>, then save.
          <textarea id="replyBox" rows="6" placeholder="Paste Claude's reply here">${esc(QS.reply || '')}</textarea>
          <div class="ctrls" style="justify-content:flex-start"><button class="primary" id="saveQ" ${(QS.reply || '').trim() ? '' : 'disabled'}>Check and save quiz</button></div></li>
      </ol>
      ${QS.err ? `<p class="danger">${esc(QS.err)}</p>` : ''}` : '<p class="muted">None of the selected cards have notes on the back yet, so there is nothing to make questions from.</p>'}
    </div>
    <div class="panel"><h2><span class="badge sample">Sample</span>Try the quiz features now</h2>
      <p>This opens a <b>sample quiz written in advance</b>. It is <b>not made from your notes</b>. It cites three sample cards, which will be added in a class called “${esc(SAMPLE.className)}” so you can test opening source cards. Delete that class whenever you like.</p>
      <button id="sampleQ">Open sample quiz</button></div></div>`;
  $$('.srclist input', v).forEach(i => i.onchange = () => { i.checked ? QS.off.delete(i.dataset.id) : QS.off.add(i.dataset.id); renderView(); });
  $('#qCount').onchange = e => { QS.count = +e.target.value; renderView(); };
  $('#qCount').addEventListener('change', rememberPrefs);
  $$('[data-type]', v).forEach(x => x.onchange = () => {
    QS.types = Object.keys(QuizGen.TYPES).filter(k => k === x.dataset.type ? x.checked : QS.types.includes(k));
    if (!QS.types.length) QS.types = [x.dataset.type];
    rememberPrefs(); renderView();
  });
  const livePrompt = () => { const pb = $('#promptBox'); if (pb) pb.value = mkPrompt(); rememberPrefs(); };
  $$('[data-diff]', v).forEach(r => r.oninput = () => { const k = r.dataset.diff; QS.diff[k] = +r.value; $('#dv-' + k).textContent = r.value + ' · ' + QuizGen.LEVELS[+r.value]; livePrompt(); });
  $('#blanks') && ($('#blanks').oninput = e => { QS.blanks = +e.target.value; $('#bv').textContent = QS.blanks + ' per question'; livePrompt(); });
  $('#sampleQ').onclick = () => makeSampleQuiz(QS.count, QS.types);
  if (!withNotes.length) return;
  $('#cpPrompt').onclick = async () => {
    try { await navigator.clipboard.writeText(mkPrompt()); $('#cpMsg').textContent = 'Copied. Paste it into Claude.'; }
    catch { const d = $('details', v); d.open = true; $('#promptBox').select(); $('#cpMsg').textContent = 'Copy was blocked here. The prompt is selected below: press Ctrl+C or ⌘C.'; }
  };
  const rb = $('#replyBox');
  rb.oninput = () => { QS.reply = rb.value; $('#saveQ').disabled = !rb.value.trim(); };
  $('#saveQ').onclick = () => {
    try {
      const out = QuizGen.parseReply(rb.value, withNotes);
      const notes = [out.shortfallReason, ...out.dropped].filter(Boolean).join(' ');
      const q = { id: uid(), name: QS.label + ' quiz', sample: false, created: Date.now(), cardIds: withNotes.map(c => c.id), format: QS.types.join('+'), difficulty: { ...QS.diff }, blanks: QS.types.includes('fib') ? QS.blanks : null, requested: QS.count,
        shortfall: out.questions.length < QS.count ? (notes || `Claude wrote ${out.questions.length} of the ${QS.count} questions requested.`) : (notes || null),
        questions: out.questions.map(x => ({ id: uid(), ...x })), attempts: [] };
      S.quizzes.push(q); QS.reply = ''; QS.err = ''; save(); quizOverview(q.id);
    } catch (e) { QS.err = e.message; renderView(); }
  };
}
function ensureSampleCards() {
  let c = S.classes.find(x => x.id === S.ui.sampleClassId);
  const map = {};
  if (c) { for (const sc of SAMPLE.cards) { const found = S.cards.find(x => x.sampleKey === sc.key && x.classId === c.id); if (found) map[sc.key] = found; } }
  if (!c) { c = { id: uid(), name: SAMPLE.className }; S.classes.push(c); S.ui.sampleClassId = c.id; }
  for (const sc of SAMPLE.cards) if (!map[sc.key]) {
    const n = { id: uid(), classId: c.id, folderId: null, sampleKey: sc.key, title: sc.title, tags: sc.tags.slice(), created: Date.now(), updated: Date.now(), sections: sc.sections.map(s => ({ ...s, id: uid(), key: s.key })) };
    S.cards.push(n); map[sc.key] = n;
  }
  return map;
}
function makeSampleQuiz(count, types) {
  const map = ensureSampleCards();
  let qs = SAMPLE.questions.filter(q => types.includes(q.type));
  const avail = qs.length; qs = qs.slice(0, count);
  const q = { id: uid(), name: 'Sample quiz (not from your notes)', sample: true, created: Date.now(), requested: count,
    format: types.join('+'), shortfall: avail < count ? `The sample set only has ${avail} questions of the types you picked, so this quiz has ${avail} instead of ${count}.` : null,
    questions: qs.map(x => { const c = map[x.src[0]]; const s = c.sections.find(y => y.key === x.src[1]) || c.sections[0];
      return { id: uid(), type: x.type, stem: x.stem, ...(x.type === 'fib' ? { blanks: x.blanks.map(b => b.slice()) } : { options: x.options.slice(), answer: x.answer.slice() }), rationale: x.rationale, src: { cardId: c.id, sectionId: s.id } }; }), attempts: [] };
  S.quizzes.push(q); save(); quizOverview(q.id);
}
function quizOverview(id) {
  UI.view = { type: 'quizview', quizId: id }; closeSideMobile(); renderSide(); renderView();
}
function renderQuizView(v) {
  const q = quiz(UI.view.quizId); if (!q) { UI.view = { type: 'welcome' }; return renderView(); }
  $('#mobileTitle').textContent = q.name;
  const last = q.attempts[q.attempts.length - 1];
  v.innerHTML = `<div class="session"><div class="panel">
    <h2>${q.sample ? '<span class="badge sample">Sample</span>' : ''}${esc(q.name)}</h2>
    ${q.sample ? `<p class="warnnote">Sample quiz written in advance for testing. These questions were not generated from your notes.</p>` : ''}
    <p>${q.questions.length} question${q.questions.length === 1 ? '' : 's'} · saved ${new Date(q.created).toLocaleDateString()} · retakes use the same saved questions, with no new generation.</p>
    ${q.shortfall ? `<p class="note">${q.questions.length < (q.requested || 0) ? 'Fewer questions than requested. ' : ''}${esc(q.shortfall)}</p>` : ''}
    ${q.attempts.length ? `<p><b>Attempts:</b> ${q.attempts.slice(-5).map(a => `${a.score}/${a.total}`).join(', ')}</p>` : ''}
    <div class="ctrls" style="justify-content:flex-start"><button class="primary" id="take">${q.attempts.length ? 'Retake quiz' : 'Start quiz'}</button>
      ${last && last.missed.length ? `<button id="missed">Review missed (${last.missed.length})</button>` : ''}
      <button id="qRen">Rename</button><button class="danger" id="qDel">Delete</button></div></div></div>`;
  $('#take').onclick = () => { QZ = { quizId: q.id, order: q.questions.map((_, i) => i), i: 0, picks: {}, done: {}, mode: 'take' }; UI.view = { type: 'quiz', quizId: q.id }; renderView(); };
  $('#missed') && ($('#missed').onclick = () => reviewMissed(q, last.missed));
  $('#qRen').onclick = () => ask('Rename quiz', q.name, n => { q.name = n; save(); renderAll(); });
  $('#qDel').onclick = () => confirmBox('Delete quiz?', `“${esc(q.name)}” and its scores will be deleted. Your cards stay.`, 'Delete', () => { S.quizzes = S.quizzes.filter(x => x !== q); UI.view = { type: 'welcome' }; save(); renderAll(); });
}
function reviewMissed(q, missed) {
  QZ = { quizId: q.id, order: missed.slice(), i: 0, picks: Object.fromEntries(missed.map(i => [i, (q.attempts[q.attempts.length - 1].picks || {})[i] || []])), done: Object.fromEntries(missed.map(i => [i, true])), mode: 'missed' };
  UI.view = { type: 'quiz', quizId: q.id }; renderView();
}
const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
const isRight = (item, picks) => item.type === 'fib' ? item.blanks.every((acc, i) => QuizGen.checkBlank((picks || [])[i] || '', acc)) : sameSet(picks || [], item.answer);
function renderQuiz(v) {
  const q = quiz(QZ.quizId); if (!q) { UI.view = { type: 'welcome' }; return renderView(); }
  if (QZ.i >= QZ.order.length) return renderQuizResult(v, q);
  const qi = QZ.order[QZ.i], item = q.questions[qi], picks = QZ.picks[qi] || [], done = !!QZ.done[qi];
  const multi = item.type === 'sata', fib = item.type === 'fib';
  const c = card(item.src.cardId), sec = c && c.sections.find(s => s.id === item.src.sectionId);
  const right = done && isRight(item, picks);
  v.innerHTML = `<div class="session">
    <div class="sess-top"><span><span class="prog">${QZ.mode === 'missed' ? 'Missed question' : 'Question'} ${QZ.i + 1} of ${QZ.order.length}</span> <span class="muted">· ${q.sample ? '<span class="badge sample">Sample</span>' : ''}${esc(q.name)}</span></span><button id="qExit">Exit</button></div>
    <div class="bar"><i style="width:${(QZ.i / QZ.order.length) * 100}%"></i></div>
    <div class="panel"><p class="muted" style="margin:0 0 4px">${fib ? `Fill in the blank${item.blanks.length > 1 ? 's' : ''}` : multi ? 'Select all that apply' : 'Choose one'}</p>
      ${fib ? `<p class="fib">${item.stem.split('___').map((part, i, arr) => esc(part) + (i < arr.length - 1 ? fibInput(item, i, picks[i], done) : '')).join('')}</p>` : `<h2 style="font-size:19px">${esc(item.stem)}</h2>`}
      <div class="opts">${fib ? '' : item.options.map((o, i) => { const sel = picks.includes(i), ok = item.answer.includes(i);
        const cl = done ? (ok ? 'right' : sel ? 'wrong' : '') : '';
        return `<label class="opt ${cl}"><input type="${multi ? 'checkbox' : 'radio'}" name="ans" value="${i}" ${sel ? 'checked' : ''} ${done ? 'disabled' : ''}><span>${esc(o)}${done && ok ? ' <b>✓ correct</b>' : ''}</span></label>`; }).join('')}</div>
      ${done ? `<div class="note"><p style="margin:0 0 6px"><b>${right ? 'Correct.' : 'Not quite.'}</b> Answer: ${fib ? item.blanks.map(a => esc(a[0])).join('; ') + fibCloseNote(item, picks) : item.answer.map(i => esc(item.options[i])).join('; ')}</p>
        <p style="margin:0 0 6px"><b>Rationale:</b> ${esc(item.rationale)}</p>
        <p style="margin:0"><b>Source:</b> ${c ? `${esc(untitled(c))} → ${esc(sec ? sec.heading : 'section removed')} <button class="mini" id="src">Open source card</button>` : 'the source card was deleted'}</p></div>` : ''}
      <div class="ctrls" style="justify-content:flex-start">${done ? `<button class="primary" id="qNext">${QZ.i + 1 < QZ.order.length ? 'Next question' : QZ.mode === 'missed' ? 'Finish review' : 'See score'}</button>` : `<button class="primary" id="qSubmit" ${picks.some(x => fib ? x && String(x).trim() : true) && picks.length ? '' : 'disabled'}>Submit answer</button>`}</div></div></div>`;
  $('#qExit').onclick = () => quizOverview(q.id);
  $$('.blank', v).forEach(inp => {
    inp.oninput = () => { const arr = QZ.picks[qi] = QZ.picks[qi] || []; arr[+inp.dataset.b] = inp.value; $('#qSubmit').disabled = !arr.some(x => x && x.trim()); };
    inp.onkeydown = e => { if (e.key === 'Enter' && !$('#qSubmit').disabled) $('#qSubmit').click(); };
  });
  if (fib && !done) $('.blank', v)?.focus();
  $$('[name=ans]', v).forEach(inp => inp.onchange = () => { QZ.picks[qi] = $$('[name=ans]:checked', v).map(x => +x.value); $('#qSubmit').disabled = !QZ.picks[qi].length; });
  $('#qSubmit') && ($('#qSubmit').onclick = () => { QZ.done[qi] = true; renderView(); });
  $('#qNext') && ($('#qNext').onclick = () => { QZ.i++; if (QZ.i >= QZ.order.length && QZ.mode === 'take') recordAttempt(q); renderView(); });
  $('#src') && ($('#src').onclick = () => previewCard(c, sec && sec.id));
}
function fibInput(item, i, val, done) {
  const res = done ? QuizGen.checkBlank(val || '', item.blanks[i]) : null;
  const w = Math.max(6, Math.min(22, (item.blanks[i][0] || '').length + 3));
  return `<input class="blank ${done ? (res ? 'right' : 'wrong') : ''}" data-b="${i}" value="${esc(val || '')}" ${done ? 'disabled' : ''} style="width:${w}ch" aria-label="Blank ${i + 1}" autocomplete="off" autocapitalize="off" spellcheck="false">` +
    (done && !res ? `<span class="fix">${esc(item.blanks[i][0])}</span>` : '');
}
function fibCloseNote(item, picks) {
  const close = item.blanks.map((acc, i) => QuizGen.checkBlank((picks || [])[i] || '', acc) === 'close' ? acc[0] : null).filter(Boolean);
  return close.length ? ` <span class="muted">(counted as correct; check the spelling of ${close.map(x => '“' + esc(x) + '”').join(', ')})</span>` : '';
}
function recordAttempt(q) {
  const missed = QZ.order.filter(i => !isRight(q.questions[i], QZ.picks[i]));
  q.attempts.push({ at: Date.now(), score: QZ.order.length - missed.length, total: QZ.order.length, missed, picks: { ...QZ.picks } }); save(); renderSide();
}
function renderQuizResult(v, q) {
  if (QZ.mode === 'missed') return quizOverview(q.id);
  const a = q.attempts[q.attempts.length - 1];
  v.innerHTML = `<div class="session"><div class="panel"><h2>${q.sample ? '<span class="badge sample">Sample</span>' : ''}${esc(q.name)}</h2>
    <p class="score">${a.score} / ${a.total}</p><p class="muted">${Math.round(a.score / a.total * 100)}% · saved with this quiz</p>
    <div class="ctrls" style="justify-content:flex-start">${a.missed.length ? `<button class="primary" id="rm">Review missed (${a.missed.length})</button>` : ''}<button id="rt">Retake quiz</button><button id="bk">Back to quiz</button></div></div></div>`;
  $('#rm') && ($('#rm').onclick = () => reviewMissed(q, a.missed));
  $('#rt').onclick = () => { QZ = { quizId: q.id, order: q.questions.map((_, i) => i), i: 0, picks: {}, done: {}, mode: 'take' }; renderView(); };
  $('#bk').onclick = () => quizOverview(q.id);
}
function previewCard(c, secId) {
  modal(`<h2>${esc(untitled(c))}</h2><p class="muted" style="margin-top:0">${esc(cardPath(c))}</p><div style="min-width:min(760px,80vw)">${readBackHTML(c, secId)}</div>
    <div class="row"><button id="pvGo">${UI.view.type === 'quiz' ? 'Go to card (leaves quiz)' : UI.view.type === 'review' ? 'Edit card (leaves review)' : 'Open card'}</button><button class="primary" id="pvClose" autofocus>${UI.view.type === 'quiz' ? 'Back to question' : 'Close'}</button></div>`, (b, close) => {
    b.style.width = 'min(900px,100%)';
    $('#pvClose', b).onclick = close; $('#pvGo', b).onclick = () => { close(); openCard(c.id, 'back'); };
  });
}

/* ---------- export / import ---------- */
function exportData() {
  const json = JSON.stringify({ app: 'nursing-study', exported: new Date().toISOString(), data: S }, null, 2);
  modal(`<h2>Export your work</h2><p>This backup holds all classes, folders, cards, tags, section layouts and saved quizzes. Keep the file somewhere safe; you can import it into the published site later.</p>
    <textarea readonly rows="8" style="width:100%;font:12px/1.4 ui-monospace,monospace">${esc(json)}</textarea>
    <div class="row"><button class="cancel">Close</button><button id="cp">Copy</button><button class="primary" id="dl">Download file</button></div><p class="fine" id="exMsg"></p>`, (b, close) => {
    $('.cancel', b).onclick = close;
    $('#cp', b).onclick = async () => { try { await navigator.clipboard.writeText(json); $('#exMsg', b).textContent = 'Copied. Paste it into a text file to keep it.'; } catch { $('textarea', b).select(); $('#exMsg', b).textContent = 'Copy blocked here. The text is selected: press Ctrl+C or ⌘C.'; } };
    $('#dl', b).onclick = () => {
      try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = 'nursing-study-backup-' + new Date().toLocaleDateString('en-CA') + '.json'; document.body.appendChild(a); a.click(); a.remove(); $('#exMsg', b).textContent = 'If no file appeared, this preview blocks downloads. Use Copy instead.'; }
      catch { $('#exMsg', b).textContent = 'Downloads are blocked in this preview. Use Copy instead.'; }
    };
  });
}
function importData() {
  modal(`<h2>Import a backup</h2><p>Choose an exported file or paste its text. Importing <b>replaces</b> everything currently saved ${Store.kind === 'server' ? 'in your account' : 'in this browser'}.</p>
    <button id="pick">Choose file…</button><textarea id="paste" rows="6" style="width:100%;margin-top:8px;font:12px/1.4 ui-monospace,monospace" placeholder="…or paste backup text here"></textarea>
    <p class="danger" id="imErr"></p><div class="row"><button class="cancel">Cancel</button><button class="primary" id="doImp">Replace my data</button></div>`, (b, close) => {
    $('.cancel', b).onclick = close;
    const fi = $('#fileIn');
    $('#pick', b).onclick = () => { fi.value = ''; fi.click(); };
    fi.onchange = async () => { const f = fi.files[0]; if (f) $('#paste', b).value = await f.text(); };
    $('#doImp', b).onclick = () => {
      try {
        const raw = JSON.parse($('#paste', b).value);
        const d = raw && raw.data ? raw.data : raw;
        if (!d || !Array.isArray(d.cards) || !Array.isArray(d.classes)) throw new Error('This does not look like a study cards backup.');
        S = StoreUtil.migrate(d); UI.view = { type: 'welcome' }; UI.selected.clear(); UI.tags.clear(); save(); close(); renderAll();
      } catch (e) { $('#imErr', b).textContent = e.message.startsWith('This') ? e.message : 'Could not read that backup: ' + e.message; }
    };
  });
}

/* ====================================================================================
   Extras. Each block is switched by features.js and can be deleted on its own.
   ==================================================================================== */

/* ---------- feature: images (paste screenshots into sections) ---------- */
const PIC_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/></svg>';
function imgsHTML(s, editable) {
  const list = imgsOf(s);
  if (!list.length) return '';
  return `<div class="imgs">${list.map(i => `<figure class="img" data-img="${esc(i.id)}"><img ${i.data ? `src="${esc(i.data)}"` : `data-img-path="${esc(i.path || '')}"`} alt="Picture in ${esc(s.heading)}" width="${+i.w || 800}" height="${+i.h || 600}">${editable ? `<button class="img-x" data-rmimg="${esc(i.id)}" aria-label="Remove picture" title="Remove picture">✕</button>` : ''}</figure>`).join('')}</div>`;
}
const isImageFile = f => f && /^image\//.test(f.type);
function clipboardImages(e) {
  const dt = e.clipboardData; if (!dt) return [];
  const files = [...(dt.items || [])].filter(i => i.kind === 'file' && isImageFile(i)).map(i => i.getAsFile()).filter(Boolean);
  if (!files.length) return [];
  const text = dt.getData('text/plain');   // copying text from Word/PowerPoint also carries a picture of it: keep the text then
  return text && text.trim() ? [] : files;
}
function wireSectionImages(el, c, s) {
  $('textarea', el).addEventListener('paste', e => { const f = clipboardImages(e); if (f.length) { e.preventDefault(); addImages(c, s, f); } });
  $('.pic', el).onclick = () => pickImages(c, s);
  el.addEventListener('dragover', e => { if ([...(e.dataTransfer?.items || [])].some(i => i.kind === 'file')) { e.preventDefault(); el.classList.add('dropping'); } });
  el.addEventListener('dragleave', e => { if (!el.contains(e.relatedTarget)) el.classList.remove('dropping'); });
  el.addEventListener('drop', e => { el.classList.remove('dropping'); const f = [...(e.dataTransfer?.files || [])].filter(isImageFile); if (f.length) { e.preventDefault(); addImages(c, s, f); } });
  $$('[data-rmimg]', el).forEach(b => b.onclick = () => confirmBox('Remove picture?', 'This picture will be removed from the section.', 'Remove', () => {
    const img = imgsOf(s).find(i => i.id === b.dataset.rmimg); if (!img) return;
    s.images = imgsOf(s).filter(i => i !== img); releaseImages([img]); touch(c); drawEditCanvas(c);
  }));
  $$('.img img', el).forEach(img => img.onclick = () => lightbox(img));
}
function pickImages(c, s) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = CardImages.ACCEPT; i.multiple = true;
  i.onchange = () => { const f = [...i.files].filter(isImageFile); if (f.length) addImages(c, s, f); };
  i.click();
}
function lightbox(img) {
  if (!img.src) return;
  modal(`<img class="lightbox" src="${esc(img.src)}" alt="${esc(img.alt)}"><div class="row"><button class="primary" autofocus>Close</button></div>`, (b, close) => { b.classList.add('wide-box'); $('button', b).onclick = close; });
}
let imgBusy = 0;
async function addImages(c, s, files) {
  const cvW = Math.max(320, $('#canvas')?.clientWidth || 900);
  let fresh = false;
  if (!s) {   // pasted with no section chosen: make a picture section for it
    const w = 48, h = 200, p = findSpot(c, w, h);
    s = { id: uid(), type: 'Custom', heading: 'Picture', body: '', x: p.x, y: p.y, w, h, images: [] };
    c.sections.push(s); touch(c); drawEditCanvas(c);
    fresh = true;
  }
  const secEl = () => $(`.sec[data-id="${s.id}"]`);
  const hadFocus = document.activeElement && secEl()?.contains(document.activeElement) ? document.activeElement.tagName : null;
  const busy = document.createElement('div'); busy.className = 'img-busy'; busy.textContent = files.length > 1 ? `Adding ${files.length} pictures…` : 'Adding picture…';
  secEl()?.querySelector('.sec-b')?.appendChild(busy);
  imgBusy++; setStatus('Adding picture…');
  const added = [], errors = [];
  for (const f of files) { try { added.push(await CardImages.add(f)); } catch (e) { errors.push(e.message); } }
  imgBusy--; busy.remove();
  const alive = card(c.id) === c && c.sections.includes(s);
  if (!alive) { releaseImages(added); return; }
  if (added.length) {
    s.images = [...imgsOf(s), ...added];
    if (fresh && !mobileMQ.matches) { const wide = Math.max(...added.map(a => a.w)); s.w = Math.max(30, Math.min(100 - s.x, Math.round((wide + 24) / cvW * 1000) / 10)); }
    touch(c);
  }
  if (UI.view.type === 'card' && UI.view.id === c.id && UI.face === 'back') {
    drawEditCanvas(c);
    const el = secEl();
    if (el && added.length && !mobileMQ.matches) {   // grow the box so the new picture shows
      const need = $('.sec-h', el).offsetHeight + $('.sec-b', el).scrollHeight + 6;
      if (need > s.h) { s.h = Math.min(1400, Math.ceil(need / 8) * 8); settle(c, s); placeAll(c); sizeCanvas($('#canvas'), c.sections); touch(c); }
    }
    if (el && hadFocus) $(hadFocus === 'INPUT' ? '.sec-h input' : 'textarea', el)?.focus({ preventScroll: true });
    if (el && added.length) el.scrollIntoView({ block: 'nearest' });
  }
  if (!imgBusy) save();
  if (errors.length) modal(`<h2>Picture not added</h2><p>${esc(errors[0])}</p><div class="row"><button class="primary" autofocus>OK</button></div>`, (b, close) => $('button', b).onclick = close);
}
document.addEventListener('paste', e => {
  if (!FEAT.images || e.defaultPrevented || UI.view.type !== 'card' || UI.face !== 'back' || !$('#modal').hidden) return;
  const t = e.target;
  if (t.closest && t.closest('#title, #tagbox, .cardbar')) return;
  const f = clipboardImages(e); if (!f.length) return;
  const c = card(UI.view.id); if (!c) return;
  e.preventDefault();
  const secId = t.closest && t.closest('.sec')?.dataset.id;
  addImages(c, secId ? c.sections.find(s => s.id === secId) : null, f);
});

/* ---------- feature: symbol bar ---------- */
function symSVG(name) {
  const g = window.HAND_SYMBOLS && HAND_SYMBOLS[name];
  if (!g) return '';
  if (g.dots) return `<svg viewBox="0 0 24 24" aria-hidden="true">${g.dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.9" fill="currentColor"/>`).join('')}</svg>`;
  // drawn twice, the second pass slightly off, like a pen going over the line again
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><g stroke-width="2.1">${g.map(d => `<path d="${d}"/>`).join('')}</g><g stroke-width="1.1" opacity=".55" transform="translate(.45 -.35) rotate(1.2 12 12)">${g.map(d => `<path d="${d}"/>`).join('')}</g></svg>`;
}
function symbolBarHTML() {
  return `<div class="symbar" role="toolbar" aria-label="Insert a symbol">${FEAT.symbols.map((x, i) =>
    `<button type="button" class="sym" data-sym="${i}" title="${esc(x.text)}  ${esc(x.name || '')}" aria-label="Insert ${esc(x.name || x.text)}">${symSVG(x.draw) || `<span class="hand">${esc(x.text)}</span>`}</button>`).join('')}<span class="symhint" role="status"></span></div>`;
}
let lastEdit = null;   // the box you were typing in, so a symbol goes there even after the page redraws
const EDITABLE = '#title, .sec textarea, .sec-h input, .sub-h input';
document.addEventListener('focusin', e => {
  const t = e.target; if (!t.matches || !t.matches(EDITABLE)) return;
  const sec = t.closest('.sec');
  const sub = t.closest('.sub');
  lastEdit = { el: t, cardId: UI.view.id, title: t.id === 'title', sec: sec && sec.dataset.id, sub: sub && sub.dataset.sub, head: t.tagName === 'INPUT', start: null, end: null };
});
document.addEventListener('focusout', e => { if (lastEdit && e.target === lastEdit.el) { lastEdit.start = e.target.selectionStart; lastEdit.end = e.target.selectionEnd; } });
function editTarget() {
  if (!lastEdit || UI.view.type !== 'card' || lastEdit.cardId !== UI.view.id) return UI.face === 'front' ? $('#title') : null;
  if (document.contains(lastEdit.el)) return lastEdit.el;
  const el = lastEdit.title ? $('#title') : lastEdit.sub ? $(`.sub[data-sub="${lastEdit.sub}"] ${lastEdit.head ? '.sub-h input' : 'textarea'}`) : $(`.sec[data-id="${lastEdit.sec}"] ${lastEdit.head ? '.sec-h input' : '.sec-b > textarea'}`);
  if (!el) return UI.face === 'front' ? $('#title') : null;
  const st = lastEdit.start; lastEdit.el = el;
  if (st != null) try { el.setSelectionRange(Math.min(st, el.value.length), Math.min(lastEdit.end ?? st, el.value.length)); } catch (e) {}
  return el;
}
function insertSymbol(text, bar) {
  const el = editTarget();
  if (!el) { const h = bar && $('.symhint', bar); if (h) { h.textContent = 'Click in a section first, then tap a symbol.'; clearTimeout(h._t); h._t = setTimeout(() => h.textContent = '', 3000); } return; }
  if (document.activeElement !== el) el.focus({ preventScroll: true });
  const a = el.selectionStart ?? el.value.length, b = el.selectionEnd ?? a;
  el.setRangeText(text, a, b, 'end');
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('.sym')) e.preventDefault(); });   // keep the cursor where it is
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.sym'); if (b && FEAT.symbolBar) insertSymbol(FEAT.symbols[+b.dataset.sym].text, b.closest('.symbar')); });

/* ---------- feature: duplicate card ---------- */
function duplicateCard(c) {
  const d = JSON.parse(JSON.stringify(c));
  Object.assign(d, { id: uid(), title: c.title.trim() ? c.title.trim() + ' (copy)' : '', created: Date.now(), updated: Date.now(), links: [] });
  delete d.sampleKey;
  d.sections.forEach(s => { s.id = uid(); delete s.key; imgsOf(s).forEach(i => i.id = uid()); subsOf(s).forEach(u => u.id = uid()); });   // pictures are shared, never deleted while either card uses them
  S.cards.push(d); save(); openCard(d.id, 'front', true);
  setTimeout(() => $('#title')?.select(), 10);
}

/* ---------- feature: card templates ---------- */
const STARTER_TEMPLATES = [
  { name: 'Disease', sections: [['Pathophysiology', 0, 0, 48, 160], ['Risk factors', 52, 0, 48, 160], ['Symptoms', 0, 176, 48, 176], ['Labs and diagnostics', 52, 176, 48, 176], ['Medications', 0, 368, 48, 160], ['Nursing interventions', 52, 368, 48, 160], ['Patient teaching', 0, 544, 100, 128]] },
  { name: 'Medication', sections: [['Drug class', 0, 0, 48, 120], ['How it works', 52, 0, 48, 120], ['Used for', 0, 136, 48, 152], ['Side effects', 52, 136, 48, 152], ['Nursing considerations', 0, 304, 48, 176], ['Patient teaching', 52, 304, 48, 176]] }
];
function ensureTemplates() {
  if (!FEAT.templates || Array.isArray(S.templates)) return;
  S.templates = STARTER_TEMPLATES.map(t => ({ id: uid(), name: t.name, sections: t.sections.map(([heading, x, y, w, h]) => ({ type: SECTION_TYPES.includes(heading) ? heading : 'Custom', heading, body: '', x, y, w, h })) }));
}
const tplSections = (t, dy = 0) => t.sections.map(s => ({ id: uid(), type: s.type, heading: s.heading, body: s.body || '', x: s.x, y: s.y + dy, w: s.w, h: s.h,
  ...(subsOf(s).length ? { subs: subsOf(s).map(u => ({ id: uid(), heading: u.heading, body: u.body || '', open: u.open })) } : {}) }));
function applyTemplate(c, t) {
  if (!t) return;
  c.sections.push(...tplSections(t, c.sections.length ? bottomOf(c.sections) + 16 : 0));
  touch(c); UI.face = 'back'; renderView();
  $('#canvas .sec textarea')?.focus();
}
function saveTemplate(c) {
  if (!c.sections.length) return modal(`<h2>Nothing to save yet</h2><p>Add some sections to the back of this card first. The template keeps their headings, sizes and places.</p><div class="row"><button class="primary" autofocus>OK</button></div>`, (b, close) => $('button', b).onclick = close);
  modal(`<h2>Save as a template</h2><form><label class="muted" for="tpName">Template name</label><input type="text" id="tpName" value="${esc(c.title.trim())}" placeholder="e.g. Disease, Medication, Lab value" autofocus>
    <p class="muted">Saves the ${c.sections.length} section${c.sections.length > 1 ? 's' : ''} on the back: headings, sizes and places.</p>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="tpBody"> Also keep the notes text (pictures are not copied)</label>
    <div class="row"><button type="button" class="cancel">Cancel</button><button class="primary">Save template</button></div></form>`, (b, close) => {
    $('#tpName', b).select(); $('.cancel', b).onclick = close;
    $('form', b).onsubmit = e => {
      e.preventDefault();
      const name = $('#tpName', b).value.trim(); if (!name) return $('#tpName', b).focus();
      const keep = $('#tpBody', b).checked;
      const top = Math.min(...c.sections.map(s => s.y));
      const t = { id: uid(), name, sections: c.sections.map(s => ({ type: s.type, heading: s.heading, body: keep ? s.body : '', x: s.x, y: s.y - top, w: s.w, h: s.h,
        ...(subsOf(s).length ? { subs: subsOf(s).map(u => ({ heading: u.heading, body: keep ? u.body : '', open: u.open })) } : {}) })) };
      ensureTemplates();
      const old = S.templates.findIndex(x => x.name.toLowerCase() === name.toLowerCase());
      old >= 0 ? S.templates.splice(old, 1, t) : S.templates.push(t);
      save(); close(); setStatus(`Template “${name}” saved`);
    };
  });
}
function templatePicker(title, onPick) {
  ensureTemplates();
  const draw = (b, close) => {
    b.innerHTML = `<h2>${esc(title)}</h2>${S.templates.length ? `<div class="tplgrid">${S.templates.map(t => `<button data-pick="${t.id}"><b>${esc(t.name)}</b><span class="muted">${esc(t.sections.map(s => s.heading).join(', '))}</span></button>`).join('')}</div>`
      : '<p>No templates yet. Open a card, then use ⋯ › “Save as template”.</p>'}
      <div class="row"><button class="ghost" id="tpManage">Manage templates</button><button class="cancel">Cancel</button></div>`;
    $('.cancel', b).onclick = close;
    $('#tpManage', b).onclick = () => manageTemplates();
    $$('[data-pick]', b).forEach(x => x.onclick = () => { close(); onPick(S.templates.find(t => t.id === x.dataset.pick)); });
  };
  modal('', draw);
}
function manageTemplates() {
  ensureTemplates();
  const draw = (b, close) => {
    b.innerHTML = `<h2>Card templates</h2><p class="muted">Deleting a template doesn’t change cards you already made with it.</p>
      ${S.templates.length ? `<div class="srclist">${S.templates.map((t, i) => `<div class="mrow"><span>${esc(t.name)} <span class="muted">· ${t.sections.length} section${t.sections.length === 1 ? '' : 's'}</span></span><span style="display:flex;gap:4px"><button class="mini" data-ren="${i}">Rename</button><button class="mini danger" data-del="${i}">Delete</button></span></div>`).join('')}</div>` : '<p>No templates left.</p>'}
      <p class="fine">To make a new one, open a card, then use ⋯ › “Save as template”.</p><div class="row"><button class="primary close">Done</button></div>`;
    $('.close', b).onclick = close;
    $$('[data-del]', b).forEach(x => x.onclick = () => { S.templates.splice(+x.dataset.del, 1); save(); draw(b, close); if (UI.view.type === 'card') renderView(); });
    $$('[data-ren]', b).forEach(x => x.onclick = () => { const t = S.templates[+x.dataset.ren]; ask('Rename template', t.name, v => { t.name = v; save(); manageTemplates(); }); });
  };
  modal('', draw);
}

/* ---------- feature: linked cards ---------- */
function linksHTML(c, readOnly) {
  if (!FEAT.links) return '';
  const ls = linksOf(c);
  if (readOnly) return ls.length ? `<div class="links"><span class="muted">Linked cards</span>${ls.map(id => `<button class="chip" data-peek="${id}">${esc(untitled(card(id)))}</button>`).join('')}</div>` : '';
  return `<div class="links" id="links"><span class="muted">Linked cards</span>${ls.map(id => `<span class="lchip"><button class="chip" data-go="${id}" title="Open this card">${esc(untitled(card(id)))}</button><button class="lx" data-unlink="${id}" aria-label="Remove link to ${esc(untitled(card(id)))}" title="Remove link">✕</button></span>`).join('')}<button class="mini" id="addLink">+ Link a card</button></div>`;
}
function setLink(a, b, on) {
  for (const [x, y] of [[a, b], [b, a]]) { const l = new Set(linksOf(x)); on ? l.add(y.id) : l.delete(y.id); x.links = [...l]; }
  touch(a);
}
function wireLinks(c) {
  const box = $('#links'); if (!box) return;
  box.onclick = e => {
    const go = e.target.closest('[data-go]'), un = e.target.closest('[data-unlink]');
    if (go) return openCard(go.dataset.go, UI.face);
    if (un) { setLink(c, card(un.dataset.unlink), false); return renderView(); }
    if (e.target.closest('#addLink')) linkPicker(c);
  };
}
function linkPicker(c) {
  modal(`<h2>Link a card</h2><p class="muted" style="margin-top:0">Links go both ways, so “${esc(untitled(c))}” will show on the other card too.</p>
    <input type="search" id="lkQ" placeholder="Search card titles" autocomplete="off" autofocus><div class="srclist pick" id="lkList"></div>
    <div class="row"><button class="cancel">Done</button></div>`, (b, close) => {
    $('.cancel', b).onclick = () => { close(); renderView(); };
    const draw = () => {
      const q = $('#lkQ', b).value.trim().toLowerCase(), have = new Set(linksOf(c));
      const list = S.cards.filter(x => x !== c && (!q || (x.title + ' ' + cardPath(x)).toLowerCase().includes(q))).sort((x, y) => untitled(x).localeCompare(untitled(y))).slice(0, 60);
      $('#lkList', b).innerHTML = list.length ? list.map(x => `<button data-lk="${x.id}" class="${have.has(x.id) ? 'on' : ''}" aria-pressed="${have.has(x.id)}"><span>${have.has(x.id) ? '✓ ' : ''}${esc(untitled(x))}</span><span class="muted">${esc(cardPath(x))}</span></button>`).join('') : '<p class="muted">No matching cards.</p>';
      $$('[data-lk]', b).forEach(x => x.onclick = () => { const o = card(x.dataset.lk); setLink(c, o, !have.has(o.id)); draw(); });
    };
    $('#lkQ', b).oninput = draw; draw();
  });
}

/* ---------- feature: cards from pasted notes ---------- */
let NG = null;
function notesSetup(classId, folderId) {
  if (!S.classes.length) return newClass(c => notesSetup(c.id, null));
  const cur = UI.view.type === 'card' && card(UI.view.id);
  if (!classId) { classId = cur ? cur.classId : (UI.scope !== 'all' && cls(UI.scope) ? UI.scope : S.classes[0].id); folderId = cur ? cur.folderId : null; }
  NG = { where: classId + '|' + (folderId || ''), notes: '', split: 'many', reply: '', cards: null, off: new Set(), err: '' };
  UI.view = { type: 'fromnotes' }; closeSideMobile(); renderSide(); renderView();
}
function renderFromNotes(v) {
  if (!NG) { UI.view = { type: 'welcome' }; return renderView(); }
  $('#mobileTitle').textContent = 'Cards from notes';
  const headings = [...SECTION_TYPES, ...S.customTypes];
  const mk = () => NotesGen.buildPrompt(NG.notes, { split: NG.split, headings });
  v.innerHTML = `<div class="session">
    <div class="panel"><h2>Cards from pasted notes</h2>
      <p class="muted" style="margin-top:0">Paste a chunk of lecture notes. Your Claude chat splits them into cards and sections for free, and you check them before anything is added.</p>
      <textarea id="ngNotes" rows="9" style="width:100%" placeholder="Paste your notes here">${esc(NG.notes)}</textarea>
      <div class="formrow"><label>Put new cards in <select id="ngWhere">${locationOptions(NG.where)}</select></label>
        <label><input type="radio" name="ngSplit" value="many" ${NG.split === 'many' ? 'checked' : ''}> One card per topic</label>
        <label><input type="radio" name="ngSplit" value="one" ${NG.split === 'one' ? 'checked' : ''}> All on one card</label></div></div>
    <div class="panel"><h2>Make the cards with your Claude chat (free)</h2>
      <ol class="steps">
        <li><b>Copy the prompt</b> and paste it into a new chat at claude.ai.
          <div class="ctrls" style="justify-content:flex-start;margin-top:8px"><button class="primary" id="ngCopy" ${NG.notes.trim() ? '' : 'disabled'}>Copy prompt</button><span class="muted" id="ngMsg" role="status">${NG.notes.trim() ? '' : 'Paste your notes above first.'}</span></div>
          <details><summary>See the prompt</summary><textarea id="ngPrompt" readonly rows="8">${esc(NG.notes.trim() ? mk() : '')}</textarea></details></li>
        <li><b>Paste Claude's whole reply here</b>, then check it.
          <textarea id="ngReply" rows="6" placeholder="Paste Claude's reply here">${esc(NG.reply)}</textarea>
          <div class="ctrls" style="justify-content:flex-start"><button class="primary" id="ngCheck" ${NG.reply.trim() ? '' : 'disabled'}>Check reply</button></div></li>
      </ol>${NG.err ? `<p class="danger">${esc(NG.err)}</p>` : ''}</div>
    ${NG.cards ? `<div class="panel"><h2>${NG.cards.length} card${NG.cards.length === 1 ? '' : 's'} ready</h2>
      <p class="muted" style="margin-top:0">Untick any you don’t want. Compare them with your notes: Claude was told not to add anything, but check doses and values.</p>
      <div class="srclist" style="max-height:340px">${NG.cards.map((c, i) => `<label><input type="checkbox" data-keep="${i}" ${NG.off.has(i) ? '' : 'checked'}> <span><b>${esc(c.title || 'Untitled card')}</b> <span class="muted">· ${c.sections.length} section${c.sections.length === 1 ? '' : 's'}: ${esc(c.sections.map(s => s.heading).join(', '))}${c.tags.length ? ' · ' + c.tags.map(t => '#' + esc(cleanTag(t))).join(' ') : ''}</span></span></label>`).join('')}</div>
      <div class="ctrls" style="justify-content:flex-start"><button class="primary" id="ngAdd">Add ${NG.cards.length - NG.off.size} card${NG.cards.length - NG.off.size === 1 ? '' : 's'}</button></div></div>` : ''}</div>`;
  const nt = $('#ngNotes');
  nt.oninput = () => { NG.notes = nt.value; const on = !!nt.value.trim(); $('#ngCopy').disabled = !on; $('#ngMsg').textContent = on ? '' : 'Paste your notes above first.'; $('#ngPrompt').value = on ? mk() : ''; };
  $('#ngWhere').onchange = e => NG.where = e.target.value;
  $$('[name=ngSplit]', v).forEach(r => r.onchange = () => { NG.split = r.value; if (NG.notes.trim()) $('#ngPrompt').value = mk(); });
  $('#ngCopy').onclick = async () => {
    try { await navigator.clipboard.writeText(mk()); $('#ngMsg').textContent = 'Copied. Paste it into Claude.'; }
    catch { $('details', v).open = true; $('#ngPrompt').select(); $('#ngMsg').textContent = 'Copy was blocked here. The prompt is selected below: press Ctrl+C or ⌘C.'; }
  };
  const rb = $('#ngReply');
  rb.oninput = () => { NG.reply = rb.value; $('#ngCheck').disabled = !rb.value.trim(); };
  $('#ngCheck').onclick = () => { try { NG.cards = NotesGen.parseReply(rb.value); NG.off.clear(); NG.err = ''; } catch (e) { NG.cards = null; NG.err = e.message; } renderView(); $('#ngAdd')?.scrollIntoView({ block: 'nearest' }); };
  $$('[data-keep]', v).forEach(x => x.onchange = () => { x.checked ? NG.off.delete(+x.dataset.keep) : NG.off.add(+x.dataset.keep); $('#ngAdd').textContent = `Add ${NG.cards.length - NG.off.size} card${NG.cards.length - NG.off.size === 1 ? '' : 's'}`; $('#ngAdd').disabled = NG.off.size === NG.cards.length; });
  $('#ngAdd') && ($('#ngAdd').onclick = () => {
    const [classId, folderId] = NG.where.split('|');
    const made = NG.cards.filter((_, i) => !NG.off.has(i)).map(x => ({ id: uid(), classId, folderId: folderId || null, title: x.title, created: Date.now(), updated: Date.now(),
      tags: [...new Set(x.tags.map(cleanTag).filter(Boolean))],
      sections: NotesGen.layout(x.sections).map(s => { const std = SECTION_TYPES.find(t => t.toLowerCase() === s.heading.toLowerCase()); return { id: uid(), type: std || 'Custom', heading: std || s.heading, body: s.body, x: s.x, y: s.y, w: s.w, h: s.h }; }) }));
    if (!made.length) return;
    S.cards.push(...made); S.ui.expanded[classId] = true; if (folderId) descParents(folderId).forEach(id => S.ui.expanded[id] = true);
    NG = null; save(); openCard(made[0].id, 'back'); setStatus(`Added ${made.length} card${made.length === 1 ? '' : 's'} from your notes`);
  });
}

/* ---------- feature: dropdowns inside a section ---------- */
const SUB_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16"/><path d="M8 11l2.5 2.5L13 11"/><path d="M16 12h4"/><path d="M8 18h12"/></svg>';
function subsHTML(s, editable) {
  const list = subsOf(s);
  if (editable) return list.length ? `<div class="subs">${list.map(u => `<div class="sub ${u.open === false ? 'shut' : ''}" data-sub="${esc(u.id)}">
      <div class="sub-h"><button class="tog" aria-expanded="${u.open !== false}" aria-label="Show or hide" title="Show or hide">${u.open === false ? '▸' : '▾'}</button><input value="${esc(u.heading)}" placeholder="Dropdown name, e.g. Drugs" aria-label="Dropdown heading"><button class="sub-x" aria-label="Remove dropdown" title="Remove dropdown">✕</button></div>
      <textarea rows="2" placeholder="Notes inside this dropdown" aria-label="${esc(u.heading || 'Dropdown')} notes">${esc(u.body)}</textarea></div>`).join('')}</div>` : '';
  const vis = list.filter(u => u.body.trim());
  return vis.length ? `<div class="subs">${vis.map(u => `<details class="sub"><summary>${esc(u.heading.trim() || 'More')}</summary><div class="sub-body">${fmtBody(u.body)}</div></details>`).join('')}</div>` : '';
}
function fitSection(c, s) {   // grow a box so everything in it shows
  const el = $(`.sec[data-id="${s.id}"]`);
  if (!el || mobileMQ.matches) return;
  const need = $('.sec-h', el).offsetHeight + $('.sec-b', el).scrollHeight + 6;
  if (need > s.h) { s.h = Math.min(1400, Math.ceil(need / 8) * 8); settle(c, s); placeAll(c); sizeCanvas($('#canvas'), c.sections); touch(c); }
}
function wireSubs(el, c, s) {
  const add = $('.addsub', el);
  if (add) add.onclick = () => {
    const u = { id: uid(), heading: '', body: '', open: true };
    s.subs = [...subsOf(s), u]; touch(c); drawEditCanvas(c); fitSection(c, s);
    $(`.sub[data-sub="${u.id}"] .sub-h input`)?.focus();
  };
  $$('.sub', el).forEach(se => {
    const u = subsOf(s).find(x => x.id === se.dataset.sub); if (!u) return;
    const hi = $('.sub-h input', se), ta = $('textarea', se), tog = $('.tog', se);
    hi.oninput = () => { u.heading = hi.value; touch(c); };
    hi.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (u.open === false) tog.click(); ta.focus(); } };
    ta.oninput = () => { u.body = ta.value; autoGrow(ta); touch(c); };
    ta.onkeydown = e => bulletKeys(e, ta, () => { u.body = ta.value; autoGrow(ta); touch(c); });
    if (u.open !== false) autoGrow(ta);
    tog.onclick = () => {
      u.open = u.open === false; touch(c);
      se.classList.toggle('shut', !u.open); tog.textContent = u.open ? '▾' : '▸'; tog.setAttribute('aria-expanded', u.open);
      if (u.open) { autoGrow(ta); fitSection(c, s); }
    };
    $('.sub-x', se).onclick = () => {
      const rm = () => { s.subs = subsOf(s).filter(x => x !== u); touch(c); drawEditCanvas(c); };
      u.body.trim() ? confirmBox('Remove dropdown?', `“${esc(u.heading || 'Dropdown')}” and its notes will be removed.`, 'Remove', rm) : rm();
    };
  });
}

/* ---------- feature: drag cards between folders in the sidebar (works like File Explorer) ---------- */
// Press on a card, drag it over a folder or class (it lights up, and a closed folder opens after a moment), let go to move it.
// Built on plain pointer events rather than the browser's own drag and drop, so it behaves the same in every browser.
let PD = null, suppressClick = false;
function dropTargetAt(x, y) {
  const el = document.elementFromPoint(x, y), n = el && el.closest('#tree [data-drop]');
  if (!n) return null;
  const [classId, folderId] = n.dataset.drop.split('|');
  return { classId, folderId: folderId || null, key: n.dataset.drop, node: $(`#tree [data-toggle="${folderId || classId}"]`) || n };
}
function lightUp(t) { $$('#tree .drop-on').forEach(n => n.classList.remove('drop-on')); if (t) t.node.classList.add('drop-on'); }
function markDrag() {   // after the tree redraws, put the highlights back
  if (!PD) return;
  $$('#tree [data-card]').forEach(n => { if (PD.ids.includes(n.dataset.card)) n.classList.add('dragging'); });
  PD.target = dropTargetAt(PD.mx, PD.my); lightUp(PD.target);
}
function endDrag() {
  if (!PD) return;
  clearTimeout(PD.openT); cancelAnimationFrame(PD.raf);
  if (PD.ghost) PD.ghost.parentNode && PD.ghost.parentNode.removeChild(PD.ghost);
  document.body.classList.remove('dragging-cards');
  $$('#tree .drop-on, #tree .dragging').forEach(n => n.classList.remove('drop-on', 'dragging'));
  PD = null;
}
$('#tree').addEventListener('pointerdown', e => {
  if (!FEAT.dragCards || e.pointerType === 'touch' || e.button !== 0) return;
  const n = e.target.closest('[data-card]');
  if (!n || e.target.closest('.more, input')) return;
  PD = { id: n.dataset.card, x: e.clientX, y: e.clientY, started: false, target: null };
});
document.addEventListener('pointermove', e => {
  if (!PD) return;
  if (!PD.started) {
    if (Math.hypot(e.clientX - PD.x, e.clientY - PD.y) < 6) return;
    PD.started = true;
    PD.ids = UI.selectMode && UI.selected.has(PD.id) ? [...UI.selected].filter(card) : [PD.id];
    PD.ghost = document.createElement('div'); PD.ghost.className = 'dragghost';
    PD.ghost.textContent = PD.ids.length > 1 ? `${PD.ids.length} cards` : untitled(card(PD.id));
    document.body.appendChild(PD.ghost); document.body.classList.add('dragging-cards');
    $$('#tree [data-card]').forEach(n => { if (PD.ids.includes(n.dataset.card)) n.classList.add('dragging'); });
    window.getSelection()?.removeAllRanges();
  }
  e.preventDefault();
  PD.mx = e.clientX; PD.my = e.clientY;
  PD.ghost.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 10}px)`;
  const t = dropTargetAt(e.clientX, e.clientY);
  if ((t && t.key) !== (PD.target && PD.target.key)) {
    clearTimeout(PD.openT);
    PD.target = t; lightUp(t);
    const fid = t && (t.folderId || t.classId);
    if (fid && !S.ui.expanded[fid]) PD.openT = setTimeout(() => { if (!PD) return; S.ui.expanded[fid] = true; renderSide(); markDrag(); }, 600);
  }
  // scroll the sidebar when dragging near its top or bottom edge
  const side = $('#side'), r = side.getBoundingClientRect();
  cancelAnimationFrame(PD.raf);
  const edge = e.clientY < r.top + 40 ? -8 : e.clientY > r.bottom - 40 ? 8 : 0;
  if (edge) { const step = () => { if (!PD) return; side.scrollTop += edge; PD.raf = requestAnimationFrame(step); }; PD.raf = requestAnimationFrame(step); }
});
document.addEventListener('pointerup', e => {
  if (!PD) return;
  const started = PD.started, ids = PD.ids, t = started ? dropTargetAt(e.clientX, e.clientY) : null;
  endDrag();
  if (!started) return;
  suppressClick = true; setTimeout(() => { suppressClick = false; }, 0);
  if (!t) return;
  const moving = ids.map(card).filter(c => c && !(c.classId === t.classId && (c.folderId || null) === t.folderId));
  if (!moving.length) return;
  moving.forEach(c => { c.classId = t.classId; c.folderId = t.folderId; c.updated = Date.now(); });
  S.ui.expanded[t.classId] = true; if (t.folderId) descParents(t.folderId).forEach(id => S.ui.expanded[id] = true);
  save(); renderAll();
  const where = t.folderId ? folderPath(t.folderId).join(' / ') : cls(t.classId).name;
  setTimeout(() => setStatus(`Moved ${moving.length === 1 ? '“' + untitled(moving[0]) + '”' : moving.length + ' cards'} to ${where}`), 400);
});
document.addEventListener('pointercancel', endDrag);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && PD) endDrag(); });
$('#side').addEventListener('click', e => { if (suppressClick) { e.stopPropagation(); e.preventDefault(); suppressClick = false; } }, true);
$('#tree').addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('[data-card]')) e.preventDefault(); });

/* ---------- feature: review mode, one switch for the whole page ---------- */
// While it's on, tapping a class, folder or card studies it as flip cards, and the editing buttons are hidden.
// Remembered on this device only (it isn't part of your saved cards).
if (FEAT.reviewMode) {
  const KEY = 'nursing-study:reviewMode';
  const ordered = (classId, pid) => subfolders(classId, pid).flatMap(f => ordered(classId, f.id)).concat(cardsIn(classId, pid).map(c => c.id));
  const sw = '<button class="rmode" data-rm role="switch" aria-checked="false" title="Review mode: tap a class, folder or card to study it as flip cards. Editing is hidden until you turn it off."><span class="sw" aria-hidden="true"></span>Review mode</button>';
  $('#side .side-top').insertAdjacentHTML('afterend', sw);
  $('#main .topbar').insertAdjacentHTML('beforeend', sw);
  const paint = () => { document.body.classList.toggle('review-mode', RM.on); $$('[data-rm]').forEach(b => { b.setAttribute('aria-checked', RM.on); b.classList.toggle('on', RM.on); }); };
  RM.from = id => {
    if (UI.view.type === 'review' && RV && RV.i < RV.ids.length && RV.ids.includes(id)) { RV.i = RV.ids.indexOf(id); RV.flipped = false; closeSideMobile(); renderSide(); return renderView(); }
    const c = card(id); if (!c) return;
    const ids = ordered(c.classId, null);
    startReview(ids, cls(c.classId)?.name || 'Review');
    RV.i = Math.max(0, RV.ids.indexOf(id)); renderView();
  };
  RM.reviewNode = key => {
    const c = cls(key), f = !c && fol(key);
    if (c) return startReview(ordered(c.id, null), c.name);
    if (f) { S.ui.expanded[f.id] = true; return startReview(ordered(f.classId, f.id), f.name); }
  };
  RM.start = startId => {
    if (startId && card(startId)) return RM.from(startId);
    const ids = S.classes.flatMap(c => ordered(c.id, null));
    if (ids.length) startReview(ids, 'All classes');
  };
  RM.set = on => {
    RM.on = !!on; try { localStorage.setItem(KEY, RM.on ? '1' : '0'); } catch (e) {}
    UI.selectMode = false; UI.selected.clear(); paint();
    if (RM.on) { const cur = UI.view.type === 'card' ? UI.view.id : null; if (UI.view.type !== 'review') RM.start(cur); else renderSide(); setStatus('Review mode on: tap a class, folder or card to study it'); }
    else {
      const cur = UI.view.type === 'review' && RV && RV.ids[Math.min(RV.i, RV.ids.length - 1)];
      if (cur && card(cur)) { RM.forcing = true; openCard(cur, RV.flipped ? 'back' : 'front'); RM.forcing = false; } else { UI.view = { type: 'welcome' }; renderAll(); }
      setStatus('Review mode off: editing is back');
    }
  };
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-rm]')) RM.set(!RM.on); });
  try { RM.on = localStorage.getItem(KEY) === '1'; } catch (e) {}
  paint();
}

/* ---------- menus that collect the extras ---------- */
const QUICK_KEY = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? 'Option+N' : 'Alt+N';
function addMoreItems(classId, folderId) {
  return [
    ...(FEAT.templates ? [{ label: 'New card from a template…', run: () => templatePicker('New card from a template', t => newCard(classId, folderId, t)) }] : []),
    ...(FEAT.fromNotes ? [{ label: 'Cards from pasted notes…', run: () => notesSetup(classId, folderId) }] : [])
  ];
}
function cardExtraItems(c) {
  const items = [
    ...(FEAT.duplicate ? [{ label: 'Duplicate card', run: () => duplicateCard(c) }] : []),
    ...(FEAT.links ? [{ label: 'Link to another card…', run: () => linkPicker(c) }] : []),
    ...(FEAT.templates ? [{ label: 'Save as template…', run: () => saveTemplate(c) }, { label: 'Add sections from a template…', run: () => templatePicker('Add sections from a template', t => { openCard(c.id, 'back'); applyTemplate(c, t); }) }] : [])
  ];
  return items.length ? ['-', ...items, '-'] : [];
}
function newCardMenu(anchor) {
  showMenu(anchor, [{ label: `Blank card${FEAT.quickAdd ? '   (' + QUICK_KEY + ')' : ''}`, run: () => newCard() }, ...addMoreItems(null, null)]);
}

/* ---------- feature: quick add ---------- */
document.addEventListener('keydown', e => {
  if (!FEAT.quickAdd || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.code !== 'KeyN') return;
  if (!$('#modal').hidden || !$('#auth').hidden) return;
  e.preventDefault(); newCard();
});

/* ---------- views ---------- */
function renderWelcome(v) {
  $('#mobileTitle').textContent = 'Study cards';
  const n = S.cards.length;
  v.innerHTML = `<div class="welcome"><h1>${n ? 'Pick a card, or make a new one' : 'Turn your class notes into flashcards'}</h1>
    <p>${n ? `You have ${n} card${n > 1 ? 's' : ''} in ${S.classes.length} class${S.classes.length > 1 ? 'es' : ''}. Open one from the sidebar, search, or filter by tag.` : 'Create a class, then a card. Write the topic on the front and add only the sections you need on the back.'}</p>
    <div class="btns">${S.classes.length ? '' : '<button class="primary" id="wClass">Create your first class</button>'}<button class="${S.classes.length ? 'primary' : ''}" id="wCard">+ New card</button></div>
    ${!n && !S.classes.length ? `<p style="margin-top:22px"><button class="ghost" id="wImport">Have a backup from the prototype? Import it</button></p>` : ''}
    ${Store.kind === 'local' ? `<p class="fine" style="margin-top:28px">This prototype saves on this browser and device only${Store.available ? '' : '. <b>Storage is blocked here, so work will be lost on reload. Export to keep it.</b>'}.</p>` : ''}</div>`;
  $('#wClass') && ($('#wClass').onclick = () => newClass());
  $('#wCard').onclick = () => newCard();
  $('#wImport') && ($('#wImport').onclick = importData);
}
function renderView() {
  const v = $('#view'); hideMenu();
  const t = UI.view.type;
  if (t === 'card') renderCard(v);
  else if (t === 'review') renderReview(v);
  else if (t === 'quizsetup') renderQuizSetup(v);
  else if (t === 'quizview') renderQuizView(v);
  else if (t === 'quiz') renderQuiz(v);
  else if (t === 'fromnotes' && FEAT.fromNotes) renderFromNotes(v);
  else renderWelcome(v);
}
function renderAll() { ensureTemplates(); renderSide(); renderView(); }
function closeSideMobile() { $('#app').classList.remove('side-open'); $('#scrim').hidden = true; }

/* ---------- wiring ---------- */
$('#side').addEventListener('click', sideClick);
$('#side').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.node,.res')) sideClick(e); });
$('#newCard').onclick = () => newCard();
if (FEAT.quickAdd) $('#newCard').title = `New card in the current folder (${QUICK_KEY})`;
if (addMoreItems(null, null).length) { $('#newMore').hidden = false; $('#newMore').onclick = e => newCardMenu(e.currentTarget); }
$('#newClass').onclick = () => newClass();
$('#selectMode').onclick = () => { UI.selectMode = !UI.selectMode; if (!UI.selectMode) UI.selected.clear(); renderSide(); };
$('#search').oninput = e => { UI.search = e.target.value; renderSide(); };
$('#scope').onchange = e => { UI.scope = e.target.value; renderSide(); };
$('#exportBtn').onclick = exportData; $('#importBtn').onclick = importData;
$('#openSide').onclick = () => { $('#app').classList.add('side-open'); $('#scrim').hidden = false; };
$('#closeSide').onclick = closeSideMobile; $('#scrim').onclick = closeSideMobile;
mobileMQ.addEventListener('change', () => { if (!document.activeElement || !document.activeElement.closest('#view')) renderView(); else if (UI.view.type === 'card' && UI.face === 'back') { const c = card(UI.view.id); c && drawEditCanvas(c); } else renderView(); });
let rzT; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (UI.view.type === 'card' && UI.face === 'back' && !mobileMQ.matches) { const cv = $('#canvas'), c = card(UI.view.id); if (cv && c && c.sections.length) sizeCanvas(cv, c.sections); } }, 150); });

/* ---------- accounts (only when config.js has Supabase details) ---------- */
let authMode = 'signin', authMsg = '', authErr = '';
function showAuth(mode, msg, err) {
  authMode = mode || authMode; authMsg = msg || ''; authErr = err || '';
  const a = $('#auth'); a.hidden = false; $('#app').setAttribute('aria-hidden', 'true');
  const t = { signin: 'Sign in', signup: 'Create your account', reset: 'Reset your password', newpass: 'Choose a new password' }[authMode];
  a.innerHTML = `<form class="auth-box" novalidate>
    <div class="brand"><span class="logo" aria-hidden="true"></span>Study cards</div>
    <h1>${t}</h1>
    ${authMode === 'signup' ? '<p class="muted">Your cards and quizzes are private to your account.</p>' : ''}
    ${authMode !== 'newpass' ? `<label for="aEmail">Email</label><input type="email" id="aEmail" autocomplete="email" required>` : ''}
    ${authMode !== 'reset' ? `<label for="aPass">${authMode === 'newpass' ? 'New password' : 'Password'}</label><input type="password" id="aPass" autocomplete="${authMode === 'signin' ? 'current-password' : 'new-password'}" minlength="6" required>` : ''}
    ${authMsg ? `<p class="note" role="status">${esc(authMsg)}</p>` : ''}${authErr ? `<p class="danger" role="alert">${esc(authErr)}</p>` : ''}
    <button class="primary wide" id="aGo">${{ signin: 'Sign in', signup: 'Create account', reset: 'Email me a reset link', newpass: 'Save new password' }[authMode]}</button>
    <div class="auth-links">${authMode === 'signin' ? '<button type="button" class="ghost" data-m="signup">Create an account</button><button type="button" class="ghost" data-m="reset">Forgot password?</button>'
      : authMode === 'newpass' ? '' : '<button type="button" class="ghost" data-m="signin">Back to sign in</button>'}</div>
  </form>`;
  const f = $('form', a);
  (f.querySelector('input') || f.querySelector('button')).focus();
  $$('[data-m]', a).forEach(b => b.onclick = () => showAuth(b.dataset.m));
  f.onsubmit = async e => {
    e.preventDefault();
    const email = $('#aEmail', a)?.value.trim(), pass = $('#aPass', a)?.value || '';
    if ($('#aEmail', a) && !/^\S+@\S+\.\S+$/.test(email)) return showAuth(authMode, '', 'Enter your email address.');
    if ($('#aPass', a) && pass.length < 6) return showAuth(authMode, '', 'Passwords need at least 6 characters.');
    $('#aGo', a).disabled = true; $('#aGo', a).textContent = 'Please wait…';
    try {
      if (authMode === 'signin') { await Store.signIn(email, pass); hideAuth(); await boot(); }
      else if (authMode === 'signup') {
        const r = await Store.signUp(email, pass);
        if (r.needsConfirm) showAuth('signin', 'Check your email and click the confirmation link, then sign in here.');
        else { hideAuth(); await boot(); }
      } else if (authMode === 'reset') { await Store.resetPassword(email); showAuth('signin', 'If that email has an account, a reset link is on its way. Open it on this device.'); }
      else { await Store.updatePassword(pass); hideAuth(); await boot(); setStatus('Password changed'); }
    } catch (err) { showAuth(authMode, '', friendlyAuthError(err)); if ($('#aEmail')) $('#aEmail').value = email || ''; }
  };
}
function friendlyAuthError(e) {
  const m = (e && e.message || '').toLowerCase();
  if (m.includes('invalid login')) return 'That email and password don’t match. Try again or reset your password.';
  if (m.includes('email not confirmed')) return 'Please confirm your email first: open the link we sent you, then sign in.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'That email already has an account. Sign in instead.';
  if (m.includes('signups not allowed') || m.includes('signup is disabled')) return 'New accounts are turned off for this site. Ask the site owner to let you in.';
  if (m.includes('rate limit')) return 'Too many emails were sent recently. Wait a while and try again.';
  if (m.includes('fetch') || m.includes('network')) return 'Can’t reach the server. Check your internet connection.';
  return e && e.message ? e.message : 'Something went wrong. Try again.';
}
function hideAuth() { $('#auth').hidden = true; $('#auth').innerHTML = ''; $('#app').removeAttribute('aria-hidden'); }
function renderAccount() {
  const el = $('#account'); if (!el) return;
  if (Store.kind !== 'server' || !Store.user) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<span title="${esc(Store.user.email)}">${esc(Store.user.email)}</span><button class="mini" id="signOut">Sign out</button>`;
  $('#signOut').onclick = async () => { flushSave(); await Store.signOut(); S = StoreUtil.emptyState(); UI.view = { type: 'welcome' }; UI.selected.clear(); UI.tags.clear(); renderAll(); renderAccount(); showAuth('signin', 'You’re signed out.'); };
}
async function boot() {
  if (Store.kind === 'server') {
    setStatus('Loading your cards…');
    try { const r = await Store.load(); S = r.state; setStatus(r.offline ? 'Offline: showing the copy on this device' : 'Saved to your account'); }
    catch (e) { S = StoreUtil.emptyState(); setStatus(e.message, true); }
  } else {
    try { S = await Store.load(); } catch (e) { setStatus(e.message, true); }
    if (!Store.available) setStatus('Not saving: storage is blocked in this browser. Export to keep your work.', true);
  }
  UI.view = S.ui.lastCardId && card(S.ui.lastCardId) ? { type: 'card', id: S.ui.lastCardId } : { type: 'welcome' };
  $('#storageNote').textContent = Store.kind === 'server'
    ? 'Your cards are private to your account and saved online, with a copy on this device for offline use.'
    : 'Your work is saved on this browser and device only. Export regularly to back it up.';
  renderAccount(); renderAll();
  if (RM.on) RM.start(S.ui.lastCardId);
}
if (StoreUtil.misconfigured) setStatus('config.js is missing the Supabase URL, key or library. Running in this-browser-only mode.', true);
if (Store.kind === 'server') {
  Store.onSynced = () => setStatus('Synced to your account');
  Store.onAuth(ev => {
    if (ev === 'PASSWORD_RECOVERY') showAuth('newpass');
    else if (ev === 'SIGNED_OUT' && $('#auth').hidden) showAuth('signin');
  });
  addEventListener('online', async () => { try { await Store.retry(); setStatus('Synced to your account'); } catch (e) {} });
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible' || !Store.user || pending) return;
    try {
      const fresh = await Store.newerOnServer();
      if (fresh && !pending) { S = fresh; if (UI.view.type === 'card' && !card(UI.view.id)) UI.view = { type: 'welcome' }; renderAll(); setStatus('Updated with changes from your other device'); }
    } catch (e) {}
  });
  (async () => {
    const recovering = location.hash.includes('type=recovery');
    let user = null;
    try { user = await Store.init(); } catch (e) {}
    if (recovering) return showAuth('newpass');
    if (user) boot(); else showAuth('signin');
  })();
} else boot();
}
