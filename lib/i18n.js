// Vlastný slovníček. chrome.i18n sa riadi jazykom prehliadača a nedá sa
// prepnúť za behu, takže výber jazyka v nastaveniach si vyžaduje toto.
//
// Hlášky, ktoré hovoria o prehliadači, majú {browser} a {version} — dopĺňa ich
// lib/browser.js, nech rozšírenie v Chrome nehovorí o Edge.

import { browserInfo } from './browser.js';

// Dopĺňa sa do každej hlášky, nech o prehliadači nemusí vedieť každé volanie.
const BROWSER = browserInfo();
const GLOBALS = {
  browser: BROWSER.name,
  version: BROWSER.translatorSince,
  url: BROWSER.shortcutsUrl,
};

export const LANGUAGES = [
  { code: 'sk', label: 'Slovenčina' },
  { code: 'en', label: 'English' },
  { code: 'pl', label: 'Polski' },
];

export const LANGUAGE_CODES = LANGUAGES.map((language) => language.code);

const MESSAGES = {
  sk: {
    'ui.lede':
      'Skratka {shortcut} alebo klik na ikonu uloží otvorenú stránku ako EPUB. Skratka sa dá zmeniť na {url}.',
    'ui.saved': 'Uložené',

    'sec.language': 'Jazyk',
    'lbl.uiLanguage': 'Jazyk rozhrania',
    'opt.auto': 'Podľa prehliadača',
    'hint.uiLanguage':
      'Názov a popis rozšírenia v zozname rozšírení sa riadi jazykom prehliadača, tento výber platí pre okno nastavení, menu a hlásenia.',

    'sec.click': 'Klik na ikonu',
    'lbl.clickSave': 'Rovno uloží stránku ako EPUB',
    'lbl.clickMenu': 'Otvorí okno s voľbou prekladu a potvrdením',
    'hint.click': 'Klávesová skratka ukladá vždy rovno, bez ohľadu na túto voľbu.',

    'sec.target': 'Kam ukladať',
    'opt.downloads': 'Podpriečinok v Stiahnuté',
    'lbl.subfolder': 'Podpriečinok',
    'hint.subfolder': 'Prázdne pole uloží priamo do Stiahnuté.',
    'opt.folder': 'Vybraný priečinok na disku',
    'btn.pick': 'Vybrať priečinok…',
    'btn.forget': 'Zabudnúť',
    'folder.none': 'nie je vybraný',
    'folder.named': 'priečinok',
    'hint.folder':
      'Ak {browser} povolenie k priečinku odvolá, súbor sa uloží do Stiahnuté a dozvieš sa to v notifikácii.',
    'hint.folderLost': 'Povolenie k priečinku už neplatí — vyber ho, prosím, znova.',
    'hint.noPicker': 'Tento prehliadač neponúka výber priečinka. Použi ukladanie do Stiahnuté.',
    'msg.noPermission': 'Bez povolenia na zápis',

    'sec.filename': 'Názov súboru',
    'lbl.template': 'Šablóna',
    'hint.templateVars': 'Premenné:',
    'hint.preview': 'Ukážka: {name}',
    'sample.title': 'Ako sa piekol chlieb',
    'sample.author': 'Jana Nováková',

    'sec.scope': 'Rozsah',
    'lbl.follow': 'Nasledovať stránkovanie a poskladať kapitoly',
    'hint.follow':
      'Heuristika na časti webov zlyhá. Počet uložených kapitol vždy uvidíš v notifikácii.',
    'lbl.maxPages': 'Najviac strán',
    'lbl.images': 'Vkladať obrázky do knihy',
    'lbl.maxImage': 'Najväčší obrázok (MB)',
    'hint.maxImage': 'Väčšie obrázky sa vynechajú. Nula vypne obmedzenie.',

    'sec.translate': 'Preklad',
    'lbl.translate': 'Preložiť obsah pred uložením',
    'lbl.translateTo': 'Prekladať do',
    'hint.translate':
      'Preklad beží priamo v prehliadači {browser} na tvojom počítači, text nikam neodchádza. Model sa pri prvom použití stiahne.',
    'hint.translateLossy':
      'Prekladá sa po odstavcoch, aby text dával zmysel. Kurzíva a odkazy vnútri preloženého odstavca sa stratia.',
    'hint.translateMissing':
      'Tvoja verzia prehliadača ešte nemá zabudovaný prekladač (treba {browser} {version} alebo novší). Preklad sa preskočí a kniha sa uloží v pôvodnom jazyku.',
    'hint.langSource':
      'Zoznam pochádza priamo z prehliadača. Model pre dvojicu jazykov sa stiahne sám pri prvom použití — v nastaveniach prehliadača sa nič neinštaluje. Ak jazyk v zozname chýba, tvoja verzia ho zatiaľ nevie a pomôže aktualizácia prehliadača.',
    'btn.refreshLangs': 'Zistiť zoznam znova',
    'lang.probing': 'Zisťujem, ktoré jazyky prehliadač zvláda… ({done}/{total})',
    'lang.found': 'Z prehliadača: {list}, zistené {date}.',
    'lang.fallback': 'Zoznam sa nepodarilo zistiť, ponúkam základné jazyky.',
    'plural.languages': ['jazyk', 'jazyky', 'jazykov'],

    'sec.type': 'Sadzba',
    'lbl.colors': 'Farby ako v referencii (papierové pozadie, zelené akcenty)',
    'hint.colors': 'Vypni, ak čítačka presadzuje vlastnú tému a farby prekážajú.',
    'lbl.justify': 'Zarovnať text do bloku',
    'lbl.dropcap': 'Iniciála na začiatku kapitoly',

    'sec.notify': 'Hlásenia',
    'lbl.notify': 'Notifikácia po uložení',
    'hint.badges':
      'Odznak na ikone sa zobrazuje vždy: … pracujem, ✓ hotovo, ! chyba.',

    'popup.translate': 'Preložiť do jazyka: {language}',
    'popup.noTranslator': 'Tento prehliadač nemá zabudovaný prekladač (treba {browser} {version}+).',
    'popup.run': 'Vytvoriť EPUB',
    'popup.options': 'Nastavenia rozšírenia',
    'popup.noArticle': 'Na tejto stránke nevidím článok',

    'action.title': 'Uložiť stránku ako EPUB',
    'action.noArticle': 'SiteToEpub — na tejto stránke nevidím článok',

    'book.contents': 'Obsah',
    'book.titlepage': 'Titulná strana',
    'book.chapter': 'Kapitola {n}',
    'book.page': 'Strana {n}',
    'book.savedOn': 'Uložené {date}',
    'book.untitled': 'Bez názvu',
    'book.translated': 'Preložené {from} do {to} priamo v prehliadači.',
    'lang.unknownFrom': 'z jazyka {name}',
    'lang.unknownTo': 'jazyka {name}',
    'plural.chapters': ['kapitola', 'kapitoly', 'kapitol'],
    'plural.images': ['obrázok', 'obrázky', 'obrázkov'],

    'notif.saved': 'Uložené: {name}',
    'notif.error': 'SiteToEpub — chyba',
    'notif.noArticle': 'Na tejto stránke som nenašiel článok.',
    'notif.cantProcess': 'Túto stránku sa nedá spracovať.',
    'notif.fallback': 'Do vybraného priečinka sa nedalo zapísať ({reason}).',
    'notif.translateFailed': 'Preklad sa nepodaril ({reason}), ukladám pôvodný text.',
    'notif.translateSameLang': 'Stránka je už v cieľovom jazyku, preklad som preskočil.',
    'reason.noApi': 'prehliadač nemá zabudovaný prekladač',
    'reason.noPair': 'táto dvojica jazykov nie je podporovaná',
    'reason.failed': 'prekladač skončil s chybou',

    'note.loop': 'Stránkovanie sa zacyklilo, zastavil som ho.',
    'note.fetchFailed': 'Ďalšiu stranu sa nepodarilo stiahnuť ({detail}).',
    'note.noArticle': 'Ďalšia strana neobsahovala článok, skončil som.',
    'note.sameContent': 'Ďalšia strana mala rovnaký obsah, skončil som.',
    'note.limit': 'Zastavil som na limite {n} strán.',
  },

  en: {
    'ui.lede':
      'Press {shortcut} or click the icon to save the current page as an EPUB. The shortcut can be changed at {url}.',
    'ui.saved': 'Saved',

    'sec.language': 'Language',
    'lbl.uiLanguage': 'Interface language',
    'opt.auto': 'Follow the browser',
    'hint.uiLanguage':
      'The extension name and description in the extensions list follow the browser language; this setting covers the options window, the menu and notifications.',

    'sec.click': 'Clicking the icon',
    'lbl.clickSave': 'Saves the page as an EPUB right away',
    'lbl.clickMenu': 'Opens a window with the translation choice and a confirm button',
    'hint.click': 'The keyboard shortcut always saves directly, regardless of this setting.',

    'sec.target': 'Where to save',
    'opt.downloads': 'Subfolder in Downloads',
    'lbl.subfolder': 'Subfolder',
    'hint.subfolder': 'Leave empty to save straight into Downloads.',
    'opt.folder': 'A folder you pick',
    'btn.pick': 'Pick a folder…',
    'btn.forget': 'Forget',
    'folder.none': 'none picked',
    'folder.named': 'folder',
    'hint.folder':
      'If {browser} revokes access to the folder, the book goes to Downloads instead and the notification says so.',
    'hint.folderLost': 'Access to the folder has expired — please pick it again.',
    'hint.noPicker': 'This browser has no folder picker. Use the Downloads option.',
    'msg.noPermission': 'Write permission denied',

    'sec.filename': 'File name',
    'lbl.template': 'Template',
    'hint.templateVars': 'Variables:',
    'hint.preview': 'Example: {name}',
    'sample.title': 'How the bread was baked',
    'sample.author': 'Jane Novak',

    'sec.scope': 'Scope',
    'lbl.follow': 'Follow pagination and build chapters',
    'hint.follow':
      'The heuristic fails on some sites. The notification always tells you how many chapters were saved.',
    'lbl.maxPages': 'Page limit',
    'lbl.images': 'Embed images in the book',
    'lbl.maxImage': 'Largest image (MB)',
    'hint.maxImage': 'Bigger images are skipped. Zero removes the limit.',

    'sec.translate': 'Translation',
    'lbl.translate': 'Translate the content before saving',
    'lbl.translateTo': 'Translate into',
    'hint.translate':
      'Translation runs inside {browser} on your own machine; the text never leaves it. The model downloads on first use.',
    'hint.translateLossy':
      'Text is translated paragraph by paragraph so it reads well. Italics and links inside a translated paragraph are lost.',
    'hint.translateMissing':
      'Your browser does not have the built-in translator yet ({browser} {version} or newer is needed). Translation is skipped and the book is saved in its original language.',
    'hint.langSource':
      'The list comes from the browser itself. The model for a language pair downloads on first use — nothing is installed in the browser settings. If a language is missing, your version does not support it yet and updating the browser helps.',
    'btn.refreshLangs': 'Check the list again',
    'lang.probing': 'Checking which languages the browser handles… ({done}/{total})',
    'lang.found': 'From the browser: {list}, checked {date}.',
    'lang.fallback': 'Could not read the list, offering the basic languages.',
    'plural.languages': ['language', 'languages'],

    'sec.type': 'Typography',
    'lbl.colors': 'Colours as in the reference (paper background, green accents)',
    'hint.colors': 'Turn off if your reader forces its own theme and the colours get in the way.',
    'lbl.justify': 'Justify the text',
    'lbl.dropcap': 'Drop cap at the start of a chapter',

    'sec.notify': 'Messages',
    'lbl.notify': 'Notification after saving',
    'hint.badges': 'The icon badge always shows: … working, ✓ done, ! error.',

    'popup.translate': 'Translate into: {language}',
    'popup.noTranslator': 'This browser has no built-in translator ({browser} {version}+ needed).',
    'popup.run': 'Create EPUB',
    'popup.options': 'Extension settings',
    'popup.noArticle': 'No article found on this page',

    'action.title': 'Save this page as an EPUB',
    'action.noArticle': 'SiteToEpub — no article found on this page',

    'book.contents': 'Contents',
    'book.titlepage': 'Title page',
    'book.chapter': 'Chapter {n}',
    'book.page': 'Page {n}',
    'book.savedOn': 'Saved on {date}',
    'book.untitled': 'Untitled',
    'book.translated': 'Translated {from} into {to} inside the browser.',
    'lang.unknownFrom': 'from {name}',
    'lang.unknownTo': '{name}',
    'plural.chapters': ['chapter', 'chapters'],
    'plural.images': ['image', 'images'],

    'notif.saved': 'Saved: {name}',
    'notif.error': 'SiteToEpub — error',
    'notif.noArticle': 'No article found on this page.',
    'notif.cantProcess': 'This page cannot be processed.',
    'notif.fallback': 'Could not write to the chosen folder ({reason}).',
    'notif.translateFailed': 'Translation failed ({reason}), saving the original text.',
    'notif.translateSameLang': 'The page is already in the target language, translation skipped.',
    'reason.noApi': 'the browser has no built-in translator',
    'reason.noPair': 'this language pair is not supported',
    'reason.failed': 'the translator returned an error',

    'note.loop': 'The pagination started looping, so I stopped.',
    'note.fetchFailed': 'Could not download the next page ({detail}).',
    'note.noArticle': 'The next page had no article, so I stopped.',
    'note.sameContent': 'The next page repeated the same content, so I stopped.',
    'note.limit': 'Stopped at the limit of {n} pages.',
  },

  pl: {
    'ui.lede':
      'Skrót {shortcut} lub kliknięcie ikony zapisuje otwartą stronę jako EPUB. Skrót zmienisz na {url}.',
    'ui.saved': 'Zapisano',

    'sec.language': 'Język',
    'lbl.uiLanguage': 'Język interfejsu',
    'opt.auto': 'Według przeglądarki',
    'hint.uiLanguage':
      'Nazwa i opis rozszerzenia na liście rozszerzeń zależą od języka przeglądarki; to ustawienie dotyczy okna ustawień, menu i powiadomień.',

    'sec.click': 'Kliknięcie ikony',
    'lbl.clickSave': 'Od razu zapisuje stronę jako EPUB',
    'lbl.clickMenu': 'Otwiera okno z wyborem tłumaczenia i przyciskiem potwierdzenia',
    'hint.click': 'Skrót klawiszowy zawsze zapisuje od razu, niezależnie od tego ustawienia.',

    'sec.target': 'Gdzie zapisywać',
    'opt.downloads': 'Podfolder w Pobranych',
    'lbl.subfolder': 'Podfolder',
    'hint.subfolder': 'Puste pole zapisze prosto do Pobranych.',
    'opt.folder': 'Wybrany folder na dysku',
    'btn.pick': 'Wybierz folder…',
    'btn.forget': 'Zapomnij',
    'folder.none': 'nie wybrano',
    'folder.named': 'folder',
    'hint.folder':
      'Jeśli {browser} cofnie dostęp do folderu, książka trafi do Pobranych, a powiadomienie o tym poinformuje.',
    'hint.folderLost': 'Dostęp do folderu wygasł — wybierz go ponownie.',
    'hint.noPicker': 'Ta przeglądarka nie ma wyboru folderu. Użyj zapisu do Pobranych.',
    'msg.noPermission': 'Brak zgody na zapis',

    'sec.filename': 'Nazwa pliku',
    'lbl.template': 'Szablon',
    'hint.templateVars': 'Zmienne:',
    'hint.preview': 'Przykład: {name}',
    'sample.title': 'Jak pieczono chleb',
    'sample.author': 'Janina Nowak',

    'sec.scope': 'Zakres',
    'lbl.follow': 'Podążać za stronicowaniem i tworzyć rozdziały',
    'hint.follow':
      'Heurystyka na części stron zawodzi. Liczbę zapisanych rozdziałów zawsze zobaczysz w powiadomieniu.',
    'lbl.maxPages': 'Najwyżej stron',
    'lbl.images': 'Osadzać obrazy w książce',
    'lbl.maxImage': 'Największy obraz (MB)',
    'hint.maxImage': 'Większe obrazy zostaną pominięte. Zero wyłącza limit.',

    'sec.translate': 'Tłumaczenie',
    'lbl.translate': 'Przetłumaczyć treść przed zapisem',
    'lbl.translateTo': 'Tłumaczyć na',
    'hint.translate':
      'Tłumaczenie działa w przeglądarce {browser} na twoim komputerze, tekst nigdzie nie wychodzi. Model pobiera się przy pierwszym użyciu.',
    'hint.translateLossy':
      'Tekst tłumaczy się akapitami, żeby miał sens. Kursywa i odnośniki wewnątrz przetłumaczonego akapitu przepadają.',
    'hint.translateMissing':
      'Twoja wersja przeglądarki nie ma jeszcze wbudowanego tłumacza (potrzebny {browser} {version} lub nowszy). Tłumaczenie zostanie pominięte, a książka zapisana w oryginale.',
    'hint.langSource':
      'Lista pochodzi wprost z przeglądarki. Model dla pary języków pobiera się sam przy pierwszym użyciu — w ustawieniach przeglądarki nic się nie instaluje. Jeśli języka brakuje, twoja wersja go jeszcze nie obsługuje i pomoże aktualizacja przeglądarki.',
    'btn.refreshLangs': 'Sprawdź listę ponownie',
    'lang.probing': 'Sprawdzam, które języki obsługuje przeglądarka… ({done}/{total})',
    'lang.found': 'Z przeglądarki: {list}, sprawdzono {date}.',
    'lang.fallback': 'Nie udało się odczytać listy, proponuję podstawowe języki.',
    'plural.languages': ['język', 'języki', 'języków'],

    'sec.type': 'Skład',
    'lbl.colors': 'Kolory jak w referencji (papierowe tło, zielone akcenty)',
    'hint.colors': 'Wyłącz, jeśli czytnik narzuca własny motyw i kolory przeszkadzają.',
    'lbl.justify': 'Wyjustować tekst',
    'lbl.dropcap': 'Inicjał na początku rozdziału',

    'sec.notify': 'Komunikaty',
    'lbl.notify': 'Powiadomienie po zapisaniu',
    'hint.badges': 'Plakietka na ikonie zawsze pokazuje: … pracuję, ✓ gotowe, ! błąd.',

    'popup.translate': 'Przetłumacz na język: {language}',
    'popup.noTranslator': 'Ta przeglądarka nie ma wbudowanego tłumacza (potrzebny {browser} {version}+).',
    'popup.run': 'Utwórz EPUB',
    'popup.options': 'Ustawienia rozszerzenia',
    'popup.noArticle': 'Na tej stronie nie widzę artykułu',

    'action.title': 'Zapisz stronę jako EPUB',
    'action.noArticle': 'SiteToEpub — na tej stronie nie widzę artykułu',

    'book.contents': 'Spis treści',
    'book.titlepage': 'Strona tytułowa',
    'book.chapter': 'Rozdział {n}',
    'book.page': 'Strona {n}',
    'book.savedOn': 'Zapisano {date}',
    'book.untitled': 'Bez tytułu',
    'book.translated': 'Przetłumaczone {from} na {to} wewnątrz przeglądarki.',
    'lang.unknownFrom': 'z języka {name}',
    'lang.unknownTo': 'język {name}',
    'plural.chapters': ['rozdział', 'rozdziały', 'rozdziałów'],
    'plural.images': ['obraz', 'obrazy', 'obrazów'],

    'notif.saved': 'Zapisano: {name}',
    'notif.error': 'SiteToEpub — błąd',
    'notif.noArticle': 'Nie znalazłem artykułu na tej stronie.',
    'notif.cantProcess': 'Tej strony nie da się przetworzyć.',
    'notif.fallback': 'Nie udało się zapisać do wybranego folderu ({reason}).',
    'notif.translateFailed': 'Tłumaczenie się nie powiodło ({reason}), zapisuję oryginał.',
    'notif.translateSameLang': 'Strona jest już w języku docelowym, pominąłem tłumaczenie.',
    'reason.noApi': 'przeglądarka nie ma wbudowanego tłumacza',
    'reason.noPair': 'ta para języków nie jest obsługiwana',
    'reason.failed': 'tłumacz zwrócił błąd',

    'note.loop': 'Stronicowanie zaczęło się zapętlać, więc przerwałem.',
    'note.fetchFailed': 'Nie udało się pobrać następnej strony ({detail}).',
    'note.noArticle': 'Następna strona nie zawierała artykułu, przerwałem.',
    'note.sameContent': 'Następna strona miała tę samą treść, przerwałem.',
    'note.limit': 'Zatrzymałem się na limicie {n} stron.',
  },
};

