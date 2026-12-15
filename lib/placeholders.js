// Zástupné reťazce, ktorými content script označí miesta pre obrázky a pre
// preložený text, a ich spätné dosadenie.
//
// Prečo to nie je pevný reťazec: celý vstup pochádza z cudzej stránky a tá si
// doslovný zástupný reťazec vie vložiť do textu aj do hodnoty atribútu. Keby
// bol tvar známy dopredu, stránka by si vedela nechať dosadiť vlastný text
// doprostred atribútu a úvodzovkou z neho vyskočiť — teda prepašovať si do
// knihy vlastný atribút (napríklad `onload`). Preto každý beh dostane vlastné
// náhodné číslo, ktoré stránka nemôže uhádnuť.

/**
 * Nové zástupné reťazce pre jeden beh. Náhodná časť je šestnástkový zápis,
 * takže je bezpečná aj vnútri regulárneho výrazu.
 */
export function newTokens() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const nonce = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return { image: `sitetoepub:${nonce}:img:`, text: `sitetoepub:${nonce}:txt:` };
}

/**
 * Únik pre XML. Úvodzovka tu musí byť: dosadený text sa môže ocitnúť vnútri
 * hodnoty atribútu a bez nej by sa z nej dalo vyskočiť.
 */
export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Nahradí zástupné adresy obrázkov skutočnými cestami v knihe. Obrázok, ktorý
 * sa nepodarilo stiahnuť, zmizne aj so značkou.
 */
export function applyImages(xhtml, images, tokens) {
  const pattern = new RegExp(`<img\\s[^>]*?src="${tokens.image}(\\d+)"[^>]*?\\/>`, 'g');
  return xhtml.replace(pattern, (match, index) => {
    const image = images[Number(index)];
    if (!image) return '';
    return match.replace(tokens.image + index, image.path);
  });
}

/**
 * Dosadí text blokov späť na ich miesta.
 */
export function applyTexts(xhtml, texts, tokens) {
  const pattern = new RegExp(`${tokens.text}(\\d+)`, 'g');
  return xhtml.replace(pattern, (match, index) => {
    const text = texts[Number(index)];
    return text === undefined ? '' : escapeXml(text);
  });
}
