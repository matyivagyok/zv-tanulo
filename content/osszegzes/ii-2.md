## Adattípusok, változók, műveletek, operátorok, operandusok

### Adattípusok {j="adattípusok"}
Az **adattípus** megmondja, mit tárolunk és mit lehet vele csinálni. Három dolog határozza meg:

- **tartomány:** milyen értékeket vehet fel
- **műveletek:** mit végezhetünk vele
- **reprezentáció:** hogyan tárolódik a memóriában

**Egyszerű típusok:**

- egész (int)
- valós (float, double)
- karakter
- logikai (boolean)
- mutató

**Összetett típusok**, más típusokból épülnek fel:

- tömb
- rekord
- osztály

**Típusos nyelvben** (Java, C) minden változónak rögzített típusa van; nem típusosban nincs ilyen megkötés.

### Változók {j="változó"}
Nevesített tároló, amelynek értéke futás közben változhat.

- **Részei:**
    - név
    - típus
    - érték
    - memóriacím
- **Deklaráció:** megadjuk a nevét és típusát: `int x;`. Értéket is adhatunk neki: `int x = 5;`.
- **A deklaráció fajtái:**
    - **Explicit** (kiírjuk a típust)
    - **Implicit** (pl. a név utal rá)
    - **Automatikus** (a fordító rendeli hozzá, az első értékadásból)
- **Tárkiosztás:**
    - statikus (futás előtt eldől)
    - dinamikus (futás közben, automatikusan)
    - a programozó által vezérelt

### Műveletek, operátorok, operandusok {j="műveletek"}
A `3 + x` műveletben a `+` az operátor, a `3` és az `x` az operandusok.

- **Operandus:** az érték, amivel dolgozunk:
    - literál (`3`)
    - változó
    - konstans
    - függvényhívás
- **Operátor:** a műveleti jel, ez mondja meg, melyik **műveletet** végezzük el:
    - aritmetikai: `+ - * / %`
    - összehasonlító: `== != < >`
    - logikai: `&& || !`
    - értékadó, léptető: `= += ++ --`

## Vezérlési szerkezetek, kifejezések, utasítások

### Kifejezések {j="kifejezések"}
A **kifejezés** ismert értékekből új értéket számol ki. Minden kifejezésnek van **értéke és típusa**. Részei:

- **operandusok:** az értékek, lásd az előző tételpontot
- **operátorok:** a műveleti jelek
- **zárójelek:** a végrehajtás sorrendjét szabják meg. Zárójel nélkül a **precedencia** (erősség) dönt: `3 + 4 * 2` értéke 11.

**Három alak:**

- infix: `3 * 5`
- prefix: `* 3 5`
- postfix: `3 5 *`

Az infixhez zárójel és precedencia kell, a másik kettő anélkül is egyértelmű.

### Utasítások {j="utasítások"}
- **Deklarációs utasítás:** a fordítónak szól, nem készül belőle gépi kód.
- **Végrehajtható utasítás:** ebből lesz a futó kód:
    - értékadás
    - hívás
    - ugrás
    - üres utasítás

### Vezérlési szerkezetek {j="vezérlési-szerkezetek"}
Ezek szabják meg a végrehajtás sorrendjét:

- **Elágazás:**
    - `if – else if – else`: feltétel szerint
    - `switch`: egy érték alapján több ág közül
- **Ciklus:**
    - `while`: **elöl tesztelő**, lehet, hogy egyszer sem fut le
    - `do–while`: **hátul tesztelő**, egyszer biztosan lefut
    - `for`: **előírt lépésszámú**
- **Vezérlésátadás:**
    - `break` (kilép)
    - `continue` (következő kör)
    - `return` (visszatér)

## Programegységek, paraméterkiértékelés, paraméterátadás, blokk

### Programegységek {j="programegységek"}
A programot kisebb, önálló részekre bontjuk, így átlátható és **újrafelhasználható**.

**Alprogram:** egyszer megírjuk, sokszor meghívjuk. Részei:

