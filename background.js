// Service worker: orchestruje extrakciu, preklad, zostavenie EPUB-u a uloženie.

import { getSettings } from './lib/settings.js';
import { buildEpub, extensionForMime } from './lib/epub.js';
import { makeFilename, dateParts, sanitizeSubfolder } from './lib/filename.js';
import { loadDirectoryHandle } from './lib/handle.js';
import { createTranslator, detectLanguage } from './lib/i18n.js';
import { applyImages, applyTexts, newTokens } from './lib/placeholders.js';
import './lib/translate-core.js';

const BUSY = new Set();
const READERABLE = new Map();
let progressTab = null;

const ICON_ON = { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png', 48: 'icons/icon-48.png', 128: 'icons/icon-128.png' };
const ICON_OFF = { 16: 'icons/icon-16-off.png', 32: 'icons/icon-32-off.png', 48: 'icons/icon-48-off.png', 128: 'icons/icon-128-off.png' };

// --- pomocné ----------------------------------------------------------------

function isInjectable(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url);
}

async function uiStrings() {
  const settings = await getSettings();
  const language = detectLanguage(settings.uiLanguage === 'auto' ? undefined : settings.uiLanguage);
  return { settings, t: createTranslator(language) };
}

async function badge(tabId, text, color) {
  try {
    await chrome.action.setBadgeText({ tabId, text });
    if (color) await chrome.action.setBadgeBackgroundColor({ tabId, color });
  } catch {
    /* karta medzitým zanikla */
  }
}

function clearBadgeLater(tabId) {
  setTimeout(() => badge(tabId, ''), 5000);
}

async function notify(title, message, settings) {
  if (settings && !settings.notify) return;
  try {
    await chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon-128.png',
      title,
      message,
    });
  } catch {
    /* notifikácie môžu byť vypnuté v systéme */
  }
}

// --- aktivita ikony ---------------------------------------------------------

async function applyClickAction() {
  const { settings, t } = await uiStrings();
  await chrome.action.setPopup({ popup: settings.clickAction === 'menu' ? 'popup.html' : '' });
  const tabs = await chrome.tabs.query({});
  // Nastavenia sa čítajú raz a karty sa prekresľujú naraz. Pri dvadsiatich
  // otvorených kartách to je jedno čítanie namiesto dvadsiatich jeden.
  await Promise.all(
    tabs.map((tab) => paintIcon(tab.id, READERABLE.get(tab.id) === true, { settings, t }))
  );
}

async function paintIcon(tabId, readerable, context) {
  const { settings, t } = context || (await uiStrings());
  try {
    await chrome.action.setIcon({ tabId, path: readerable ? ICON_ON : ICON_OFF });
    await chrome.action.setTitle({
      tabId,
      title: readerable ? t('action.title') : t('action.noArticle'),
    });
    // V režime menu zostáva ikona klikateľná aj bez článku, aby sa dalo dostať
    // do nastavení. V režime „rovno uložiť“ nemá klik čo robiť, tak sa vypne.
    if (readerable || settings.clickAction === 'menu') await chrome.action.enable(tabId);
    else await chrome.action.disable(tabId);
  } catch {
    /* karta medzitým zanikla */
  }
}

async function refreshIcon(tab) {
  if (!tab || typeof tab.id !== 'number') return;
  if (!isInjectable(tab.url)) {
    READERABLE.set(tab.id, false);
    await paintIcon(tab.id, false);
    return;
  }
  let readerable = false;
  try {
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['vendor/Readability-readerable.js', 'content/check.js'],
    });
    readerable = injection?.result === true;
  } catch {
    readerable = false;
  }
  READERABLE.set(tab.id, readerable);
  await paintIcon(tab.id, readerable);
}

// --- obrázky ----------------------------------------------------------------

// Stránka určuje, koľko adries sem príde, tak nech ich počet nie je neobmedzený.
const MAX_IMAGES = 200;

