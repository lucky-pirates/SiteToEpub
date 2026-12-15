# SiteToEpub – Privacy policy

Last updated: 15 December 2026

SiteToEpub is an open-source browser extension made by [lucky-pirates](https://lucky-pirates.com). Its source code is public at https://github.com/lucky-pirates/SiteToEpub.

## Short version

SiteToEpub has no servers of its own, no accounts and no analytics. The author receives no data from you. Nothing you read or save is sent anywhere, and that includes the translation.

## What SiteToEpub handles and where it goes

| Data | When | Where it goes |
| --- | --- | --- |
| The text, headings, quotations and images of a page | Only when you click the icon or press the shortcut to save that page | Nowhere. It is turned into an EPUB file on your own disk. |
| Requests for the article's images | While that one save is running | The sites hosting those images, without cookies or credentials, exactly as your browser would fetch them when showing you the page |
| Requests for follow-up pages of the same article | Only when *Follow pagination* is on, and only for addresses on the same site as the article | That same site, with your normal session, as if you had clicked through to the next page yourself |
| Text being translated | Only when you tick the translation box | The translator built into your browser, which runs on your device. No translation service is contacted. |
| Your settings | When you change them | Your browser's own extension storage |

## What is stored, and where

- **Settings** — interface language, where files are saved, the file-name template, whether to translate, and typography options — are kept in your browser's extension storage on your computer. If you are signed in to your browser and leave extension sync on, the browser copies them between your own devices. That is the browser's own mechanism; the author never sees the values.
- **The list of language pairs** your browser can translate is cached locally on the device, so the settings page does not have to detect them again every time.
- **The folder you choose** for saving is remembered as a handle in local storage. It is used only to write the EPUB files you ask for. The extension never reads any other file and never lists the folder's contents.
- **The EPUB files** are ordinary files on your disk, under your control. The extension does not read them back and keeps no list of them.

You can clear everything by removing the extension.

## What SiteToEpub does not do

- No analytics, tracking, advertising or telemetry.
- No selling or sharing of data, and no use of data for purposes unrelated to saving the page you asked for.
- No reading of pages in the background. A page is read only when you ask for it to be saved.
- No circumventing of paywalls or logins. It can only work with what your browser has already loaded and you can already read.

## Permissions

- **scripting** — runs the article-extraction code inside the page you asked to save.
- **downloads** — writes the finished EPUB to your Downloads folder.
- **storage** — keeps your settings and the cached language list.
- **notifications** — reports where the file was saved, or why something did not work.
- **access to all sites** — the extension cannot know in advance which article you will want to save, and article images almost always live on a different domain than the article itself. Pages are read only on your request.

## Contact

Questions or problems: open an issue at https://github.com/lucky-pirates/SiteToEpub/issues.
