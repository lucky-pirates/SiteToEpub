// Zoznam cieľových jazykov prekladu.
//
// Translator API nemá spôsob, ako si zoznam vypýtať — špecifikácia pozná len
// availability() pre konkrétnu dvojicu. Zoznam sa preto zisťuje preklepaním
// kandidátov. Výsledok sa odkladá do chrome.storage.local, aby sa to nerobilo
// pri každom otvorení nastavení.

const CANDIDATES = [
  'af', 'sq', 'am', 'ar', 'hy', 'as', 'az', 'bm', 'eu', 'be', 'bn', 'bs', 'bg',
  'ca', 'ceb', 'zh', 'zh-Hant', 'co', 'hr', 'cs', 'da', 'dv', 'nl', 'en', 'eo',
  'et', 'fi', 'fr', 'fy', 'gl', 'ka', 'de', 'el', 'gu', 'ht', 'ha', 'haw', 'he',
  'hi', 'hmn', 'hu', 'is', 'ig', 'id', 'ga', 'it', 'ja', 'jv', 'kn', 'kk', 'km',
  'rw', 'ko', 'ku', 'ky', 'lo', 'la', 'lv', 'lt', 'lb', 'mk', 'mg', 'ms', 'ml',
  'mt', 'mi', 'mr', 'mn', 'my', 'ne', 'no', 'ny', 'or', 'om', 'ps', 'fa', 'pl',
  'pt', 'pa', 'qu', 'ro', 'ru', 'sm', 'sa', 'gd', 'sr', 'st', 'sn', 'sd', 'si',
  'sk', 'sl', 'so', 'es', 'su', 'sw', 'sv', 'tl', 'tg', 'ta', 'tt', 'te', 'th',
  'ti', 'ts', 'tr', 'tk', 'uk', 'ur', 'ug', 'uz', 'vi', 'cy', 'xh', 'yi', 'yo',
  'zu',
];

// Keď sa zoznam nepodarí zistiť, ponúkne sa aspoň toto.
export const FALLBACK_LANGUAGES = ['sk', 'en', 'pl'];

const CACHE_KEY = 'languageCache';
const CONCURRENCY = 8;
const CALL_TIMEOUT_MS = 1500;

/**
 * Má prehliadač zabudovaný prekladač? Jedno miesto, nech sa to nemusí hľadať
 * po štyroch súboroch, keby sa kontrola niekedy musela stať zložitejšou než
 * `typeof`.
 */
export function hasTranslator() {
  return typeof Translator !== 'undefined';
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise.catch(() => null),
    new Promise((resolve) => setTimeout(() => resolve('timeout'), ms)),
  ]);
}

/**
 * Preklepe kandidátov a vráti tie, ktoré prehliadač zvláda.
 * @param {{source?: string, onProgress?: (done: number, total: number) => void}} options
 */
export async function probeLanguages({ source = 'en', onProgress } = {}) {
  if (!hasTranslator()) return { ok: false, reason: 'noApi' };

  const found = [];
  let done = 0;
  let timeouts = 0;

  for (let at = 0; at < CANDIDATES.length; at += CONCURRENCY) {
    const batch = CANDIDATES.slice(at, at + CONCURRENCY);
    const states = await Promise.all(
      batch.map((code) =>
        withTimeout(
          Translator.availability({ sourceLanguage: source, targetLanguage: code }),
          CALL_TIMEOUT_MS
        )
      )
    );

    states.forEach((state, i) => {
      if (state === 'timeout') timeouts += 1;
      else if (state && state !== 'unavailable') found.push(batch[i]);
    });

    done += batch.length;
    if (onProgress) onProgress(done, CANDIDATES.length);

    // Ak sa zasekne hneď prvá dávka, nemá zmysel čakať na zvyšok.
    if (timeouts >= batch.length && found.length === 0) {
      return { ok: false, reason: 'timeout' };
    }
  }

  if (!found.length) return { ok: false, reason: 'empty' };
  return { ok: true, source, codes: found, at: Date.now() };
}

export async function loadCachedLanguages() {
  try {
    const stored = await chrome.storage.local.get(CACHE_KEY);
    const cache = stored[CACHE_KEY];
    if (cache && Array.isArray(cache.codes) && cache.codes.length) return cache;
  } catch {
    /* pri chybe úložiska sa jednoducho preklepe znova */
  }
  return null;
}

export async function saveCachedLanguages(cache) {
  try {
    await chrome.storage.local.set({ [CACHE_KEY]: cache });
  } catch {
    /* bez cache to funguje tiež, len pomalšie */
  }
}

/**
 * Názov jedného jazyka v jazyku rozhrania.
 */
export function describeLanguage(code, uiLanguage) {
  return describeLanguages([code], uiLanguage)[0].label;
}

/**
 * Názvy jazykov v jazyku rozhrania, zoradené abecedne.
 */
export function describeLanguages(codes, uiLanguage) {
  let names = null;
  try {
    names = new Intl.DisplayNames([uiLanguage], { type: 'language' });
  } catch {
    names = null;
  }

  return codes
    .map((code) => {
      let label = code;
      try {
        label = names?.of(code) || code;
      } catch {
        label = code;
      }
      if (label === code) label = code.toUpperCase();
      return { code, label: label.charAt(0).toUpperCase() + label.slice(1) };
    })
    .sort((a, b) => a.label.localeCompare(b.label, uiLanguage));
}
