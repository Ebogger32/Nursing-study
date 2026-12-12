/* Sketch boxes: draw with an Apple Pencil, a finger or a mouse to work out examples.
   Saved as strokes (not a picture), so they stay sharp at any size and save with the card:
   block = { id, kind:'draw', heading, h, strokes:[{ t:'pen'|'hi', c:colour, w:width, p:[x,y,x,y,...] }] }
   Coordinates are on a page 1000 units wide (h units tall), whatever the screen size. */
(function () {
  const W = 1000, GRID = 25, MIN_H = 300, MAX_H = 6000, GROW = 300;
  const INKS = [
    { c: '#1f2328', name: 'Black' },
    { c: '#1c5fd6', name: 'Blue' },
    { c: '#d0352b', name: 'Red' }
  ];
  const SIZES = [{ w: 2.5, name: 'Fine' }, { w: 5, name: 'Medium' }, { w: 10, name: 'Bold' }];
  const HI = { c: '#ffd60a', w: 26, alpha: 0.38 };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const r1 = n => Math.round(n * 10) / 10;

  // Smooth path through the points (midpoint quadratic curves). Used for both the canvas and the saved picture.
  function pathD(p) {
    if (p.length < 2) return '';
    if (p.length <= 4) return `M${p[0]} ${p[1]}L${p[p.length - 2] + (p.length === 2 ? 0.01 : 0)} ${p[p.length - 1]}`;
    let d = `M${p[0]} ${p[1]}`;
    for (let i = 2; i < p.length - 2; i += 2) {
      const mx = r1((p[i] + p[i + 2]) / 2), my = r1((p[i + 1] + p[i + 3]) / 2);
      d += `Q${p[i]} ${p[i + 1]} ${mx} ${my}`;
    }
    return d + `L${p[p.length - 2]} ${p[p.length - 1]}`;
  }
  const isBlank = b => !b || !Array.isArray(b.strokes) || !b.strokes.length;
  const height = b => Math.max(MIN_H, Math.min(MAX_H, +b.h || 500));

  // Read-only picture for review, previews and quizzes.
  let pid = 0;
  function render(b) {
    if (isBlank(b)) return '';
    const h = Math.min(height(b), Math.ceil(Math.max(...b.strokes.flatMap(s => s.p.filter((_, i) => i % 2))) + 40));
    const id = 'eg' + (++pid);
    const hi = b.strokes.filter(s => s.t === 'hi'), ink = b.strokes.filter(s => s.t !== 'hi');
    const path = s => `<path d="${pathD(s.p)}" stroke="${esc(s.c)}" stroke-width="${+s.w || 3}"/>`;
    return `<svg class="e-skimg" viewBox="0 0 ${W} ${h}" role="img" aria-label="Sketch">
      <defs><pattern id="${id}" width="${GRID}" height="${GRID}" patternUnits="userSpaceOnUse"><path d="M${GRID} 0V${GRID}H0" fill="none" stroke="#e7e3d8" stroke-width="1"/></pattern></defs>
      <rect width="${W}" height="${h}" fill="#fffdf7"/><rect width="${W}" height="${h}" fill="url(#${id})"/>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="${HI.alpha}">${hi.map(path).join('')}</g>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">${ink.map(path).join('')}</g></svg>`;
  }

  function distSeg(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = Math.max(0, Math.min(1, t));
    const x = ax + t * dx - px, y = ay + t * dy - py; return Math.sqrt(x * x + y * y);
  }
  function hits(s, x, y, r) {
    const p = s.p, rr = r + (s.w || 3) / 2;
    if (p.length === 2) return Math.hypot(p[0] - x, p[1] - y) <= rr;
    for (let i = 0; i < p.length - 2; i += 2) if (distSeg(x, y, p[i], p[i + 1], p[i + 2], p[i + 3]) <= rr) return true;
    return false;
  }

  // The editor. prefs = { tool, ink, size } shared by all sketch boxes (remembered by the app).
  function makeEditor(b, prefs, onChange) {
    if (!Array.isArray(b.strokes)) b.strokes = [];
    b.h = height(b);
    const el = document.createElement('div');
    el.className = 'e-sk';
    el.innerHTML = `<div class="e-sktools" role="toolbar" aria-label="Drawing tools">
        <span class="e-skgrp"><button type="button" data-tool="pen" title="Pen" aria-label="Pen">✎ Pen</button><button type="button" data-tool="hi" title="Highlighter" aria-label="Highlighter"><span class="e-hiicon"></span>Highlight</button><button type="button" data-tool="erase" title="Eraser: touch a line to remove it" aria-label="Eraser">⌫ Erase</button></span>
        <span class="e-skgrp">${INKS.map((k, i) => `<button type="button" class="e-swatch" data-ink="${i}" title="${k.name}" aria-label="${k.name} ink"><i style="background:${k.c}"></i></button>`).join('')}</span>
        <span class="e-skgrp">${SIZES.map((z, i) => `<button type="button" class="e-size" data-size="${i}" title="${z.name} line" aria-label="${z.name} line"><i style="width:${4 + i * 4}px;height:${4 + i * 4}px"></i></button>`).join('')}</span>
        <span class="e-skgrp"><button type="button" data-act="undo" title="Undo" aria-label="Undo">↶</button><button type="button" data-act="redo" title="Redo" aria-label="Redo">↷</button><button type="button" data-act="taller" title="More room below">＋ Room</button><button type="button" data-act="clear" title="Clear the whole box">Clear</button></span>
      </div>
      <div class="e-skpad"><canvas class="e-skbase"></canvas><canvas class="e-sklive"></canvas></div>`;
    const pad = el.querySelector('.e-skpad'), base = el.querySelector('.e-skbase'), live = el.querySelector('.e-sklive');
    const bctx = base.getContext('2d'), lctx = live.getContext('2d');
    let scale = 1, dpr = 1, undo = [], redo = [], cur = null, sawPen = false, raf = 0;

    const paintTools = () => {
      el.querySelectorAll('[data-tool]').forEach(x => x.classList.toggle('on', x.dataset.tool === prefs.tool));
      el.querySelectorAll('[data-ink]').forEach(x => { x.classList.toggle('on', +x.dataset.ink === prefs.ink); x.disabled = prefs.tool !== 'pen'; });
      el.querySelectorAll('[data-size]').forEach(x => { x.classList.toggle('on', +x.dataset.size === prefs.size); x.disabled = prefs.tool !== 'pen'; });
      el.querySelector('[data-act="undo"]').disabled = !undo.length;
      el.querySelector('[data-act="redo"]').disabled = !redo.length;
      pad.dataset.tool = prefs.tool;
    };
    function size() {
      const w = pad.clientWidth || 600;
      scale = w / W; dpr = Math.min(window.devicePixelRatio || 1, 3);
      const hpx = Math.round(b.h * scale);
      pad.style.height = hpx + 'px';
      for (const c of [base, live]) { c.width = Math.round(w * dpr); c.height = Math.round(hpx * dpr); c.style.width = w + 'px'; c.style.height = hpx + 'px'; }
      draw();
    }
    function stroke(ctx, s) {
      ctx.strokeStyle = s.c; ctx.lineWidth = s.w || 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.stroke(new Path2D(pathD(s.p)));
    }
    function draw() {
      const k = scale * dpr;
      bctx.setTransform(1, 0, 0, 1, 0, 0); bctx.clearRect(0, 0, base.width, base.height);
      bctx.setTransform(k, 0, 0, k, 0, 0);
      bctx.fillStyle = '#fffdf7'; bctx.fillRect(0, 0, W, b.h);
      bctx.strokeStyle = '#e7e3d8'; bctx.lineWidth = 1; bctx.beginPath();
      for (let x = GRID; x < W; x += GRID) { bctx.moveTo(x, 0); bctx.lineTo(x, b.h); }
      for (let y = GRID; y < b.h; y += GRID) { bctx.moveTo(0, y); bctx.lineTo(W, y); }
      bctx.stroke();
      bctx.globalAlpha = HI.alpha; b.strokes.filter(s => s.t === 'hi').forEach(s => stroke(bctx, s));
      bctx.globalAlpha = 1; b.strokes.filter(s => s.t !== 'hi').forEach(s => stroke(bctx, s));
    }
    function drawLive() {
      raf = 0;
      const k = scale * dpr;
      lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.clearRect(0, 0, live.width, live.height);
      if (!cur || !cur.s) return;
      lctx.setTransform(k, 0, 0, k, 0, 0);
      stroke(lctx, cur.s);
    }
    const snapshot = () => { undo.push(b.strokes.slice()); if (undo.length > 200) undo.shift(); redo = []; };
    const changed = () => { paintTools(); onChange && onChange(); };
    const at = e => { const r = pad.getBoundingClientRect(); return [r1((e.clientX - r.left) / scale), r1((e.clientY - r.top) / scale)]; };

    function erase(x, y) {
      const keep = b.strokes.filter(s => !hits(s, x, y, 10));
      if (keep.length !== b.strokes.length) { if (!cur.erased) { snapshot(); cur.erased = true; } b.strokes = keep; draw(); }
    }
    pad.addEventListener('pointerdown', e => {
      if (e.pointerType === 'pen') sawPen = true;
      if (e.pointerType === 'touch' && sawPen) return;             // resting hand while using the Pencil
      if (e.button > 0 || cur) return;
      e.preventDefault();
      try { pad.setPointerCapture(e.pointerId); } catch (x) {}
      const [x, y] = at(e);
      cur = { id: e.pointerId };
      if (prefs.tool === 'erase') return erase(x, y);
      const hi = prefs.tool === 'hi';
      cur.s = { t: hi ? 'hi' : 'pen', c: hi ? HI.c : INKS[prefs.ink].c, w: hi ? HI.w : SIZES[prefs.size].w, p: [x, y] };
      live.style.opacity = hi ? HI.alpha : 1;
      if (!raf) raf = requestAnimationFrame(drawLive);
    });
    pad.addEventListener('pointermove', e => {
      if (!cur || e.pointerId !== cur.id) return;
      e.preventDefault();
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of (evs.length ? evs : [e])) {
        const [x, y] = at(ev);
        if (!cur.s) { erase(x, y); continue; }
        const p = cur.s.p, lx = p[p.length - 2], ly = p[p.length - 1];
        if (Math.hypot(x - lx, y - ly) < 1.2) continue;
        p.push(x, y);
      }
      if (cur.s && !raf) raf = requestAnimationFrame(drawLive);
    });
    const end = e => {
      if (!cur || e.pointerId !== cur.id) return;
      const s = cur.s, erased = cur.erased; cur = null;
      lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.clearRect(0, 0, live.width, live.height);
      if (s) {
        snapshot(); b.strokes = b.strokes.concat([s]);
        const maxY = Math.max(...s.p.filter((_, i) => i % 2));
        if (maxY > b.h - 60 && b.h < MAX_H) { b.h = Math.min(MAX_H, b.h + GROW); size(); } else draw();
        changed();
      } else if (erased) changed();
    };
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);
    // stop iOS from scrolling, selecting or showing the magnifier while drawing
    pad.addEventListener('touchstart', e => { if (!(sawPen && e.touches[0] && e.touches[0].touchType !== 'stylus')) e.preventDefault(); }, { passive: false });
    pad.addEventListener('touchmove', e => { if (cur) e.preventDefault(); }, { passive: false });
    pad.addEventListener('contextmenu', e => e.preventDefault());

    el.querySelector('.e-sktools').addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t || t.disabled) return;
      if (t.dataset.tool) prefs.tool = t.dataset.tool;
      else if (t.dataset.ink) { prefs.ink = +t.dataset.ink; prefs.tool = 'pen'; }
      else if (t.dataset.size) { prefs.size = +t.dataset.size; prefs.tool = 'pen'; }
      else if (t.dataset.act === 'undo' && undo.length) { redo.push(b.strokes); b.strokes = undo.pop(); draw(); return changed(); }
      else if (t.dataset.act === 'redo' && redo.length) { undo.push(b.strokes); b.strokes = redo.pop(); draw(); return changed(); }
      else if (t.dataset.act === 'taller') { b.h = Math.min(MAX_H, b.h + GROW); size(); return changed(); }
      else if (t.dataset.act === 'clear') { if (!b.strokes.length) return; snapshot(); b.strokes = []; b.h = Math.min(b.h, 500); size(); return changed(); }
      prefs.save && prefs.save();
      paintTools();
    });
    if (window.ResizeObserver) new ResizeObserver(() => { if (Math.abs(pad.clientWidth / W - scale) > 0.001) size(); }).observe(pad);
    requestAnimationFrame(size);
    paintTools();
    return el;
  }

  window.EngSketch = { makeEditor, render, isBlank, INKS, SIZES };
})();