- **név**
- **formális paraméterlista**
- **törzs**
- **környezet** (az elérhető globális változók)

Két fajtája:

- **Eljárás:** elvégez valamit, nincs visszatérési értéke (`void`).
- **Függvény:** egy értéket ad vissza (`return`).

### Blokk {j="blokk"}
Másik programegység belsejében álló, határolt kódrész (pl. `{ … }`). **Nincs paramétere**, és ahol áll, ott hajtódik végre. Lehetnek saját, lokális változói.

### Csomag {j="csomag"}
Összetartozó típusok, változók, alprogramok gyűjteménye. Megvalósítja a bezárást.

### Formális és aktuális paraméter {j="paraméterkiértékelés-paraméteradás"}
- **Formális** paraméter: ami az alprogram fejében áll: `f(int a)`.
- **Aktuális** paraméter: amit híváskor beírunk: `f(5)`.

### Paraméterkiértékelés {j="paraméterkiértékelés"}
A kettő egymáshoz rendelése. Két módja van:

- **Sorrendi kötés:** az első az elsőhöz, a második a másodikhoz.
- **Név szerinti kötés:** megnevezzük, melyik paraméter mit kap: `f(b=2, a=1)`.

### Paraméterátadás {j="paraméterátadás"}
Hogyan jut át az adat a **hívó** és a **hívott** között:

- **Érték szerint:** a hívott **másolatot** kap; ha módosítja, az eredeti nem változik.
- **Cím szerint:** a memóriacímet kapja; a módosítás az **eredetit** változtatja meg.
- **Eredmény szerint:** a hívott a végén visszamásolja az eredményt a hívónak.
- **Név szerint:** a paraméter szövegszerűen behelyettesítődik, és minden használatkor újra kiértékelődik.

## Hatáskörkezelés, láthatóság {j="hatáskörkezelés-láthatóság"}
Egy név **hatásköre (scope)** a programszöveg azon része, ahol a név ugyanazt az eszközt jelenti. Szinonimája a **láthatóság**.

- **Lokális név:** az adott egységben deklaráltuk, csak ott látszik.
- **Globális név:** az adott egységen kívülről jön, belül is látszik.
- A hatáskör **befelé terjed, kifelé soha**: a függvény látja a külső változót, de a külvilág nem látja a függvényét.
- **Elfedés:** ha belül ugyanolyan néven deklarálunk valamit, ott a belső érvényes.
- **Statikus hatáskörkezelés:** a kód szerkezete alapján, fordításkor dől el (a legtöbb nyelv). [kiegészítés]{.kieg}
- **Dinamikus hatáskörkezelés:** a hívási lánc alapján, futáskor. [kiegészítés]{.kieg}

## Absztrakt adattípus, kivételkezelés

### Absztrakt adattípus {j="absztrakt-adattípus"}
Olyan típus, amelynél csak azt tudjuk, **mit** lehet vele csinálni, azt nem, hogy belül **hogyan** működik. Csak a megadott műveleteken (**interfészen**) át érhető el.

- Megvalósítja a **bezárást** és az **információrejtést**.
- Példa: verem `push` és `pop` művelettel; mindegy, hogy tömb vagy lista van mögötte.
- Előnye: biztonságosabb, és a belseje a használó kód módosítása nélkül cserélhető.

### Kivételkezelés {j="kivételkezelés"}
A **kivétel** olyan rendkívüli esemény, amely megszakítja a normál futást (nullával osztás, hiányzó fájl). A **kivételkezelés** lehetővé teszi, hogy ezt ne az operációs rendszer, hanem **a program** kezelje, összeomlás helyett.

```
try {
  // kockázatos kód
} catch (IOException e) {
  // mit tegyünk hiba esetén
} finally {
  // mindenképp lefut
}
```

- A **kivételkezelő** a kivétel bekövetkeztekor lép működésbe.
- Ha helyben nincs kezelő, a kivétel **továbbterjed a hívóhoz**.
- Kivételt mi is kiválthatunk (`throw`).
- Előnye: a hibakezelés elválik a program fő logikájától.
