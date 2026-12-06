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
      `<span class="reviews">${it.reviews ? `${it.reviews}× ismételve, utoljára ${relTime(it.lastReview)}` : "Még nem ismételted"}</span>`;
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
    const openedAt = Date.now();
    const MIN_READ_MS = 60000; // az aljára ugrás magában még nem olvasás
    const MIN_POS_MS = 20000; // az első 20 mp-ben (belepillantás, lapozgatás) még nem mentünk új olvasási helyet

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
  // Mindig ugyanazt ajánlja ugyanarra az állapotra (nincs véletlen). Sorrend:
  // 1. félbehagyott (belekezdtél, de nincs kész) – a legutóbb olvasott
  // 2. olvasott, de még nem ismételt – a legrégebben olvasott
  // 3. még nem olvasott – tételsorrendben
  // 4. olvasott/ismételt, de még nem „Tudom” – a legrégebben ismételt
  // 5. ha mindet tudod: a legrégebben ismételt
  const inProgress = started;
  function pickNext(list) {
    const xs = list.map((t, i) => ({ t, i, s: item(t.slug) }));
    const first = (arr, cmp) => arr.slice().sort((a, b) => cmp(a, b) || a.i - b.i)[0];
    let x = first(xs.filter((x) => inProgress(x.s)), (a, b) => (b.s.posAt || 0) - (a.s.posAt || 0));
    if (x) return { ...x, why: `${x.s.pos.pct}%-nál hagytad abba`, resume: true };
    x = first(xs.filter((x) => x.s.status === "read" && !x.s.reviews), (a, b) => (a.s.t || 0) - (b.s.t || 0));
    if (x) return { ...x, why: `olvastad ${relTime(x.s.t)}, de még nem ismételted` };
    x = xs.find((x) => x.s.status === "new");
    if (x) return { ...x, why: "még nem olvastad, ez a következő a sorban" };
    const lastRev = (a, b) => (a.s.lastReview || 0) - (b.s.lastReview || 0);
    x = first(xs.filter((x) => x.s.status !== "known"), lastRev);
    if (x) return { ...x, why: `még nem tudod, utoljára ${relTime(x.s.lastReview)} ismételted` };
    x = first(xs, lastRev);
    return { ...x, why: `mindet tudod; ezt ismételted a legrégebben (${relTime(x.s.lastReview)})` };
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
        // a vékony csík csak a félbehagyott, még nem olvasott tételeknél látszik: mennyit olvastál belőle
        const isStarted = started(it);
        li.classList.toggle("started", isStarted);
        li.querySelector("[data-prog]").style.width = (isStarted ? it.pos.pct : 0) + "%";
      });
      document.querySelectorAll(".item.missing").forEach((li) => li.classList.toggle("hidden", filter !== "all"));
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
      // ajánlás: mindig látszik, indoklással
      const p = pickNext(list);
      const href = `t/${p.t.slug}/${p.resume ? "?folytat" : ""}`;
      document.getElementById("next").hidden = false;
      const nl = document.getElementById("next-link");
      nl.href = href;
      nl.innerHTML = `<span class="code">${esc(p.t.code)}</span> ${esc(p.t.name)}`;
      document.getElementById("next-why").textContent = p.why.charAt(0).toUpperCase() + p.why.slice(1) + ".";
      const go = document.getElementById("next-go");
      go.href = href;
      go.textContent = p.resume ? "Folytatás" : "Megnyitás";
      const cont = document.getElementById("continue");
      const last = state.last && bySlug[state.last.slug];
      if (last && last.slug !== p.t.slug) {
        cont.hidden = false;
        cont.href = `t/${last.slug}/?folytat`;
        cont.textContent = `Legutóbbi: ${last.code} ${last.name}`;
      } else cont.hidden = true;
    }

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

  // ---------------- indulás ----------------
  if (document.body.dataset.page === "tetel") initTetel();
  else if (document.body.dataset.page === "home") initHome();
  scheduleSync(100);
})();
