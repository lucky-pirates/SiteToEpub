// Sadzba EPUB-u. Serifové písmo, veľkorysé riadkovanie, iniciála na začiatku
// kapitoly a citácie odsadené linkou — čo najbližšie k vysádzanej knihe.

const INK = '#29291f';
const PAPER = '#eee5cf';
const PAPER_LIGHT = '#f8f1df';
const MUTED = '#766f5e';
const GREEN = '#53684b';
const GREEN_DARK = '#304633';
const RUST = '#a3512d';
const RULE = '#c6b99b';

/**
 * @param {{colors: boolean, justify: boolean}} options
 */
export function bookCss({ colors = true, justify = true } = {}) {
  const ink = colors ? INK : 'inherit';
  const paper = colors ? PAPER : 'transparent';
  const paperLight = colors ? PAPER_LIGHT : 'transparent';
  const muted = colors ? MUTED : 'inherit';
  const green = colors ? GREEN : 'currentColor';
  const greenDark = colors ? GREEN_DARK : 'currentColor';
  const rust = colors ? RUST : 'inherit';
  const rule = colors ? RULE : 'currentColor';

  return `@charset "utf-8";

/* SiteToEpub — knižná sadzba */

html {
  font-size: 100%;
}

/* Zámerne bez max-width a margin:auto na body. To je technika webovej
   stránky — pevný stĺpec vycentrovaný na širokej obrazovke. V EPUB-e o šírku
   strany a okraje má rozhodovať čítačka podľa vlastného zariadenia a nastavení
   používateľa. Niektoré čítačky majú popri preklápacom režime aj režim, ktorý
   XHTML vykresľuje doslovne ako webovú stránku — tam by pevná šírka na širokej
   obrazovke spôsobila presne to, čo má tento komentár pripomínať: úzky pás
   textu uprostred. */
body {
  margin: 0;
  padding: 1.4em 1.2em 2.4em;
  color: ${ink};
  background: ${paper};
  font-family: Georgia, "Times New Roman", "Liberation Serif", serif;
  line-height: 1.76;
  text-rendering: optimizeLegibility;
  widows: 3;
  orphans: 3;
}

p {
  margin: 0 0 1.18em;
  text-indent: 0;
  text-align: ${justify ? 'justify' : 'left'};
  ${justify ? 'hyphens: auto;\n  -webkit-hyphens: auto;\n  adobe-hyphenate: auto;' : ''}
  widows: 3;
  orphans: 3;
}

h1, h2, h3, h4, h5, h6 {
  font-weight: 400;
  line-height: 1.06;
  letter-spacing: -0.035em;
  text-align: left;
  page-break-after: avoid;
  break-after: avoid;
}

h1 {
  font-size: 2.15em;
  margin: 0 0 0.9em;
}

h2 {
  font-size: 1.7em;
  margin: 1.6em 0 0.85em;
}

h3 {
  font-size: 1.3em;
  margin: 1.5em 0 0.7em;
  letter-spacing: -0.02em;
}

h4, h5, h6 {
  font-size: 1.08em;
  margin: 1.4em 0 0.6em;
  letter-spacing: 0;
}

.chapter-number {
  display: block;
  margin-bottom: 1.1em;
  color: ${rust};
  font-size: 0.4em;
  line-height: 1.4;
  letter-spacing: 0.25em;
  text-transform: uppercase;
}

p.first::first-letter {
  float: left;
  margin: 0.07em 0.1em -0.08em 0;
  color: ${greenDark};
  font-size: 4.4em;
  line-height: 0.76;
}

blockquote {
  margin: 2em 0;
  padding: 0.6em 1.6em;
  border-left: 2px solid ${green};
}

blockquote p:last-child {
  margin-bottom: 0;
}

em, i, cite {
  color: ${muted};
  font-style: italic;
}

a {
  color: ${colors ? green : 'inherit'};
  text-decoration: none;
  border-bottom: 1px solid ${rule};
}

hr {
  border: 0;
  height: 1px;
  width: 40%;
  margin: 2.4em auto;
  background: ${rule};
}

ul, ol {
  margin: 0 0 1.18em;
  padding-left: 1.6em;
}

li {
  margin-bottom: 0.35em;
}

img {
  max-width: 100%;
  height: auto;
}

figure {
  margin: 2em 0;
  text-align: center;
  page-break-inside: avoid;
  break-inside: avoid;
}

figcaption {
  margin-top: 0.6em;
  color: ${muted};
  font-size: 0.82em;
  font-style: italic;
  line-height: 1.5;
  text-align: center;
}

table {
  width: 100%;
  margin: 1.8em 0;
  border-collapse: collapse;
  font-size: 0.92em;
}

th, td {
  padding: 0.4em 0.6em;
  border-bottom: 1px solid ${rule};
  text-align: left;
  vertical-align: top;
}

th {
  font-weight: 400;
  color: ${muted};
  font-size: 0.86em;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

pre, code, kbd, samp {
  font-family: "Courier New", "Liberation Mono", monospace;
  font-size: 0.88em;
}

pre {
  margin: 1.6em 0;
  padding: 0.9em 1.1em;
  overflow-wrap: break-word;
  white-space: pre-wrap;
  border-left: 2px solid ${rule};
}

sup, sub {
  font-size: 0.7em;
  line-height: 0;
}

/* titulná strana */

body.titlepage {
  background: ${paperLight};
  padding-top: 3.5em;
}

.titlepage h1 {
  margin: 0 0 0.45em;
  font-size: 2.6em;
  line-height: 1.03;
}

.titlepage .byline {
  margin: 0 0 2.6em;
  font-size: 1.05em;
  font-style: italic;
  color: ${muted};
  text-align: left;
}

.titlepage .divider {
  width: 4rem;
  margin: 0 0 2.4em;
}

.titlepage .meta {
  margin: 0 0 0.4em;
  font-size: 0.78em;
  line-height: 1.7;
  letter-spacing: 0.03em;
  color: ${muted};
  text-align: left;
}

.titlepage .meta a {
  border-bottom: 0;
  color: ${muted};
  overflow-wrap: break-word;
  word-break: break-all;
}

.titlepage .note {
  margin-top: 2em;
  font-size: 0.78em;
  color: ${rust};
  text-align: left;
}
`;
}
