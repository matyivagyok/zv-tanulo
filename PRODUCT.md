# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Elsősorban Matyi, aki a 2027. január 5-i informatikus záróvizsgára (ZV) készül. Az oldal nyilvános (zv.karancsi.eu), így évfolyamtársak is használhatják, és a ZV után Matyi valószínűleg továbbadja későbbi évfolyamoknak.

A vizsga tételhúzós: két lapot kell húzni (egyet az I. részből, rajta a tétel két felével, pl. I-3.1 és I-3.2, és egyet a II. részből), és a húzott tételeket papírra kell kidolgozni, leírni. A tanulás célja tehát az, hogy minden tétel anyagát fejből, összefüggően le tudja írni. Telefonon és laptopon egyaránt tanul vele.

## Product Purpose

A teljes ZV jegyzet (egyetlen nagy Word fájl) tételekre bontva, szó szerint, böngészőből olvasható formában, tételenkénti haladáskövetéssel. Siker: a vizsga napjára minden tétel „tudom” állapotban van, és a felhasználó mindig tudja, mi a következő átnézendő tétel.

## Positioning

Ez nem általános jegyzetoldal vagy flashcard-app, hanem egy konkrét vizsga konkrét tételsora, a saját jegyzet változatlan szövegével, a tételhúzós vizsgához igazított követéssel (melyik tétel mennyire megy, mikor ismételtem utoljára, mit vegyek át most).

## Operating Context

- Tanulás laptopon (hosszabb olvasás) és telefonon (bármikor elővehető átnézés).
- Vizsga: két lap húzása, egy az I. részből (két féltétel, pl. I-3.1 + I-3.2) és egy a II. részből; kb. 1 óra a kidolgozásra papíron. (Matyi megerősítette, 2026-12-16.)
- Tételstruktúra: I. rész 1.1–8.2 (x.1 matematika, x.2 elméleti informatika; az I-6.1 a gépelt jegyzetből hiányzott, Vajda Máté kézírásos jegyzetéből pótolva), II. rész 1–8 (adatbázisok, programozási nyelvek, OOP, operációs rendszerek, verziókezelés/tesztelés, módszertanok, web, hálózatok). Az „I./II. rész” elnevezés nem hivatalos, csak a két jegyzetblokkot különbözteti meg.
- Ismétlés a vizsgáig egyre sűrűbben; a főoldalon visszaszámláló van a vizsga napjáig.

## Capabilities and Constraints

- Tétellista állapottal (nem olvastam / olvastam / tudom), ismétlésszámlálóval, utolsó pozíció megjegyzésével és „Mit vegyek át most?” ajánlással.
- Haladás localStorage-ban, opcionális szinkronkóddal több eszköz között (Cloudflare Worker + KV, regisztráció nélkül).
- Statikus oldal: `public/`, a tartalom `content/tetelek/*.docx`-ből generálódik (`scripts/build_content.py`, pandoc, képletek MathML-ként, képek, táblázatok).
- A tételek szövege a jegyzetből változatlan; nem írjuk át, nem javítjuk, a jegyzet vicces megjegyzései is maradnak.
- Nehézségi becslés tételenként (nehéz / közepes / könnyebb, a jegyzet terjedelméből, képleteiből, fogalomsűrűségéből és tételpontjaiból), tételenként felülírható; csak címke és rendezés, az ajánlást nem befolyásolja.
- Sötét mód és mobilnézet követelmény.
- Kártyás (flashcard) ismétlés későbbre halasztva, nincs döntés.

## Brand Commitments

- Magyar nyelvű felület, közvetlen, tegező hangnem.
- Ne legyen „AI-szagú”: nincs lila gradiens, emoji-díszítés, generikus árnyékos kártyás elrendezés.

## Evidence on Hand

- A teljes tartalom: 23 tétel a `content/tetelek/` mappában, plusz `00_Tételjegyzék.md` a tételcímekkel és pontokkal.
- Nincs felhasználói visszajelzés, statisztika vagy ajánlás; ilyet ne találjunk ki.

## Product Principles

1. **Olvashatóság mindenekelőtt.** A szöveg hosszú, képletes, táblázatos; a felület ennek olvasását szolgálja, mindkét képernyőméreten.
2. **Gyorsan átnézhető.** Egy tétel szerkezete és pontjai ránézésre áttekinthetők legyenek, mert a cél a fejből való leírás.
3. **A jegyzet szent.** A tartalom szó szerint marad; a felület csak keretez és követ.
4. **Mindig legyen világos a következő lépés.** A haladás és az ajánlás egy pillantásból megmondja, mit kell még átvenni a vizsgáig.
5. **Túlélje a vizsgát.** Évfolyamtársak és későbbi évfolyamok is használhassák, magyarázat és fiók nélkül.

## Accessibility & Inclusion

Jól olvasható szövegméret és kontraszt világos és sötét módban; telefonon is kényelmes olvasás. Formális szabványt nem rögzítettünk.
