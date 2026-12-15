import { createTranslator, detectLanguage } from './lib/i18n.js';
import { describeLanguage, hasTranslator } from './lib/languages.js';
import { getSettings, setSettings } from './lib/settings.js';

const translateRow = document.getElementById('translateRow');
const translateBox = document.getElementById('translate');
const translateLabel = document.getElementById('translateLabel');
const translateNote = document.getElementById('translateNote');
const runButton = document.getElementById('run');
const note = document.getElementById('note');
const optionsButton = document.getElementById('options');

// Okno je stránka rozšírenia, takže nastavenia si číta samo. Od workera
// potrebuje len to, čo vie jedine on. Obe veci sú nezávislé, nech sa okno
// nevykresľuje až po dvoch čakaniach za sebou.
const [settings, state] = await Promise.all([
  getSettings(),
  chrome.runtime.sendMessage({ type: 'popup-state' }).catch(() => null),
]);

const t = createTranslator(
  detectLanguage(settings.uiLanguage === 'auto' ? undefined : settings.uiLanguage)
);
document.documentElement.lang = t.language;

translateLabel.textContent = t('popup.translate', {
  language: describeLanguage(settings.translateTo, t.language),
});
translateBox.checked = Boolean(settings.translate);
runButton.textContent = t('popup.run');
optionsButton.textContent = t('popup.options');

// Prekladač je vlastnosť prehliadača, nie karty — stačí sa pozrieť tu.
if (!hasTranslator()) {
  translateBox.checked = false;
  translateBox.disabled = true;
  translateRow.classList.add('off');
  translateNote.textContent = t('popup.noTranslator');
  translateNote.hidden = false;
}

if (!state?.readerable) {
  runButton.disabled = true;
  note.textContent = t('popup.noArticle');
  note.hidden = false;
}

runButton.addEventListener('click', async () => {
  runButton.disabled = true;
  // Uloží sa až pri potvrdení, a to pred odoslaním — worker si potom prečíta
  // hotovú hodnotu z úložiska a netreba mu ju posielať druhou cestou.
  // Keď prekladač chýba, políčko nie je voľba používateľa, tak sa neukladá.
  if (!translateBox.disabled && translateBox.checked !== Boolean(settings.translate)) {
    await setSettings({ translate: translateBox.checked }).catch(() => {});
  }
  await chrome.runtime.sendMessage({ type: 'popup-save' }).catch(() => {});
  window.close();
});

optionsButton.addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
  window.close();
});
