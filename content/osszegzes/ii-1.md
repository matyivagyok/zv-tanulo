## Adatbázis, DBMS {j="fogalmak"}
- **Adatbázis:** logikailag összefüggő, jelentéssel bíró adatok összessége; a **kisvilág** a modellezett valóságrész. **DBMS:** adatbázisok létrehozását, karbantartását támogató szoftver; adatbázisrendszer = DBMS + adatok.
- **Adatmodell:** szerkezet, műveletek, megszorítások; koncepcionális, implementációs (pl. relációs), fizikai.

## DBMS jellemzői {j="dbms-jellemzői"}
- **Háromséma-architektúra:** belső (tárolás), koncepcionális (teljes szerkezet), külső (felhasználói nézetek). **Adatfüggetlenség:** logikai és fizikai.
- Architektúra: centralizált, két- és háromrétegű kliens–szerver.

## Egyed, tulajdonság, kapcsolat {j="egyed-tulajdonság-kapcsolat-fogalma-tulajdonságai"}
- **Egyed:** a modellezett valóság eleme; **tulajdonság:** lényeges jellemzője; **kapcsolat:** egyedtípusok viszonya (típus és előfordulás, Bachman).
- Tulajdonság: atomi / összetett, egy- / többértékű, tárolt / származtatott, NULL. Kapcsolat: foka, számossága (1:1, 1:N, M:N), szorossága.

## Relációs, objektum-relációs, NoSQL {j="relációs-adatbázisok-jellemzése"}
- **Relációs:** a reláció rekordok halmaza, $r(R) \subseteq dom(A_1) \times \dots \times dom(A_n)$; kulcs, szuperkulcs; megszorítások (tartomány, kulcs, NULL, egyed- és hivatkozási integritás).
- **Objektum-relációs:** RDBMS + OOP; objektum = állapot + viselkedés, OID-vel, perzisztens; SQL-ben UDT (`CREATE TYPE`), öröklés `UNDER`-rel.
- **NoSQL:** **CAP-tétel** (konzisztencia, rendelkezésre állás, partíciótűrés: legfeljebb kettő); kulcs–érték, oszlopcsalád, dokumentum, gráf; alkalmazásorientált modellezés, denormalizáció.

## Funkcionális függés {j="funkcionális-függés"}
- $X \to Y$: ha két rekord $X$-en megegyezik, $Y$-on is. Szabályok: reflexivitás, augmentivitás, tranzitivitás (helyes és teljes), plusz dekompozíció, additivitás, pszeudotranzitivitás.

## Tervezés, ER-modell {j="koncepcionális-adatbázis-tervezés"}
- Kisvilág és igények → koncepcionális modell → logikai séma → fizikai séma.
- **Gyenge egyedtípus:** nincs saját kulcsa, csak részleges kulcsa. Leképezés: egyedtípusok, 1:1 / 1:N / M:N kapcsolatok, többértékű attribútum, N-ed fokú kapcsolat.

## SQL {j="ddl-dml-dcl"}
- **DDL** (séma), **DML** (lekérdezés, módosítás), **DCL** (GRANT / REVOKE).
- `SELECT * FROM R WHERE …`; összekapcsolás: `NATURAL JOIN`, `INNER JOIN … USING(ID)`.
