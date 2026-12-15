// Testovací beh celého reťazca bez rozšírenia. Napodobňuje to, čo robí
// background.js, len namiesto chrome.* API používa priamy fetch.

import { buildEpub } from '../lib/epub.js';
import { createTranslator } from '../lib/i18n.js';
import { applyImages, applyTexts, newTokens } from '../lib/placeholders.js';

function toBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

// Náhrada za zabudovaný prekladač prehliadača, aby sa dala otestovať aj cesta
// s prekladom tam, kde Translator API nie je.
function installStubTranslator() {
  if (typeof Translator !== 'undefined') return 'real';
  globalThis.Translator = {
    async availability() {
      return 'available';
    },
    async create({ targetLanguage }) {
      return {
        async translate(text) {
          return `[${targetLanguage}] ${text}`;
        },
        destroy() {},
      };
    },
  };
  return 'stub';
}

window.runTest = async (options = {}) => {
  const { uiLanguage = 'sk', translate = false, translateTo = 'en', ...extractOptions } = options;
  const t = createTranslator(uiLanguage);

  const tokens = newTokens();
  const data = await globalThis.__siteToEpubExtract({
    followPagination: false,
    includeImages: true,
    dropCap: true,
    collectText: translate,
    pageLabel: t('book.page'),
    tokens,
    ...extractOptions,
  });
  if (!data.ok) return { error: data.reason };

  const notes = [];
  if (data.note) {
    const { code, ...params } = data.note;
    notes.push(t(`note.${code}`, params));
  }

  let translator = null;
  if (translate) {
    translator = installStubTranslator();
    const titleIndex = data.texts.length;
    const payload = [...data.texts, data.title];
    const result = await globalThis.__siteToEpubTranslate({
      texts: payload,
      source: (data.lang || 'sk').slice(0, 2),
      target: translateTo,
    });
    if (!result.ok) return { error: `preklad zlyhal: ${result.reason}` };
    data.texts = result.texts.slice(0, titleIndex);
    data.title = result.texts[titleIndex];
    data.lang = translateTo;
    notes.push(
      t('book.translated', { from: t.languageName('sk'), to: t.languageName(translateTo, 'to') })
    );
  }

  const images = [];
  for (let i = 0; i < data.images.length; i++) {
    try {
      const response = await fetch(data.images[i]);
      const mime = (response.headers.get('content-type') || '').split(';')[0].trim();
      images.push({
        path: `images/img${String(i + 1).padStart(3, '0')}.png`,
        mime,
        data: new Uint8Array(await response.arrayBuffer()),
      });
    } catch {
      images.push(null);
    }
  }

  const chapters = data.chapters.map((chapter) => {
    let xhtml = applyImages(chapter.xhtml, images, tokens);
    if (Array.isArray(data.texts)) xhtml = applyTexts(xhtml, data.texts, tokens);
    return { title: chapter.title || t('book.untitled'), xhtml };
  });

  const bytes = await buildEpub(
    {
      title: data.title || t('book.untitled'),
      author: data.author,
      site: data.site,
      lang: data.lang,
      sourceUrl: data.sourceUrl,
      date: new Date('2026-09-06T10:00:00Z'),
      notes,
      chapters,
      images: images.filter(Boolean),
    },
    { colors: true, justify: true },
    t
  );

  return {
    meta: {
      uiLanguage,
      translator,
      title: data.title,
      author: data.author,
      site: data.site,
      lang: data.lang,
      chapters: data.chapters.length,
      blocks: Array.isArray(data.texts) ? data.texts.length : null,
      imagesOk: images.filter(Boolean).length,
      notes,
      size: bytes.length,
    },
    xhtml: chapters[0].xhtml,
    epub: toBase64(bytes),
  };
};
