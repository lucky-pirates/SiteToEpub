# Ručné testovanie

## Automatizovaná časť

`test/harness.html` prevedie celý reťazec (Readability → XHTML → EPUB → ZIP)
priamo v prehliadači, bez rozšírenia. Stránka sa musí načítať cez HTTP, lebo
používa ES moduly.

```bash
python -m http.server 8777 --bind 127.0.0.1
```

Potom otvor `http://127.0.0.1:8777/test/harness.html` a v konzole spusti:

```js
const r = await runTest();                              // predvolene po slovensky
const en = await runTest({ uiLanguage: 'en' });          // iný jazyk rozhrania
const tr = await runTest({ translate: true, translateTo: 'en' });  // aj s prekladom

r.meta;    // metadáta, počet blokov na preklad a veľkosť knihy
r.xhtml;   // vyčistené XHTML kapitoly
r.epub;    // hotová kniha v base64
```

Ak v prehliadači Translator API nie je, harness si podstrčí náhradu, ktorá pred
každý blok pridá `[jazyk]`. Testuje sa tým vlastný kód, nie kvalita modelu.
Ak Translator API je a model ešte nie je stiahnutý, `runTest` môže dlho čakať —
vtedy si náhradu podstrč ručne:

```js
globalThis.Translator = {
  availability: async () => 'available',
  create: async ({ targetLanguage }) => ({
    translate: async (text) => `[${targetLanguage}] ${text}`,
    destroy() {},
  }),
};
```

`test/pages/hostile.html` je útočná vzorka: stránka sa snaží prepašovať si do
knihy vlastný atribút podvrhnutím zástupného reťazca. Spusti ju so zapnutým
prekladom a v `r.xhtml` nesmie byť žiadny atribút `onload`, `onerror` ani iná
podvrhnutá dvojica — jediné atribúty majú byť `class`, `src` a `alt`.

`test/pages/paged1.html` overuje nasledovanie stránkovania — má `rel="next"`
na druhú stranu a tá odkazuje na neexistujúcu tretiu, takže sa otestuje aj
zastavenie na chybe.

## Scenáre na preklikanie v Edge

Rozšírenie načítaj cez `edge://extensions` → Vývojársky režim → Načítať rozbalené.

| # | Scenár | Čo má nastať |
|---|---|---|
| 1 | Dlhý článok na spravodajskom webe | ikona farebná, `Ctrl+Shift+E` uloží EPUB, notifikácia hlási 1 kapitolu |
| 2 | Článok s obrázkami | obrázky sú v knihe, počet sedí s notifikáciou |
| 3 | Stránkovaný článok (`?page=1`) | viac kapitol, obsah v čítačke má správne poradie |
| 4 | Domovská stránka portálu | ikona šedá a neaktívna |
| 5 | `edge://settings` | ikona šedá, skratka ohlási, že stránku nemožno spracovať |
| 6 | Článok v angličtine | `dc:language` v knihe je `en` |
| 7 | Nastavenia → vybraný priečinok | súbor pristane v ňom, nie v Stiahnuté |
| 8 | Priečinok vymazaný z disku | uloží sa do Stiahnuté a notifikácia to povie |
| 9 | Dva rýchle stlačenia skratky | druhé sa ignoruje, nevzniknú dva súbory |
| 10 | Šablóna názvu `{site} - {title}` | názov súboru sa riadi šablónou |
| 11 | Klik na ikonu | otvorí sa okno s políčkom prekladu a tlačidlom *Vytvoriť EPUB* |
| 12 | Okno na stránke bez článku | tlačidlo je neaktívne s vysvetlením, *Nastavenia* fungujú |
| 11a | Zaškrtnúť preklad a potvrdiť | kniha je preložená, aj keď bol preklad v nastaveniach vypnutý |
| 11b | Odškrtnúť preklad a potvrdiť | kniha je v origináli, aj keď bol preklad v nastaveniach zapnutý |
| 11c | Znova otvoriť okno | políčko je v stave, v akom si naposledy potvrdil |
| 11e | Prepnúť políčko a okno zavrieť bez potvrdenia | nastavenie sa nezmenilo |
| 11f | Bez prekladača: potvrdiť, keď bol preklad v nastaveniach zapnutý | uložená voľba zostane zapnutá, notifikácia ohlási neúspešný preklad |
| 11d | Prepnúť klik na ikonu na „rovno uloží“ | klik ukladá bez okna, podľa nastavení |
| 13 | Prepnúť jazyk rozhrania na poľštinu | nastavenia, menu aj notifikácie sú po poľsky |
| 14 | Zapnúť preklad do angličtiny na slovenskom článku | prvé spustenie stiahne model (percentá na odznaku), kniha je po anglicky, `dc:language` je `en` |
| 15 | Preklad na stránke, ktorá je už v cieľovom jazyku | preklad sa preskočí, notifikácia to povie |
| 16 | Preklad v staršom Edge bez Translator API | nastavenia to napíšu červeným, kniha sa uloží v origináli |
| 17 | Otvoriť nastavenia prvý raz | ponuka „Prekladať do“ sa naplní zo zoznamu prehliadača, pod ňou je počet a dátum |
| 18 | Otvoriť nastavenia druhý raz | zoznam je hneď, z odloženej kópie, bez čakania |
| 19 | Tlačidlo „Zistiť zoznam znova“ | zobrazí priebeh a zoznam sa obnoví |
| 20 | Prepnúť jazyk rozhrania | názvy jazykov v ponuke sa prepíšu a prezoradia |
| 21 | Článok na Substacku | obrázky sú v knihe — Substack ich balí do `<picture>` |

## Kontrola knihy

Hotový EPUB otvor v Calibre alebo Apple Books a pozri sa na:

- iniciálu na prvom odstavci kapitoly,
- citácie so zeleným ľavým rámikom,
- riadkovanie 1.76 a serifové písmo,
- obsah (nav) so všetkými kapitolami,
- titulnú stranu so zdrojovou adresou,
- pri preklade poznámku na titulnej strane, odkiaľ a kam sa prekladalo.

Štrukturálnu platnosť overí `epubcheck`, ak ho máš po ruke.
