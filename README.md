# ZV tanuló

Záróvizsga tételek tanulóoldala: **https://zv.karancsi.eu**

- Tétellista állapottal (nem olvastam / olvastam / tudom), ismétlésszámlálóval
- Megjegyzi, hol tartasz egy tételben, és a főoldalról onnan folytathatod
- „Mit vegyek át most?” gomb: a még nem tudott tételek közül a legkevesebbszer / legrégebben ismételtet ajánlja
- A haladás a böngészőben mentődik; szinkronkóddal több eszköz között is
- Mobilon is használható, sötét módot is tud

A tételek szövege a Word jegyzetből változatlanul került át (képletek, képek, táblázatok együtt).

## Felépítés

| Mappa | Mi van benne |
|---|---|
| `content/tetelek/` | A forrás: tételenkénti `.docx` fájlok és a `00_Tételjegyzék.md` |
| `scripts/build_content.py` | A `.docx` fájlokból legenerálja a `public/` oldalait (pandoc kell hozzá) |
| `public/` | A kész statikus oldal, ezt szolgálja ki a Cloudflare Pages (`index.html`, `t/<tétel>/`, `assets/`) |
| `functions/api/sync/[code].js` | Szinkron API (Cloudflare Pages Function + KV) |

A generált `public/` mappa is a tárolóban van, így a Cloudflare-nek nem kell semmit buildelnie.

## Tartalom frissítése

Ha módosul egy tétel Word fájlja:

```sh
# cseréld le a fájlt a content/tetelek/ mappában, majd:
python3 scripts/build_content.py
git add -A && git commit -m "Tétel frissítése" && git push
```

A push után a Cloudflare magától frissíti az oldalt. Ha a `style.css` vagy `app.js` változik, növeld az `ASSET_VER` értékét a build scriptben.

## Helyi futtatás

```sh
npx wrangler pages dev public --kv ZV_KV
```

Ezután: http://localhost:8788 (a szinkron is működik, helyi tárolóval).

## Szinkron

A felhasználó választ egy kódot (min. 8 karakter). A szerver a kód SHA-256 hash-ét használja kulcsként a KV-ban (a kódot magát nem tárolja), és tételenként összefésüli a beküldött állapotot a tárolttal: a frissebb módosítás nyer. Nincs regisztráció; aki tudja a kódot, eléri az adott haladást.

## Cloudflare beállítás (egyszeri)

1. **KV tárhely létrehozása:** Cloudflare dashboard → *Storage & Databases* → *Workers KV* → *Create* → név: `zv-tanulo-progress`.
2. **Pages projekt:** *Workers & Pages* → *Create* → *Pages* fül → *Connect to Git* → válaszd a `matyivagyok/zv-tanulo` tárolót (ha nem látszik, a GitHub-on engedélyezd a Cloudflare appnak).
   - Production branch: `main`
   - Framework preset: *None*
   - Build command: *üres*
   - Build output directory: `public`
   - *Save and Deploy*
3. **KV hozzákötése:** a projektben *Settings* → *Bindings* → *Add* → *KV namespace* → Variable name: `ZV_KV`, namespace: `zv-tanulo-progress` → *Save*. Utána *Deployments* → a legutóbbi deploy → *Retry deployment*, hogy érvénybe lépjen.
4. **Saját domain:** a projektben *Custom domains* → *Set up a custom domain* → `zv.karancsi.eu` → a DNS rekordot a Cloudflare magától felveszi.
