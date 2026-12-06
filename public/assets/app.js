/* ZV tanuló – haladás követése (localStorage + opcionális szinkron) */
(() => {
  "use strict";

  const LS_STATE = "zv.state.v1";
  const LS_SYNC = "zv.sync.code";
  const STATUS = { new: "Nem olvastam", read: "Olvastam", known: "Tudom" };
  const root = document.body.dataset.page === "tetel" ? "../../" : "";
  const STATUS_KEYS = new Set(Object.keys(STATUS));
  const num = (x) => (Number.isFinite(x) && x >= 0 ? x : 0);
  const SLUG_RE = /^[a-z0-9-]{1,40}$/;

  // ---------------- állapot ----------------
  // state = { v:1, items: { slug: { status, reviews, lastReview, t, pos:{i,o,pct}, posAt } }, last: { slug, at } }
  function emptyState() { return { v: 1, items: {}, last: null }; }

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
    return out;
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
    return out;
  }

  // ---------------- haladási szint ----------------
  // 0 Nem kezdtem · 1 Elkezdtem · 2 Olvastam · 3 Ismételtem · 4 Tudom · 5 Magabiztos
  const LEVELS = ["Nem kezdtem", "Elkezdtem", "Olvastam", "Ismételtem", "Tudom", "Magabiztos"];
  const MAX_LEVEL = LEVELS.length - 1;
  function level(it) {
    if (it.status === "known") return (it.reviews || 0) >= 3 ? 5 : 4;
    if (it.status === "read") return (it.reviews || 0) >= 1 ? 3 : 2;
    return it.pos && it.pos.pct > 2 ? 1 : 0;
  }
  function pill(el, lv) {
    if (!el) return;
    el.dataset.level = lv;
    el.textContent = LEVELS[lv];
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
  function toast(msg) {
    let el = document.querySelector(".toast");
    if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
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

  // ---------------- tétel panel (állapot gombok + ismétlés) ----------------
  function renderPanels(slug, onChange) {
    const it = item(slug);
    const html =
      Object.entries(STATUS).map(([k, label]) =>
        `<button type="button" class="btn s-${k}" data-status="${k}" aria-pressed="${it.status === k}">${label}</button>`).join("") +
      `<span class="sep"></span>` +
      `<button type="button" class="btn" data-review>＋ Átismételtem</button>` +
      `<span class="reviews">${it.reviews ? `${it.reviews}× ismételve, utoljára ${relTime(it.lastReview)}` : "Még nem ismételted"}</span>`;
    pill(document.getElementById("tetel-pill"), level(it));
    document.body.dataset.level = level(it);
    document.querySelectorAll("[data-tetel-panel]").forEach((p) => {
      p.innerHTML = html;
      p.onclick = (ev) => {
        const b = ev.target.closest("button");
        if (!b) return;
        if (b.dataset.status) {
          setProgress(slug, { status: b.dataset.status });
          toast("Állapot: " + STATUS[b.dataset.status]);
        } else if ("review" in b.dataset) {
          const cur = item(slug);
          setProgress(slug, {
            reviews: (cur.reviews || 0) + 1, lastReview: Date.now(),
            status: cur.status === "new" ? "read" : cur.status,
          });
          toast("Ismétlés rögzítve");
        }
        renderPanels(slug, onChange);
        onChange && onChange();
      };
    });
  }

  // ---------------- tétel oldal ----------------
  function initTetel() {
    const slug = document.body.dataset.slug;
    const content = document.getElementById("content");
    // a keretezett tételpontok blokkjai külön számítanak, így a mentett pozíciók nem csúsznak el
    const blocks = () => content.querySelectorAll(":scope > :not(.pontok), :scope > .pontok > *");
    renderPanels(slug);
    syncListeners.push(() => renderPanels(slug));

    state.last = { slug, at: Date.now() };
    save({ sync: false });
    const dleft = daysToExam();
    if (dleft > 0) document.getElementById("cd-mini").textContent = ` · ${dleft} nap a ZV-ig`;

    // tartalomjegyzék mobilon
    const toc = document.getElementById("toc");
    const tocBtn = document.querySelector(".toc-toggle");
    const topbar = document.querySelector(".topbar");
    const setTopbarH = () => document.documentElement.style.setProperty("--topbar-h", topbar.offsetHeight + "px");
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
    const TOP = 60;
    function currentPos() {
      const bs = blocks();
      let i = 0;
      for (; i < bs.length; i++) {
        const r = bs[i].getBoundingClientRect();
        if (r.bottom > TOP) break;
      }
      if (i >= bs.length) i = bs.length - 1;
      const r = bs[i] ? bs[i].getBoundingClientRect() : { top: 0 };
      const max = document.documentElement.scrollHeight - innerHeight;
      const pct = max > 0 ? Math.min(100, Math.round((scrollY / max) * 100)) : 100;
      return { i, o: Math.round(TOP - r.top), pct };
    }
    function restore(pos) {
      const b = blocks()[pos.i];
      if (!b) return;
      const y = b.getBoundingClientRect().top + scrollY - TOP + (pos.o || 0);
      scrollTo({ top: Math.max(0, y), behavior: "instant" });
    }

    const bar = document.getElementById("readbar");
    const secEl = document.getElementById("topbar-sec");
    const tocLinks = [...toc.querySelectorAll("a")];
    const heads = tocLinks.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean);
    let posTimer, ready = false, autoMarked = false;

    function onScroll() {
      const max = document.documentElement.scrollHeight - innerHeight;
      const pct = max > 0 ? Math.min(100, (scrollY / max) * 100) : 100;
      bar.style.width = pct + "%";
      // aktuális fejezet kiemelése
      let cur = null;
      for (const h of heads) { if (h.getBoundingClientRect().top <= TOP + 10) cur = h; else break; }
      tocLinks.forEach((a) => a.classList.toggle("current", cur && a.hash === "#" + encodeURIComponent(cur.id) || cur && a.hash === "#" + cur.id));
      // keskeny képernyőn a fejlécben látszik, melyik fejezetben jársz
      let sec = cur;
      while (sec && sec.tagName !== "H2") sec = heads[heads.indexOf(sec) - 1];
      const secText = sec ? sec.textContent.trim() : "";
      if (secEl.textContent !== secText) secEl.textContent = secText;
      if (!ready) return;
      clearTimeout(posTimer);
      posTimer = setTimeout(() => {
        const p = currentPos();
        setItem(slug, { pos: p, posAt: Date.now() });
        state.last = { slug, at: Date.now() };
        const atBottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
        if (atBottom && item(slug).status === "new" && !autoMarked) {
          autoMarked = true;
          setItem(slug, { status: "read", t: Date.now() });
          renderPanels(slug);
          toast("A végére értél – „Olvastam”-ra állítva");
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
      if (saved && saved.pct > 2 && !location.hash) {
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

  // ---------------- főoldal ----------------
  function pickNext(list) {
    const withState = list.map((t) => ({ t, s: item(t.slug) }));
    let pool = withState.filter((x) => x.s.status !== "known");
    if (!pool.length) pool = withState;
    pool.sort((a, b) => (a.s.reviews || 0) - (b.s.reviews || 0) || (a.s.lastReview || 0) - (b.s.lastReview || 0));
    const best = pool[0];
    const ties = pool.filter((x) => (x.s.reviews || 0) === (best.s.reviews || 0) && (x.s.lastReview || 0) === (best.s.lastReview || 0));
    return ties[Math.floor(Math.random() * ties.length)];
  }

  async function initHome() {
    const list = await tetelek();
    const bySlug = Object.fromEntries(list.map((t) => [t.slug, t]));
    let filter = "all";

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

    function render() {
      const lvCounts = LEVELS.map(() => 0);
      let totalReviews = 0, score = 0;
      const heat = [];
      document.querySelectorAll(".item[data-slug]").forEach((li) => {
        const it = item(li.dataset.slug);
        const lv = level(it);
        lvCounts[lv]++;
        score += lv;
        totalReviews += it.reviews || 0;
        li.dataset.status = it.status;
        li.dataset.level = lv;
        li.classList.toggle("hidden", filter !== "all" && it.status !== filter);
        pill(li.querySelector("[data-pill]"), lv);
        const parts = [];
        if (it.reviews) parts.push(`${it.reviews}× ismételve · utoljára ${relTime(it.lastReview)}`);
        else if (it.status !== "new") parts.push("Még nem ismételted");
        if (it.pos && it.pos.pct > 2 && it.pos.pct < 97) parts.push(`${it.pos.pct}%-nál tartasz`);
        li.querySelector("[data-meta]").textContent = parts.join(" · ");
        // a csík a haladás mértékét mutatja: szintenként 20%, az „Elkezdtem” szinten az olvasottság szerint
        const w = lv === 1 ? Math.max(4, (it.pos.pct / 100) * (100 / MAX_LEVEL)) : (lv / MAX_LEVEL) * 100;
        li.querySelector("[data-prog]").style.width = w + "%";
        const t = bySlug[li.dataset.slug];
        heat.push(`<a href="t/${t.slug}/" class="cell" data-level="${lv}" title="${esc(t.code + " " + t.name + " – " + LEVELS[lv])}"><span>${esc(t.code)}</span></a>`);
      });
      document.querySelectorAll(".item.missing").forEach((li) => li.classList.toggle("hidden", filter !== "all"));
      const n = list.length;
      const ready = Math.round((score / (n * MAX_LEVEL)) * 100);
      const ring = document.getElementById("ring");
      ring.dataset.level = Math.min(MAX_LEVEL, Math.ceil(ready / 20));
      document.getElementById("ring-val").textContent = ready + "%";
      document.getElementById("levelbar").innerHTML = lvCounts
        .map((c, lv) => (c ? `<i data-level="${lv}" style="flex:${c}" title="${LEVELS[lv]}: ${c}"></i>` : "")).join("");
      document.getElementById("legend").innerHTML = lvCounts
        .map((c, lv) => `<li data-level="${lv}"><span class="dot"></span>${LEVELS[lv]}<b>${c}</b></li>`).join("");
      const known = lvCounts[4] + lvCounts[5];
      const left = n - known, days = daysToExam();
      let note = `${known}/${n} tételt tudsz, eddig ${totalReviews} ismétlés.`;
      if (days > 0 && left > 0) {
        note += left >= days
          ? ` A hátralévő ${left} tételhez kb. ${fmt1(left / days)} tétel kell naponta.`
          : ` A hátralévő ${left} tételhez elég ${fmt1(days / left)} naponta egyet megtanulni.`;
      } else if (left === 0) note += " Mindet tudod, már csak ismételni kell.";
      document.getElementById("dash-note").textContent = note;
      renderCountdown();
      document.getElementById("heat").innerHTML = heat.join("");
      const cont = document.getElementById("continue");
      const last = state.last && bySlug[state.last.slug];
      if (last) {
        cont.hidden = false;
        cont.href = `t/${last.slug}/?folytat`;
        cont.textContent = `Folytatás: ${last.code} ${last.name}`;
      } else cont.hidden = true;
    }

    document.querySelector(".filters").addEventListener("click", (e) => {
      const b = e.target.closest(".chip");
      if (!b) return;
      filter = b.dataset.filter;
      document.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === b));
      render();
    });

    const out = document.getElementById("pick-result");
    document.getElementById("pick").addEventListener("click", () => {
      const p = pickNext(list);
      const s = p.s;
      const why = s.status === "new" && !s.reviews ? "még nem olvastad"
        : !s.reviews ? "olvastad, de még nem ismételted"
        : `${s.reviews}× ismételted, utoljára ${relTime(s.lastReview)}`;
      out.hidden = false;
      out.innerHTML = `Javaslat: <a href="t/${p.t.slug}/"><b>${esc(p.t.code)} ${esc(p.t.name)}</b></a> <span style="color:var(--muted)">(${why})</span>`;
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
      } catch (err) { toast("Nem sikerült beolvasni a fájlt"); }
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

  // ---------------- indulás ----------------
  if (document.body.dataset.page === "tetel") initTetel();
  else if (document.body.dataset.page === "home") initHome();
  scheduleSync(100);
})();
