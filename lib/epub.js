// Zostavenie EPUB 3.0 z vyextrahovaných kapitol.

import { createZip } from './zip.js';
import { bookCss } from './style.js';

// SVG zámerne chýba. Je to spustiteľný dokument, nie obrázok, a jeho bajty
// pochádzajú z cudzej stránky — do knihy by išli nepreverené. Pre uložené
// články o nič neprichádzame.
const MIME_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

export function extensionForMime(mime) {
  return MIME_EXT[mime] || null;
}

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pad(number, width) {
  return String(number).padStart(width, '0');
}

function xhtml({ title, lang, bodyClass, body }) {
  return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="${esc(lang)}" lang="${esc(lang)}">
<head>
<meta charset="utf-8"/>
<title>${esc(title)}</title>
<link rel="stylesheet" type="text/css" href="style.css"/>
</head>
<body${bodyClass ? ` class="${esc(bodyClass)}"` : ''}>
${body}
</body>
</html>
`;
}

function formatDate(date, language) {
  try {
    return new Intl.DateTimeFormat(language, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return `${pad(date.getDate(), 2)}. ${pad(date.getMonth() + 1, 2)}. ${date.getFullYear()}`;
  }
}

function titlePage(book, t) {
  const rows = [];
  if (book.site) rows.push(`<p class="meta">${esc(book.site)}</p>`);
  rows.push(`<p class="meta"><a href="${esc(book.sourceUrl)}">${esc(book.sourceUrl)}</a></p>`);
  rows.push(
    `<p class="meta">${esc(t('book.savedOn', { date: formatDate(book.date, t.language) }))} · ${esc(
      t.plural('plural.chapters', book.chapters.length)
    )}</p>`
  );
  for (const note of book.notes || []) rows.push(`<p class="note">${esc(note)}</p>`);

  return xhtml({
    title: book.title,
    lang: book.lang,
    bodyClass: 'titlepage',
    body: `<h1>${esc(book.title)}</h1>
${book.author ? `<p class="byline">${esc(book.author)}</p>` : ''}
<hr class="divider"/>
${rows.join('\n')}`,
  });
}

function chapterPage(book, chapter, index, t) {
  const numbered = book.chapters.length > 1;
  const label = numbered
    ? `<span class="chapter-number">${esc(t('book.chapter', { n: index + 1 }))}</span>`
    : '';
  const heading = `<h1>${label}${esc(chapter.title)}</h1>`;
  return xhtml({
    title: chapter.title,
    lang: book.lang,
    body: `${heading}\n${chapter.xhtml}`,
  });
}

function navPage(book, chapterFiles, t) {
  const items = [
    `<li><a href="title.xhtml">${esc(t('book.titlepage'))}</a></li>`,
    ...chapterFiles.map((file, i) => `<li><a href="${file}">${esc(book.chapters[i].title)}</a></li>`),
  ];
  return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${esc(
    book.lang
  )}" lang="${esc(book.lang)}">
<head>
<meta charset="utf-8"/>
<title>${esc(t('book.contents'))}</title>
<link rel="stylesheet" type="text/css" href="style.css"/>
</head>
<body>
<nav epub:type="toc" id="toc">
<h1>${esc(t('book.contents'))}</h1>
<ol>
${items.join('\n')}
</ol>
</nav>
</body>
</html>
`;
}

function ncx(book, chapterFiles, t) {
  const points = [
    { file: 'title.xhtml', label: t('book.titlepage') },
    ...chapterFiles.map((file, i) => ({ file, label: book.chapters[i].title })),
  ];
  return `<?xml version="1.0" encoding="utf-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
<head>
<meta name="dtb:uid" content="${esc(book.id)}"/>
<meta name="dtb:depth" content="1"/>
<meta name="dtb:totalPageCount" content="0"/>
<meta name="dtb:maxPageNumber" content="0"/>
</head>
<docTitle><text>${esc(book.title)}</text></docTitle>
<navMap>
${points
  .map(
    (point, i) => `<navPoint id="nav${i + 1}" playOrder="${i + 1}">
<navLabel><text>${esc(point.label)}</text></navLabel>
<content src="${point.file}"/>
</navPoint>`
  )
  .join('\n')}
</navMap>
</ncx>
`;
}

