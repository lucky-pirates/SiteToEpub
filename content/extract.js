// Beží v izolovanom svete stránky spolu s vendor/Readability.js.
// Vytiahne článok, prevedie ho na bezpečné XHTML a voliteľne nasleduje
// stránkovanie. Výsledok je čistý objekt, ktorý prejde cez structured clone.

(() => {
  const KEEP = new Set([
    'p', 'br', 'hr', 'em', 'i', 'strong', 'b', 'u', 's', 'sup', 'sub', 'small',
    'a', 'blockquote', 'q', 'cite', 'ul', 'ol', 'li', 'dl', 'dt', 'dd',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'img', 'figure', 'figcaption',
    'pre', 'code', 'kbd', 'samp', 'div',
    'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption',
  ]);

  const VOID = new Set(['br', 'hr', 'img']);

  const UNWRAP = new Set([
    'span', 'font', 'center', 'section', 'article', 'main', 'header', 'footer',
    'aside', 'nav', 'label', 'time', 'mark', 'ins', 'del', 'abbr', 'bdi', 'wbr',
    // <picture> sa rozbalí, nie zahodí — vnútri je <img> s použiteľným src.
    // Weby s responzívnymi obrázkami (Substack) balia do neho všetky obrázky
    // článku a zahodenie celého prvku by knihu pripravilo o obrazovú prílohu.
    // Samotné <source> ide do DROP nižšie, tie na nič nepotrebujeme.
    'picture',
  ]);

  const DROP = new Set([
    'script', 'style', 'noscript', 'iframe', 'object', 'embed', 'video', 'audio',
    'canvas', 'svg', 'math', 'form', 'input', 'button', 'select', 'textarea',
    'template', 'link', 'meta', 'source', 'track',
  ]);

  // Bloky, ktoré sa prekladajú ako celok — model tak dostane súvislú vetu.
  const TRANSLATABLE = new Set([
    'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'dt', 'dd',
    'figcaption', 'caption', 'th', 'td', 'blockquote',
  ]);

  const ATTRS = {
    a: ['href'],
    img: ['src', 'alt'],
    td: ['colspan', 'rowspan'],
    th: ['colspan', 'rowspan'],
  };

  const NEXT_LABELS = [
    'ďalšia', 'dalsia', 'ďalšia strana', 'ďalej', 'dalej', 'nasledujúca',
    'pokračovanie', 'pokracovanie', 'next', 'next page', 'continue reading',
    'čítať ďalej', 'citat dalej', '»', '→', '›', '>>',
  ];

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function looksLikeNext(text) {
    const normalized = String(text || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!normalized || normalized.length > 40) return false;
    return NEXT_LABELS.some((label) =>
      new RegExp(`^${escapeRegExp(label)}(\\s|$|[»→›:.,])`).test(normalized) || normalized === label
    );
  }

  function cleanText(value) {
    return String(value || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
  }

  function absolute(href, base) {
    try {
      const url = new URL(href, base);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
      return url.href;
    } catch {
      return null;
    }
  }

  // --- čistenie do XHTML -----------------------------------------------------

  function pickImageSource(element, base) {
    const candidates = [
      element.getAttribute('src'),
      element.getAttribute('data-src'),
      element.getAttribute('data-original'),
    ];
    const srcset = element.getAttribute('srcset') || element.getAttribute('data-srcset');
    if (srcset) {
      const first = srcset.split(',')[0]?.trim().split(/\s+/)[0];
      if (first) candidates.push(first);
    }
    for (const candidate of candidates) {
      if (!candidate) continue;
      const url = absolute(candidate, base);
      if (url) return url;
    }
    return null;
  }

  function convert(source, target, xml, context) {
    for (const child of Array.from(source.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        if (child.nodeValue) target.appendChild(xml.createTextNode(child.nodeValue));
        continue;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) continue;

      const tag = child.localName.toLowerCase();
      if (DROP.has(tag)) continue;

      if (tag === 'img') {
        if (!context.includeImages) continue;
        const url = pickImageSource(child, context.base);
        if (!url) continue;
        let index = context.images.indexOf(url);
        if (index === -1) index = context.images.push(url) - 1;
        const image = xml.createElement('img');
        image.setAttribute('src', context.tokens.image + index);
        image.setAttribute('alt', cleanText(child.getAttribute('alt')));
        target.appendChild(image);
        continue;
      }

      if (UNWRAP.has(tag) || !KEEP.has(tag)) {
        convert(child, target, xml, context);
        continue;
      }

      const element = xml.createElement(tag);
      for (const name of ATTRS[tag] || []) {
        const value = child.getAttribute(name);
        if (!value) continue;
        if (name === 'href') {
          const url = absolute(value, context.base);
          if (url) element.setAttribute('href', url);
          continue;
        }
        element.setAttribute(name, cleanText(value));
      }
      if (tag === 'a' && !element.hasAttribute('href')) {
        convert(child, target, xml, context);
        continue;
      }

      target.appendChild(element);
      if (!VOID.has(tag)) convert(child, element, xml, context);
    }
  }

  function isEmptyBlock(element) {
    if (element.getElementsByTagName('img').length) return false;
    return !element.textContent.replace(/ /g, ' ').trim();
  }

  // Text bloku vymení za zástupný reťazec a originál odloží na preklad.
  // Bloky s obrázkom alebo s vnoreným blokom sa preskočia, aby sa nič nestratilo.
  function collectBlocks(element, texts, token) {
    for (const child of Array.from(element.children)) {
      if (TRANSLATABLE.has(child.tagName)) {
        const nested = Array.from(child.getElementsByTagName('*'));
        const hasBlock = nested.some((node) => TRANSLATABLE.has(node.tagName));
        const hasImage = nested.some((node) => node.tagName === 'img');
        const text = child.textContent;
        if (!hasBlock && !hasImage && text.trim()) {
          const index = texts.push(text) - 1;
          while (child.firstChild) child.removeChild(child.firstChild);
          child.appendChild(child.ownerDocument.createTextNode(token + index));
          continue;
        }
      }
      collectBlocks(child, texts, token);
    }
  }

  function toXhtml(html, options) {
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    const xml = document.implementation.createDocument(null, 'root', null);
    const root = xml.documentElement;
    const context = {
      base: options.base,
      images: options.images,
      includeImages: options.includeImages,
      tokens: options.tokens,
    };

    convert(parsed.body, root, xml, context);

    // Readability zabaľuje článok do vlastného divu, prípadne do viacerých.
    // Bez rozbalenia by iniciála ani čistenie prázdnych odstavcov nič nenašli.
    while (root.children.length === 1 && root.children[0].tagName === 'div') {
      const wrapper = root.children[0];
      while (wrapper.firstChild) root.insertBefore(wrapper.firstChild, wrapper);
      wrapper.remove();
    }

    for (const element of Array.from(root.children)) {
      if ((element.tagName === 'p' || element.tagName === 'div') && isEmptyBlock(element)) {
        element.remove();
      }
    }

    if (options.dropCap) {
      for (const element of Array.from(root.children)) {
        if (element.tagName !== 'p') continue;
        if (element.getElementsByTagName('img').length) break;
        if (element.textContent.trim().length >= 60) {
          element.setAttribute('class', 'first');
          break;
        }
      }
    }

    if (options.texts) collectBlocks(root, options.texts, options.tokens.text);

    const serializer = new XMLSerializer();
    return Array.from(root.childNodes)
      .map((node) => serializer.serializeToString(node))
      .join('\n');
  }

  // --- extrakcia -------------------------------------------------------------

  function readArticle(doc) {
    try {
      const clone = doc.cloneNode(true);
      return new Readability(clone, { charThreshold: 200, keepClasses: false }).parse();
    } catch {
      return null;
    }
  }

  function parseHtml(html, url) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const base = doc.createElement('base');
    base.setAttribute('href', url);
    (doc.head || doc.documentElement).prepend(base);
    return doc;
  }

  // --- stránkovanie ----------------------------------------------------------

  function sameOrigin(candidate, base) {
    try {
      return new URL(candidate).origin === new URL(base).origin;
    } catch {
      return false;
    }
  }

  function normalize(url) {
    try {
      const parsed = new URL(url);
      parsed.hash = '';
      return parsed.href;
    } catch {
      return url;
    }
  }

  function findNextLink(doc, base) {
    const attempt = (href) => {
      if (!href) return null;
      const url = absolute(href, base);
      if (!url || !sameOrigin(url, base)) return null;
      return normalize(url);
    };

    const rel = doc.querySelector('link[rel~="next"], a[rel~="next"]');
    const fromRel = attempt(rel?.getAttribute('href'));
    if (fromRel) return fromRel;

    for (const anchor of doc.querySelectorAll('a[href]')) {
      const label = anchor.getAttribute('aria-label') || anchor.getAttribute('title') || '';
      if (!looksLikeNext(anchor.textContent) && !looksLikeNext(label)) continue;
      const url = attempt(anchor.getAttribute('href'));
      if (url) return url;
    }
    return null;
  }

  function guessNumberedUrl(base) {
    try {
      const url = new URL(base);
      // Zámerne bez "p" a "pg" — na WordPresse je ?p=123 identifikátor článku,
      // nie číslo strany, a zvýšenie o jedna by pritiahlo cudzí text.
      for (const key of ['page', 'strana']) {
        const value = url.searchParams.get(key);
        if (value && /^\d+$/.test(value)) {
          url.searchParams.set(key, String(Number(value) + 1));
          return normalize(url.href);
        }
      }
      const match = url.pathname.match(/^(.*\/)(page|strana)\/(\d+)\/?$/i);
      if (match) {
        url.pathname = `${match[1]}${match[2]}/${Number(match[3]) + 1}`;
        return normalize(url.href);
      }
    } catch {
      /* neplatná URL, nevadí */
    }
    return null;
  }

  async function fetchDocument(url) {
    const response = await fetch(url, { credentials: 'include', redirect: 'follow' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    // Rovnaký pôvod sa overuje pred odoslaním, ale presmerovanie ho vie obísť.
    // Potom by sa cudzí obsah dostal do knihy pod hlavičkou pôvodného webu.
    if (response.url && !sameOrigin(response.url, url)) {
      throw new Error('presmerovanie mimo pôvodu');
    }
    const type = response.headers.get('content-type') || '';
    if (!/text\/html|application\/xhtml/i.test(type)) throw new Error('nie je HTML');
    return parseHtml(await response.text(), response.url || url);
  }

  // --- verejné rozhranie -----------------------------------------------------

  globalThis.__siteToEpubExtract = async (options) => {
    const settings = {
      followPagination: true,
      maxPages: 20,
      includeImages: true,
      dropCap: true,
      collectText: false,
      pageLabel: 'Page {n}',
      // Zástupné reťazce prichádzajú zvonka a sú pre každý beh iné, aby si ich
      // stránka nemohla podvrhnúť. Viď lib/placeholders.js.
      tokens: { image: 'sitetoepub:img:', text: 'sitetoepub:txt:' },
      ...options,
    };

    if (document.readyState !== 'complete') {
      await Promise.race([
        new Promise((resolve) => window.addEventListener('load', resolve, { once: true })),
        new Promise((resolve) => setTimeout(resolve, 3000)),
      ]);
    }

    const first = readArticle(document);
    if (!first || !first.content) {
      return { ok: false, reason: 'Na tejto stránke som nenašiel článok.' };
    }

    const images = [];
    const texts = settings.collectText ? [] : null;
    const chapters = [];
    const seen = new Set([normalize(location.href)]);
    let stoppedBecause = null;

    const addChapter = (article, url) => {
      const xhtmlBody = toXhtml(article.content, {
        base: url,
        images,
        texts,
        includeImages: settings.includeImages,
        dropCap: settings.dropCap,
        tokens: settings.tokens,
      });
      chapters.push({ title: cleanText(article.title), xhtml: xhtmlBody, url });
      return article.textContent || '';
    };

    let previousText = addChapter(first, location.href);
    let currentDoc = document;
    let currentUrl = location.href;

    if (settings.followPagination) {
      while (chapters.length < settings.maxPages) {
        const next = findNextLink(currentDoc, currentUrl) || guessNumberedUrl(currentUrl);
        if (!next) {
          stoppedBecause = null;
          break;
        }
        if (seen.has(next)) {
          stoppedBecause = { code: 'loop' };
          break;
        }
        seen.add(next);

        let nextDoc;
        try {
          nextDoc = await fetchDocument(next);
        } catch (error) {
          stoppedBecause = { code: 'fetchFailed', detail: error.message };
          break;
        }

        const article = readArticle(nextDoc);
        const text = article?.textContent || '';
        if (!article || text.trim().length < 200) {
          stoppedBecause = { code: 'noArticle' };
          break;
        }
        if (text.trim() === previousText.trim()) {
          stoppedBecause = { code: 'sameContent' };
          break;
        }

        previousText = addChapter(article, next);
        currentDoc = nextDoc;
        currentUrl = next;
      }

      if (!stoppedBecause && chapters.length >= settings.maxPages) {
        stoppedBecause = { code: 'limit', n: settings.maxPages };
      }
    }

    if (chapters.length > 1) {
      const firstTitle = chapters[0].title;
      chapters.forEach((chapter, index) => {
        if (index > 0 && chapter.title === firstTitle) {
          chapter.title = String(settings.pageLabel || 'Page {n}').replace('{n}', index + 1);
          // Vlastný popis netreba prekladať, je už v jazyku rozhrania.
          chapter.generated = true;
        }
      });
    }

    const lang = (document.documentElement.getAttribute('lang') || first.lang || 'sk').trim();

    return {
      ok: true,
      title: cleanText(first.title) || cleanText(document.title),
      author: cleanText(first.byline),
      site: cleanText(first.siteName) || location.hostname,
      lang: /^[A-Za-z]{2}([-_][A-Za-z0-9]+)?$/.test(lang) ? lang.replace('_', '-') : 'sk',
      sourceUrl: location.href,
      chapters,
      images,
      texts,
      note: stoppedBecause,
    };
  };
})();
