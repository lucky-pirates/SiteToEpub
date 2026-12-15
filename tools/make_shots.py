"""Poskladá stránku, z ktorej sa vyrobia obrázky do obchodu.

Kompozície používajú skutočné značkovanie a skutočné CSS rozšírenia, nie
prekreslenú grafiku — obchod odmieta obrázky, ktoré neukazujú to, čo používateľ
naozaj uvidí.

Vyrába päť screenshotov 1280x800 v angličtine aj slovenčine a dve promo
dlaždice. Hotovú stránku otvor cez lokálny server; `grabAll()` v nej vráti
všetky obrázky naraz.
"""

import base64
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "test" / "_shots"

TEXT = {
    "en": {
        "1-save": ("One click turns an article into a book",
                   "The checkbox decides whether the text is translated on the way. Then just Create EPUB."),
        "2-book": ("A book, not a clipping",
                   "Serif type, generous line spacing, an initial capital, quotations with a rule. No ads, no menus."),
        "3-translate": ("Translation on your own machine",
                        "The translator built into your browser. The text never leaves it, and it needs no account or key."),
        "4-chapters": ("Long articles stay whole",
                       "An article split across pages is followed and assembled into one book with chapters."),
        "5-settings": ("Saved where you want it",
                       "Any folder on your disk, or a subfolder of Downloads. A synced folder works nicely."),
        "addr": "example.com/how-the-bread-was-baked",
        "check": "Translate into: English",
        "run": "Create EPUB",
        "options": "Extension settings",
        "page_title": "How the bread was baked",
        "page_p1": "The starter lived in a stoneware pot on the shelf above the stove and had its moods. In winter it was slow and sulking; in summer it boiled over the rim before anyone could look.",
        "page_p2": "She poured the flour by eye, the water by eye, the salt from her palm. When I once asked for exact amounts, she looked at me as if I had asked how long autumn should take.",
        "page_p3": "The bowl went under a cloth and the cloth under a quilt. For two hours the kitchen went quiet, though nothing in it stopped happening.",
        "book_byline": "By Jane Novak, 14 March",
        "book_first": "The starter lived in a stoneware pot on the shelf above the stove and had its moods. In winter it was slow and sulking; in summer it boiled over the rim before anyone could look. Grandmother said you adapt to it, not the other way round.",
        "book_p2": "She poured the flour by eye, the water by eye, the salt from her palm. When I once asked for exact amounts, she looked at me as if I had asked how long autumn should take. <em>As much as it needs,</em> she said, and went on kneading.",
        "book_quote": "The dough will tell you when it is ready. You listen with your fingers, not with a clock.",
        "col_src": "Original text",
        "col_dst": "In the book",
        "foot": "Translated paragraph by paragraph, so the grammar comes out right. The model downloads on first use and then works offline.",
        "ch_head": "Contents",
        "ch_items": ["Title page", "Chapter 1", "Chapter 2", "Chapter 3"],
        "ch_note": "Three pages of one article, assembled into a single book. The notification always tells you how many were found.",
        "sec_where": "Where to save", "opt_dl": "Subfolder in Downloads", "opt_folder": "A folder you pick",
        "btn_pick": "Pick a folder…", "folder_named": "folder", "folder_name": "Books",
        "sec_name": "File name", "lbl_tpl": "Template", "sample": "Example: 2026-12-15 - How the bread was baked.epub",
        "sec_scope": "Scope", "chk_pag": "Follow pagination and build chapters", "chk_img": "Embed images in the book",
        "tagline": "Save the article you are reading as a book",
    },
    "sk": {
        "1-save": ("Jeden klik a článok je kniha",
                   "Políčko rozhodne, či sa text cestou preloží. Potom už len Vytvoriť EPUB."),
        "2-book": ("Kniha, nie výstrižok",
                   "Serifová sadzba, riadkovanie, iniciála, citácie s linkou. Bez reklám a bez menu."),
        "3-translate": ("Preklad priamo v počítači",
                        "Prekladač zabudovaný v prehliadači. Text nikam neodchádza a nepotrebuje účet ani kľúč."),
        "4-chapters": ("Dlhé články zostanú celé",
                       "Článok rozdelený na viac strán rozšírenie nasleduje a poskladá z neho jednu knihu s kapitolami."),
        "5-settings": ("Uloží tam, kam povieš",
                       "Ľubovoľný priečinok na disku alebo podpriečinok v Stiahnuté. Pokojne taký, čo sa synchronizuje."),
        "addr": "priklad.sk/ako-sa-piekol-chlieb",
        "check": "Preložiť do jazyka: Angličtina",
        "run": "Vytvoriť EPUB",
        "options": "Nastavenia rozšírenia",
        "page_title": "Ako sa piekol chlieb",
        "page_p1": "Kvások žil v kameninovom hrnci na polici nad sporákom a mal svoje nálady. V zime bol pomalý a urazený, v lete vykypel cez okraj skôr, než sa stihol niekto pozrieť.",
        "page_p2": "Múku sypala od oka, vodu liala od oka, soľ sypala z dlane. Keď som sa raz spýtal na presné množstvá, pozrela sa na mňa, ako keby som sa pýtal, koľko presne má trvať jeseň.",
        "page_p3": "Misa išla pod utierku a utierka pod perinu. Kuchyňa sa na dve hodiny stíšila, hoci sa v nej nič neprestalo diať.",
        "book_byline": "Napísala Jana Nováková, 14. marca",
        "book_first": "Kvások žil v kameninovom hrnci na polici nad sporákom a mal svoje nálady. V zime bol pomalý a urazený, v lete vykypel cez okraj skôr, než sa stihol niekto pozrieť. Stará mama tvrdila, že sa treba prispôsobiť jemu, nie naopak.",
        "book_p2": "Múku sypala od oka, vodu liala od oka, soľ sypala z dlane. Keď som sa raz spýtal na presné množstvá, pozrela sa na mňa, ako keby som sa pýtal, koľko presne má trvať jeseň. <em>Toľko, koľko treba,</em> povedala a pokračovala v miesení.",
        "book_quote": "Cesto ti povie, kedy je hotové. Stačí ho počúvať prstami, nie hodinkami.",
        "col_src": "Pôvodný text",
        "col_dst": "V knihe",
        "foot": "Prekladá sa po odstavcoch, aby text dával zmysel. Model sa stiahne pri prvom použití a potom funguje aj bez siete.",
        "ch_head": "Obsah",
        "ch_items": ["Titulná strana", "Kapitola 1", "Kapitola 2", "Kapitola 3"],
        "ch_note": "Tri strany jedného článku, poskladané do jednej knihy. Notifikácia vždy povie, koľko ich našlo.",
        "sec_where": "Kam ukladať", "opt_dl": "Podpriečinok v Stiahnuté", "opt_folder": "Vybraný priečinok na disku",
        "btn_pick": "Vybrať priečinok…", "folder_named": "priečinok", "folder_name": "Knihy",
        "sec_name": "Názov súboru", "lbl_tpl": "Šablóna", "sample": "Ukážka: 2026-12-15 - Ako sa piekol chlieb.epub",
        "sec_scope": "Rozsah", "chk_pag": "Nasledovať stránkovanie a poskladať kapitoly", "chk_img": "Vkladať obrázky do knihy",
        "tagline": "Ulož článok, ktorý čítaš, ako knihu",
    },
}