async function fetchImages(urls, settings) {
  const limit = Math.max(0, Number(settings.maxImageMB) || 0) * 1024 * 1024;
  const results = [];
  let counter = 0;

  for (const url of urls.slice(0, MAX_IMAGES)) {
    let image = null;
    try {
      // Schému overuje aj content script, ale ten beží na cudzej stránke.
      // Worker si ju overí sám, nech nezávisí na druhej strane hranice.
      if (!/^https?:\/\//i.test(url)) throw new Error('nepodporovaná schéma');
      const response = await fetch(url, { credentials: 'omit' });
      if (!response.ok) throw new Error(String(response.status));
      const mime = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      const extension = extensionForMime(mime);
      if (!extension) throw new Error('nepodporovaný formát');
      const announced = Number(response.headers.get('content-length'));
      if (limit && announced > limit) throw new Error('príliš veľký');
      const data = new Uint8Array(await response.arrayBuffer());
      if (limit && data.length > limit) throw new Error('príliš veľký');
      counter += 1;
      image = {
        path: `images/img${String(counter).padStart(3, '0')}.${extension}`,
        mime,
        data,
      };
    } catch {
      image = null;
    }
    results.push(image);
  }
  return results;
}

// --- preklad ----------------------------------------------------------------

// Prekladá sa v service workeri, ak tam Translator API je; inak v karte, kde
// ide o bežné okno prehliadača. Jedna implementácia, dve prostredia.
async function translateTexts(tabId, texts, source, target) {
  const onProgress = (state) => reportProgress(tabId, state);

  if (typeof Translator !== 'undefined') {
    return globalThis.__siteToEpubTranslate({ texts, source, target, onProgress });
  }

  progressTab = tabId;
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['lib/translate-core.js'] });
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId },
      func: (payload) =>
        globalThis.__siteToEpubTranslate({
          ...payload,
          onProgress: (state) => {
            try {
              chrome.runtime.sendMessage({ type: 'translate-progress', state });
            } catch {
              /* na priebehu nezáleží natoľko, aby kvôli nemu padol preklad */
            }
          },
        }),
      args: [{ texts, source, target }],
    });
    return injection?.result || { ok: false, reason: 'noApi' };
  } finally {
    progressTab = null;
  }
}

function reportProgress(tabId, state) {
  if (!state || !state.total) return;
  const percent = Math.min(99, Math.round((state.done / state.total) * 100));
  badge(tabId, `${percent}%`, state.phase === 'download' ? '#766f5e' : '#53684b');
}

async function runTranslation(tabId, extracted, settings, t) {
  const source = String(extracted.lang || '').slice(0, 2).toLowerCase();
  const target = settings.translateTo;

  if (!source) return { note: t('notif.translateFailed', { reason: t('reason.noPair') }) };
  if (source === target) return { note: t('notif.translateSameLang') };

  const generated = extracted.chapters.map((chapter) => chapter.generated === true);
  const titleIndex = extracted.texts.length;
  const payload = [...extracted.texts, extracted.title];
  const chapterIndex = [];
  extracted.chapters.forEach((chapter, i) => {
    if (generated[i] || !chapter.title) {
      chapterIndex.push(-1);
      return;
    }
    chapterIndex.push(payload.push(chapter.title) - 1);
  });

  const result = await translateTexts(tabId, payload, source, target);
  if (!result.ok) {
    return { note: t('notif.translateFailed', { reason: t(`reason.${result.reason}`) }) };
  }

  extracted.texts = result.texts.slice(0, titleIndex);
  extracted.title = result.texts[titleIndex] || extracted.title;
  extracted.chapters.forEach((chapter, i) => {
    const at = chapterIndex[i];
    if (at >= 0) chapter.title = result.texts[at] || chapter.title;
  });
  extracted.lang = target;

  return {
    translated: true,
    bookNote: t('book.translated', {
      from: t.languageName(source),
      to: t.languageName(target, 'to'),
    }),
  };
}

// --- ukladanie --------------------------------------------------------------

function toDataUrl(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return `data:application/epub+zip;base64,${btoa(binary)}`;
}

async function saveToFolder(bytes, filename) {
  const handle = await loadDirectoryHandle();
  if (!handle) throw new Error('priečinok nie je vybraný');
  const permission = await handle.queryPermission({ mode: 'readwrite' });
  if (permission !== 'granted') throw new Error('chýba povolenie k priečinku');
  const file = await handle.getFileHandle(filename, { create: true });
  const writable = await file.createWritable();
  await writable.write(bytes);
  await writable.close();
  return handle.name;
}

async function saveToDownloads(bytes, filename, settings) {
  const folder = sanitizeSubfolder(settings.subfolder);
  await chrome.downloads.download({
    url: toDataUrl(bytes),
    filename: folder ? `${folder}/${filename}` : filename,
    conflictAction: 'uniquify',
    saveAs: false,
  });
  return folder ? `Downloads\\${folder.replace(/\//g, '\\')}` : 'Downloads';
}

async function save(bytes, filename, settings) {
  if (settings.target === 'folder') {
    try {
      const where = await saveToFolder(bytes, filename);
      return { where, fallback: false };
    } catch (error) {
      const where = await saveToDownloads(bytes, filename, settings);
      return { where, fallback: true, reason: error.message };
    }
  }
  const where = await saveToDownloads(bytes, filename, settings);
  return { where, fallback: false };
}

// --- hlavný priebeh ---------------------------------------------------------

