import { DEFAULTS, getSettings, setSettings } from './lib/settings.js';
import { saveDirectoryHandle, loadDirectoryHandle, clearDirectoryHandle } from './lib/handle.js';
import { makeFilename, dateParts } from './lib/filename.js';
import { LANGUAGES, createTranslator, detectLanguage } from './lib/i18n.js';
import {
  FALLBACK_LANGUAGES,
  describeLanguages,
  hasTranslator,
  loadCachedLanguages,
  probeLanguages,
  saveCachedLanguages,
} from './lib/languages.js';

const CHECKBOXES = ['followPagination', 'includeImages', 'translate', 'colors', 'justify', 'dropCap', 'notify'];
const TEXTS = ['subfolder', 'filenameTemplate'];
const NUMBERS = ['maxPages', 'maxImageMB'];
const RADIOS = ['clickAction', 'target'];

const $ = (id) => document.getElementById(id);
const statusBar = $('status');
let statusTimer = null;
let t = createTranslator('en');

function flash(message) {
  statusBar.textContent = message || t('ui.saved');
  statusBar.classList.add('show');
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => statusBar.classList.remove('show'), 1400);
}

function paintStaticText() {
  for (const element of document.querySelectorAll('[data-i18n]')) {
    element.textContent = t(element.dataset.i18n);
  }
  // Skratka ide do textu ako obyčajná hodnota, bez značiek. Adresu stránky so
  // skratkami dopĺňa slovníček podľa prehliadača.
  $('lede').textContent = t('ui.lede', { shortcut: 'Ctrl+Shift+E' });
  $('pick').textContent = t('btn.pick');
  $('forget').textContent = t('btn.forget');
  $('translateMissing').textContent = t('hint.translateMissing');
  $('refreshLangs').textContent = t('btn.refreshLangs');
}

function fillUiLanguages(selected) {
  const ui = $('uiLanguage');
  ui.textContent = '';
  const auto = document.createElement('option');
  auto.value = 'auto';
  auto.textContent = t('opt.auto');
  ui.appendChild(auto);

  for (const language of LANGUAGES) {
    const option = document.createElement('option');
    option.value = language.code;
    option.textContent = language.label;
    ui.appendChild(option);
  }
  ui.value = selected;
}

function fillTargetLanguages(codes, selected) {
  // Vybraný jazyk zostáva v ponuke aj vtedy, keď ho zoznam neobsahuje,
  // inak by sa nastavenie ticho prepísalo.
  const all = codes.includes(selected) ? codes : [...codes, selected];
  const target = $('translateTo');
  target.textContent = '';
  for (const language of describeLanguages(all, t.language)) {
    const option = document.createElement('option');
    option.value = language.code;
    option.textContent = language.label;
    target.appendChild(option);
  }
  target.value = selected;
}

async function loadLanguages(settings, { force = false } = {}) {
  const status = $('langStatus');
  const cached = force ? null : await loadCachedLanguages();

  if (cached) {
    fillTargetLanguages(cached.codes, settings.translateTo);
    status.classList.remove('warn');
    status.textContent = t('lang.found', {
      list: t.plural('plural.languages', cached.codes.length),
      date: new Date(cached.at).toLocaleDateString(t.language),
    });
    return;
  }

  $('refreshLangs').disabled = true;
  status.classList.remove('warn');
  status.textContent = t('lang.probing', { done: 0, total: '?' });

  const result = await probeLanguages({
    onProgress: (done, total) => {
      status.textContent = t('lang.probing', { done, total });
    },
  });

  $('refreshLangs').disabled = false;

  if (!result.ok) {
    fillTargetLanguages(FALLBACK_LANGUAGES, settings.translateTo);
    status.textContent = t('lang.fallback');
    status.classList.add('warn');
    return;
  }

  await saveCachedLanguages(result);
  fillTargetLanguages(result.codes, settings.translateTo);
  status.textContent = t('lang.found', {
    list: t.plural('plural.languages', result.codes.length),
    date: new Date(result.at).toLocaleDateString(t.language),
  });
}

function updatePreview() {
  const parts = dateParts(new Date());
  const name = makeFilename($('filenameTemplate').value, {
    ...parts,
    title: t('sample.title'),
    site: 'example.com',
    author: t('sample.author'),
  });
  $('preview').textContent = t('hint.preview', { name });
}

