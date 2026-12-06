// Cloudflare Pages Functions belépési pont (ha az oldal Pages projektként fut).
import { handleSync } from "../../../lib/sync.js";

export const onRequest = ({ request, env, params }) => handleSync(request, env, params.code);