async function run(tab) {
  if (!tab || typeof tab.id !== 'number') return;
  if (BUSY.has(tab.id)) return;

  const { settings, t } = await uiStrings();

  if (!isInjectable(tab.url)) {
    await notify('SiteToEpub', t('notif.cantProcess'), settings);
    return;
  }

  BUSY.add(tab.id);
  await badge(tab.id, '…', '#a3512d');

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['vendor/Readability.js', 'content/extract.js'],
    });

    const tokens = newTokens();
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (options) => globalThis.__siteToEpubExtract(options),
      args: [
        {
          followPagination: settings.followPagination,
          maxPages: Math.max(1, Number(settings.maxPages) || 1),
          includeImages: settings.includeImages,
          dropCap: settings.dropCap,
          collectText: settings.translate,
          pageLabel: t('book.page'),
          tokens,
        },
      ],
    });

    const extracted = injection?.result;
    if (!extracted || !extracted.ok) {
      await badge(tab.id, '!', '#a3512d');
      clearBadgeLater(tab.id);
      await notify('SiteToEpub', t('notif.noArticle'), settings);
      return;
    }

    const notes = [];
    if (extracted.note) {
      const { code, ...params } = extracted.note;
      notes.push(t(`note.${code}`, params));
    }

    let translateNote = null;
    if (settings.translate && Array.isArray(extracted.texts)) {
      const outcome = await runTranslation(tab.id, extracted, settings, t);
      if (outcome.note) translateNote = outcome.note;
      if (outcome.bookNote) notes.push(outcome.bookNote);
      await badge(tab.id, '…', '#a3512d');
    }

    const images = settings.includeImages ? await fetchImages(extracted.images, settings) : [];
    const used = images.filter(Boolean);
    const chapters = extracted.chapters.map((chapter) => {
      let xhtml = applyImages(chapter.xhtml, images, tokens);
      if (Array.isArray(extracted.texts)) xhtml = applyTexts(xhtml, extracted.texts, tokens);
      return { title: chapter.title || t('book.untitled'), xhtml };
    });

    const now = new Date();
    const title = extracted.title || t('book.untitled');
    const bytes = await buildEpub(
      {
        title,
        author: extracted.author,
        site: extracted.site,
        lang: extracted.lang,
        sourceUrl: extracted.sourceUrl,
        date: now,
        notes,
        chapters,
        images: used,
      },
      { colors: settings.colors, justify: settings.justify },
      t
    );

    const parts = dateParts(now);
    const filename = makeFilename(settings.filenameTemplate, {
      ...parts,
      title,
      site: extracted.site,
      author: extracted.author,
    });

    const result = await save(bytes, filename, settings);

    await badge(tab.id, '✓', '#53684b');
    clearBadgeLater(tab.id);

    const details = [
      t.plural('plural.chapters', chapters.length),
      used.length ? t.plural('plural.images', used.length) : null,
      `→ ${result.where}`,
    ].filter(Boolean);

    const extra = [
      translateNote,
      extracted.note ? notes[0] : null,
      result.fallback ? t('notif.fallback', { reason: result.reason }) : null,
    ].filter(Boolean);

    await notify(
      t('notif.saved', { name: filename }),
      [details.join(' · '), ...extra].join('\n'),
      settings
    );
  } catch (error) {
    await badge(tab.id, '!', '#a3512d');
    clearBadgeLater(tab.id);
    await notify(t('notif.error'), String(error?.message || error), settings);
  } finally {
    BUSY.delete(tab.id);
  }
}

async function runActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab) run(tab);
}

// --- udalosti ---------------------------------------------------------------

chrome.action.onClicked.addListener((tab) => {
  run(tab);
});

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== 'save-epub') return;
  if (tab) run(tab);
  else runActiveTab();
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Stránka sem poslať nevie (bez externally_connectable), ale nech to platí
  // aj keby niekto v budúcnosti manifest rozšíril.
  if (sender.id !== chrome.runtime.id) return false;

  if (message?.type === 'translate-progress') {
    if (progressTab !== null) reportProgress(progressTab, message.state);
    return false;
  }
  if (message?.type === 'popup-state') {
    // Okno si nastavenia prečíta samo, je to tiež stránka rozšírenia. Odtiaľto
    // potrebuje len to, čo vie jedine worker.
    (async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      sendResponse({ readerable: tab ? READERABLE.get(tab.id) === true : false });
    })();
    return true;
  }
  if (message?.type === 'popup-save') {
    runActiveTab();
    sendResponse({ started: true });
    return false;
  }
  return false;
});

chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (info.status === 'complete') refreshIcon(tab);
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    refreshIcon(await chrome.tabs.get(tabId));
  } catch {
    /* karta medzitým zanikla */
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  READERABLE.delete(tabId);
  BUSY.delete(tabId);
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'sync') return;
  if (changes.clickAction || changes.uiLanguage) applyClickAction();
});

chrome.runtime.onInstalled.addListener(async () => {
  await applyClickAction();
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) refreshIcon(tab);
});

chrome.runtime.onStartup.addListener(() => {
  applyClickAction();
});

applyClickAction();
