export const DEFAULTS = {
  uiLanguage: 'auto', // 'auto' | 'sk' | 'en' | 'pl'
  clickAction: 'menu', // 'menu' = okno s voľbou prekladu | 'save' = rovno uloží
  target: 'downloads', // 'downloads' | 'folder'
  subfolder: 'Epub',
  filenameTemplate: '{date} - {title}',
  followPagination: true,
  maxPages: 20,
  includeImages: true,
  maxImageMB: 2,
  translate: false,
  translateTo: 'en',
  colors: true,
  justify: true,
  dropCap: true,
  notify: true,
};

export async function getSettings() {
  return chrome.storage.sync.get(DEFAULTS);
}

export async function setSettings(patch) {
  return chrome.storage.sync.set(patch);
}
