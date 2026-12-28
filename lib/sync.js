// Haladás szinkron logika.
// Haladás szinkron: GET /api/sync/<kód>  -> tárolt állapot
//                   POST /api/sync/<kód> -> küldött állapot összefésülése a tárolttal, eredmény vissza
// Tárolás: Cloudflare KV, binding neve: ZV_KV. A kulcs a kód SHA-256 hash-e, a kód maga nincs tárolva.

const MAX_BODY = 200 * 1024;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
function text(msg, status) {
  return new Response(msg, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}

async function keyFor(code) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("zv-tanulo:" + code));
  return "p:" + [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function emptyState() { return { v: 1, items: {}, last: null, draws: [], diff: {}, plan: null }; }
const DRAW_VALS = new Set(["ok", "part", "no"]);
const MAX_DRAWS = 40;
const SLUG = /^[a-z0-9-]{1,40}$/;

// tételhúzások: [{ at, r: [{ s: slug, v: "ok"|"part"|"no" }] }], r: 2–3 tétel (az I-es lapon kettő van) (ugyanaz, mint public/assets/app.js)
function sanitizeDraws(ds) {
  if (!Array.isArray(ds)) return [];
  const out = [];
  for (const d of ds.slice(-MAX_DRAWS * 2)) {
    if (!d || typeof d !== "object" || !num(d.at) || !Array.isArray(d.r)) continue;
    const r = d.r.slice(0, 3).filter((x) => x && SLUG.test(x.s) && DRAW_VALS.has(x.v)).map((x) => ({ s: x.s, v: x.v }));
    if (r.length) out.push({ at: num(d.at), r });
  }
  return out;
}
// saját nehézség-felülírás: { slug: { v: "easy"|"mid"|"hard"|null, at } }; v=null: vissza a becslésre.
// Külön mező, hogy a haladás időbélyegét (t) ne mozdítsa; összefésüléskor a frissebb nyer.
const DIFF_VALS = new Set(["easy", "mid", "hard"]);
function sanitizeDiff(d) {
  const out = {};
  if (!d || typeof d !== "object") return out;
  for (const [slug, x] of Object.entries(d).slice(0, 200)) {
    if (!SLUG.test(slug) || !x || typeof x !== "object" || !num(x.at)) continue;
    out[slug] = { v: DIFF_VALS.has(x.v) ? x.v : null, at: num(x.at) };
  }
  return out;
}
function mergeDiff(a, b) {
  const out = Object.assign({}, a || {});
  for (const [s, y] of Object.entries(b || {})) if (!out[s] || y.at > out[s].at) out[s] = y;
  return out;
}
function mergeDraws(a, b) {
  const by = new Map();
  // ugyanannál az időpontnál a teljesebb eredmény marad (egy régi, kétsoros kliens ne vágja le a harmadik tételt)
  for (const d of [...(a || []), ...(b || [])]) { const x = by.get(d.at); if (!x || d.r.length >= x.r.length) by.set(d.at, d); }
  return [...by.values()].sort((x, y) => x.at - y.at).slice(-MAX_DRAWS);
}

// napi terv: { cap, capAt, day:"YYYY-MM-DD", madeAt, dr, list:[{ s, k, n?, v?, x?, h? }] } (ugyanaz, mint public/assets/app.js)
// A napi adag (cap) a frissebb capAt szerint, a mai lista a későbbi nap szerint nyer; ugyanarra a napra a korábban rögzített.
const PLAN_KINDS = new Set(["resume", "miss", "rev", "new", "weak"]);
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
function sanitizePlan(p) {
  if (!p || typeof p !== "object") return null;
  const cap = Number.isInteger(p.cap) && p.cap >= 2 && p.cap <= 6 ? p.cap : 4;
  const out = { cap, capAt: num(p.capAt), day: "", madeAt: 0, dr: false, list: [] };
  if (typeof p.day === "string" && DAY_RE.test(p.day) && Array.isArray(p.list)) {
    out.day = p.day;
    out.madeAt = num(p.madeAt);
    out.dr = p.dr === true;
    for (const x of p.list.slice(0, 12)) {
      if (!x || typeof x !== "object" || !SLUG.test(x.s) || !PLAN_KINDS.has(x.k)) continue;
      const y = { s: x.s, k: x.k };
      if (Number.isInteger(x.n) && x.n >= 0 && x.n < 1000) y.n = x.n;
      if (DRAW_VALS.has(x.v)) y.v = x.v;
      if (x.x === 1) y.x = 1;
      if (x.h === 1) y.h = 1;
      out.list.push(y);
    }
  }
  return out;
}
function mergePlan(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  const c = b.capAt > a.capAt ? b : a;
  const d = !a.day ? b : !b.day ? a : a.day !== b.day ? (b.day > a.day ? b : a) : (b.madeAt && b.madeAt < a.madeAt ? b : a);
  return { cap: c.cap, capAt: c.capAt, day: d.day, madeAt: d.madeAt, dr: d.dr, list: d.list };
}

const STATUSES = new Set(["new", "read", "known"]);
const num = (x) => (Number.isFinite(x) && x >= 0 ? x : 0);

// Csak az ismert mezőket tartjuk meg, hogy ne lehessen tetszőleges adatot tárolni.
function sanitize(s) {
  const out = emptyState();
  if (!s || typeof s !== "object" || !s.items || typeof s.items !== "object") return out;
  for (const [slug, it] of Object.entries(s.items).slice(0, 200)) {
    if (!/^[a-z0-9-]{1,40}$/.test(slug) || !it || typeof it !== "object") continue;
    const pos = it.pos && typeof it.pos === "object"
      ? { i: Math.floor(num(it.pos.i)), o: Number.isFinite(it.pos.o) ? Math.round(it.pos.o) : 0, pct: Math.min(100, num(it.pos.pct)) }
      : null;
    out.items[slug] = {
      status: STATUSES.has(it.status) ? it.status : "new",
      reviews: Math.floor(num(it.reviews)),
      lastReview: num(it.lastReview),
      t: num(it.t),
      pos,
      posAt: num(it.posAt),
    };
  }
  if (s.last && typeof s.last === "object" && /^[a-z0-9-]{1,40}$/.test(s.last.slug)) {
    out.last = { slug: s.last.slug, at: num(s.last.at) };
  }
  out.draws = sanitizeDraws(s.draws);
  out.diff = sanitizeDiff(s.diff);
  out.plan = sanitizePlan(s.plan);
  return out;
}

// Ugyanaz a logika, mint a böngészőben (public/assets/app.js: merge)
function merge(a, b) {
  const out = emptyState();
  const slugs = new Set([...Object.keys(a.items), ...Object.keys(b.items)]);
  for (const s of slugs) {
    const x = a.items[s], y = b.items[s];
    if (!x || !y) { out.items[s] = x || y; continue; }
    const prog = y.t > x.t ? y : x;
    const pos = y.posAt > x.posAt ? y : x;
    out.items[s] = {
      status: prog.status, reviews: prog.reviews, lastReview: prog.lastReview, t: prog.t,
      pos: pos.pos, posAt: pos.posAt,
    };
  }
  const la = a.last, lb = b.last;
  out.last = !la ? lb || null : !lb ? la : (lb.at > la.at ? lb : la);
  out.draws = mergeDraws(a.draws, b.draws);
  out.diff = mergeDiff(a.diff, b.diff);
  out.plan = mergePlan(a.plan, b.plan);
  return out;
}

function checkCode(code, env) {
  if (!env.ZV_KV) return text("A szerveren nincs beállítva a ZV_KV tárhely.", 500);
  if (typeof code !== "string" || code.length < 8 || code.length > 100) return text("Érvénytelen kód (8–100 karakter).", 400);
  return null;
}

async function readStored(env, key) {
  const raw = await env.ZV_KV.get(key);
  if (!raw) return emptyState();
  try { return sanitize(JSON.parse(raw)); } catch { return emptyState(); }
}

// Közös kezelő: Cloudflare Workers (src/worker.js) és Pages Functions (functions/api/sync/[code].js) is ezt hívja.
export async function handleSync(request, env, code) {
  const err = checkCode(code, env);
  if (err) return err;
  const key = await keyFor(code);
  if (request.method === "GET") return json(await readStored(env, key));
  if (request.method !== "POST") return text("Nem támogatott metódus.", 405);
  const body = await request.text();
  if (body.length > MAX_BODY) return text("Túl nagy adat.", 413);
  let incoming;
  try { incoming = sanitize(JSON.parse(body)); } catch { return text("Hibás JSON.", 400); }
  const merged = merge(await readStored(env, key), incoming);
  await env.ZV_KV.put(key, JSON.stringify(merged));
  return json(merged);
}
