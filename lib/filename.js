// Zostavenie názvu súboru zo šablóny. Diakritika aj medzery zostávajú,
// zakázané znaky Windowsu idú preč.

// Okrem zakázaných a riadiacich znakov idú preč aj znaky, ktoré prevracajú
// smer písma — nimi sa dá zobrazený názov súboru sfalšovať.
const FORBIDDEN = new RegExp(
  '[\\\\/:*?"<>|\\u0000-\\u001f\\u200b-\\u200f\\u202a-\\u202e\\u2066-\\u2069\\ufeff]',
  'g'
);

// Mená zariadení v systéme Windows. Súbor s takým názvom sa nezapíše a zápis
// ticho zmizne, tak nech taký názov vôbec nevznikne.
const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i;

export function sanitizeSegment(value, fallback = 'stranka') {
  const cleaned = String(value ?? '')
    .replace(FORBIDDEN, '-')
    .replace(/\s+/g, ' ')
    .replace(/-{3,}/g, '--')
    .replace(/^[\s.\-]+|[\s.\-]+$/g, '')
    .slice(0, 120)
    .trim();
  if (!cleaned) return fallback;
  return RESERVED.test(cleaned) ? `_${cleaned}` : cleaned;
}

export function sanitizeSubfolder(value) {
  return String(value ?? '')
    .split(/[\\/]+/)
    .map((part) => sanitizeSegment(part, ''))
    .filter(Boolean)
    .join('/');
}

/**
 * @param {string} template napr. "{date} - {title}"
 * @param {{date: string, time: string, title: string, site: string, author: string}} values
 */
export function makeFilename(template, values) {
  const raw = String(template || '{date} - {title}').replace(
    /\{(date|time|title|site|author)\}/g,
    (_, key) => values[key] || ''
  );
  return `${sanitizeSegment(raw)}.epub`;
}

export function dateParts(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}${pad(date.getMinutes())}`,
  };
}