TRANSLATED = {
    "en": "The starter lived in a stoneware pot on the shelf above the stove and had its moods. In winter it was slow and sulking.",
    "sk": "Kvások žil v kameninovom hrnci na polici nad sporákom a mal svoje nálady. V zime bol pomalý a urazený.",
}
SOURCE_TEXT = {
    "en": "Kvások žil v kameninovom hrnci na polici nad sporákom a mal svoje nálady. V zime bol pomalý a urazený.",
    "sk": "The starter lived in a stoneware pot on the shelf above the stove and had its moods. In winter it was slow and sulking.",
}


def data_uri(path):
    return "data:image/png;base64," + base64.b64encode((ROOT / path).read_bytes()).decode()


def bodies(t, icon):
    return {
        "1-save": f"""
        <div class="browser">
          <div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span>
            <span class="addr">{t['addr']}</span><img class="toolbar-icon" src="{icon}" alt=""></div>
          <div class="page">
            <h1 class="page-h1">{t['page_title']}</h1>
            <p class="page-p">{t['page_p1']}</p>
            <p class="page-p">{t['page_p2']}</p>
            <p class="page-p dim">{t['page_p3']}</p>
          </div>
          <div class="popup">
            <label class="check"><input type="checkbox" checked><span>{t['check']}</span></label>
            <button class="run">{t['run']}</button><hr>
            <button class="plain">{t['options']}</button>
          </div>
        </div>""",
        "2-book": f"""
        <div class="book">
          <h1 class="chapter-title">{t['page_title']}</h1>
          <p class="meta-line">{t['book_byline']}</p>
          <p class="first">{t['book_first']}</p>
          <p>{t['book_p2']}</p>
          <blockquote><p>{t['book_quote']}</p></blockquote>
        </div>""",
        "3-translate": f"""
        <div class="two">
          <div class="col"><div class="col-head">{t['col_src']}</div><p>{SOURCE_TEXT[t['_lang']]}</p></div>
          <div class="arrow">→</div>
          <div class="col"><div class="col-head">{t['col_dst']}</div><p>{TRANSLATED[t['_lang']]}</p></div>
        </div>
        <p class="footnote">{t['foot']}</p>""",
        "4-chapters": f"""
        <div class="book nav">
          <h1 class="chapter-title">{t['ch_head']}</h1>
          <ol class="toc">{''.join(f'<li>{i}</li>' for i in t['ch_items'])}</ol>
        </div>
        <p class="footnote">{t['ch_note']}</p>""",
        "5-settings": f"""
        <div class="opts">
          <h2 class="sec">{t['sec_where']}</h2>
          <label class="line"><input type="radio"><span>{t['opt_dl']}</span></label>
          <label class="line"><input type="radio" checked><span>{t['opt_folder']}</span></label>
          <div class="indent"><span class="btn-outline">{t['btn_pick']}</span>
            <span class="muted">{t['folder_named']} <strong>{t['folder_name']}</strong></span></div>
          <h2 class="sec">{t['sec_name']}</h2>
          <div class="field"><div class="field-label">{t['lbl_tpl']}</div>
            <div class="input">{{date}} - {{title}}</div>
            <div class="muted small">{t['sample']}</div></div>
          <h2 class="sec">{t['sec_scope']}</h2>
          <label class="line"><input type="checkbox" checked><span>{t['chk_pag']}</span></label>
          <label class="line"><input type="checkbox" checked><span>{t['chk_img']}</span></label>
        </div>""",
    }