// Predložka je súčasťou názvu, lebo slovenčina aj poľština ju vokalizujú
// („zo slovenčiny", ale „z angličtiny").
const LANGUAGE_NAMES = {
  sk: { sk: 'zo slovenčiny', en: 'from Slovak', pl: 'ze słowackiego' },
  en: { sk: 'z angličtiny', en: 'from English', pl: 'z angielskiego' },
  pl: { sk: 'z poľštiny', en: 'from Polish', pl: 'z polskiego' },
};

const LANGUAGE_NAMES_TO = {
  sk: { sk: 'slovenčiny', en: 'Slovak', pl: 'słowacki' },
  en: { sk: 'angličtiny', en: 'English', pl: 'angielski' },
  pl: { sk: 'poľštiny', en: 'Polish', pl: 'polski' },
};

function displayName(target, uiLanguage) {
  try {
    return new Intl.DisplayNames([uiLanguage], { type: 'language' }).of(target) || target;
  } catch {
    return target;
  }
}

function pluralIndex(language, count) {
  const n = Math.abs(count);
  if (language === 'en') return n === 1 ? 0 : 1;
  if (n === 1) return 0;
  if (language === 'pl') {
    const rest = n % 10;
    const hundred = n % 100;
    return rest >= 2 && rest <= 4 && !(hundred >= 12 && hundred <= 14) ? 1 : 2;
  }
  return n >= 2 && n <= 4 ? 1 : 2; // slovenčina
}

