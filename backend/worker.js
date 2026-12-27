// Pocketbook cloud backend: Cloudflare Worker + D1. Same actions as apps-script/Code.gs.
const SHEETS = { Transactions: 'transactions', Categories: 'categories', Accounts: 'accounts', Items: 'items', Reminders: 'reminders', Notes: 'notes' };
const ITER = 20000;
const j = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const rand = n => hex(crypto.getRandomValues(new Uint8Array(n)));
async function hash(pw, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: ITER }, k, 256));
}
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
async function session(db, token) {
  if (!token || token.length < 32) return null;
  return db.prepare('SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires > ?').bind(token, Date.now()).first();
}
async function newSession(db, uid) {
  const t = rand(32);
  await db.prepare('INSERT INTO sessions (token, user_id, expires) VALUES (?, ?, ?)').bind(t, uid, Date.now() + 1000 * 60 * 60 * 24 * 180).run();
  return t;
}
async function handleApi(req, env) {
  if (req.method !== 'POST') return j({ ok: false, error: 'POST only' }, 405);
  const db = env.DB, url = new URL(req.url);
  let body = {};
  try { body = JSON.parse(await req.text() || '{}'); } catch (e) { return j({ ok: false, error: 'Bad JSON' }, 400); }
  const path = url.pathname.replace(/\/+$/, '');
  if (path === '/api/auth/signup' || path === '/api/auth/login') {
    const email = String(body.email || '').trim().toLowerCase(), pw = String(body.password || '');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return j({ ok: false, error: 'Enter a valid email' });
    if (pw.length < 8) return j({ ok: false, error: 'Password needs at least 8 characters' });
    if (path.endsWith('signup')) {
      if (env.INVITE_CODE && String(body.invite || '').trim() !== env.INVITE_CODE) return j({ ok: false, error: 'Wrong invite code' });
      if (await db.prepare('SELECT 1 FROM users WHERE email = ?').bind(email).first()) return j({ ok: false, error: 'That email already has an account. Log in instead' });
      const id = 'u' + rand(8), salt = rand(16);
      await db.prepare('INSERT INTO users (id, email, name, pw_hash, salt, created) VALUES (?, ?, ?, ?, ?, ?)').bind(id, email, String(body.name || '').slice(0, 60), await hash(pw, salt), salt, Date.now()).run();
      return j({ ok: true, token: await newSession(db, id), name: body.name || '' });
    }
    const u = await db.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
    if (!u || !same(await hash(pw, u.salt), u.pw_hash)) return j({ ok: false, error: 'Wrong email or password' });
    return j({ ok: true, token: await newSession(db, u.id), name: u.name });
  }
  const me = await session(db, body.key);
  if (!me) return j({ ok: false, error: 'Not signed in', auth: true }, 401);
  if (path === '/api/auth/logout') { await db.prepare('DELETE FROM sessions WHERE token = ?').bind(body.key).run(); return j({ ok: true }); }
  if (path === '/api/auth/me') return j({ ok: true, email: me.email, name: me.name });
  const uid = me.id;
  switch (body.action) {
    case 'list': {
      const out = { ok: true, settings: { tax: {} } };
      Object.values(SHEETS).forEach(k => out[k] = []);
      const { results } = await db.prepare('SELECT sheet, data FROM records WHERE user_id = ?').bind(uid).all();
      for (const r of results) { const k = SHEETS[r.sheet]; if (k) out[k].push(JSON.parse(r.data)); }
      const s = await db.prepare('SELECT data FROM settings WHERE user_id = ?').bind(uid).first();
      if (s) out.settings = JSON.parse(s.data);
      out.email = me.email;
      return j(out);
    }
    case 'upsert': {
      const sh = body.sheet, rec = body.record || {};
      if (!SHEETS[sh] || !rec.id) return j({ ok: false, error: 'Bad record' });
      rec.updated = new Date().toISOString();
      await db.prepare('INSERT INTO records (user_id, sheet, id, data, updated) VALUES (?, ?, ?, ?, ?) ON CONFLICT(user_id, sheet, id) DO UPDATE SET data = excluded.data, updated = excluded.updated').bind(uid, sh, String(rec.id), JSON.stringify(rec), Date.now()).run();
      return j({ ok: true });
    }
    case 'delete':
      if (!SHEETS[body.sheet]) return j({ ok: false, error: 'Bad sheet' });
      await db.prepare('DELETE FROM records WHERE user_id = ? AND sheet = ? AND id = ?').bind(uid, body.sheet, String(body.id)).run();
      return j({ ok: true });
    case 'settings':
      await db.prepare('INSERT INTO settings (user_id, data) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data').bind(uid, JSON.stringify(body.settings || {})).run();
      return j({ ok: true });
    case 'renameAccount': case 'renameCategory': {
      const acc = body.action === 'renameAccount', from = String(body.from), to = String(body.to);
      const { results } = await db.prepare("SELECT sheet, id, data FROM records WHERE user_id = ? AND sheet IN ('Transactions','Items')").bind(uid).all();
      const st = []; let n = 0;
      for (const r of results) {
        const d = JSON.parse(r.data); let ch = false;
        const keys = acc ? ['account', 'to_account'] : ['category'];
        for (const k of keys) if (d[k] === from) { d[k] = to; ch = true; }
        if (ch) { n++; st.push(db.prepare('UPDATE records SET data = ? WHERE user_id = ? AND sheet = ? AND id = ?').bind(JSON.stringify(d), uid, r.sheet, r.id)); }
      }
      if (st.length) await db.batch(st);
      return j({ ok: true, updated: n });
    }
    default: return j({ ok: false, error: 'Unknown action' });
  }
}

const ORIGIN='https://nullivy.github.io/pocketbook-cloud';
const SEC={'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'SAMEORIGIN','Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
export default {
  async fetch(req, env) {
    const url=new URL(req.url);let p=url.pathname;
    if(p==='/api'||p.startsWith('/api/'))return handleApi(req,env);
    if(req.method!=='GET'&&req.method!=='HEAD')return new Response('Method not allowed',{status:405});
    if(p==='/app')return Response.redirect(url.origin+'/app/',301);
    const r=env.ASSETS?await env.ASSETS.fetch(req):await fetch(ORIGIN+p+(p.endsWith('/')?'index.html':''),{cf:{cacheTtl:/\.(png|jpg|webp)$/.test(p)?86400:60,cacheEverything:true}});
    const h=new Headers(r.headers);for(const[k,v]of Object.entries(SEC))h.set(k,v);
    if(!env.ASSETS&&!/\.(png|jpg|webp)$/.test(p))h.set('Cache-Control','no-cache');
    return new Response(r.body,{status:r.status,headers:h});
  }
};
