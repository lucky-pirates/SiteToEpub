// Preklad cez prekladač zabudovaný v prehliadači (Translator API).
// Edge od verzie 148, Chrome od 138.
// Model beží lokálne, text neopúšťa počítač.
//
// Súbor je zámerne bez `export` a bez závislostí — používa ho aj service worker
// (cez import kvôli vedľajšiemu účinku), aj injektovaný content script. Ak by
// `Translator` v jednom z tých prostredí nebol, druhé ho zastúpi. V Chrome je
// to pravidlo, nie výnimka: dokumentácia uvádza, že Translator API vo workeroch
// nie je, takže tam beží vždy cesta cez kartu.

(() => {
  const MAX_CHUNK = 4000; // veľmi dlhý odstavec radšej rozdeliť po vetách

  function splitLongText(text) {
    if (text.length <= MAX_CHUNK) return [text];
    const parts = [];
    let rest = text;
    while (rest.length > MAX_CHUNK) {
      const window = rest.slice(0, MAX_CHUNK);
      const cut = Math.max(
        window.lastIndexOf('. '),
        window.lastIndexOf('! '),
        window.lastIndexOf('? ')
      );
      const at = cut > MAX_CHUNK / 2 ? cut + 1 : MAX_CHUNK;
      parts.push(rest.slice(0, at));
      rest = rest.slice(at);
    }
    if (rest) parts.push(rest);
    return parts;
  }

  /**
   * @param {{texts: string[], source: string, target: string,
   *          onProgress?: (state: object) => void}} request
   * @returns {Promise<{ok: boolean, reason?: string, texts?: string[]}>}
   */
  globalThis.__siteToEpubTranslate = async ({ texts, source, target, onProgress }) => {
    if (typeof Translator === 'undefined') return { ok: false, reason: 'noApi' };

    let availability;
    try {
      availability = await Translator.availability({
        sourceLanguage: source,
        targetLanguage: target,
      });
    } catch {
      return { ok: false, reason: 'noPair' };
    }
    if (availability === 'unavailable') return { ok: false, reason: 'noPair' };

    const options = { sourceLanguage: source, targetLanguage: target };
    if (onProgress) {
      options.monitor = (monitor) => {
        monitor.addEventListener('downloadprogress', (event) => {
          onProgress({
            phase: 'download',
            done: event.loaded,
            total: event.total || 1,
          });
        });
      };
    }

    let session;
    try {
      session = await Translator.create(options);
    } catch (error) {
      return { ok: false, reason: 'noPair', detail: String(error?.message || error) };
    }

    const out = [];
    try {
      for (let i = 0; i < texts.length; i++) {
        const text = texts[i];
        if (!text || !text.trim()) {
          out.push(text);
        } else {
          const chunks = splitLongText(text);
          const translated = [];
          for (const chunk of chunks) translated.push(await session.translate(chunk));
          out.push(translated.join(''));
        }
        if (onProgress) onProgress({ phase: 'translate', done: i + 1, total: texts.length });
      }
    } catch (error) {
      return { ok: false, reason: 'failed', detail: String(error?.message || error) };
    } finally {
      try {
        session.destroy();
      } catch {
        /* session už mohla zaniknúť */
      }
    }

    return { ok: true, texts: out };
  };
})();
