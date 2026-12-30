## Web működésének alapjai. Web szabványok, szabványügyi szervezetek

### A web működésének alapjai {j="alapfogalmak"}
A **web** olyan információs tér, amelynek elemeit **URI-k** azonosítják. (Nem ugyanaz, mint az internet: a web az interneten futó egyik szolgáltatás.) Három pillére:

- **Azonosítás:** minden **erőforrásnak** (oldal, kép, bármi) van URI-ja.
- **Kölcsönhatás:** a kliens és a szerver **protokollal** (HTTP) kommunikál.
- **Adatformátumok:** az erőforrás állapotát egy **reprezentáció** írja le (HTML, JSON, kép).

**Mi történik, ha megnyitsz egy oldalt?**

1. A böngésző az URI-ból kiolvassa a szerver nevét.
2. DNS-sel megkeresi az IP-címét.
3. HTTP-kérést küld.
4. A szerver visszaadja a reprezentációt.
5. A böngésző megjeleníti.

Két fogalom ehhez:

- **User agent:** a felhasználó nevében eljáró szoftver, pl. a böngésző.
- **Dereferencing (feloldás):** az URI használata az erőforrás elérésére.

### Webszabványok, szervezetek {j="web-szabványok"}
A **szabvány** közös követelményrendszer, hogy minden mindennel együttműködjön.

- **De facto:** a gyakorlatban terjedt el (QWERTY).
- **De jure:** hivatalosan előírt (SI-mértékegységek).
- **Önkéntes közmegegyezés:** szakmai szervezetek alkotják (webszabványok).

**Szervezetek:**

- **IANA:**
    - kiosztja az **IP-címeket**
    - kezeli a DNS gyökérzónát
    - kezeli a protokollazonosítókat (portszámok)
- **IETF:** az internet protokolljai (**TCP/IP, HTTP**), dokumentumaik az **RFC-k**. Nincs hivatalos tagság.
- **W3C:** webszabványok (**CSS, XML**). Egy szabvány szintjei:
    1. munkaterv
    2. javaslattervezet
    3. javaslat
    4. **ajánlás**
- **WHATWG:** a **HTML**, a DOM és az URL élő szabványa.

## URI-k, felépítésük {j="uri-k-felépítéseik"}
**URI:** erőforrást azonosító karaktersorozat. Két fajtája:

- **URL (Locator):** megmondja, **hol és hogyan** érhető el. Pl. `https://zv.karancsi.eu/`
- **URN (Name):** helytől független, tartós **név**. Pl. `urn:isbn:0451450523`

**Szintaxis:** `séma:hierarchikus-rész[?lekérdezés][#erőforrásrész]`, ahol az autoritás `[felhasználó@]host[:port]`.

Példa: `https://pelda.hu:443/bolt/cipo?meret=42#leiras`

- **séma:** `https` (mások: `http`, `file`, `mailto`)
- **host:** `pelda.hu`
- **port:** `443`
- **útvonal:** `/bolt/cipo`
- **lekérdezés:** `meret=42`
- **erőforrásrész (fragment):** `leiras`, az oldalon belüli hely; a böngésző nem küldi el a szervernek

## HTTP kérések és válaszok felépítése, metódusok, állapotkódok, tartalomegyeztetés

### HTTP: kérés és válasz {j="http"}
Alkalmazásszintű protokoll, három jellemzője:

- **Kliens–szerver:** a kliens kér, a szerver kiszolgál.
- **Kérés–válasz:** minden kérésre egy válasz jön.
- **Állapot nélküli:** minden kérés önálló, a szerver nem emlékszik az előzőre (ezért kellenek a sütik).

**Üzenet részei:**

1. kezdősor (vezérlő adatok)
2. fejlécmezők (metaadatok)
3. üres sor
4. opcionális törzs (tartalom)

Kérés: **metódus, cél, verzió**, majd fejlécek:

```
GET /tetelek HTTP/1.1
Host: pelda.hu
Accept: text/html
```

Válasz: **verzió, állapotkód**, majd fejlécek és a tartalom:

```
HTTP/1.1 200 OK
Content-Type: text/html

<html>...</html>
```

### HTTP-metódusok {j="http-metódusok"}
- **GET:** lekér egy reprezentációt; nem változtat semmit.
- **HEAD:** mint a GET, de csak a fejlécek jönnek vissza.
- **POST:** adatot küld **feldolgozásra** (űrlap, új elem létrehozása).
- **PUT:** az erőforrás állapotát a küldöttel **lecseréli** (vagy létrehozza).
- **DELETE:** töröl.
- **OPTIONS:** mit támogat a szerver.
- **CONNECT:** alagút (proxy).
- **TRACE:** hibakeresés.

Két fontos tulajdonság: [kiegészítés]{.kieg}

- **Biztonságos**, ami nem módosít: GET, HEAD, OPTIONS, TRACE.
- **Idempotens**, ami többször küldve is ugyanazt eredményezi: az előzőek + PUT, DELETE.

A POST egyik sem: kétszer elküldve két rendelés lehet belőle.

### Állapotkódok {j="állapotkódok"}
Háromjegyű szám, az első jegy adja a csoportot:

- **1xx:** tájékoztató, folyamatban
- **2xx:** siker
    - **200:** OK
    - **201:** létrejött
- **3xx:** átirányítás
    - **301:** végleg elköltözött
    - **304:** nem változott
- **4xx:** a **kliens** hibázott
    - **400:** rossz kérés
    - **403:** tilos
    - **404:** nem található
- **5xx:** a **szerver** hibázott
    - **500:** belső hiba
    - **503:** nem elérhető