function opf(book, chapterFiles, images) {
  const manifest = [
    '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>',
    '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',
    '<item id="css" href="style.css" media-type="text/css"/>',
    '<item id="titlepage" href="title.xhtml" media-type="application/xhtml+xml"/>',
    ...chapterFiles.map(
      (file, i) => `<item id="ch${i + 1}" href="${file}" media-type="application/xhtml+xml"/>`
    ),
    ...images.map(
      (image, i) => `<item id="img${i + 1}" href="${image.path}" media-type="${esc(image.mime)}"/>`
    ),
  ];
  const spine = [
    '<itemref idref="titlepage"/>',
    ...chapterFiles.map((_, i) => `<itemref idref="ch${i + 1}"/>`),
  ];

  return `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="${esc(
    book.lang
  )}" prefix="rendition: http://www.idpf.org/vocab/rendition/#">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="bookid">${esc(book.id)}</dc:identifier>
<dc:title>${esc(book.title)}</dc:title>
${book.author ? `<dc:creator>${esc(book.author)}</dc:creator>` : ''}
<dc:language>${esc(book.lang)}</dc:language>
<dc:source>${esc(book.sourceUrl)}</dc:source>
<dc:date>${book.date.toISOString().slice(0, 10)}</dc:date>
${book.site ? `<dc:publisher>${esc(book.site)}</dc:publisher>` : ''}
<meta property="dcterms:modified">${book.date.toISOString().replace(/\.\d+Z$/, 'Z')}</meta>
<meta property="rendition:layout">reflowable</meta>
<meta name="generator" content="SiteToEpub"/>
</metadata>
<manifest>
${manifest.join('\n')}
</manifest>
<spine toc="ncx">
${spine.join('\n')}
</spine>
</package>
`;
}

/**
 * @param {{
 *   title: string, author: string, site: string, lang: string, sourceUrl: string,
 *   date: Date, note?: string,
 *   chapters: {title: string, xhtml: string}[],
 *   images: {path: string, mime: string, data: Uint8Array}[]
 * }} book
 * @param {{colors: boolean, justify: boolean}} styleOptions
 */
export async function buildEpub(book, styleOptions, t) {
  book.id = book.id || `urn:uuid:${crypto.randomUUID()}`;
  book.lang = book.lang || 'sk';
  book.date = book.date || new Date();

  const chapterFiles = book.chapters.map((_, i) => `ch${pad(i + 1, 3)}.xhtml`);

  const entries = [
    { name: 'mimetype', data: 'application/epub+zip', store: true },
    {
      name: 'META-INF/container.xml',
      data: `<?xml version="1.0" encoding="utf-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
<rootfiles>
<rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
</rootfiles>
</container>
`,
    },
    { name: 'OEBPS/style.css', data: bookCss(styleOptions) },
    { name: 'OEBPS/title.xhtml', data: titlePage(book, t) },
    ...book.chapters.map((chapter, i) => ({
      name: `OEBPS/${chapterFiles[i]}`,
      data: chapterPage(book, chapter, i, t),
    })),
    { name: 'OEBPS/nav.xhtml', data: navPage(book, chapterFiles, t) },
    { name: 'OEBPS/toc.ncx', data: ncx(book, chapterFiles, t) },
    { name: 'OEBPS/content.opf', data: opf(book, chapterFiles, book.images) },
    ...book.images.map((image) => ({
      name: `OEBPS/${image.path}`,
      data: image.data,
      store: true,
    })),
  ];

  return createZip(entries);
}