def build():
    OUT.mkdir(parents=True, exist_ok=True)
    ui_css = (ROOT / "lib" / "ui.css").read_text(encoding="utf-8")
    icon = data_uri("icons/icon-128.png")

    sections = []
    for lang, t in TEXT.items():
        t = dict(t, _lang=lang)
        for name, body in bodies(t, icon).items():
            title, sub = t[name]
            sections.append(
                f'<section class="shot" id="s-{lang}-{name}" data-name="{name}" data-lang="{lang}">'
                f'<div class="inner"><h1 class="headline">{title}</h1>'
                f'<p class="sub">{sub}</p>{body}</div></section>'
            )

    # promo dlaždice — len značka a jedna veta, žiadny screenshot
    for name, w, h in (("promo-small-440x280", 440, 280), ("promo-marquee-1400x560", 1400, 560)):
        big = h > 300
        sections.append(
            f'<section class="promo" id="s-promo-{name}" data-name="{name}" data-lang="promo" '
            f'style="width:{w}px;height:{h}px">'
            f'<div class="promo-inner" style="padding:{"56px 72px" if big else "26px 30px"}">'
            f'<img class="promo-icon" src="{icon}" alt="" style="width:{96 if big else 54}px">'
            f'<div><div class="promo-name" style="font-size:{64 if big else 30}px">SiteToEpub</div>'
            f'<div class="promo-tag" style="font-size:{24 if big else 13}px">{TEXT["en"]["tagline"]}</div>'
            f'</div></div></section>'
        )

    html = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>SiteToEpub — obrázky</title>