### Tartalomegyeztetés {j="tartalomegyeztetés"}
Egy erőforrásnak **több reprezentációja** is lehet (magyar / angol, HTML / JSON). A tartalomegyeztetés kiválasztja a megfelelőt.

- **Proaktív (szervervezérelt):** a kliens elküldi, mit szeret, és a **szerver választ**.
    - Fejlécek:
        - `Accept` (típus)
        - `Accept-Language` (nyelv)
        - `Accept-Encoding` (tömörítés)
        - `Accept-Charset` (karakterkódolás)
    - Előny: egy kéréssel megvan.
    - Hátrány: a szerver csak tippel, és minden kérés hosszabb.
- **Reaktív (ágensvezérelt):** a szerver **listát ad**, a kliens választ.
    - Előny: pontosabb.
    - Hátrány: plusz egy kérés.

## Sütik, A web jelölőnyelvei: XML / HTML dokumentumok felépítése

### Sütik {j="sütik"}
Kis **név–érték pár**, amellyel az állapot nélküli HTTP mégis „emlékezni” tud.

1. A szerver a válaszban küldi: `Set-Cookie: id=abc123`
2. A böngésző eltárolja, és minden további kérésnél visszaküldi: `Cookie: id=abc123`

- **Mire jó?**
    - munkamenet (bejelentkezve maradás, kosár)
    - testreszabás (nyelv)
    - követés (reklám)
- **Attribútumok:**
    - `Expires` / `Max-Age` (lejárat)
    - `Domain` és `Path` (hova küldje)
    - `Secure` (csak HTTPS-en)
    - `HttpOnly` (JavaScriptből nem olvasható)

### XML-dokumentumok {j="xml"}
**Jelölőnyelv:** a szöveget címkékkel (tagekkel) látja el, hogy géppel feldolgozható legyen. Az **XML** általános célú, **adatok leírására és cseréjére** való; a címkéket mi találjuk ki.

```
<?xml version="1.0"?>
<konyv isbn="123">
  <cim>Egri csillagok</cim>
</konyv>
```

- **Jólformált:**
    - egyetlen **gyökérelem**
    - minden nyitó címkének van zárója
    - az elemek szabályosan **egymásba ágyazódnak**
- **Érvényes:** jólformált, és megfelel egy előírt szerkezetnek is, amit pl. **DTD** ír le.

### HTML-dokumentumok, DOM {j="html"}
A **HTML** a weboldalak nyelve: **előre definiált** címkékkel írja le az oldal szerkezetét és tartalmát. Jelenlegi változata a HTML5.

```
<!DOCTYPE html>
<html lang="hu">
  <head><title>Cím</title></head>
  <body>
    <h1>Szia!</h1>
    <p>Szöveg</p>
  </body>
</html>
```

- **head:** metaadatok (cím, karakterkódolás, CSS).
- **body:** a látható tartalom.
- Minden elemnek **jelentése** van (`h1` főcím, `p` bekezdés, `a` hivatkozás), eszerint kell használni.
- **XML vagy HTML:**
    - az XML adatot ír le saját címkékkel
    - a HTML megjelenítendő dokumentumot kötött címkékkel
- Az **XHTML** a HTML szigorú, XML-szabályokat követő változata.
- **DOM:** a dokumentum **fája a memóriában** és a hozzá tartozó API; ezen át módosítja a JavaScript az oldalt.

## Stíluslap(XDDDD) nyelvek {j="stíluslap-nyelvek-css"}
A dokumentum **megjelenését** írja le. Célja a **tartalom és a megjelenés szétválasztása**: egy stíluslap sok oldalhoz jó.

Egy szabály: **szelektor { tulajdonság: érték; }**, pl. `p { color: red; }`

**Szelektorok:**

- `p`: típus
- `.menu`: osztály
- `#fejlec`: azonosító
- `*`: minden elem
- `[href]`: attribútum
- `:hover`: pszeudoosztály
- `::first-letter`: pszeudoelem
- **Kombinátorok:**
    - `nav a`: leszármazott
    - `nav > a`: közvetlen gyerek
    - `h1 + p`: közvetlenül utána álló testvér
    - `h1 ~ p`: bármely későbbi testvér

**Specifikusság:** ha több szabály ütközik, a pontosabb nyer. Sorrend, a legerősebbtől:

1. **azonosító**
2. **osztály, attribútum, pszeudoosztály**
3. **típus**

Egyenlőségnél a később megadott nyer.

**Dobozmodell:** minden elem egy doboz, belülről kifelé:

1. **tartalom**
2. **padding** (belső margó)
3. **border** (szegély)
4. **margin** (külső margó)

## JSON {j="json-javascript-object-notation"}
Könnyű, **szöveges, nyelvfüggetlen adatcsere-formátum**. Embernek is olvasható, géppel könnyen feldolgozható; a webes API-k fő formátuma.

```
{
  "nev": "Anna",
  "kor": 22,
  "aktiv": true,
  "targyak": ["analízis", "web"],
  "cim": null
}
```

- **Primitív típusok:**
    - string
    - szám
    - logikai (`true` / `false`)
    - `null`
- **Strukturált típusok:**
    - **objektum** `{ }` (név–érték párok)
    - **tömb** `[ ]` (rendezett lista)
- **JSON vagy XML:**
    - A JSON **adatorientált**, tömörebb, egyszerűbb.
    - Az XML **dokumentumorientált**, bőbeszédűbb, de van benne attribútum, névtér.
    - Mindkettő önleíró, nyílt, platformfüggetlen.
