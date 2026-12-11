/* Engineering saving. Completely separate from the Nursing cards:
   - this browser: its own localStorage key (engineering-study:v1)
   - signed in: its own Supabase table, engineering_state (run engineering-setup.sql once).
     It reuses the sign-in from the Nursing side, but never reads or writes study_state.
   Until engineering_state exists, Engineering cards are kept on this device and sent up
   automatically once the table is there. */
(function () {
  const KEY = 'engineering-study:v1', TABLE = 'engineering_state';

  function emptyState() { return { version: 1, cards: [], quizzes: [], ui: { topic: 'all', lastCardId: null } }; }
  function migrate(d) {
    const s = Object.assign(emptyState(), d || {});
    s.ui = Object.assign({ topic: 'all', lastCardId: null }, s.ui || {});
    if (!Array.isArray(s.cards)) s.cards = [];
    if (!Array.isArray(s.quizzes)) s.quizzes = [];
    for (const c of s.cards) {
      c.title = c.title || ''; c.tags = Array.isArray(c.tags) ? c.tags : [];
      c.blocks = Array.isArray(c.blocks) ? c.blocks : [];
      c.vars = Array.isArray(c.vars) ? c.vars : [];
      c.varIgnore = Array.isArray(c.varIgnore) ? c.varIgnore : [];
    }
    for (const q of s.quizzes) q.attempts = Array.isArray(q.attempts) ? q.attempts : [];
    s.version = 1;
    return s;
  }

  const canStore = (function () { try { localStorage.setItem(KEY + ':t', '1'); localStorage.removeItem(KEY + ':t'); return true; } catch (e) { return false; } })();
  const get = k => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const missingTable = e => { const m = ((e && (e.message || '')) + ' ' + (e && e.code || '')).toLowerCase(); return m.includes('pgrst205') || m.includes('42p01') || m.includes(TABLE) && (m.includes('does not exist') || m.includes('schema cache') || m.includes('could not find')); };

  const N = window.Store;                    // the Nursing side's store: only its sign-in is used
  const server = !!(N && N.kind === 'server' && N.client);

  const Local = {
    kind: 'local', available: canStore, tableMissing: false,
    async load() { return { state: migrate(get(KEY)), offline: false }; },
    async save(st) { if (!put(KEY, st)) throw new Error('Not saving: storage is blocked in this browser. Export to keep your work.'); },
    saveNow(st) { put(KEY, st); },
    async retry() {}, async newerOnServer() { return null; }, forget() {}, get user() { return null; }
  };

  function makeServer() {
    const sb = N.client;
    let lastSync = null, dirty = false, latest = null, retryT = null, uid = null;
    const ck = () => KEY + ':user:' + uid, mk = () => KEY + ':meta:' + uid;
    const S = {
      kind: 'server', available: true, tableMissing: false, onSynced: null,
      get user() { return N.user; },
      async push() {
        if (!latest || !uid) return;
        const { data, error } = await sb.from(TABLE).upsert({ user_id: uid, data: latest, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }).select('updated_at').single();
        if (error) { if (missingTable(error)) S.tableMissing = true; throw error; }
        S.tableMissing = false; lastSync = data.updated_at; dirty = false; put(mk(), { lastSync, dirty: false });
      },
      async load(u) {
        uid = (u && u.id) || (N.user && N.user.id); if (!uid) return { state: emptyState(), offline: false };
        const cached = get(ck()), m = get(mk()) || {};
        dirty = !!m.dirty; lastSync = m.lastSync || null;
        try {
          const { data, error } = await sb.from(TABLE).select('data, updated_at').eq('user_id', uid).maybeSingle();
          if (error) throw error;
          S.tableMissing = false;
          if (dirty && cached) { latest = cached; try { await S.push(); } catch (e) {} return { state: migrate(cached), offline: dirty }; }
          if (data) { lastSync = data.updated_at; put(ck(), data.data); put(mk(), { lastSync, dirty: false }); return { state: migrate(data.data), offline: false }; }
          return { state: migrate(cached), offline: false };
        } catch (e) {
          if (missingTable(e)) { S.tableMissing = true; return { state: migrate(cached), offline: false }; }
          if (cached) return { state: migrate(cached), offline: true };
          throw new Error('Could not reach your Engineering cards. Check your internet connection and reload.');
        }
      },
      async save(st) {
        latest = st; put(ck(), st); dirty = true; put(mk(), { lastSync, dirty: true });
        try { await S.push(); }
        catch (e) {
          if (S.tableMissing) { const err = new Error('table'); err.table = true; throw err; }
          clearTimeout(retryT); retryT = setTimeout(async () => { if (dirty) try { await S.push(); S.onSynced && S.onSynced(); } catch (x) {} }, 15000);
          const err = new Error('offline'); err.offline = true; throw err;
        }
      },
      saveNow(st) { latest = st; put(ck(), st); dirty = true; put(mk(), { lastSync, dirty: true }); S.push().catch(() => {}); },
      async retry() { if (dirty) await S.push(); },
      get dirty() { return dirty; },
      async newerOnServer() {
        if (dirty || !uid || S.tableMissing) return null;
        const { data, error } = await sb.from(TABLE).select('data, updated_at').eq('user_id', uid).maybeSingle();
        if (error || !data || !lastSync || data.updated_at <= lastSync) return null;
        lastSync = data.updated_at; put(ck(), data.data); put(mk(), { lastSync, dirty: false });
        return migrate(data.data);
      },
      // signing out: don't leave Engineering cards on a shared computer (unless they haven't been sent yet)
      forget() { if (uid && !dirty) { try { localStorage.removeItem(ck()); localStorage.removeItem(mk()); } catch (e) {} } latest = null; uid = null; }
    };
    return S;
  }

  window.EngStore = server ? makeServer() : Local;
  window.EngStoreUtil = { emptyState, migrate };
})();
