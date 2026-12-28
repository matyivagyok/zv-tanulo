## Verziókezelés {j="verziókezelés-verziókezelő-rendszerek"}
- Egy adathalmaz (forráskód) változatainak együttes kezelése, párhuzamos munkához. A verziókezelő rendszerrel minden korábbi változat visszakereshető és összehasonlítható; commit, merge (konfliktus), branch.

## Szoftvertesztelés {j="szoftvertesztelési-alapfogalmak"}
- **ISTQB:** a minőség megállapítása, a meghibásodás kockázatának csökkentése; csak a hibák jelenlétét mutatja, a hiányukat nem.
- **7 alapelv:** jelenlét, nem hiány · kimerítő tesztelés lehetetlen · korai tesztelés megtérül · hibák csoportosulnak · kártevőirtó-paradoxon · környezetfüggő · hibamentesség tévhit.
- **Verifikáció:** követelményeknek megfelel-e; **validáció:** az ügyfél elvárásainak. **Error → bug → failure.**
- **Szintek:** egység → komponensintegrációs → rendszer → rendszerintegrációs → elfogadási (alfa, béta).
- **Típusok:** funkcionális / nem funkcionális · fehér / fekete dobozos · változással kapcsolatos (megerősítő, regressziós).

## Tervezési alapelvek: GoF, SOLID {j="objektum-orientált-tervezési-alapelvek"}
- **DRY, KISS, YAGNI;** laza csatoltság; **Demeter-törvény** (csak „ismerősökkel” beszélj).
- **GoF:** interfészre programozz, ne implementációra; objektum-összetétel az öröklődés előtt.
- **SOLID:** egy felelősség · nyitott bővítésre, zárt módosításra · Liskov-helyettesítés · interfészek szétválasztása · függőség az absztrakciótól.

## Függőség befecskendezés {j="függőség-befecskendezés"}
- Az IoC speciális esete, lazán csatolt kódért; konstruktorral, setterrel vagy interfésszel. Kiterjeszthető, karbantartható, tesztelhető.

## Minták {j="architektúrális-minták"}
- **Architekturális:** a rendszer alapszerkezete, pl. **MVC** (Model, View, Controller).
- **Tervezési:** létrehozási, szerkezeti, viselkedési (GoF).

## Szabad szoftver, licencek {j="szabad-és-nem-szabad-szoftverek-licenszek-chatgpt"}
- **Szabad:** futtatás, tanulmányozás és módosítás, terjesztés, közreműködés (GPL, MIT, Apache). **Nem szabad:** zárt forráskód, korlátozott használat (EULA, SaaS).