<style>
{ui_css}
body {{ margin: 0; font-size: 16px; }}
.shot, .promo {{ overflow: hidden; background: var(--paper); color: var(--ink);
  font-family: Georgia, "Times New Roman", serif; margin: 0 0 20px; }}
.shot {{ width: 1280px; height: 800px; }}
.inner {{ padding: 56px 72px; height: 100%; box-sizing: border-box; }}
.headline {{ margin: 0 0 .25em; font-size: 46px; font-weight: 400; letter-spacing: -.03em; line-height: 1.05; }}
.sub {{ margin: 0 0 36px; font-size: 20px; font-style: italic; color: var(--muted); max-width: 46em; }}
.browser {{ position: relative; border: 1px solid var(--rule); border-radius: 4px; background: #fff; height: 560px; overflow: hidden; }}
.bar {{ display: flex; align-items: center; gap: 10px; padding: 12px 16px; background: #f2ece0; border-bottom: 1px solid var(--rule); }}
.dot {{ width: 11px; height: 11px; border-radius: 50%; background: var(--rule); }}
.addr {{ flex: 1; margin-left: 10px; padding: 6px 14px; background: #fff; border: 1px solid var(--rule); border-radius: 14px; font-size: 14px; color: var(--muted); }}
.toolbar-icon {{ width: 28px; height: 28px; }}
.page {{ padding: 36px 56px; }}
.page-h1 {{ margin: 0 0 .5em; font-size: 32px; font-weight: 400; color: #222; }}
.page-p {{ margin: 0 0 1em; font-size: 16px; line-height: 1.7; color: #333; max-width: 36em; }}
.page-p.dim {{ color: #999; }}
.popup {{ position: absolute; top: 56px; right: 24px; width: 258px; padding: 8px; background: var(--paper);
  border: 1px solid var(--rule); border-radius: 3px; box-shadow: 0 12px 34px rgba(31,28,19,.3); font-size: 15px; line-height: 1.5; }}
.popup .check {{ display: flex; align-items: baseline; gap: .55rem; padding: .45rem .6rem; }}
.popup input {{ margin: 0; accent-color: var(--green); }}
.popup .run {{ display: block; width: 100%; margin-top: .5rem; padding: .5rem .7rem; border: 1px solid var(--green);
  border-radius: 2px; background: var(--paper-light); color: var(--green-dark); font: inherit; text-align: center; }}
.popup .plain {{ display: block; width: 100%; padding: .5rem .6rem; border: 0; background: transparent; color: var(--ink); font: inherit; text-align: left; }}
.popup hr {{ border: 0; height: 1px; margin: 8px 4px 5px; background: var(--rule); }}
.book {{ max-width: 760px; margin: 0 auto; padding: 44px 56px; background: var(--paper-light);
  border: 1px solid var(--rule); height: 540px; box-sizing: border-box; overflow: hidden; line-height: 1.76; font-size: 17px; }}
.book.nav {{ height: 420px; }}
.chapter-title {{ margin: 0 0 .5em; font-size: 34px; font-weight: 400; letter-spacing: -.035em; }}
.meta-line {{ margin: 0 0 1.6em; font-size: 13px; color: var(--muted); }}
.book p {{ margin: 0 0 1.18em; text-align: justify; }}
.book .first::first-letter {{ float: left; margin: .07em .1em -.08em 0; color: var(--green-dark); font-size: 4.4em; line-height: .76; }}
.book em {{ color: var(--muted); font-style: italic; }}
.book blockquote {{ margin: 1.6em 0; padding: .4em 1.6em; border-left: 2px solid var(--green); }}
.book blockquote p {{ margin: 0; }}
.toc {{ margin: 0; padding-left: 1.4em; font-size: 19px; line-height: 2.2; }}
.two {{ display: flex; align-items: stretch; gap: 28px; }}
.col {{ flex: 1; padding: 28px 32px; background: var(--paper-light); border: 1px solid var(--rule); }}
.col-head {{ font-size: 12px; letter-spacing: .25em; text-transform: uppercase; color: var(--rust); margin-bottom: 1em; }}
.col p {{ margin: 0; font-size: 18px; line-height: 1.76; }}
.arrow {{ align-self: center; font-size: 34px; color: var(--green); }}
.footnote {{ margin-top: 32px; font-size: 16px; font-style: italic; color: var(--muted); max-width: 52em; }}
.opts {{ max-width: 760px; }}
.sec {{ margin: 1.6em 0 .8em; font-size: 12px; font-weight: 400; letter-spacing: .25em; text-transform: uppercase;
  color: var(--rust); border-top: 1px solid var(--rule); padding-top: 1.4em; }}
.opts .sec:first-child {{ margin-top: 0; border-top: 0; padding-top: 0; }}
.line {{ display: flex; align-items: baseline; gap: .6rem; margin-bottom: .6em; font-size: 17px; }}
.line input {{ margin: 0; accent-color: var(--green); }}
.indent {{ margin: 0 0 .4em 1.7rem; display: flex; align-items: center; gap: 14px; }}
.btn-outline {{ padding: .4rem 1rem; border: 1px solid var(--green); border-radius: 2px; color: var(--green-dark); font-size: 15px; }}
.muted {{ color: var(--muted); font-size: 15px; }}
.muted strong {{ color: var(--ink); font-weight: 400; }}
.small {{ font-size: 13px; margin-top: .5em; }}
.field-label {{ font-size: 12px; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); margin-bottom: .35em; }}
.input {{ padding: .5rem .7rem; border: 1px solid var(--rule); border-radius: 2px; background: var(--paper-light); font-size: 16px; max-width: 420px; }}
.promo-inner {{ display: flex; align-items: center; gap: 24px; height: 100%; box-sizing: border-box; }}
.promo-name {{ font-weight: 400; letter-spacing: -.03em; line-height: 1; }}
.promo-tag {{ margin-top: .5em; font-style: italic; color: var(--muted); line-height: 1.4; }}
</style></head><body>
{''.join(sections)}
<script>
async function render(node) {{
  const clone = node.cloneNode(true);
  clone.style.margin = '0';
  // foreignObject potrebuje dobre tvarované XML, takže značky musí uzavrieť
  // XMLSerializer — `<input checked>` by inak celé SVG zhodilo.
  const wrapper = document.createElement('div');
  const styleEl = document.createElement('style');
  styleEl.textContent = document.querySelector('style').textContent;
  wrapper.appendChild(styleEl); wrapper.appendChild(clone);
  const markup = new XMLSerializer().serializeToString(wrapper);
  const w = node.offsetWidth, h = node.offsetHeight;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '">' +
    '<foreignObject width="100%" height="100%">' + markup + '</foreignObject></svg>';
  const image = new Image();
  await new Promise((ok, fail) => {{ image.onload = ok; image.onerror = () => fail(new Error('SVG'));
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }});
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  canvas.getContext('2d').drawImage(image, 0, 0);
  return canvas.toDataURL('image/png').split(',')[1];
}}
window.grabAll = async () => {{
  const out = [];
  for (const node of document.querySelectorAll('.shot, .promo')) {{
    out.push({{ lang: node.dataset.lang, name: node.dataset.name, png: await render(node) }});
  }}
  return out;
}};
</script></body></html>
"""
    (OUT / "shots.html").write_text(html, encoding="utf-8")
    print(f"zapísané: {(OUT / 'shots.html').relative_to(ROOT).as_posix()} ({len(sections)} obrázkov)")


if __name__ == "__main__":
    build()
