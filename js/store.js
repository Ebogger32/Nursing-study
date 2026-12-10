/* Storage layer. The app only talks to `Store`.
   - LocalStore: saves in this browser only (used when config.js has no Supabase details).
   - SupaStore: each person signs in; their data is one private row in Supabase,
     protected by row-level security. A copy is also kept in this browser so the
     app still opens offline, and changes made offline are sent when you're back online. */
(function () {
  const KEY = 'nursing-study:v1';

  function emptyState() {
    return { version: 1, classes: [], folders: [], cards: [], quizzes: [], customTypes: [], ui: { expanded: {}, lastCardId: null } };
  }

  // Bring any older or partial document up to the current shape, keeping ids.
  function migrate(d) {
    const s = Object.assign(emptyState(), d || {});
    s.ui = Object.assign({ expanded: {}, lastCardId: null }, s.ui || {});
    for (const k of ['classes', 'folders', 'cards', 'quizzes']) if (!Array.isArray(s[k])) s[k] = [];
    for (const c of s.cards) {
      c.tags = Array.isArray(c.tags) ? c.tags : [];
      c.sections = Array.isArray(c.sections) ? c.sections : [];
      c.title = c.title || '';
      if (c.links !== undefined && !Array.isArray(c.links)) delete c.links;
      for (const sec of c.sections) if (sec.images !== undefined && !Array.isArray(sec.images)) delete sec.images;
    }
    if (s.templates !== undefined && !Array.isArray(s.templates)) delete s.templates;
    s.customTypes = Array.isArray(s.customTypes) ? s.customTypes.filter(x => typeof x === 'string' && x.trim()) : [];
    for (const q of s.quizzes) q.attempts = Array.isArray(q.attempts) ? q.attempts : [];
    s.version = 1;
    return s;
  }
  const isEmpty = s => !s.classes.length && !s.cards.length && !s.quizzes.length;

  const canStore = (function () { try { localStorage.setItem(KEY + ':t', '1'); localStorage.removeItem(KEY + ':t'); return true; } catch (e) { return false; } })();
  const cacheGet = k => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (e) { return null; } };
  const cacheSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  const LocalStore = {
    kind: 'local', available: canStore,
    async load() { return migrate(cacheGet(KEY)); },
    async save(state) { localStorage.setItem(KEY, JSON.stringify(state)); },
    saveNow(state) { cacheSet(KEY, state); }
  };

  const cfg = window.STUDY_CONFIG || {};
  const configured = !!(cfg.supabaseUrl && cfg.supabaseKey && window.supabase);

  function makeSupaStore() {
    const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    let user = null, lastSync = null, dirty = false, latest = null, retryTimer = null;
    const ck = () => KEY + ':user:' + user.id;          // this browser's offline copy for the signed-in person
    const meta = () => KEY + ':meta:' + user.id;
    const here = () => location.origin + location.pathname;

    async function push() {
      if (!latest || !user) return;
      const body = { user_id: user.id, data: latest, updated_at: new Date().toISOString() };
      const { data, error } = await sb.from('study_state').upsert(body, { onConflict: 'user_id' }).select('updated_at').single();
      if (error) throw new Error(error.message);
      lastSync = data.updated_at; dirty = false;
      cacheSet(meta(), { lastSync, dirty: false });
    }
    function scheduleRetry(onStatus) {
      clearTimeout(retryTimer);
      retryTimer = setTimeout(async () => { if (!dirty) return; try { await push(); onStatus && onStatus(true); } catch (e) { scheduleRetry(onStatus); } }, 15000);
    }

    return {
      kind: 'server', available: true, client: sb,
      get user() { return user; },
      async init() { const { data } = await sb.auth.getSession(); user = data.session ? data.session.user : null; return user; },
      onAuth(fn) { sb.auth.onAuthStateChange((ev, session) => { user = session ? session.user : null; fn(ev, user); }); },
      async signIn(email, password) { const { data, error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw error; user = data.user; return user; },
      async signUp(email, password) {
        const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: here() } });
        if (error) throw error;
        if (data.session) user = data.user;
        return { user: data.user, needsConfirm: !data.session };
      },
      async resetPassword(email) { const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: here() }); if (error) throw error; },
      async updatePassword(password) { const { error } = await sb.auth.updateUser({ password }); if (error) throw error; },
      async signOut() {
        if (dirty) { try { await push(); } catch (e) {} }
        if (!dirty && user) { try { localStorage.removeItem(ck()); localStorage.removeItem(meta()); } catch (e) {} }  // don't leave your cards on a shared computer
        await sb.auth.signOut(); user = null; latest = null;
      },

      // Returns { state, offline } and never loses offline edits.
      async load() {
        const cached = cacheGet(ck()), m = cacheGet(meta()) || {};
        dirty = !!m.dirty; lastSync = m.lastSync || null;
        try {
          const { data, error } = await sb.from('study_state').select('data, updated_at').eq('user_id', user.id).maybeSingle();
          if (error) throw new Error(error.message);
          if (dirty && cached) {               // edits made offline win, then get sent up
            latest = cached; try { await push(); } catch (e) {}
            return { state: migrate(cached), offline: dirty };
          }
          if (data) {
            lastSync = data.updated_at; cacheSet(ck(), data.data); cacheSet(meta(), { lastSync, dirty: false });
            return { state: migrate(data.data), offline: false };
          }
          return { state: emptyState(), offline: false };
        } catch (e) {
          if (cached) return { state: migrate(cached), offline: true };
          throw new Error('Could not reach your saved cards. Check your internet connection and reload.');
        }
      },
      async save(state) {
        latest = state; cacheSet(ck(), state); dirty = true; cacheSet(meta(), { lastSync, dirty: true });
        try { await push(); }
        catch (e) { scheduleRetry(this.onSynced); const err = new Error('offline'); err.offline = true; throw err; }
      },
      saveNow(state) { latest = state; cacheSet(ck(), state); cacheSet(meta(), { lastSync, dirty: true }); dirty = true; push().catch(() => {}); },
      async retry() { if (dirty) await push(); },
      get dirty() { return dirty; },
      // Another device saved since we last synced? Return its data so the app can switch to it.
      async newerOnServer() {
        if (dirty || !user) return null;
        const { data, error } = await sb.from('study_state').select('data, updated_at').eq('user_id', user.id).maybeSingle();
        if (error || !data || !lastSync || data.updated_at <= lastSync) return null;
        lastSync = data.updated_at; cacheSet(ck(), data.data); cacheSet(meta(), { lastSync, dirty: false });
        return migrate(data.data);
      }
    };
  }

  window.Store = configured ? makeSupaStore() : LocalStore;
  window.StoreUtil = { emptyState, migrate, isEmpty, configured, misconfigured: !!(cfg.supabaseUrl || cfg.supabaseKey) && !configured };
})();