export function detectLanguage(preferred) {
  if (LANGUAGE_CODES.includes(preferred)) return preferred;
  const candidates = (globalThis.navigator?.languages || [globalThis.navigator?.language || 'en'])
    .map((tag) => String(tag).slice(0, 2).toLowerCase());
  return candidates.find((code) => LANGUAGE_CODES.includes(code)) || 'en';
}

/**
 * @param {string} language kód jazyka rozhrania
 * @returns {(key: string, values?: Record<string, string|number>) => string}
 */
export function createTranslator(language) {
  const code = LANGUAGE_CODES.includes(language) ? language : 'en';
  const table = MESSAGES[code];
  const fallback = MESSAGES.en;

  const t = (key, values = {}) => {
    const message = table[key] ?? fallback[key] ?? key;
    if (Array.isArray(message)) return message[0];
    const all = { ...GLOBALS, ...values };
    return String(message).replace(/\{(\w+)\}/g, (match, name) =>
      Object.prototype.hasOwnProperty.call(all, name) ? String(all[name]) : match
    );
  };

  t.language = code;
  t.plural = (key, count) => {
    const forms = table[key] ?? fallback[key];
    if (!Array.isArray(forms)) return String(count);
    return `${count} ${forms[pluralIndex(code, count)]}`;
  };
  t.languageName = (target, direction = 'from') => {
    const names = direction === 'to' ? LANGUAGE_NAMES_TO : LANGUAGE_NAMES;
    const curated = names[target]?.[code];
    if (curated) return curated;
    // Mimo troch jazykov rozhrania nemáme skloňované tvary, tak sa názov
    // doplní z Intl a vloží do väzby, ktorá prvý pád unesie („do jazyka
    // Nemčina“). Bez toho by notifikácia hlásila holý kód „do de“.
    const name = displayName(target, code);
    return t(direction === 'to' ? 'lang.unknownTo' : 'lang.unknownFrom', { name });
  };

  return t;
}
