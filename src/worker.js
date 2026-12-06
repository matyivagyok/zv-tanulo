// Cloudflare Workers belépési pont (ha az oldal Worker + statikus fájlok formában fut).
// A /api/sync/<kód> kéréseket a szinkron kezeli, minden mást a public/ mappa statikus fájljai.
import { handleSync } from "../lib/sync.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const m = url.pathname.match(/^\/api\/sync\/([^/]+)\/?$/);
    if (m) {
      let code;
      try { code = decodeURIComponent(m[1]); } catch { return new Response("Érvénytelen kód.", { status: 400 }); }
      return handleSync(request, env, code);
    }
    if (url.pathname.startsWith("/api/")) return new Response("Nem található.", { status: 404 });
    return env.ASSETS.fetch(request);
  },
};
