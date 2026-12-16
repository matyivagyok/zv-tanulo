## Verziókezelés, verziókezelő rendszerek {#verziókezelés-verziókezelő-rendszerek}
- **Verziókezelés:** egy adathalmaz változatainak együttes kezelése; szoftvernél a forráskód módosításainak tárolása, menedzselése (többen, párhuzamosan dolgoznak).
- **Verziókezelő rendszer:** minden állomány minden korábbi változata visszakereshető, két változat összehasonlítható. Commit, merge (lehet konfliktus), branch.

## Szoftvertesztelés {#szoftvertesztelési-alapfogalmak}
- **Fogalom (ISTQB):** a minőség megállapítása, a működés közbeni meghibásodás kockázatának csökkentése. Csak a hibák jelenlétét mutatja meg, a hiányukat nem.
- **7 alapelv:** jelenlét, nem hiány · kimerítő tesztelés lehetetlen · korai tesztelés megtérül · hibák csoportosulnak · kártevőirtó-paradoxon · környezetfüggő · hibamentesség tévhit.
- **V & V:** verifikáció = a követelményeknek megfelel-e; validáció = az ügyfél elvárásainak megfelel-e.
- **Error → bug → failure:** emberi tévedés → tökéletlenség a munkatermékben → meghibásodás működés közben.
- **Teszteset:** előfeltételek, bemenetek, tevékenységek, elvárt eredmények, utófeltételek; magas szintű = absztrakt, alacsony szintű = konkrét.
- **Folyamat:** tervezés, felügyelet, elemzés, tesztdizájn, megvalósítás, végrehajtás, lezárás.
- **Szintek:** egység → komponensintegrációs → rendszer → rendszerintegrációs → elfogadási (alfa: a fejlesztőnél, béta: a felhasználónál).
- **Típusok:** funkcionális / nem funkcionális (használhatóság, teljesítmény, biztonság) · fehér dobozos / fekete dobozos · változással kapcsolatos (megerősítő, regressziós).

## OO tervezési alapelvek: GoF, SOLID {#objektum-orientált-tervezési-alapelvek}
- **DRY** (ismétlés: kényszerített, nem szándékos, türelmetlen, fejlesztők közötti) · **KISS** · **YAGNI**.
- **Csatoltság:** laza = kiterjeszthető, párhuzamosan fejleszthető; szoros = bonyolultabb, nehezebben karbantartható.
- **Demeter:** O objektum M metódusa csak O, O adattagjai, M argumentumai, az M-ben létrehozott és a globális objektumok tagjait használhatja.
- **GoF:** interfészre programozz, ne implementációra; objektum-összetétel az öröklődés előtt (öröklés: fordítási idejű, egyszerű, de sértheti az egységbezárást; összetétel: futási idejű, cserélhető, de sok objektum).
- **SOLID:** **S** egy ok a változásra · **O** nyitott bővítésre, zárt módosításra · **L** az altípus helyettesítheti az őstípust · **I** ne függjön nem használt metódustól (vastag interfész) · **D** absztrakciótól függjön, ne részlettől.

## Függőség befecskendezés {#függőség-befecskendezés}
- Az IoC speciális esete; cél a lazán csatolt kód. Fogalmak: függőség, függő, objektumgráf, befecskendezés, DI konténer (vagy tiszta DI).
- Típusok: konstruktorral, setterrel, interfésszel. Előny: kiterjeszthetőség, karbantarthatóság, tesztelhetőség.

## Architekturális és tervezési minták {#architektúrális-minták}
- **Architekturális minta:** a rendszer alapszerkezete. **MVC:** Model = üzleti logika, View = megjelenítés, Controller = fogadja az inputot; a UI a modell változtatása nélkül cserélhető.
- **Tervezési minta:** középszintű, nyelvfüggetlen. GoF szerint: létrehozási, szerkezeti, viselkedési.

## Szabad és nem szabad szoftverek, licencek {#szabad-és-nem-szabad-szoftverek-licenszek-chatgpt}
- **Szabad:** négy szabadság: futtatás, tanulmányozás és módosítás, terjesztés, közreműködés. Licenc: GPL, MIT, Apache.
- **Nem szabad:** zárt forráskód, használati korlátozás, terjesztés tilalma. Licenc: EULA, SaaS.
