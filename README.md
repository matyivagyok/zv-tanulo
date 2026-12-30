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
| `content/abrak/` | Az elmosódott képek élesre újrarajzolt SVG-változatai; a build ezeket teszi az eredeti képek helyére |
| `scripts/abrak/` | Az SVG-ket rajzoló kód (`rajzol.py`); csak akkor kell futtatni, ha egy ábra változik |
| `scripts/abrak/grafok.py` | Az I-6.1 gráfábrái; a Markdownban a `<!-- gráf: név … -->` sor helyére teszi őket a build |
| `public/` | A kész statikus oldal, ezt szolgálja ki a Cloudflare Pages (`index.html`, `t/<tétel>/`, `assets/`) |
| `lib/sync.js` | Szinkron API logika (KV-ban tárolva) |
| `src/worker.js`, `wrangler.jsonc` | Cloudflare Worker belépési pont és beállítás |
| `functions/api/sync/[code].js` | Ugyanez Pages Functions formában (ha Pages projektként fut) |

A generált `public/` mappa is a tárolóban van, így a Cloudflare-nek nem kell semmit buildelnie.

## Tartalom frissítése

Ha módosul egy tétel Word fájlja:

```sh
# cseréld le a fájlt a content/tetelek/ mappában, majd:
python3 scripts/build_content.py
git add -A && git commit -m "Tétel frissítése" && git push
```

Ha a build azt írja, hogy egy ábra helyén már más kép van, akkor a képek átszámozódtak vagy kicserélődtek a Wordben: nevezd át vagy töröld a megfelelő `content/abrak/<tétel>/imageN.svg` fájlt, illetve igazítsd a számát a `scripts/abrak/` alatt.

A push után a Cloudflare magától frissíti az oldalt. Ha a `style.css` vagy `app.js` változik, növeld az `ASSET_VER` értékét a build scriptben.

## Helyi futtatás

```sh
npm install
npx wrangler dev
```

Ezután: http://localhost:8787 (a szinkron is működik, helyi tárolóval).

## Szinkron

A felhasználó választ egy kódot (min. 8 karakter). A szerver a kód SHA-256 hash-ét használja kulcsként a KV-ban (a kódot magát nem tárolja), és tételenként összefésüli a beküldött állapotot a tárolttal: a frissebb módosítás nyer. Nincs regisztráció; aki tudja a kódot, eléri az adott haladást.

## Cloudflare beállítás

Az oldal **Cloudflare Worker**-ként fut statikus fájlokkal (`wrangler.jsonc`): a `public/` mappát szolgálja ki, a `/api/sync/...` kéréseket a `src/worker.js` kezeli. A szinkronhoz a `zv-tanulo-progress` KV tárhely kell, `ZV_KV` néven van hozzákötve; az azonosítója a `wrangler.jsonc`-ben van (az élesben és a PR-előnézetekben is ezt használja).

Ha a Worker GitHubról frissül (*Workers & Pages* → a Worker → *Settings* → *Build*):
- a Worker neve egyezzen a `wrangler.jsonc`-ben lévő `name` mezővel (`zv-tanulo`), vagy írd át ott;
- Build command: *üres*, Deploy command: `npx wrangler deploy`;
- a domain: *Settings* → *Domains & Routes* → `zv.karancsi.eu`.

Pages projektként is működik (ott a `functions/` mappa adja ugyanazt az API-t): build output `public`, és a projekt *Settings* → *Bindings* alatt kell egy `ZV_KV` KV binding.

Ellenőrzés: a `https://zv.karancsi.eu/api/sync/tesztkod123` címen JSON-nak kell megjelennie (`{"v":1,...}`), nem „Hello world”-nek.
