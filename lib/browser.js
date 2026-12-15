// Rozšírenie beží v Edge aj v Chrome. Texty preto nesmú hovoriť o jednom
// prehliadači natvrdo a adresa stránky so skratkami sa v každom volá inak.

// Od ktorej verzie má prehliadač zabudovaný prekladač.
// Edge: https://learn.microsoft.com/en-us/microsoft-edge/web-platform/translator-api
// Chrome: https://developer.chrome.com/docs/ai/translator-api
const TRANSLATOR_SINCE = { Edge: '148', Chrome: '138' };

/**
 * @returns {{name: string, scheme: string, shortcutsUrl: string,
 *            extensionsUrl: string, translatorSince: string}}
 */
export function browserInfo() {
  const brands = globalThis.navigator?.userAgentData?.brands || [];
  const agent = globalThis.navigator?.userAgent || '';

  // Ostatné odnože Chromia prijímajú adresy chrome://, takže ich netreba
  // rozlišovať — rozhoduje len to, či ide o Edge.
  const isEdge = brands.some((brand) => /edge/i.test(brand.brand)) || /\bEdg\//.test(agent);

  const name = isEdge ? 'Edge' : 'Chrome';
  const scheme = isEdge ? 'edge' : 'chrome';

  return {
    name,
    scheme,
    shortcutsUrl: `${scheme}://extensions/shortcuts`,
    extensionsUrl: `${scheme}://extensions`,
    translatorSince: TRANSLATOR_SINCE[name],
  };
}
