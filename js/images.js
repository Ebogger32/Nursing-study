/* Images in card sections.
   - Screenshots are shrunk (longest side 1600px) and compressed (WebP, or JPEG where the
     browser can't make WebP) before saving, so each one is usually 50-250 KB.
   - Signed in: saved in the private Supabase Storage bucket "card-images", in a folder named
     after your user id. The storage rules in supabase-images-setup.sql let each person reach
     only their own folder. Cards store just the file path.
   - This-browser-only mode: the compressed picture is kept inside the card itself.
   Remove this file and set images:false in features.js to take the feature out. */
(function () {
  const BUCKET = 'card-images', MAX_SIDE = 1600, SIGN_FOR = 60 * 60 * 24 * 7;
  const urls = new Map();            // path -> { url, until }
  let queue = null;

  const server = () => window.Store && Store.kind === 'server' && Store.user && Store.client;
  const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  async function decode(file) {
    if (window.createImageBitmap) { try { return await createImageBitmap(file); } catch (e) {} }
    return new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('That file is not a picture this browser can open.')); i.src = URL.createObjectURL(file); });
  }
  const toBlob = (cv, type, q) => new Promise(r => cv.toBlob(r, type, q));
  async function compress(file) {
    const img = await decode(file);
    const k = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h);
    let blob = await toBlob(cv, 'image/webp', 0.82);
    if (!blob || blob.type !== 'image/webp') blob = await toBlob(cv, 'image/jpeg', 0.86);
    if (!blob) throw new Error('This browser could not process that picture.');
    return { blob, w, h };
  }
  const asDataURL = blob => new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => bad(r.error); r.readAsDataURL(blob); });

  function friendly(err) {
    const m = String(err && (err.message || err.error) || err || '').toLowerCase();
    if (m.includes('bucket not found') || m.includes('row-level security') || m.includes('policy') || m.includes('unauthorized') || m.includes('403'))
      return 'Picture storage isn’t switched on yet. Run supabase-images-setup.sql once in Supabase (see the README), then try again.';
    if (m.includes('payload too large') || m.includes('exceeded') || m.includes('413')) return 'That picture is too large even after shrinking it. Try cropping it.';
    if (m.includes('fetch') || m.includes('network')) return 'Couldn’t upload the picture. Check your internet connection and try again.';
    return 'Couldn’t save the picture: ' + (err && err.message || 'unknown error');
  }

  // Returns the image record to store on the section: { id, w, h, path } or { id, w, h, data }.
  async function add(file) {
    const { blob, w, h } = await compress(file);
    const id = rid();
    if (!server()) return { id, w, h, data: await asDataURL(blob) };
    const path = `${Store.user.id}/${id}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`;
    const { error } = await Store.client.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false });
    if (error) throw new Error(friendly(error));
    urls.set(path, { url: URL.createObjectURL(blob), until: Infinity });   // show it straight away without a download
    return { id, w, h, path };
  }

  // Delete files nobody uses any more. `stillUsed(path)` says whether another card points at it.
  async function release(images, stillUsed) {
    const paths = (images || []).map(i => i.path).filter(p => p && !stillUsed(p));
    if (!paths.length || !server()) return;
    paths.forEach(p => urls.delete(p));
    try { await Store.client.storage.from(BUCKET).remove(paths); } catch (e) {}
  }

  // Fill in <img data-img-path> elements with short-lived private links, asked for in batches.
  function resolve(path) {
    const hit = urls.get(path);
    if (hit && hit.until > Date.now()) return Promise.resolve(hit.url);
    if (!server()) return Promise.resolve(null);
    if (!queue) {
      queue = new Map();
      setTimeout(async () => {
        const q = queue; queue = null;
        const paths = [...q.keys()];
        try {
          const { data, error } = await Store.client.storage.from(BUCKET).createSignedUrls(paths, SIGN_FOR);
          if (error) throw error;
          const until = Date.now() + (SIGN_FOR - 3600) * 1000;
          for (const d of data || []) if (d.signedUrl) urls.set(d.path, { url: d.signedUrl, until });
        } catch (e) {}
        for (const [p, waiters] of q) { const u = urls.get(p); waiters.forEach(fn => fn(u ? u.url : null)); }
      }, 0);
    }
    return new Promise(ok => { if (!queue.has(path)) queue.set(path, []); queue.get(path).push(ok); });
  }
  function hydrate(root) {
    (root.matches && root.matches('img[data-img-path]') ? [root] : [...root.querySelectorAll('img[data-img-path]')]).forEach(img => {
      if (img.dataset.loading) return;
      img.dataset.loading = '1';
      resolve(img.dataset.imgPath).then(u => { if (u) img.src = u; else { img.alt = 'Picture unavailable (offline or deleted)'; img.classList.add('broken'); } });
    });
  }
  new MutationObserver(list => { for (const m of list) m.addedNodes.forEach(n => { if (n.nodeType === 1) hydrate(n); }); })
    .observe(document.documentElement, { childList: true, subtree: true });

  window.CardImages = { add, release, hydrate, friendly, ACCEPT: 'image/png,image/jpeg,image/webp,image/gif,image/bmp' };
})();
