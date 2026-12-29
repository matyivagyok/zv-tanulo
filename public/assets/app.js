/* ZV tanuló – haladás követése (localStorage + opcionális szinkron) */
(() => {
  "use strict";

  const LS_STATE = "zv.state.v1";
  const LS_SYNC = "zv.sync.code";
  const STATUS = { new: "Nem olvastam", read: "Olvastam", known: "Tudom" };
  const PAGE = document.body.dataset.page;
  const root = PAGE === "tetel" ? "../../" : PAGE === "huzas" ? "../" : "";
  const STATUS_KEYS = new Set(Object.keys(STATUS));
  const num = (x) => (Number.isFinite(x) && x >= 0 ? x : 0);
  const SLUG_RE = /^[a-z0-9-]{1,40}$/;
  const DIFF_VALS = new Set(["easy", "mid", "hard"]);
  const DIFF_LABEL = { hard: "nehéz", mid: "közepes", easy: "könnyebb" };
  const DIFF_ORDER = { hard: 0, mid: 1, easy: 2 };

  // ---------------- állapot ----------------
  // state = { v:1, items: { slug: { status, reviews, lastReview, t, pos:{i,o,pct}, posAt } }, last: { slug, at },
  //           draws: [ { at, r: [ { s: slug, v: "ok"|"part"|"no" }, … ] }, … ] }  (tételhúzások eredménye)
  //           plan: { cap, capAt, day, madeAt, dr, list: [ { s, k, n?, v?, x?, h? } ] }  (napi terv, lásd lent)
  function emptyState() { return { v: 1, items: {}, last: null, draws: [], diff: {}, plan: null }; }
  const DRAW_VALS = new Set(["ok", "part", "no"]);
  const MAX_DRAWS = 40;
  // a napi terv sorainak fajtái (lásd sanitizePlan); a load() előtt kell, hogy legyenek
  const PLAN_KINDS = new Set(["resume", "miss", "rev", "new", "weak"]);
  const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(LS_STATE));
      if (s && s.v === 1 && s.items) return sanitize(s);
    } catch (e) { /* sérült adat: újrakezdjük */ }
    return emptyState();
  }
  let state = load();

  function save({ sync = true } = {}) {
    localStorage.setItem(LS_STATE, JSON.stringify(state));
    if (sync) scheduleSync();
  }

  function item(slug) {
    return state.items[slug] || { status: "new", reviews: 0, lastReview: 0, t: 0, pos: null, posAt: 0 };
  }
  function setItem(slug, patch) {
    state.items[slug] = Object.assign({}, item(slug), patch);
  }
  function setProgress(slug, patch) {
    setItem(slug, Object.assign({}, patch, { t: Date.now() }));
    save();
  }

  // Csak az ismert mezőket tartjuk meg (fájlból vagy szerverről jövő adatnál),
  // így nem kerülhet ismeretlen tartalom a felületre. (A szerveren ugyanez fut.)
  function sanitize(s) {
    const out = emptyState();
    if (!s || typeof s !== "object" || !s.items || typeof s.items !== "object") return out;
    for (const [slug, it] of Object.entries(s.items).slice(0, 200)) {
      if (!SLUG_RE.test(slug) || !it || typeof it !== "object") continue;
      const pos = it.pos && typeof it.pos === "object"
        ? { i: Math.floor(num(it.pos.i)), o: Number.isFinite(it.pos.o) ? Math.round(it.pos.o) : 0, pct: Math.min(100, Math.round(num(it.pos.pct))) }
        : null;
      out.items[slug] = {
        status: STATUS_KEYS.has(it.status) ? it.status : "new",
        reviews: Math.floor(num(it.reviews)), lastReview: num(it.lastReview), t: num(it.t),
        pos, posAt: num(it.posAt),
      };
    }
    if (s.last && typeof s.last === "object" && SLUG_RE.test(s.last.slug)) out.last = { slug: s.last.slug, at: num(s.last.at) };
    out.draws = sanitizeDraws(s.draws);
    out.diff = sanitizeDiff(s.diff);
    out.plan = sanitizePlan(s.plan);
    return out;
  }
  function sanitizeDraws(ds) {
    if (!Array.isArray(ds)) return [];
    const out = [];
    for (const d of ds.slice(-MAX_DRAWS * 2)) {
      if (!d || typeof d !== "object" || !num(d.at) || !Array.isArray(d.r)) continue;
      const r = d.r.slice(0, 3).filter((x) => x && SLUG_RE.test(x.s) && DRAW_VALS.has(x.v)).map((x) => ({ s: x.s, v: x.v }));
      if (r.length) out.push({ at: num(d.at), r });
    }
    return out;
  }

  // saját nehézség-felülírás: { slug: { v: "easy"|"mid"|"hard"|null, at } }; v=null: vissza a becslésre.
  // Külön mező, hogy a haladás időbélyegét (t) ne mozdítsa; összefésüléskor a frissebb nyer.
  function sanitizeDiff(d) {
    const out = {};
    if (!d || typeof d !== "object") return out;
    for (const [slug, x] of Object.entries(d).slice(0, 200)) {
      if (!SLUG_RE.test(slug) || !x || typeof x !== "object" || !num(x.at)) continue;
      out[slug] = { v: DIFF_VALS.has(x.v) ? x.v : null, at: num(x.at) };
    }
    return out;
  }
  function mergeDiff(a, b) {
    const out = Object.assign({}, a || {});
    for (const [s, y] of Object.entries(b || {})) if (!out[s] || y.at > out[s].at) out[s] = y;
    return out;
  }
  // napi terv: a napi adag (cap) és a mai, nap elején rögzített lista. Ugyanez a logika fut a szerveren (lib/sync.js).
  // A napi adag a frissebb capAt szerint, a lista a későbbi nap szerint nyer; ugyanarra a napra a korábban rögzített.
  function sanitizePlan(p) {
    if (!p || typeof p !== "object") return null;
    const cap = Number.isInteger(p.cap) && p.cap >= 2 && p.cap <= 6 ? p.cap : 4;
    const out = { cap, capAt: num(p.capAt), day: "", madeAt: 0, dr: false, list: [] };
    if (typeof p.day === "string" && DAY_RE.test(p.day) && Array.isArray(p.list)) {
      out.day = p.day;
      out.madeAt = num(p.madeAt);
      out.dr = p.dr === true;
      for (const x of p.list.slice(0, 12)) {
        if (!x || typeof x !== "object" || !SLUG_RE.test(x.s) || !PLAN_KINDS.has(x.k)) continue;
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
  // húzások összefésülése: időbélyeg szerint egyesítve, a legutóbbi MAX_DRAWS marad
  function mergeDraws(a, b) {
    const by = new Map();
    // ugyanannál az időpontnál a teljesebb eredmény marad (egy régi, kétsoros kliens ne vágja le a harmadik tételt)
    for (const d of [...(a || []), ...(b || [])]) { const x = by.get(d.at); if (!x || d.r.length >= x.r.length) by.set(d.at, d); }
    return [...by.values()].sort((x, y) => x.at - y.at).slice(-MAX_DRAWS);
  }

  // Két állapot összefésülése: tételenként a frissebb haladás és a frissebb olvasási pozíció nyer.
  // (Ugyanez a logika fut a szerveren is: functions/api/sync/[code].js)
  function merge(a, b) {
    const out = emptyState();
    const slugs = new Set([...Object.keys(a.items || {}), ...Object.keys(b.items || {})]);
    for (const s of slugs) {
      const x = (a.items || {})[s], y = (b.items || {})[s];
      if (!x || !y) { out.items[s] = Object.assign({}, x || y); continue; }
      const prog = (y.t || 0) > (x.t || 0) ? y : x;
      const pos = (y.posAt || 0) > (x.posAt || 0) ? y : x;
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

  // ---------------- állapot színe ----------------
  // Egyetlen szótár: a három állapot, amit te állítasz (Nem olvastam · Olvastam · Tudom).
  // Az olvasottság (%) és az ismétlések száma ezek mellett minősítőként jelenik meg, nem külön szintként.
  const STATUS_LEVEL = { new: 0, read: 2, known: 4 }; // a style.css --l0 / --l2 / --l4 színei
  // „Belekezdtél”: csak valódi olvasás számít, egy belepillantás vagy lapozgatás nem
  const STARTED_PCT = 10;
  const started = (it) => it.status === "new" && !!it.pos && it.pos.pct >= STARTED_PCT && it.pos.pct < 97;
  // egy napon csak egy ismétlés számít (a gyors többszöri koppintás nem fújja fel a számlálót)
  const sameDay = (a, b) => !!a && !!b && new Date(a).toDateString() === new Date(b).toDateString();
  const reviewedToday = (it) => sameDay(it.lastReview, Date.now());
  function pill(el, status) {
    if (!el) return;
    el.dataset.level = STATUS_LEVEL[status];
    el.textContent = STATUS[status];
  }

  // ---------------- visszaszámláló ----------------
  const EXAM = { y: 2027, m: 0, d: 5 }; // 2027. január 5.
  function daysToExam() {
    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((Date.UTC(EXAM.y, EXAM.m, EXAM.d) - today) / 86400000);
  }
  const fmt1 = (x) => x.toLocaleString("hu-HU", { maximumFractionDigits: 1 });

  // ---------------- segédek ----------------
  function relTime(ts) {
    if (!ts) return "";
    const d = (Date.now() - ts) / 1000;
    if (d < 60) return "épp most";
    if (d < 3600) return Math.floor(d / 60) + " perce";
    if (d < 86400) return Math.floor(d / 3600) + " órája";
    const days = Math.floor(d / 86400);
    return days === 1 ? "tegnap" : days + " napja";
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  let toastTimer;
  // undo: ha meg van adva, „Visszavon” gomb jelenik meg az üzenet mellett
  function toast(msg, undo) {
    let el = document.querySelector(".toast");
    if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = msg;
    el.classList.toggle("has-action", !!undo);
    if (undo) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = "Visszavon";
      b.onclick = () => { el.classList.remove("show"); undo(); };
      el.append(" ", b);
    }
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), undo ? 6000 : 2200);
  }
  // egy tétel előző haladásának visszaállítása (frissebb időbélyeggel, hogy a szinkron is ezt vigye tovább)
  function restoreItem(slug, prev, after) {
    setProgress(slug, { status: prev.status, reviews: prev.reviews, lastReview: prev.lastReview });
    after && after();
    toast("Visszavonva");
  }
  let tetelekCache;
  async function tetelek() {
    if (!tetelekCache) tetelekCache = fetch(root + "assets/tetelek.json").then((r) => r.json());
    return tetelekCache;
  }

  // ---------------- szinkron ----------------
  const syncCode = () => localStorage.getItem(LS_SYNC) || "";
  let syncTimer, syncing = false, syncAgain = false;
  const syncListeners = [];

  function scheduleSync(delay = 1500) {
    if (!syncCode()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(doSync, delay);
  }

  async function doSync() {
    const code = syncCode();
    if (!code) return;
    if (syncing) { syncAgain = true; return; }
    syncing = true;
    try {
      const res = await fetch(root + "api/sync/" + encodeURIComponent(code), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(state),
      });
      const isJson = (res.headers.get("content-type") || "").includes("application/json");
      if (!res.ok || !isJson) {
        const msg = (await res.text()).trim();
        throw new Error(res.ok || !msg || msg.length > 200
          ? "a szinkron szerver most nem érhető el, próbáld később. A haladásod ezen az eszközön megmaradt."
          : msg);
      }
      const remote = await res.json();
      state = merge(state, sanitize(remote));
      save({ sync: false });
      localStorage.setItem("zv.sync.at", String(Date.now()));
      syncListeners.slice().forEach((f) => f(null));
    } catch (e) {
      syncListeners.slice().forEach((f) => f(e));
    } finally {
      syncing = false;
      if (syncAgain) { syncAgain = false; scheduleSync(300); }
    }
  }

  // oldal elhagyásakor a függő változásokat azonnal küldjük
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && syncCode() && syncTimer) {
      clearTimeout(syncTimer);
      syncTimer = null;
      try {
        navigator.sendBeacon(root + "api/sync/" + encodeURIComponent(syncCode()),
          new Blob([JSON.stringify(state)], { type: "application/json" }));
      } catch (e) { /* nem baj */ }
    } else if (document.visibilityState === "visible") {
      scheduleSync(200);
    }
  });

  // halk jelzés a tétel oldalán, ha a tétel a mai tervben van
  function planFlag(slug) {
    const p = state.plan, today = todayNo();
    if (!p || p.day !== dayKey(today) || !p.list.some((x) => x.s === slug)) return "";
    return `<span class="plan-flag">${touchedOn(slug, today) ? "✓ kipipálva a mai tervben" : "a mai tervben van"}</span>`;
  }

  // ---------------- tétel panel (állapot gombok + ismétlés) ----------------
  function renderPanels(slug, onChange) {
    const it = item(slug);
    const html =
      Object.entries(STATUS).map(([k, label]) =>
        `<button type="button" class="btn s-${k}" data-status="${k}" aria-pressed="${it.status === k}">${label}</button>`).join("") +
      `<span class="sep"></span>` +
      (reviewedToday(it)
        ? `<button type="button" class="btn" data-review aria-disabled="true">✓ Ma átismételted</button>`
        : `<button type="button" class="btn" data-review>＋ Átismételtem</button>`) +
      `<span class="reviews">${it.reviews ? `${it.reviews}× ismételve, utoljára ${relTime(it.lastReview)}` : "Még nem ismételted"}</span>` +
      planFlag(slug);
    document.querySelectorAll("[data-tetel-panel]").forEach((p) => {
      p.innerHTML = html;
      p.onclick = (ev) => {
        const b = ev.target.closest("button");
        if (!b) return;
        const prev = item(slug);
        const rerender = () => { renderPanels(slug, onChange); onChange && onChange(); };
        if (b.dataset.status) {
          if (b.dataset.status === prev.status) return;
          setProgress(slug, { status: b.dataset.status });
          toast("Állapot: " + STATUS[b.dataset.status], () => restoreItem(slug, prev, rerender));
        } else if ("review" in b.dataset) {
          if (reviewedToday(prev)) { toast("Ma már átismételted, holnaptól számít újra"); return; }
          setProgress(slug, {
            reviews: (prev.reviews || 0) + 1, lastReview: Date.now(),
            status: prev.status === "new" ? "read" : prev.status,
          });
          toast(prev.status === "new" ? "Ismétlés rögzítve, „Olvastam”-ra állítva" : "Ismétlés rögzítve",
            () => restoreItem(slug, prev, rerender));
        }
        rerender();
      };
    });
  }

  // ---------------- nehézség ----------------
  // a becslés a buildből jön (rangsor + sáv), a saját besorolás a state.diff-ben van
  function ownDiff(slug) { const x = (state.diff || {})[slug]; return x && x.v ? x.v : null; }
  function setOwnDiff(slug, v) {
    state.diff = Object.assign({}, state.diff, { [slug]: { v: v || null, at: Date.now() } });
    save();
  }
  function renderDiffLine(slug) {
    const el = document.querySelector("[data-diff-line]");
    if (!el) return;
    const { diffTier: est, diffRank: rank, diffOf: of, ev } = document.body.dataset;
    const own = ownDiff(slug);
    const estTxt = `a ${tol(+of)} ${rank}.`;
    el.innerHTML =
      `<span class="diff-est">Nehézség: <b>${DIFF_LABEL[own || est]}</b> · ` +
      (own ? `saját besorolás (becslés: ${DIFF_LABEL[est]}, ${estTxt})` : `becslés, ${estTxt}`) +
      (ev ? ` · <span title="Az évfolyam tierlistje a lapokról: S a legkönnyebb, F a legnehezebb">évfolyam-tierlist: <b>${ev}</b></span>` : "") + `</span>` +
      `<span class="diff-own" role="group" aria-label="Szerinted milyen nehéz?">Szerinted:` +
      ["easy", "mid", "hard"].map((k) =>
        `<button type="button" class="diff-btn" data-diff-set="${k}" aria-pressed="${own === k}">${DIFF_LABEL[k]}</button>`).join("") +
      (own ? `<button type="button" class="linkbtn" data-diff-set="">vissza a becslésre</button>` : "") +
      `</span>`;
    el.onclick = (ev) => {
      const b = ev.target.closest("[data-diff-set]");
      if (!b) return;
      const prev = (state.diff || {})[slug];
      const v = b.dataset.diffSet || null;
      if (v === own) return;
      setOwnDiff(slug, v);
      renderDiffLine(slug);
      toast(v ? `Saját besorolás: ${DIFF_LABEL[v]}` : "Visszaállítva a becslésre", () => {
        setOwnDiff(slug, prev ? prev.v : null);
        renderDiffLine(slug);
      });
    };
  }

  // -ból/-ből a szám kiejtése szerint (23-ból, 24-ből)
  const tol = (n) => `${n}-${[3, 6, 8].includes(n % 10) || [20, 30, 60, 80].includes(n % 100) ? "ból" : "ből"}`;

  // ---------------- tétel oldal ----------------
  function initTetel() {
    const slug = document.body.dataset.slug;
    const content = document.getElementById("content");
    // a keretezett tételpontok blokkjai külön számítanak, így a mentett pozíciók nem csúsznak el
    const blocks = () => content.querySelectorAll(":scope > :not(.pontok), :scope > .pontok > *");
    renderPanels(slug);
    renderDiffLine(slug);
    syncListeners.push(() => { renderPanels(slug); renderDiffLine(slug); });

    state.last = { slug, at: Date.now() };
    save({ sync: false });
    const dleft = daysToExam();
    if (dleft > 0) document.getElementById("cd-mini").textContent = ` · ${dleft} nap a ZV-ig`;

    // tartalomjegyzék mobilon
    const toc = document.getElementById("toc");
    const tocBtn = document.querySelector(".toc-toggle");
    const topbar = document.querySelector(".topbar");
    const tabs = document.querySelector(".view-tabs");
    let TOP = 60; // az olvasási vonal: a felső sáv és az alatta megtapadó fülek alja
    const setTopbarH = () => {
      const root = document.documentElement.style;
      TOP = topbar.offsetHeight + (tabs ? tabs.offsetHeight : 0) + 15;
      root.setProperty("--topbar-h", topbar.offsetHeight + "px");
      root.setProperty("--read-top", TOP + 4 + "px");
    };
    setTopbarH();
    addEventListener("resize", setTopbarH);
    function setToc(open) {
      toc.classList.toggle("open", open);
      document.documentElement.classList.toggle("toc-open", open);
      tocBtn.setAttribute("aria-expanded", String(open));
      tocBtn.textContent = open ? "Bezár" : "Tartalom";
      if (open) {
        const cur = toc.querySelector("a.current");
        if (cur) cur.scrollIntoView({ block: "center" });
      }
    }
    tocBtn.addEventListener("click", () => setToc(!toc.classList.contains("open")));
    toc.addEventListener("click", (e) => { if (e.target.closest("a")) setToc(false); });
    addEventListener("keydown", (e) => {
      if (e.key === "Escape" && toc.classList.contains("open")) { setToc(false); tocBtn.focus(); }
    });

    // olvasási pozíció: az első látható blokk indexe + eltolás
    // széles képernyőn a tételpontok doboza a margón a képernyővel együtt mozog, ezért nem jelöl olvasási helyet
    const inSideBox = (b) => {
      const box = b.closest(".pontok");
      return !!box && getComputedStyle(box).position === "sticky";
    };
    function currentPos(bs = blocks()) {
      let i = 0;
      for (; i < bs.length; i++) {
        if (inSideBox(bs[i])) continue;
        const r = bs[i].getBoundingClientRect();
        if (r.bottom > TOP) break;
      }
      if (i >= bs.length) i = bs.length - 1;
      const r = bs[i] ? bs[i].getBoundingClientRect() : { top: 0 };
      const max = document.documentElement.scrollHeight - innerHeight;
      const pct = max > 0 ? Math.min(100, Math.round((scrollY / max) * 100)) : 100;
      return { i, o: Math.round(TOP - r.top), pct };
    }
    function restore(pos, bs = blocks()) {
      let b = bs[pos.i], o = pos.o || 0;
      if (!b) return;
      if (inSideBox(b)) { b = [...bs].find((x) => !inSideBox(x)); o = 0; }
      const y = b.getBoundingClientRect().top + scrollY - TOP + o;
      scrollTo({ top: Math.max(0, y), behavior: "instant" });
    }

    const bar = document.getElementById("readbar");
    const secEl = document.getElementById("topbar-sec");
    let tocLinks = [], heads = [];
    const collectToc = () => {
      tocLinks = [...toc.querySelectorAll("ul:not([hidden]) a")];
      heads = tocLinks.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean);
    };
    collectToc();

    // Jegyzet | Összegzés fülek (ha van összegzés). A választás ezen az eszközön megmarad;
    // a ?nezet=osszegzes (napi terv utolsó napjai, húzás utáni összevetés) csak erre a megnyitásra szól.
    const summary = document.getElementById("summary");
    let view = "jegyzet";
    // melyik fülön hol jártál: visszaváltáskor ugyanott folytatod. Blokkhoz kötve, mert a később betöltődő képek eltolják a lapot
    const places = {};
    const viewBlocks = () => (view === "osszegzes" ? summary.querySelectorAll(":scope > :not(.pontok)") : blocks());
    // eddig görgetve tapadnak meg a fülek
    const tabsStick = () => Math.ceil(document.querySelector(".tetel-head").getBoundingClientRect().bottom + scrollY - topbar.offsetHeight);
    function setView(v, { remember = false, scroll = true } = {}) {
      if (!summary) return;
      clearTimeout(posTimer); // a jegyzet helyét elrejtve már nem lehet kimérni
      places[view] = scrollY > tabsStick() + 1 ? currentPos(viewBlocks()) : null;
      view = v;
      const sum = v === "osszegzes";
      content.hidden = sum;
      summary.hidden = !sum;
      document.querySelector(".tetel-end").hidden = sum;
      document.querySelectorAll(".view-tabs [data-view]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.view === v)));
      toc.querySelectorAll("ul[data-toc]").forEach((u) => { u.hidden = u.dataset.toc !== v; });
      if (sum) document.getElementById("resume").hidden = true;
      collectToc();
      if (remember) try { localStorage.setItem("zv.nezet", v); } catch (e) { /* nem baj */ }
      if (scroll) {
        const top = tabsStick();
        if (places[v]) restore(places[v], viewBlocks());
        else if (scrollY > top) scrollTo({ top, behavior: "instant" });
      }
      onScroll();
    }
    if (summary) {
      tabs.addEventListener("click", (e) => {
        const b = e.target.closest("[data-view]");
        if (b && b.dataset.view !== view) setView(b.dataset.view, { remember: true });
      });
      // „jegyzet →”: átvált a jegyzetre, és a megfelelő részhez ugrik
      summary.addEventListener("click", (e) => {
        const a = e.target.closest("[data-to-jegyzet]");
        if (!a) return;
        e.preventDefault();
        setView("jegyzet", { remember: true, scroll: false });
        const id = decodeURIComponent(a.hash.slice(1));
        const el = id && document.getElementById(id);
        if (el) { history.replaceState(null, "", "#" + encodeURIComponent(id)); el.scrollIntoView(); }
        else content.scrollIntoView();
      });
      const q = new URLSearchParams(location.search).get("nezet");
      let saved = "jegyzet";
      try { saved = localStorage.getItem("zv.nezet") || "jegyzet"; } catch (e) { /* nem baj */ }
      const want = location.hash.startsWith("#o-") ? "osszegzes" : q === "osszegzes" || q === "jegyzet" ? q : saved;
      if (want === "osszegzes") queueMicrotask(() => setView("osszegzes", { scroll: false })); // a görgetéskezelő változói után
    }
    let posTimer, ready = false, autoMarked = false;
    const openedAt = Date.now();
    const MIN_READ_MS = 60000; // az aljára ugrás magában még nem olvasás
    const MIN_POS_MS = 20000; // az első 20 mp-ben (belepillantás, lapozgatás) még nem mentünk új olvasási helyet

    // kattintás után a választott rész marad kiemelve, amíg a felhasználó maga nem görget tovább
    let jump = null;
    [toc, summary].forEach((box) => box && box.addEventListener("click", (e) => {
      const a = e.target.closest(".toc a, .pontok a");
      if (!a) return;
      jump = document.getElementById(decodeURIComponent(a.hash.slice(1)));
      requestAnimationFrame(onScroll);
    }));
    ["wheel", "touchmove", "keydown", "pointerdown"].forEach((ev) => addEventListener(ev, () => { jump = null; }, { passive: true }));

    function onScroll() {
      const max = document.documentElement.scrollHeight - innerHeight;
      const pct = max > 0 ? Math.min(100, (scrollY / max) * 100) : 100;
      bar.style.width = pct + "%";
      // aktuális fejezet kiemelése
      let cur = null;
      // az összegzés utolsó, rövid részei nem érnek fel a lap tetejéig: az alja felé a figyelt vonal lejjebb csúszik
      const span = Math.min(max, innerHeight / 2);
      const near = view === "osszegzes" && span > 0 ? Math.max(0, 1 - (max - scrollY) / span) : 0;
      const line = TOP + 10 + near * (innerHeight - TOP - 10);
      for (const h of heads) { if (h.getBoundingClientRect().top <= line) cur = h; else break; }
      if (jump && heads.includes(jump)) cur = jump;
      tocLinks.forEach((a) => a.classList.toggle("current", cur && a.hash === "#" + encodeURIComponent(cur.id) || cur && a.hash === "#" + cur.id));
      // keskeny képernyőn a fejlécben látszik, melyik fejezetben jársz
      let sec = cur;
      while (sec && sec.tagName !== "H2") sec = heads[heads.indexOf(sec) - 1];
      const secText = sec ? sec.textContent.replace(/\s*jegyzet →\s*$/, "").trim() : "";
      if (secEl.textContent !== secText) secEl.textContent = secText;
      if (!ready || view !== "jegyzet") return; // olvasási hely és „Olvastam” csak a jegyzet nézetben
      clearTimeout(posTimer);
      posTimer = setTimeout(() => {
        const p = currentPos();
        if (item(slug).pos || Date.now() - openedAt >= MIN_POS_MS) setItem(slug, { pos: p, posAt: Date.now() });
        state.last = { slug, at: Date.now() };
        const atBottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
        if (atBottom && item(slug).status === "new" && !autoMarked && Date.now() - openedAt > MIN_READ_MS) {
          autoMarked = true;
          const prev = item(slug);
          setItem(slug, { status: "read", t: Date.now() });
          renderPanels(slug);
          toast("A végére értél, „Olvastam”-ra állítva", () => restoreItem(slug, prev, () => renderPanels(slug)));
        }
        save();
      }, 400);
    }
    addEventListener("scroll", onScroll, { passive: true });

    let saved = item(slug).pos;
    const wantsResume = new URLSearchParams(location.search).has("folytat");
    // Új eszközön a pozíció csak az első szinkron után érkezik meg: akkor állítjuk vissza.
    if (wantsResume && !saved && syncCode()) {
      const onFirstSync = (err) => {
        syncListeners.splice(syncListeners.indexOf(onFirstSync), 1);
        const p = item(slug).pos;
        if (!err && p && p.pct > 2 && scrollY < 50) { saved = p; restore(p); }
      };
      syncListeners.push(onFirstSync);
    }
    const start = () => {
      if (saved && saved.pct > 2 && !location.hash && view === "jegyzet") {
        if (wantsResume) {
          restore(saved);
        } else {
          const box = document.getElementById("resume");
          box.hidden = false;
          box.querySelector("span").textContent = `Legutóbb itt tartottál (${saved.pct}%).`;
          document.getElementById("resume-btn").onclick = () => { box.hidden = true; restore(saved); };
          document.getElementById("resume-x").onclick = () => { box.hidden = true; };
        }
      }
      if (wantsResume) history.replaceState(null, "", location.pathname + location.hash);
      setTimeout(() => { ready = true; onScroll(); }, 300);
    };
    if (document.readyState === "complete") start(); else addEventListener("load", start);
  }

  // ---------------- napi terv ----------------
  // Az esedékességet nem tároljuk: mindig az előzményekből (állapot, ismétlések, húzások) számoljuk.
  // A mai lista a nap elején rögzül (state.plan), napközben csak pipálódik.
  const LADDER = [1, 3, 6, 10]; // ismétlési időközök napban; a nehéz tétel egy lépéssel lassabban halad
  const DEFAULT_CAP = 4;
  const dayNo = (y, m, d) => Math.round(Date.UTC(y, m, d) / 86400000);
  const dayOf = (ts) => { const x = new Date(ts); return dayNo(x.getFullYear(), x.getMonth(), x.getDate()); };
  const todayNo = () => dayOf(Date.now());
  const dayKey = (n) => new Date(n * 86400000).toISOString().slice(0, 10);
  const dayDate = (n) => new Date(n * 86400000); // UTC éjfél: formázáskor timeZone: "UTC"
  const EXAM_DAY = dayNo(EXAM.y, EXAM.m, EXAM.d);
  const NEW_BY = EXAM_DAY - 6;      // dec. 30.: addig minden tételt elolvasol
  const DRILL_DAILY = EXAM_DAY - 5; // dec. 31-től naponta húzás
  const FINAL = EXAM_DAY - 2;       // jan. 3–4.: csak átfutás
  const WEEKDAY_ON = ["vasárnap", "hétfőn", "kedden", "szerdán", "csütörtökön", "pénteken", "szombaton"];
  const planCap = () => (state.plan && state.plan.cap) || DEFAULT_CAP;
  const daysAgo = (n) => (n <= 0 ? "ma" : n === 1 ? "tegnap" : n + " napja");

  function drewOn(slug, day) {
    return (state.draws || []).some((d) => dayOf(d.at) === day && d.r.some((r) => r.s === slug));
  }
  // „érintés”: olvasottra/tudomra állítás, ismétlés vagy húzás az adott napon
  function touchedOn(slug, day) {
    const it = item(slug);
    return (it.lastReview && dayOf(it.lastReview) === day) || (it.status !== "new" && it.t && dayOf(it.t) === day) || drewOn(slug, day);
  }
  function lastDrawDay(before) {
    let x = null;
    for (const d of state.draws || []) { const n = dayOf(d.at); if (n < before && (x === null || n > x)) x = n; }
    return x;
  }
  // nehéz: a saját besorolás dönt; ha nincs, a becslés „nehéz”, vagy az évfolyam-tierlistben E/F
  const EV_HARD = new Set(["E", "F"]);
  const effHard = (t) => { const own = ownDiff(t.slug); return own ? own === "hard" : t.diff.tier === "hard" || EV_HARD.has(t.ev); };

  // tételenkénti modell a mostani állapotból
  function buildModel(list) {
    const today = todayNo();
    return list.map((t, i) => {
      const it = item(t.slug);
      let last = null;
      const bump = (n) => { if (n !== null && (last === null || n > last)) last = n; };
      if (it.lastReview) bump(dayOf(it.lastReview));
      if (it.status !== "new" && it.t) bump(dayOf(it.t));
      for (const d of state.draws || []) if (d.r.some((r) => r.s === t.slug)) bump(dayOf(d.at));
      if (it.status !== "new" && last === null) last = today - 1;
      const miss = drillMiss(t.slug);
      return {
        slug: t.slug, i, st: it.status, k: it.reviews || 0, last, hard: effHard(t),
        miss: miss ? { day: dayOf(miss.at), v: miss.v } : null,
        started: started(it), posAt: it.posAt || 0,
      };
    });
  }
  function dueDay(m) {
    if (m.st === "new") return Infinity;
    if (m.miss) return m.miss.day + (m.miss.v === "no" ? 1 : 2);
    const step = m.hard ? Math.max(0, m.k - 1) : m.k;
    const iv = Math.min(LADDER[Math.min(step, LADDER.length - 1)], Math.max(1, Math.floor((EXAM_DAY - m.last) / 2)));
    return m.last + iv;
  }
  function touchModel(m, day) {
    if (m.st === "new") { m.st = "read"; m.started = false; } else m.k++;
    m.miss = null;
    m.last = day;
  }
  // húzásnap: az első átolvasás alatt minden 3. nap (a legutóbbi húzástól), dec. 31-től naponta, jan. 3–4-én nincs
  function isDrillDay(day, lastDraw) {
    if (day >= FINAL) return false;
    if (day >= DRILL_DAILY) return true;
    return lastDraw === null ? (EXAM_DAY - day) % 3 === 0 : day >= lastDraw + 3;
  }

  // egy nap listája: félbehagyott → húzáson rosszul ment → lejárt ismétlés (a napi adagig) → új tételek kvótája
  function buildDay(ms, day, cap) {
    const out = [];
    if (day >= EXAM_DAY) return { list: out, slipped: 0 };
    if (day >= FINAL) {
      const weak = ms.filter((m) => m.st !== "new" && (m.miss || m.st !== "known"))
        .sort((a, b) => (!!b.miss - !!a.miss) || (a.miss && b.miss ? a.miss.day - b.miss.day : 0) || a.last - b.last || a.i - b.i);
      for (const m of weak.slice(0, cap)) out.push(Object.assign({ s: m.slug, k: "weak" }, m.miss ? { v: m.miss.v } : {}));
      return { list: out, slipped: Math.max(0, weak.length - cap) };
    }
    const res = ms.filter((m) => m.started && m.st === "new").sort((a, b) => b.posAt - a.posAt)[0];
    const misses = ms.filter((m) => m.miss && m.st !== "new" && dueDay(m) <= day).sort((a, b) => a.miss.day - b.miss.day || a.i - b.i);
    const revs = ms.filter((m) => !m.miss && m.st !== "new" && dueDay(m) <= day).sort((a, b) => dueDay(a) - dueDay(b) || a.i - b.i);
    const prio = [
      ...(res ? [{ s: res.slug, k: "resume" }] : []),
      ...misses.map((m) => ({ s: m.slug, k: "miss", n: day - m.miss.day, v: m.miss.v })),
      ...revs.map((m) => Object.assign({ s: m.slug, k: "rev", n: day - m.last }, m.k ? { x: 1 } : {})),
    ];
    out.push(...prio.slice(0, cap));
    const fresh = ms.filter((m) => m.st === "new" && m !== res).sort((a, b) => a.i - b.i);
    const left = fresh.length + (res ? 1 : 0);
    const daysLeft = day <= NEW_BY ? NEW_BY - day + 1 : FINAL - day;
    const quota = Math.max(0, Math.ceil(left / daysLeft) - (res ? 1 : 0));
    let j = 0;
    const addNew = () => { const m = fresh[j++]; out.push(Object.assign({ s: m.slug, k: "new" }, m.hard ? { h: 1 } : {})); };
    while (j < fresh.length && j < quota) addNew();
    while (j < fresh.length && out.length < cap) addNew(); // szabad helyre is jöhet új: előre dolgozol
    return { list: out, slipped: prio.length - Math.min(prio.length, cap) };
  }

  // a mai terv: ha még nincs (vagy tegnapi), most rögzítjük. hold: első szinkron előtt még nem mentjük
  function ensurePlan(list, hold) {
    const today = todayNo();
    const key = dayKey(today);
    if (today >= EXAM_DAY) return null;
    if (state.plan && state.plan.day === key) return state.plan;
    const cap = planCap();
    const r = buildDay(buildModel(list), today, cap);
    const plan = {
      cap, capAt: (state.plan && state.plan.capAt) || 0, day: key, madeAt: Date.now(),
      dr: isDrillDay(today, lastDrawDay(today)), list: r.list,
    };
    if (hold) return plan;
    state.plan = plan;
    save();
    return plan;
  }

  // előrevetítés a vizsgáig: ha a terv szerint haladsz, melyik nap hány tétel és van-e húzás
  function projectPlan(list, plan) {
    const today = todayNo();
    const ms = buildModel(list);
    const by = Object.fromEntries(ms.map((m) => [m.slug, m]));
    for (const x of plan.list) if (by[x.s] && !touchedOn(x.s, today)) touchModel(by[x.s], today);
    const drewToday = (state.draws || []).some((d) => dayOf(d.at) === today);
    let lastDraw = plan.dr || drewToday ? today : lastDrawDay(today);
    const days = [{ day: today, n: plan.list.length, drill: plan.dr || drewToday }];
    for (let d = today + 1; d < EXAM_DAY; d++) {
      const r = buildDay(ms, d, plan.cap);
      const drill = isDrillDay(d, lastDraw);
      if (drill) lastDraw = d;
      days.push({ day: d, n: r.list.length, drill, list: r.list });
      for (const x of r.list) touchModel(by[x.s], d);
    }
    return days;
  }

  function planWhy(x) {
    const it = item(x.s);
    switch (x.k) {
      case "resume": return it.pos ? `félbehagytad, ${it.pos.pct}%-nál tartasz` : "félbehagytad";
      case "miss": return `${daysAgo(x.n || 0)} húztad, és ${x.v === "no" ? "nem ment" : "csak részben ment"}`;
      case "rev": return `ismétlés · ${daysAgo(x.n || 0)} ${x.x ? "ismételted" : "olvastad"}`;
      case "new": return "új" + (x.h ? " · nehéz tétel" : "");
      case "weak": return x.v ? `átfutás · húzáson ${x.v === "no" ? "nem ment" : "csak részben ment"}` : "átfutás · még nem „Tudom”";
    }
    return "";
  }

  // ---------------- főoldal ----------------
  // a legutóbbi húzáson nem ment jól, és azóta (egy későbbi ismétléssel vagy „Tudom”-mal) nem foglalkoztál vele
  function drillMiss(slug) {
    const ds = state.draws || [];
    for (let i = ds.length - 1; i >= 0; i--) {
      const r = ds[i].r.find((x) => x.s === slug);
      if (!r) continue;
      const it = item(slug);
      if (r.v === "ok" || it.status === "known" || (it.lastReview || 0) > ds[i].at + 1000) return null;
      return { at: ds[i].at, v: r.v };
    }
    return null;
  }
  async function initHome() {
    const list = await tetelek();
    const bySlug = Object.fromEntries(list.map((t) => [t.slug, t]));
    let filter = "all";
    const LS_SORT = "zv.sort";
    let sort = localStorage.getItem(LS_SORT) === "diff" ? "diff" : "code";
    document.querySelectorAll(".list > .item").forEach((li, i) => { li.dataset.idx = i; });
    const effDiff = (li) => ownDiff(li.dataset.slug) || li.dataset.tier;
    // sorrend: tételszám szerint, vagy részenként (I./II.) a nehezebbtől a könnyebbig; a saját besorolás számít
    function applySort() {
      document.querySelectorAll(".list").forEach((ul) => {
        const lis = [...ul.children];
        const key = (li) => sort === "diff" && li.dataset.slug
          ? [DIFF_ORDER[effDiff(li)], +li.dataset.rank]
          : [sort === "diff" ? 9 : 0, +li.dataset.idx];
        lis.sort((x, y) => { const a = key(x), b = key(y); return a[0] - b[0] || a[1] - b[1]; });
        lis.forEach((li) => ul.appendChild(li));
      });
      document.querySelectorAll(".sort-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.sort === sort)));
    }

    function renderCountdown() {
      const box = document.getElementById("countdown");
      const days = daysToExam();
      const exam = new Date(EXAM.y, EXAM.m, EXAM.d);
      const dayName = exam.toLocaleDateString("hu-HU", { weekday: "long" });
      box.hidden = false;
      const big = document.getElementById("cd-days"), label = document.getElementById("cd-label"), detail = document.getElementById("cd-detail");
      if (days > 1) {
        big.textContent = days;
        label.textContent = "nap a ZV-ig";
        const w = Math.floor(days / 7), r = days % 7;
        detail.textContent = (w ? `${w} hét${r ? " " + r + " nap" : ""} · ` : "") + `január 5., ${dayName}`;
      } else if (days === 1) {
        big.textContent = "Holnap";
        label.textContent = "van a ZV";
        detail.textContent = "Pihend ki magad!";
      } else if (days === 0) {
        big.textContent = "Ma";
        label.textContent = "van a ZV";
        detail.textContent = "Sok sikert!";
      } else box.hidden = true;
    }

    // ---------- napi terv ----------
    // szinkronnal: az első szinkron előtt a tervet még nem rögzítjük, hogy minden eszközön ugyanaz legyen
    let planHold = !!syncCode();
    if (planHold) {
      const release = () => { if (!planHold) return; planHold = false; render(); };
      syncListeners.push(release);
      setTimeout(release, 5000);
    }
    const $ = (id) => document.getElementById(id);
    const fmtDay = (n, o) => dayDate(n).toLocaleDateString("hu-HU", Object.assign({ timeZone: "UTC" }, o));
    function whenText(n, today) {
      const d = n - today;
      if (d === 1) return "holnap";
      if (d === 2) return "holnapután";
      return WEEKDAY_ON[dayDate(n).getUTCDay()]; // a húzások között legfeljebb 3 nap van
    }
    function renderPlan() {
      const box = $("plan");
      const today = todayNo();
      const plan = ensurePlan(list, planHold);
      if (!plan) { box.hidden = true; return; }
      box.hidden = false;
      const rows = plan.list.filter((x) => bySlug[x.s]).map((x) => ({ x, t: bySlug[x.s], done: !!touchedOn(x.s, today) }));
      const drewToday = (state.draws || []).some((d) => dayOf(d.at) === today);
      const drillRow = plan.dr || drewToday;
      const drillRun = loadDrill();
      const cur = rows.findIndex((r) => !r.done);
      const curIsDrill = cur < 0 && drillRow && !drewToday;
      const nDone = rows.filter((r) => r.done).length;
      $("plan-meta").innerHTML = esc(fmtDay(today, { month: "long", day: "numeric", weekday: "long" })) +
        (rows.length ? ` · <b>${nDone}/${rows.length} kész</b>` : "");

      const rowHTML = (r, i) => {
        const isCur = i === cur;
        const resume = started(item(r.x.s));
        // jan. 3–4.: átfutás → az összegzéssel nyílik (ha van)
        const href = `t/${r.t.slug}/${r.x.k === "weak" && r.t.summary ? "?nezet=osszegzes" : resume ? "?folytat" : ""}`;
        return `<li class="plan-row${r.done ? " done" : ""}${isCur ? " current" : ""}">` +
          `<span class="plan-ring" aria-hidden="true"></span>` +
          `<div class="plan-body"><a class="plan-link" href="${href}"><span class="code">${esc(r.t.code)}</span> ${esc(r.t.name)}</a>` +
          `<p class="plan-why">${r.done ? '<span class="sr-only">Kész. </span>' : ""}${esc(planWhy(r.x))}</p></div>` +
          (isCur ? `<a class="btn primary plan-go" href="${href}">${resume ? "Folytatás" : "Megnyitás"}</a>` : "") +
          `</li>`;
      };
      let html = rows.map(rowHTML).join("");
      if (drillRow) {
        const why = drewToday ? "ma már húztál" : drillRun ? "folyamatban van, ott folytathatod, ahol abbahagytad"
          : "két lap, egy óra, ahogy a vizsgán · nem számít bele a napi adagba";
        html += `<li class="plan-row drill${drewToday ? " done" : ""}${curIsDrill ? " current" : ""}">` +
          `<span class="plan-ring" aria-hidden="true"></span>` +
          `<div class="plan-body"><a class="plan-link" href="huzas/">Tételhúzás</a><p class="plan-why">${drewToday ? '<span class="sr-only">Kész. </span>' : ""}${why}</p></div>` +
          (curIsDrill ? `<a class="btn primary plan-go" href="huzas/">${drillRun ? "Folytatás" : "Tételhúzás"}</a>` : "") + `</li>`;
      }
      $("plan-list").innerHTML = html;
      $("plan-list").hidden = !html;

      const days = projectPlan(list, plan);
      // figyelmeztetés: lemaradás, utolsó napok
      const warn = $("plan-warn");
      const over = rows.length - plan.cap;
      const revs = rows.filter((r) => !r.done && (r.x.k === "rev" || r.x.k === "miss")).length;
      let w = "";
      if (today === EXAM_DAY - 1) w = "Holnap vizsga, ma csak a tételpontokat fusd át.";
      else if (today >= FINAL) w = "Már nincs új tétel: ma és holnap csak a leggyengébbeket fusd át.";
      else if (over > 0 && cur >= 0) w = revs
        ? `Ma ${rows.length} tétel jön ki, mert lemaradtál; emeld az adagot, vagy holnapra csúszik ${Math.min(over, revs)} ismétlés.`
        : `Ma ${rows.length} tétel jön ki, mert lemaradtál az új tételekkel; ha belefér, emeld az adagot.`;
      warn.textContent = w;
      warn.hidden = !w;
      // kész / nincs mára semmi
      const doneEl = $("plan-done");
      if (cur < 0 && !curIsDrill) {
        const tm = days[1];
        let t = rows.length ? "Mára kész." : "Mára nincs esedékes tétel.";
        t += tm ? ` Holnap ${tm.n ? tm.n + " tétel jön" : "nincs esedékes tétel"}${tm.drill ? ", és tételhúzás" : ""}.` : " Holnap vizsga. Sok sikert!";
        const extra = tm && tm.list.map((x) => bySlug[x.s]).find((t2) => t2 && !touchedOn(t2.slug, today));
        doneEl.innerHTML = esc(t) + (extra
          ? `<span class="plan-more">Ha van még kedved: <a href="t/${extra.slug}/"><span class="code">${esc(extra.code)}</span> ${esc(extra.name)}</a></span>` : "");
        doneEl.hidden = false;
      } else doneEl.hidden = true;
      // húzás: ha ma nincs, mikor lesz
      const nd = days.find((d) => d.day > today && d.drill);
      $("plan-drill").textContent = drillRow ? "" : nd ? `Ma nincs tételhúzás, a következő ${whenText(nd.day, today)}.` : "A vizsgáig már nincs több tételhúzás.";
      $("plan-drill").hidden = drillRow;

      // a vizsgáig: napi oszlopok (magasság = aznapi tételek), pont = húzásnap, a végén a ZV
      const max = Math.max(1, ...days.map((d) => d.n));
      const nCols = days.length + 1;
      const colHTML = days.map((d, i) => {
        const label = `${fmtDay(d.day, { month: "long", day: "numeric" })}: ${d.n} tétel${d.drill ? " + tételhúzás" : ""}`;
        return `<div class="pc-col${i === 0 ? " today" : ""}" title="${esc(label)}"><i class="pc-dot${d.drill ? "" : " off"}"></i>` +
          `<span class="pc-track"><span class="pc-bar" style="height:${d.n ? Math.max(12, Math.round((d.n / max) * 100)) : 0}%"></span></span><small>${dayDate(d.day).getUTCDate()}</small></div>`;
      }).join("") + `<div class="pc-col zv"><i class="pc-dot off"></i><span class="pc-track"><span class="pc-zv">ZV</span></span><small>${dayDate(EXAM_DAY).getUTCDate()}</small></div>`;
      const a = days.filter((d) => d.day <= NEW_BY).length;
      const phases = (a ? `<span style="grid-column:span ${a}">${a >= 5 ? "új tételek + ismétlés · dec. 30-ig mindet elolvasod" : "új + ismétlés"}</span>` : "") +
        `<span style="grid-column:span ${nCols - a}">csak ismétlés, húzás</span>`;
      const nDrill = days.filter((d) => d.drill).length;
      $("plan-chart").innerHTML =
        `<p class="pc-head"><b>A vizsgáig</b> · oszlop = aznapi tételek, pont = tételhúzás</p>` +
        `<div class="pc-cols" style="grid-template-columns:repeat(${nCols},1fr)" role="img" aria-label="A vizsgáig ${days.length} tanulónap, ebből ${nDrill} húzásnap; ma ${days[0].n} tétel.">${colHTML}</div>` +
        `<div class="pc-phases" style="grid-template-columns:repeat(${nCols},1fr)" aria-hidden="true">${phases}</div>`;

      // napi adag
      $("plan-cap-sum").textContent = `Napi adag: ${plan.cap} tétel`;
      const unread = list.filter((t) => item(t.slug).status === "new").length;
      const easier = " Ha kevesebb időd van, vedd lejjebb, ha lemaradtál, feljebb.";
      $("plan-cap-note").textContent = !unread ? "Minden tételt elolvastál, a napi adag most az ismétlésé." + easier
        : today <= NEW_BY ? `A még nem olvasott ${unread} tételhez napi ${Math.ceil(unread / (NEW_BY - today + 1))} új kell, hogy december 30-ig mindegyiket elolvasd; a többi hely az ismétlésé.` + easier
        : `Még ${unread} tételt nem olvastál, ezek most előre kerülnek; a többi hely az ismétlésé.` + easier;
      document.querySelectorAll("[data-cap]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.cap === plan.cap)));
    }
    // napi adag állítása: a mai lista is igazodik (a kész sorok maradnak)
    $("plan-cap-btns").addEventListener("click", (e) => {
      const b = e.target.closest("[data-cap]");
      if (!b) return;
      const cap = +b.dataset.cap;
      const today = todayNo();
      const key = dayKey(today);
      const p = Object.assign(sanitizePlan({}), state.plan, { cap, capAt: Date.now() });
      if (p.day === key) {
        const lst = p.list.slice();
        if (lst.length < cap) {
          const have = new Set(lst.map((x) => x.s));
          for (const x of buildDay(buildModel(list), today, cap).list) {
            if (lst.length >= cap) break;
            if (!have.has(x.s) && !touchedOn(x.s, today)) lst.push(x);
          }
        } else {
          for (let i = lst.length - 1; i >= 0 && lst.length > cap; i--) if (!touchedOn(lst[i].s, today)) lst.splice(i, 1);
        }
        p.list = lst;
      }
      state.plan = p;
      save();
      render();
    });
    // másik lapon (pl. a tételnél) történt változás
    addEventListener("storage", (e) => { if (e.key === LS_STATE) { state = load(); render(); } });

    function render() {
      const counts = { new: 0, read: 0, known: 0 };
      let totalReviews = 0;
      document.querySelectorAll(".item[data-slug]").forEach((li) => {
        const it = item(li.dataset.slug);
        counts[it.status]++;
        totalReviews += it.reviews || 0;
        li.dataset.status = it.status;
        li.dataset.level = STATUS_LEVEL[it.status];
        li.classList.toggle("hidden", filter !== "all" && it.status !== filter);
        pill(li.querySelector("[data-pill]"), it.status);
        const parts = [];
        if (it.reviews) parts.push(`${it.reviews}× ismételve · utoljára ${relTime(it.lastReview)}`);
        else if (it.status !== "new") parts.push("Még nem ismételted");
        if (started(it)) parts.push(`${it.pos.pct}%-nál tartasz`);
        li.querySelector("[data-meta]").textContent = parts.join(" · ");
        const own = ownDiff(li.dataset.slug);
        li.querySelector("[data-diff]").textContent = DIFF_LABEL[effDiff(li)] + (own ? " (saját)" : "") + (li.dataset.ev ? ` · évf. ${li.dataset.ev}` : "");
        // a vékony csík csak a félbehagyott, még nem olvasott tételeknél látszik: mennyit olvastál belőle
        const isStarted = started(it);
        li.classList.toggle("started", isStarted);
        li.querySelector("[data-prog]").style.width = (isStarted ? it.pos.pct : 0) + "%";
      });
      document.querySelectorAll(".item.missing").forEach((li) => li.classList.toggle("hidden", filter !== "all" || sort === "diff"));
      applySort();
      // szűréskor ne maradjon üres részcím
      document.querySelectorAll(".part-sec").forEach((sec) => { sec.hidden = !sec.querySelector(".item:not(.hidden)"); });
      document.getElementById("filter-empty").hidden = !!document.querySelector(".part-sec:not([hidden])");
      const n = list.length;
      const known = counts.known;
      document.getElementById("ring").dataset.level = known ? STATUS_LEVEL.known : 0;
      document.getElementById("ring-val").textContent = `${known}/${n}`;
      // összesítő csík: ugyanaz a három állapot, ugyanazokkal a színekkel, mint a szűrők és a gombok
      document.getElementById("levelbar").innerHTML = ["known", "read", "new"]
        .map((k) => (counts[k] ? `<i data-level="${STATUS_LEVEL[k]}" style="flex:${counts[k]}"></i>` : "")).join("");
      document.querySelectorAll(".chip[data-filter]").forEach((c) => {
        const k = c.dataset.filter;
        c.querySelector("b").textContent = k === "all" ? n : counts[k];
      });
      const left = n - known, days = daysToExam();
      let note = totalReviews ? `Eddig ${totalReviews} ismétlés.` : "Még nem ismételtél.";
      if (days > 0 && left > 0) {
        note += left >= days
          ? ` A hátralévő ${left} tételhez naponta kb. ${fmt1(left / days)} tételt kell megtanulnod.`
          : ` A hátralévő ${left} tételhez hetente kb. ${fmt1((left / days) * 7)} tételt kell megtanulnod.`;
      } else if (left === 0) note += " Mindet tudod, már csak ismételni kell.";
      document.getElementById("dash-note").textContent = note;
      renderCountdown();
      renderPlan();
      renderDrillLine();
    }

    document.querySelector(".sorter").addEventListener("click", (e) => {
      const b = e.target.closest(".sort-btn");
      if (!b || b.dataset.sort === sort) return;
      sort = b.dataset.sort;
      localStorage.setItem(LS_SORT, sort);
      render();
    });
    document.querySelector(".filters").addEventListener("click", (e) => {
      const b = e.target.closest(".chip");
      if (!b) return;
      filter = b.dataset.filter;
      document.querySelectorAll(".chip").forEach((c) => {
        c.classList.toggle("active", c === b);
        c.setAttribute("aria-pressed", String(c === b));
      });
      render();
    });


    // szinkron űrlap
    const form = document.getElementById("sync-form");
    const input = document.getElementById("sync-code");
    const status = document.getElementById("sync-status");
    const offBtn = document.getElementById("sync-off");
    const saveBtn = document.getElementById("sync-save");
    function syncUI(err) {
      const code = syncCode();
      input.value = code;
      input.disabled = !!code;
      offBtn.hidden = !code;
      saveBtn.hidden = !!code;
      status.classList.toggle("err", !!err);
      const where = document.getElementById("save-where");
      if (where) where.innerHTML = code
        ? 'A haladásod <a href="#sync">szinkronkóddal</a> több eszközön is megvan.'
        : 'A haladásod ebben a böngészőben mentődik (<a href="#sync">szinkron</a>).';
      if (err) status.textContent = "Szinkron hiba: " + err.message;
      else if (code) {
        const at = +localStorage.getItem("zv.sync.at") || 0;
        status.textContent = at ? `Szinkron bekapcsolva · utoljára ${relTime(at)}` : "Szinkron bekapcsolva";
      } else status.textContent = "";
    }
    syncListeners.push((err) => { syncUI(err); if (!err) render(); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const code = input.value.trim();
      if (code.length < 8) { status.classList.add("err"); status.textContent = "Legalább 8 karakter legyen."; return; }
      localStorage.setItem(LS_SYNC, code);
      status.classList.remove("err");
      status.textContent = "Szinkronizálás…";
      input.disabled = true;
      doSync();
    });
    offBtn.addEventListener("click", () => {
      localStorage.removeItem(LS_SYNC);
      localStorage.removeItem("zv.sync.at");
      syncUI();
      toast("Szinkron kikapcsolva (a haladás itt megmarad)");
    });

    // mentés / visszatöltés / törlés
    document.getElementById("export").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 1)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `zv-haladas-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    });
    document.getElementById("import").addEventListener("change", async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        const s = JSON.parse(await f.text());
        if (!s || s.v !== 1 || !s.items) throw new Error();
        state = merge(state, sanitize(s));
        save();
        render();
        toast("Haladás visszatöltve");
      } catch (err) { toast("Ez a fájl nem ZV haladásmentés, vagy sérült. A mostani haladásod nem változott."); }
      e.target.value = "";
    });
    document.getElementById("reset").addEventListener("click", () => {
      if (!confirm("Biztosan törlöd a haladást ezen az eszközön? (A szerveren tárolt szinkron adat megmarad.)")) return;
      localStorage.removeItem(LS_SYNC);
      localStorage.removeItem("zv.sync.at");
      state = emptyState();
      save({ sync: false });
      syncUI();
      render();
    });

    syncUI();
    render();
    // relatív idők frissítése
    setInterval(render, 60000);
  }

  // ---------------- tételhúzás ----------------
  // A folyamatban lévő húzás csak ezen az eszközön él (zv.huzas.v1); a kész eredmény a haladással együtt szinkronizálódik.
  const LS_DRILL = "zv.huzas.v1";
  const DRILL_MS = 60 * 60000;
  const VERDICT = { ok: "Ment", part: "Részben", no: "Nem ment" };
  const VERDICT_LEVEL = { ok: 4, part: 2, no: 1 };
  function loadDrill() {
    try {
      const d = JSON.parse(localStorage.getItem(LS_DRILL));
      if (d && Array.isArray(d.slugs) && d.slugs.length >= 2 && d.slugs.length <= 3 && d.slugs.every((x) => SLUG_RE.test(x))) {
        d.ratings = d.ratings && typeof d.ratings === "object" ? d.ratings : {};
        return d;
      }
    } catch (e) { /* nincs vagy sérült */ }
    return null;
  }
  const saveDrill = (d) => (d ? localStorage.setItem(LS_DRILL, JSON.stringify(d)) : localStorage.removeItem(LS_DRILL));
  // eltelt idő: a futó szakasz + a szünetek előtti szakaszok
  const elapsed = (d) => (d.acc || 0) + (d.runFrom ? Date.now() - d.runFrom : 0);
  const mmss = (ms) => {
    const s = Math.max(0, Math.round(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };

  function renderDrillLine() {
    const note = document.getElementById("drill-note");
    if (!note) return;
    const d = loadDrill();
    const go = document.getElementById("drill-go");
    const line = document.querySelector(".drill-entry-line");
    if (d) {
      const left = DRILL_MS - elapsed(d);
      line.textContent = "Folyamatban lévő tételhúzás";
      go.textContent = "Folytatás";
      go.classList.add("primary");
      note.textContent = d.phase === "check" ? "A jegyzettel való összevetésnél tartasz."
        : left > 0 ? `${Math.ceil(left / 60000)} perc van hátra${d.runFrom ? " az órából" : ", az óra szünetel"}.` : "Letelt az egy óra.";
    } else {
      line.textContent = "Gyakorold a vizsgát";
      go.textContent = "Tételhúzás";
      go.classList.remove("primary");
      note.textContent = "Egy lap az I. részből (rajta két tétel, pl. I-3.1 és I-3.2), egy tétel a II. részből. Egy órád van papírra leírni őket, aztán összeveted a jegyzettel.";
    }
  }

  async function initHuzas() {
    const list = await tetelek();
    const bySlug = Object.fromEntries(list.map((t) => [t.slug, t]));
    const $ = (id) => document.getElementById(id);
    let d = loadDrill();
    let lastDone = null; // a most mentett húzás eredménye (a „Kész a húzás” nézethez)
    if (d && !d.slugs.every((s) => bySlug[s])) { d = null; saveDrill(null); }
    let tick;

    // Lapok, mint a vizsgán: az I. részben a tétel két fele egy lapon (I-3 → I-3.1 + I-3.2), a II. részben egy tétel egy lap.
    // Ha egy féltétel hiányozna a jegyzetből, azt a cetli jelzi, és csak a meglévő felét értékeled.
    const cardOf = (t) => (t.part === "I" ? t.code.replace(/\.\d+$/, "") : t.code);
    function draw() {
      const rnd = (xs) => xs[Math.floor(Math.random() * xs.length)];
      const card = rnd([...new Set(list.filter((t) => t.part === "I").map(cardOf))]);
      const halves = list.filter((t) => t.part === "I" && cardOf(t) === card).map((t) => t.slug);
      const two = rnd(list.filter((t) => t.part === "II")).slug;
      d = { slugs: [...halves, two], drawnAt: Date.now(), runFrom: Date.now(), acc: 0, phase: "slip", ratings: {} };
      saveDrill(d);
      render();
      scrollTo({ top: 0 });
    }
    // a húzott tételek lapokba rendezve: [{ card, part, ts }]
    function cards() {
      const out = [];
      for (const s of d.slugs) {
        const t = bySlug[s], c = cardOf(t);
        const g = out.find((x) => x.card === c);
        if (g) g.ts.push(t); else out.push({ card: c, part: t.part, ts: [t] });
      }
      return out;
    }

    function partHTML(t) {
      const pts = t.points.map((p) => `<li>${esc(p)}</li>`).join("");
      const it = item(t.slug);
      const check = d.phase === "check";
      const rate = check
        ? `<div class="rate" role="group" aria-label="Hogyan ment: ${esc(t.code)}">` +
          Object.entries(VERDICT).map(([k, label]) =>
            `<button type="button" class="btn v-${k}" data-rate="${k}" data-s="${t.slug}" data-level="${VERDICT_LEVEL[k]}" aria-pressed="${d.ratings[t.slug] === k}">${label}</button>`).join("") +
          `</div>`
        : "";
      return `<section class="slip-part">
        <h2><span class="code">${esc(t.code)}</span> ${esc(t.name)}</h2>
        <ul class="slip-pts">${pts}</ul>
        ${check ? `<div class="slip-check">
          ${t.summary
            ? `<a class="btn" href="../t/${t.slug}/?nezet=osszegzes">Összegzés</a><a class="btn ghost" href="../t/${t.slug}/?nezet=jegyzet">Teljes jegyzet</a>`
            : `<a class="btn" href="../t/${t.slug}/">Jegyzet megnyitása</a>`}
          <span class="slip-state">Most: ${STATUS[it.status]}</span>
          ${rate}
        </div>` : ""}
      </section>`;
    }
    function slipHTML(g) {
      let parts;
      if (g.part === "I") {
        parts = [1, 2].map((n) => {
          const code = `${g.card}.${n}`;
          const t = g.ts.find((x) => x.code === code);
          return t ? partHTML(t)
            : `<section class="slip-part slip-missing"><h2><span class="code">${esc(code)}</span> <span class="slip-none">nincs a jegyzetben</span></h2>` +
              `<p class="slip-note">A vizsgán ez is a lapon lenne, de a jegyzetből hiányzik, ezért most csak a másik felét írod le és értékeled.</p></section>`;
        }).join("");
      } else parts = g.ts.map(partHTML).join("");
      return `<article class="slip"><p class="slip-head">${g.part === "I" ? `I. rész · ${esc(g.card.slice(2))}. lap` : "II. rész"}</p>${parts}</article>`;
    }

    function renderClock() {
      if (!d) return;
      if (d.phase === "check") {
        $("d-time").textContent = mmss(elapsed(d));
        $("d-time-note").textContent = "alatt írtad le. Most vesd össze a jegyzettel, és jelöld meg, hogyan ment.";
        $("d-clock").classList.remove("over", "paused");
        document.title = "Tételhúzás – ZV tanuló";
        return;
      }
      const left = DRILL_MS - elapsed(d);
      const over = left <= 0;
      $("d-time").textContent = over ? mmss(-left) : mmss(left);
      $("d-time-note").textContent = over ? "óta letelt az egy óra" : d.runFrom ? "van hátra" : "van hátra · szünetel";
      $("d-clock").classList.toggle("over", over);
      $("d-clock").classList.toggle("paused", !d.runFrom);
      $("d-pause").textContent = d.runFrom ? "Szünet" : "Folytatás";
      document.title = (d.phase === "slip" ? (over ? "Letelt · " : mmss(left) + " · ") : "") + "Tételhúzás – ZV tanuló";
    }

    function renderHist() {
      const ds = (state.draws || []).slice(-8).reverse();
      $("d-hist").hidden = !ds.length;
      $("d-hist-list").innerHTML = ds.map((x) => {
        const when = new Date(x.at).toLocaleDateString("hu-HU", { month: "long", day: "numeric" });
        const rs = x.r.map((r) => {
          const t = bySlug[r.s];
          return t ? `<span class="hist-r"><a href="../t/${r.s}/">${esc(t.code)}</a> <span class="lvl-pill" data-level="${VERDICT_LEVEL[r.v]}">${VERDICT[r.v]}</span></span>` : "";
        }).join("");
        return `<li><span class="hist-when">${when}</span>${rs}</li>`;
      }).join("");
    }

    function render() {
      clearInterval(tick);
      const phase = d ? d.phase : null;
      $("d-intro").hidden = !!d || !!lastDone;
      $("d-done").hidden = !lastDone || !!d;
      $("d-run").hidden = !d;
      renderHist();
      if (!d) { document.title = "Tételhúzás – ZV tanuló"; return; }
      $("d-slips").innerHTML = cards().map(slipHTML).join("");
      $("d-acts-slip").hidden = phase !== "slip";
      $("d-foot-slip").hidden = phase !== "slip";
      $("d-foot-check").hidden = phase !== "check";
      const all = d.slugs.every((s) => d.ratings[s]);
      $("d-save").setAttribute("aria-disabled", String(!all));
      $("d-save-hint").hidden = all;
      renderClock();
      if (phase === "slip") tick = setInterval(renderClock, 1000);
    }

    // eredmény: Ment -> Tudom, Részben/Nem ment -> Olvastam; ismétlés naponta legfeljebb egy
    function finish() {
      const at = Date.now();
      const prevs = d.slugs.map((s) => [s, item(s)]);
      const r = d.slugs.map((s) => ({ s, v: d.ratings[s] }));
      for (const { s, v } of r) {
        const it = item(s);
        const patch = { status: v === "ok" ? "known" : "read" };
        if (!reviewedToday(it)) Object.assign(patch, { reviews: (it.reviews || 0) + 1, lastReview: at });
        setItem(s, Object.assign(patch, { t: at }));
      }
      state.draws = mergeDraws(state.draws, [{ at, r }]);
      save();
      const done = d;
      lastDone = r;
      d = null;
      saveDrill(null);
      $("d-done-list").innerHTML = r.map(({ s, v }) => {
        const t = bySlug[s];
        return `<li><a href="../t/${s}/"><span class="code">${esc(t.code)}</span> ${esc(t.name)}</a>
          <span class="lvl-pill" data-level="${VERDICT_LEVEL[v]}">${VERDICT[v]}</span>
          <span class="done-to">→ ${STATUS[v === "ok" ? "known" : "read"]}</span></li>`;
      }).join("");
      render();
      scrollTo({ top: 0 });
      toast("Eredmény mentve", () => {
        for (const [s, p] of prevs) setItem(s, { status: p.status, reviews: p.reviews, lastReview: p.lastReview, t: Date.now() });
        state.draws = state.draws.filter((x) => x.at !== at);
        save();
        d = done;
        saveDrill(d);
        lastDone = null;
        render();
        toast("Visszavonva");
      });
    }

    $("d-draw").onclick = draw;
    $("d-again").onclick = () => { lastDone = null; draw(); };
    $("d-pause").onclick = () => {
      if (d.runFrom) { d.acc = elapsed(d); d.runFrom = 0; } else d.runFrom = Date.now();
      saveDrill(d);
      renderClock();
    };
    $("d-reveal").onclick = () => {
      d.acc = elapsed(d); d.runFrom = 0; d.phase = "check";
      saveDrill(d);
      render();
      scrollTo({ top: 0 });
    };
    $("d-cancel").onclick = () => {
      const was = d;
      d = null; saveDrill(null); render();
      toast("Húzás elvetve", () => { d = was; saveDrill(d); render(); });
    };
    $("d-slips").onclick = (e) => {
      const b = e.target.closest("[data-rate]");
      if (!b) return;
      const s = b.dataset.s;
      if (!d.slugs.includes(s)) return;
      d.ratings[s] = b.dataset.rate;
      saveDrill(d);
      render();
    };
    $("d-save").onclick = () => {
      if (!d || !d.slugs.every((s) => d.ratings[s])) { toast("Előbb jelöld meg mindegyik tételt"); return; }
      finish();
    };
    syncListeners.push((err) => { if (!err) renderHist(); });
    // másik lapon (pl. a jegyzetnél) történt változás
    addEventListener("storage", (e) => { if (e.key === LS_DRILL) { d = loadDrill(); render(); } });
    render();
  }

  // ---------------- képnagyító ----------------
  // A jegyzet képei és ábrái kattintásra teljes képernyőn nyílnak; ott görgővel, két ujjal,
  // dupla kattintással/koppintással vagy a gombokkal nagyíthatók, és húzással mozgathatók.
  function initZoom() {
    const SEL = ".content img, .content svg.graph";
    const pics = document.querySelectorAll(SEL);
    if (!pics.length || !window.HTMLDialogElement) return;
    const MAX = 8;   // legfeljebb ennyiszerese a képernyőre illesztett méretnek
    const STEP = 1.5;

    const dlg = document.createElement("dialog");
    dlg.className = "zoom";
    dlg.setAttribute("aria-label", "Kép nagyítva");
    dlg.innerHTML = `<div class="zoom-stage"></div>
      <div class="zoom-bar">
        <button type="button" class="btn" data-z="out" aria-label="Kicsinyítés">−</button>
        <button type="button" class="btn" data-z="in" aria-label="Nagyítás">+</button>
        <button type="button" class="btn" data-z="close">Bezárás</button>
      </div>`;
    document.body.append(dlg);
    const stage = dlg.querySelector(".zoom-stage");
    const [outBtn, inBtn] = dlg.querySelectorAll("[data-z]");
    let pic = null, nw = 1, nh = 1, fit = 1;  // a kép, a saját mérete és a képernyőre illesztés aránya
    let z = 1, x = 0, y = 0;                  // nagyítás az illesztetthez képest; eltolás a középponttól

    function layout() {
      const w = nw * fit * z, h = nh * fit * z;
      // csak addig húzható, amíg a széle a képernyő széléig ér; ami kifér, középen marad
      const mx = Math.max(0, (w - stage.clientWidth) / 2), my = Math.max(0, (h - stage.clientHeight) / 2);
      x = Math.min(mx, Math.max(-mx, x));
      y = Math.min(my, Math.max(-my, y));
      pic.style.width = w + "px";
      pic.style.height = h + "px";
      pic.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
      stage.classList.toggle("can-pan", mx > 0 || my > 0);
      outBtn.setAttribute("aria-disabled", z <= 1);
      inBtn.setAttribute("aria-disabled", z >= MAX);
    }
    function refit() {
      const pad = Math.min(48, stage.clientWidth * .04);
      // az apró képeket se fújja fel életlenre: legfeljebb a saját méretük háromszorosára
      fit = Math.min((stage.clientWidth - 2 * pad) / nw, (stage.clientHeight - 2 * pad) / nh, 3);
      layout();
    }
    // a (cx, cy) képernyőpont alatti képrészlet a helyén marad
    function zoomTo(nz, cx = stage.clientWidth / 2, cy = stage.clientHeight / 2) {
      nz = Math.min(MAX, Math.max(1, nz));
      const dx = cx - stage.clientWidth / 2, dy = cy - stage.clientHeight / 2, k = nz / z;
      x = dx - (dx - x) * k;
      y = dy - (dy - y) * k;
      z = nz;
      layout();
    }
    const toggle = (cx, cy) => zoomTo(z > 1.05 ? 1 : 2.5, cx, cy);

    function open(src) {
      if (src.tagName === "IMG") {
        if (!src.naturalWidth) return;
        nw = src.naturalWidth; nh = src.naturalHeight;
        pic = new Image();
        pic.src = src.currentSrc || src.src;
        pic.alt = src.alt;
        pic.draggable = false;
      } else {
        nw = src.viewBox.baseVal.width; nh = src.viewBox.baseVal.height;
        pic = src.cloneNode(true);
        ["role", "tabindex"].forEach((a) => pic.removeAttribute(a));
      }
      pic.classList.add("zoom-pic");
      stage.replaceChildren(pic);
      z = 1; x = y = 0;
      pts.clear();
      dlg.showModal();
      refit();
    }

    pics.forEach((el) => {
      el.classList.add("zoomable");
      el.tabIndex = 0;
      el.setAttribute("role", "button");
      const name = el.tagName === "IMG" ? "" : el.getAttribute("aria-label");
      el.setAttribute("aria-label", name ? `${name} – nagyítás` : "Kép nagyítása");
      el.addEventListener("click", () => open(el));
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(el); }
      });
    });

    // egy ujj/egér: húzás; két ujj: nagyítás a két ujj közepe körül
    const pts = new Map();
    let moved = false, onPic = false, multi = false, lastTap = null;
    const mid = () => {
      const [a, b] = [...pts.values()];
      return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) } : { ...a, d: 0 };
    };
    stage.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      if (!pts.size) { moved = multi = false; onPic = e.target !== stage; }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
      if (pts.size > 1) multi = true;
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener("pointermove", (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      if (!moved && !multi && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 6) return; // remegő ujj még koppintás
      moved = true;
      const a = mid();
      p.x = e.clientX; p.y = e.clientY;
      const b = mid();
      x += b.x - a.x; y += b.y - a.y;
      if (a.d && b.d) zoomTo(z * b.d / a.d, b.x, b.y); else layout();
    });
    stage.addEventListener("pointerup", (e) => {
      if (!pts.delete(e.pointerId) || pts.size || moved || multi) { if (moved || multi) lastTap = null; return; }
      if (!onPic) { dlg.close(); return; }
      const t = { at: e.timeStamp, x: e.clientX, y: e.clientY };
      if (lastTap && t.at - lastTap.at < 350 && Math.hypot(t.x - lastTap.x, t.y - lastTap.y) < 30) {
        lastTap = null;
        toggle(t.x, t.y);
      } else lastTap = t;
    });
    stage.addEventListener("pointercancel", (e) => pts.delete(e.pointerId));
    dlg.addEventListener("wheel", (e) => {
      e.preventDefault();
      const d = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      zoomTo(z * Math.exp(-Math.max(-120, Math.min(120, d)) * (e.ctrlKey ? .01 : .0025)), e.clientX, e.clientY);
    }, { passive: false });

    dlg.querySelector(".zoom-bar").addEventListener("click", (e) => {
      const b = e.target.closest("[data-z]");
      if (!b) return;
      if (b.dataset.z === "close") dlg.close();
      else zoomTo(b.dataset.z === "in" ? z * STEP : z / STEP);
    });
    dlg.addEventListener("keydown", (e) => {
      const pan = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key];
      if (pan) { x += pan[0]; y += pan[1]; layout(); }
      else if (e.ctrlKey || e.metaKey) return; // a böngésző saját nagyítása
      else if (e.key === "+" || e.key === "=") zoomTo(z * STEP);
      else if (e.key === "-") zoomTo(z / STEP);
      else if (e.key === "0") zoomTo(1);
      else if (!["PageUp", "PageDown", "Home", "End"].includes(e.key)) return;
      e.preventDefault(); // a háttérben lévő jegyzet ne gördüljön
    });
    // a close esemény késve jön: ha közben újra megnyitották, az új képet ne törölje
    dlg.addEventListener("close", () => { if (dlg.open) return; pts.clear(); lastTap = null; stage.replaceChildren(); pic = null; });
    addEventListener("resize", () => { if (dlg.open) refit(); });
  }

  // ---------------- indulás ----------------
  if (PAGE === "tetel") { initTetel(); initZoom(); }
  else if (PAGE === "home") initHome();
  else if (PAGE === "huzas") initHuzas();
  scheduleSync(100);
})();
