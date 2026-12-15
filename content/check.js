// Rýchly test, či sa na stránke dá nájsť článok. Hodnota posledného výrazu
// je to, čo executeScript vráti do service workera.

(() => {
  try {
    if (!/^https?:$/.test(location.protocol)) return false;
    return isProbablyReaderable(document, { minContentLength: 140, minScore: 20 });
  } catch {
    return false;
  }
})();
