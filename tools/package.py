"""Zabalí rozšírenie do .zip na nahratie do obchodu.

Do balíčka ide len to, čo rozšírenie naozaj potrebuje. Testy, náradie, podklady
pre obchod a dokumentácia sa vynechávajú — kód v balíčku číta recenzent a každý
súbor navyše je niečo, čo musí zbytočne preberať.

Použitie:
    python tools/package.py            # vytvorí dist/sitetoepub-<verzia>.zip
    python tools/package.py --check    # len skontroluje, nič nezapíše
"""

import json
import pathlib
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent

# Čo ide do balíčka. Výslovný zoznam, nie vylučovanie — nový súbor sa tak
# nedostane do obchodu náhodou.
INCLUDE_FILES = [
    "manifest.json",
    "background.js",
    "popup.html",
    "popup.js",
    "options.html",
    "options.js",
    "LICENSE",
]

INCLUDE_DIRS = [
    ("_locales", "*/messages.json"),
    ("content", "*.js"),
    ("icons", "*.png"),
    ("lib", "*.js"),
    ("lib", "*.css"),
    ("vendor", "*.js"),
]

# Licencia priloženej knižnice musí ísť so súborom, vyžaduje to Apache-2.0.
INCLUDE_EXTRA = ["vendor/LICENSE-Readability"]


def collect():
    files = []
    for name in INCLUDE_FILES + INCLUDE_EXTRA:
        path = ROOT / name
        if not path.is_file():
            raise SystemExit(f"chýba súbor: {name}")
        files.append(path)
    for folder, pattern in INCLUDE_DIRS:
        found = sorted((ROOT / folder).glob(pattern))
        if not found:
            raise SystemExit(f"v priečinku {folder} nič nesedí na {pattern}")
        files.extend(found)
    return sorted(set(files))


def check(files):
    problems = []
    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))

    if manifest.get("manifest_version") != 3:
        problems.append("manifest_version musí byť 3")
    if "update_url" in manifest:
        problems.append("update_url musí byť preč, obchod ho dopĺňa sám")

    version = manifest.get("version", "")
    parts = version.split(".")
    if not (1 <= len(parts) <= 4) or not all(p.isdigit() and int(p) <= 65535 for p in parts):
        problems.append(f"verzia {version!r} nemá platný tvar")

    # Každý súbor z manifestu musí byť v balíčku.
    relative = {f.relative_to(ROOT).as_posix() for f in files}
    referenced = set()
    for size, path in manifest.get("icons", {}).items():
        referenced.add(path)
    action = manifest.get("action", {})
    for size, path in action.get("default_icon", {}).items():
        referenced.add(path)
    referenced.add(manifest["background"]["service_worker"])
    referenced.add(manifest["options_ui"]["page"])
    for path in sorted(referenced):
        if path not in relative:
            problems.append(f"manifest odkazuje na {path}, ale v balíčku nie je")

    # Jazyky deklarované v manifeste musia mať svoj messages.json.
    if "default_locale" in manifest:
        default = f"_locales/{manifest['default_locale']}/messages.json"
        if default not in relative:
            problems.append(f"default_locale bez súboru: {default}")

    for path in sorted(relative):
        if path.startswith(("test/", "tools/", "docs/", ".claude/")):
            problems.append(f"do balíčka sa dostal vývojový súbor: {path}")

    return manifest, problems


def main():
    files = collect()
    manifest, problems = check(files)

    total = sum(f.stat().st_size for f in files)
    print(f"verzia {manifest['version']}, {len(files)} súborov, {total / 1024:.0f} kB nezbalene")
    for path in sorted(f.relative_to(ROOT).as_posix() for f in files):
        print(f"  {path}")

    if problems:
        print("\nproblémy:")
        for problem in problems:
            print(f"  ! {problem}")
        return 1
    print("\nkontrola v poriadku")

    if "--check" in sys.argv:
        return 0

    dist = ROOT / "dist"
    dist.mkdir(exist_ok=True)
    target = dist / f"sitetoepub-{manifest['version']}-chrome-web-store.zip"
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as archive:
        for path in files:
            archive.write(path, path.relative_to(ROOT).as_posix())
    print(f"\nzapísané: {target.relative_to(ROOT).as_posix()} ({target.stat().st_size / 1024:.0f} kB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
