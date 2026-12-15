# SiteToEpub

**An extension for Microsoft Edge and Google Chrome that turns the article you are reading into a proper book — a typeset EPUB file on your own disk.**

Reading long articles on a screen is tiring. Click the icon, confirm, and the article lands on your disk as an `.epub` you can read later on an e-reader. The text can be translated on the way, by the translator built into your browser. SiteToEpub has no servers of its own, no accounts and no analytics.

<p align="center">
  <img src="docs/screenshots/save.png" width="380" alt="The window that opens when you click the icon">
  &nbsp;
  <img src="docs/screenshots/book.png" width="380" alt="A saved article, typeset as a book">
</p>

## Features

- **One click.** The toolbar icon turns from grey to colour when there is a real article on the page. Click it, confirm, and the file is written. `Ctrl+Shift+E` skips the window entirely.
- **A book, not a clipping.** Serif type, generous line spacing, an initial capital at the start of a chapter, quotations marked by a rule in the margin. Navigation, advertising, cookie banners, related-article boxes and newsletter prompts are left behind. Images and captions come with you, and so do headings, lists and tables.
- **Long articles stay whole.** An article split across several pages is followed and assembled into one book with chapters. The notification tells you how many pages were found, so you always know what you got.
- **Optional translation, on your own machine.** Tick the box before saving and the text is translated as it goes into the book, using the browser's built-in translator. Nothing is sent to a translation service.
- **Saved where you want it.** A subfolder of your Downloads, or any folder on your disk — a synced folder works nicely if your e-reader picks books up from one. The file name follows a template you control.
- **English, Slovak and Polish** interface, following the browser language by default.

## Privacy and security

- Nothing is collected and nothing leaves your machine. There is no server, no account, no analytics and no telemetry.
- A page is read **only when you ask** for it to be saved. The extension does not read pages in the background.
- The only network requests it makes are for the images of the article being saved, and for follow-up pages of that same article on the same site. Images are fetched without cookies.
- Translation runs on the device, through the browser's own translator. The model downloads on first use and then works offline.
- Content from a saved page is treated as untrusted when the book is built, so a crafted page cannot smuggle its own markup into the file. See [SECURITY.md](SECURITY.md) for how that boundary is defended, and `test/pages/hostile.html` for a page that tries.
- It needs access to all sites because it cannot know in advance which article you will read, and because article images almost always live on a different domain than the article itself.
- Full privacy policy: [PRIVACY.md](PRIVACY.md).

<p align="center">
  <img src="docs/screenshots/settings.png" width="760" alt="Settings">
</p>

## Installation

SiteToEpub is not in the extension stores yet. Load it yourself:

1. Download `sitetoepub-1.0.0.zip` from the [latest release](https://github.com/lucky-pirates/SiteToEpub/releases/latest) and extract it to a folder you will keep — the browser loads the extension from that folder on every start. (You can also clone this repository instead; the release zip is simply the same files without the tests and tooling.)
2. Open `chrome://extensions` (in Edge `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and select the folder that contains `manifest.json`.
4. Pin the icon to the toolbar, open an article and click it.

Change the keyboard shortcut at `chrome://extensions/shortcuts`. The extension detects which browser it is running in and adapts the addresses it shows you.

### Translation

Translation needs a browser with the built-in Translator API: [Chrome 138+](https://developer.chrome.com/docs/ai/translator-api) or [Edge 148+](https://learn.microsoft.com/en-us/microsoft-edge/web-platform/translator-api). Without it the checkbox is disabled and saving still works, in the original language.

Text is translated paragraph by paragraph so the grammar comes out right. The price is that italics and links inside a translated paragraph are lost; headings, quotations, lists and images stay. The list of target languages is read from the browser itself, and the model for a language pair downloads by itself on first use — nothing is installed in the browser's settings.

## Development

Plain JavaScript (ES modules), no build step and no dependencies. After changing the code, click **Reload** on the extension in `chrome://extensions`.

```
manifest.json
background.js              service worker: extraction, images, translation, saving
popup.html/.js             the window that opens on the icon
options.html/.js           settings
content/extract.js         Readability, cleaning into XHTML, pagination
content/check.js           is there an article on this page?
lib/epub.js                assembles the EPUB 3 package
lib/zip.js                 ZIP writer over CompressionStream
lib/placeholders.js        placeholders for images and text, and XML escaping
lib/style.js               the book's typography
lib/i18n.js                en/sk/pl dictionary and plural rules
lib/languages.js           which language pairs the browser can translate
vendor/Readability.js      Mozilla Readability (Apache-2.0), unminified
```

Test pages and manual scenarios are in [test/manual.md](test/manual.md). `python tools/package.py` builds the upload zip.

## Licence

BSD 3-Clause, see [LICENSE](LICENSE). The bundled `vendor/Readability.js` is Mozilla's, under Apache-2.0; its licence text and checksums are in [vendor/](vendor/).
