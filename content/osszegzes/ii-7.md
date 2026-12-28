## Alapfogalmak, szabványok {j="alapfogalmak"}
- **URI** azonosítja az **erőforrást**; a **web** az URI-kkal azonosított információs tér. Reprezentáció, tartalomegyeztetés, dereferencing; user agent.
- Szabványok: de facto, de jure, önkéntes. Szervezetek: **IANA** (DNS-gyökér, IP-címek), **IETF** (RFC-k, TCP/IP), **W3C** (webszabványok, ajánlási szintek), **WHATWG** (HTML, DOM, URL).

## URI {j="uri-k-felépítéseik"}
- **URL:** elérés módjával azonosít; **URN:** helytől független név.
- `séma ":" hierarchikus rész ["?" lekérdezés] ["#" erőforrásrész]`, ahol `"//" [userinfo "@"] host [":" port] útvonal`.

## HTTP {j="http"}
- Állapot nélküli kliens–szerver kérés/válasz protokoll; üzenet: vezérlő adatok, fejléc, tartalom.
- **GET** (lekérés), **HEAD** (csak metaadat), **POST** (feldolgozás, űrlap), **PUT** (állapot cseréje), DELETE, OPTIONS.
- **Állapotkódok:** 1xx információ, 2xx siker, 3xx átirányítás, 4xx kliens-, 5xx szerverhiba.
- **Tartalomegyeztetés:** proaktív (szerver, Accept-* fejlécek) / reaktív (a user agent választ).
- **Sütik:** `Set-Cookie` → `Cookie`; munkamenet, testreszabás, követés.

## Jelölőnyelvek, CSS, JSON {j="web-jelölőnyelvei"}
- **XML:** adatleírás, saját címkék, jól formált (egy gyökér, helyes egymásba ágyazás). **HTML:** előre definiált címkék, megjelenítés (HTML5). **DOM:** a dokumentum fája és API-ja.
- **CSS:** tartalom és megjelenés szétválasztása; dobozmodell, szelektorok (típus, osztály, ID, attribútum, pszeudo; kombinátorok szóköz, `>`, `+`, `~`), specifikusság.
- **JSON:** könnyű, adatorientált csereformátum; string, szám, logikai, null, tömb, objektum.
