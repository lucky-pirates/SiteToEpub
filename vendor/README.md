# Vendorované knižnice

## Readability

[Mozilla Readability](https://github.com/mozilla/readability), licencia Apache-2.0
(plné znenie v `LICENSE-Readability`).

Stiahnuté z vetvy `main` dňa 5. 9. 2026. Presný commit sa vtedy nezaznamenal,
preto sú tu odtlačky — podľa nich sa dá kedykoľvek overiť, či sú súbory stále
tie isté, a porovnať ich s vydaním od Mozilly.

| Súbor | Veľkosť | SHA-256 |
|---|---|---|
| `Readability.js` | 90944 B | `e9330028c8a5a4aa7d75147be2605d520f7f213c7b28474947dc0e9c984e9bed` |
| `Readability-readerable.js` | 4279 B | `e73600367067be2da322c0f26be9c4ec7759cd01b630dbb57278c326e5b5aba8` |

Súbory sú zámerne needitované a nezmenšené — obchod s rozšíreniami zahmlený kód
odmieta a recenzent musí vedieť prečítať, čo sa púšťa na stránky.

Overenie:

```bash
sha256sum vendor/Readability.js vendor/Readability-readerable.js
```