async function load() {
  const settings = await getSettings();
  t = createTranslator(detectLanguage(settings.uiLanguage === 'auto' ? undefined : settings.uiLanguage));
  document.documentElement.lang = t.language;

  paintStaticText();
  fillUiLanguages(settings.uiLanguage);
  fillTargetLanguages(FALLBACK_LANGUAGES, settings.translateTo);

  for (const id of CHECKBOXES) $(id).checked = Boolean(settings[id]);
  for (const id of TEXTS) $(id).value = settings[id] ?? '';
  for (const id of NUMBERS) $(id).value = settings[id] ?? '';
  for (const name of RADIOS) {
    for (const radio of document.querySelectorAll(`input[name="${name}"]`)) {
      radio.checked = radio.value === settings[name];
    }
  }

  $('translateMissing').hidden = hasTranslator();

  updatePreview();
  await refreshFolder();
  await loadLanguages(settings);
}

async function persist({ reload = false } = {}) {
  const patch = { ...DEFAULTS };
  for (const id of CHECKBOXES) patch[id] = $(id).checked;
  for (const id of TEXTS) patch[id] = $(id).value.trim();
  for (const name of RADIOS) {
    patch[name] = document.querySelector(`input[name="${name}"]:checked`)?.value || DEFAULTS[name];
  }
  patch.uiLanguage = $('uiLanguage').value;
  patch.translateTo = $('translateTo').value;
  patch.maxPages = Math.min(200, Math.max(1, Number($('maxPages').value) || DEFAULTS.maxPages));
  patch.maxImageMB = Math.min(50, Math.max(0, Number($('maxImageMB').value) || 0));

  $('maxPages').value = patch.maxPages;
  $('maxImageMB').value = patch.maxImageMB;

  await setSettings(patch);
  if (reload) await load();
  else updatePreview();
  flash();
}

async function refreshFolder() {
  const name = $('folderName');
  const hint = $('folderHint');
  hint.classList.remove('warn');
  hint.textContent = t('hint.folder');

  if (typeof window.showDirectoryPicker !== 'function') {
    $('pick').disabled = true;
    hint.textContent = t('hint.noPicker');
    hint.classList.add('warn');
    return;
  }

  const handle = await loadDirectoryHandle().catch(() => null);
  if (!handle) {
    name.textContent = t('folder.none');
    return;
  }

  let permission = 'prompt';
  try {
    permission = await handle.queryPermission({ mode: 'readwrite' });
  } catch {
    permission = 'prompt';
  }

  name.textContent = '';
  name.appendChild(document.createTextNode(`${t('folder.named')} `));
  const strong = document.createElement('strong');
  strong.textContent = handle.name;
  name.appendChild(strong);

  if (permission !== 'granted') {
    hint.textContent = t('hint.folderLost');
    hint.classList.add('warn');
  }
}

$('pick').addEventListener('click', async () => {
  try {
    const handle = await window.showDirectoryPicker({ mode: 'readwrite', id: 'sitetoepub' });
    const permission = await handle.requestPermission({ mode: 'readwrite' });
    if (permission !== 'granted') {
      flash(t('msg.noPermission'));
      return;
    }
    await saveDirectoryHandle(handle);
    document.querySelector('input[name="target"][value="folder"]').checked = true;
    await persist();
    await refreshFolder();
  } catch (error) {
    if (error?.name !== 'AbortError') flash(error.message);
  }
});

$('forget').addEventListener('click', async () => {
  await clearDirectoryHandle().catch(() => {});
  document.querySelector('input[name="target"][value="downloads"]').checked = true;
  await persist();
  await refreshFolder();
});

$('uiLanguage').addEventListener('change', () => persist({ reload: true }));

$('refreshLangs').addEventListener('click', async () => {
  await loadLanguages(await getSettings(), { force: true });
});

for (const input of document.querySelectorAll('input, select')) {
  if (input.id === 'uiLanguage') continue;
  const event = input.type === 'text' || input.type === 'number' ? 'input' : 'change';
  input.addEventListener(event, () => {
    if (event === 'input') {
      clearTimeout(input._timer);
      input._timer = setTimeout(persist, 400);
    } else {
      persist();
    }
  });
}

load();
