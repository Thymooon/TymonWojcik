#!/usr/bin/env python3
"""
Generator wariantów obrazów portfolio (WebP + LQIP).

Co robi:
  1. Czyta listę prac z data/works.js (pole "image") — kolejność jak na stronie.
  2. Dla każdego pliku zapisuje mniejsze wersje WebP:
        <folder>/720/<nazwa>.webp, <folder>/1024/<nazwa>.webp,
        <folder>/1600/<nazwa>.webp, <folder>/2048/<nazwa>.webp
     (tylko te, które są mniejsze od oryginału — nie powiększamy obrazów).
  3. Dla plików JPEG/PNG (np. "inne prace") robi dodatkowo wersję WebP w pełnej
     rozdzielczości — to ona jest dowożona przy powiększeniu zamiast 2–4 MB JPG.
     To samo robi dla źródeł WebP większych niż limit (np. skan 7000 × 10000 px):
     oryginał takiego obrazu jest za duży do zdekodowania na telefonie.
  4. Zapisuje manifest data/images.js: src / srcset / sizes / lqip / full.
  5. Wstawia do index.html blok preloadu pierwszej pracy (między znacznikami).

Dlaczego tak: telefon pokazuje obraz w polu ~340×530 CSS px, czyli ~1020 px
urządzenia przy DPR 3. Oryginały mają 3200–3400 px, bo były przygotowane pod
powiększenie 3× — bez wariantów każdy slajd to ~1 MB. Wariant 1024 px waży
40–250 KB, a pełny plik dojeżdża tylko wtedy, gdy ktoś naprawdę tapnie lupę.
Na desktopie pole obrazu ma 928 × 686 jednostek planszy 16:9 (style.css),
czyli do ~1100 px CSS — dlatego jest też wariant 2048 px (Retina na dużym
monitorze), a `sizes` jest liczone dla każdej pracy z jej proporcji.

Uruchamianie (po dodaniu/zmianie zdjęcia):
    python3 tools/build-images.py

Po zmianie samego kodu strony (style.css / app.js / data/*.js) nie trzeba
przebudowywać obrazów — wystarczy podbić wersję w adresach:
    python3 tools/build-images.py --versions

Wymaga Pillow (`pip3 install pillow`) — na macOS 13+ wystarczy systemowe
/usr/bin/python3 z doinstalowanym pillow.
"""

import base64
import hashlib
import io
import json
import math
import re
import sys
from pathlib import Path

from PIL import Image, ImageFilter, ImageOps, features

ROOT = Path(__file__).resolve().parent.parent
WORKS_JS = ROOT / 'data' / 'works.js'
MANIFEST_JS = ROOT / 'data' / 'images.js'
INDEX_HTML = ROOT / 'index.html'

WIDTHS = (720, 1024, 1600, 2048)   # warianty szerokości (px); 2048 tylko na desktop
QUALITY = 82                 # WebP dla wariantów
FULL_QUALITY = 86            # WebP w pełnej rozdzielczości (tylko ze źródeł JPEG)
MAX_FULL_WIDTH = 4000        # większych nie ma sensu trzymać (i tak nie widać)
MAX_FULL_HEIGHT = 6000       # ten sam limit dla wysokich portretów i skanów
LQIP_WIDTH = 24              # miniaturka-zaślepka (~0,2 KB base64)
LQIP_QUALITY = 60

# Pole obrazu na planszy desktopowej (style.css, sekcja DESKTOP): 928 × 686
# jednostek planszy 1600 × 900. Liczby MUSZĄ się zgadzać z CSS — z nich wynika
# realna szerokość obrazu, którą dostaje przeglądarka w atrybucie "sizes".
DESKTOP_BOX_WIDTH = 928
DESKTOP_BOX_HEIGHT = 686
DESKTOP_BOARD_WIDTH = 1600


def sizes_for(width, height):
    """Atrybut `sizes` dla JEDNEJ pracy — liczony z jej proporcji.

    Telefon: obraz idzie na całą szerokość kolumny (100vw minus marginesy
    boczne ekranu = 87vw), a od 600 px szerokości pole ma stałe ~510 px.

    Desktop: obraz mieści się w polu 928 × 686 jednostek, czyli jest
    ograniczony albo wysokością (portret), albo szerokością (pejzaż).
    Podajemy więc realną szerokość obrazu w vw planszy (1600 jednostek =
    100vw na oknie 16:9), a nie jedną wartość dla wszystkich — inaczej
    wąski portret ściągałby plik 2× większy, niż pokazuje.

    Warunek `(min-width: 1000px) and (min-aspect-ratio: 1/1)` to dokładnie
    ten sam próg, od którego włącza się układ desktopowy w CSS. Zwykłe media
    query zamiast min()/calc(): działa w każdej przeglądarce bez wyjątków.
    """
    ratio = width / float(height)
    desktop_px = min(DESKTOP_BOX_WIDTH, DESKTOP_BOX_HEIGHT * ratio)
    # ceil: podpowiedź musi być >= realnej szerokości, inaczej przeglądarka
    # wybierze wariant mniejszy niż obraz na ekranie
    desktop_vw = int(math.ceil(desktop_px * 100.0 / DESKTOP_BOARD_WIDTH))
    return ('(min-width: 1000px) and (min-aspect-ratio: 1/1) %dvw, '
            '(min-width: 600px) 510px, 87vw' % desktop_vw)

PRELOAD_START = '<!-- preload:first-work -->'
PRELOAD_END = '<!-- /preload:first-work -->'

# Pliki, które index.html wciąga z dysku — dostają wersję w adresie (?v=skrót),
# żeby przeglądarka po odświeżeniu nie sięgała po stary style.css/app.js.
VERSIONED_ASSETS = ['style.css', 'app.js', 'data/images.js', 'data/works.js']
ASSET_REF = re.compile(
    r'(?P<open>\b(?:href|src)=")'
    r'(?P<name>style\.css|app\.js|data/images\.js|data/works\.js)'
    r'(?:\?v=[0-9A-Za-z]+)?'
    r'(?P<close>")')

IMAGE_FIELD = re.compile(r'"image"\s*:\s*"([^"]+)"')

USAGE = """Użycie:
    python3 tools/build-images.py              pełne przebudowanie wariantów,
                                               manifestu, preloadu i ?v= w index.html
    python3 tools/build-images.py --versions   tylko podbicie ?v= (bez ruszania
                                               obrazów) — po zmianie style.css / app.js
    python3 tools/build-images.py --help       ta pomoc
"""


def rel(path: Path) -> str:
    """Ścieżka względna do katalogu projektu, zawsze z ukośnikami (URL)."""
    return path.relative_to(ROOT).as_posix()


def read_image_paths():
    """Ścieżki obrazów z data/works.js w kolejności występowania (bez duplikatów)."""
    text = WORKS_JS.read_text(encoding='utf-8')
    seen = []
    for match in IMAGE_FIELD.finditer(text):
        value = match.group(1)
        if value not in seen:
            seen.append(value)
    return seen


BAD_NAME = re.compile(r'\s')


def check_image_paths(paths):
    """Spacja w nazwie pliku obrazu psuje srcset — zatrzymujemy się przed budowaniem.

    Atrybut `srcset` rozdziela kandydatów spacjami (".../720/a.webp 720w"), więc
    "untitled2 kopia.webp" rozjeżdża się na dwa nieistniejące adresy i na stronie
    zostaje pusty prostokąt. Nazwy zapisujemy z myślnikami: "untitled2-kopia.webp".
    """
    bad = [path for path in paths if BAD_NAME.search(path)]
    if not bad:
        return True
    print('Nazwy plików obrazów nie mogą zawierać spacji (psują srcset):')
    for path in bad:
        print('  ' + path + '  ->  ' + BAD_NAME.sub('-', path))
    return False


def encode_webp(image, quality, method=6):
    buf = io.BytesIO()
    image.save(buf, 'WEBP', quality=quality, method=method)
    return buf.getvalue()


def lqip_data_uri(image):
    """Rozmyta miniaturka 24 px jako data URI — widoczna od razu po zmianie slajdu."""
    width, height = image.size
    tiny_height = max(6, round(height * LQIP_WIDTH / width))
    tiny = image.resize((LQIP_WIDTH, tiny_height), Image.LANCZOS)
    tiny = tiny.filter(ImageFilter.GaussianBlur(1))
    return 'data:image/webp;base64,' + base64.b64encode(encode_webp(tiny, LQIP_QUALITY)).decode('ascii')


def build_entry(rel_path):
    source = ROOT / rel_path
    if not source.exists():
        print('  BRAK PLIKU: ' + rel_path)
        return None

    with Image.open(source) as raw:
        # EXIF-obrót (zdjęcia z telefonu) — inaczej "inne prace" mogłyby wyjść bokiem.
        image = ImageOps.exif_transpose(raw)
        image = image.convert('RGB')
        width, height = image.size

        variants = {}
        for target in WIDTHS:
            if target >= width:
                continue  # nie powiększamy — oryginał jest mniejszy
            out_dir = source.parent / str(target)
            out_dir.mkdir(parents=True, exist_ok=True)
            out = out_dir / (source.stem + '.webp')
            resized = image.resize((target, round(height * target / width)), Image.LANCZOS)
            out.write_bytes(encode_webp(resized, QUALITY))
            variants[target] = rel(out)

        # Źródło do powiększenia (lupa): lżejszy WebP w katalogu full/.
        # Tworzymy go zawsze dla JPEG/PNG (oryginał waży 2–4 MB) oraz dla źródeł
        # przekraczających limit wymiarów — np. skan 7134 × 10701 px, którego
        # telefon nie zdekoduje (76 MP to ~300 MB pamięci na bitmapę).
        full_rel = rel_path
        scale = min(MAX_FULL_WIDTH / float(width), MAX_FULL_HEIGHT / float(height), 1.0)
        if source.suffix.lower() in ('.jpg', '.jpeg', '.png') or scale < 1.0:
            full_dir = source.parent / 'full'
            full_dir.mkdir(parents=True, exist_ok=True)
            full_out = full_dir / (source.stem + '.webp')
            full_image = image
            if scale < 1.0:
                full_image = image.resize((round(width * scale), round(height * scale)), Image.LANCZOS)
            full_out.write_bytes(encode_webp(full_image, FULL_QUALITY))
            full_rel = rel(full_out)

        entry = {
            'width': width,
            'height': height,
            'full': full_rel,
            'lqip': lqip_data_uri(image),
        }
        ordered = sorted(variants.items())
        if ordered:
            # Zwykłe src = najbliższe 1024 px (starsze przeglądarki bez srcset).
            entry['src'] = variants.get(1024) or variants.get(720) or ordered[-1][1]
            entry['srcset'] = ', '.join('%s %dw' % (path, size) for size, path in ordered)
            entry['sizes'] = sizes_for(width, height)
        else:
            entry['src'] = full_rel

        return entry, {
            'width': width,
            'height': height,
            'variants': variants,
            'full': full_rel,
            'source_bytes': source.stat().st_size,
        }


def write_manifest(entries):
    header = (
        '/* ============================================================\n'
        '   PLIK GENEROWANY — nie edytuj ręcznie.\n'
        '   Źródło: tools/build-images.py  ->  python3 tools/build-images.py\n'
        '   Dla każdego obrazu z data/works.js: warianty szerokości (srcset),\n'
        '   zaślepka LQIP i ścieżka do pełnej rozdzielczości (dowożonej tylko\n'
        '   przy powiększeniu lupą). Klucz = ścieżka oryginału.\n'
        '   ============================================================ */\n\n'
    )
    body = json.dumps(entries, indent=2, ensure_ascii=False)
    MANIFEST_JS.write_text(header + 'window.PORTFOLIO_IMAGES = ' + body + ';\n', encoding='utf-8')


def write_preload(first_path, entry):
    """Blok w <head>: dane pierwszej pracy dla <link rel="preload"> w index.html."""
    if entry is None or not INDEX_HTML.exists():
        return
    html = INDEX_HTML.read_text(encoding='utf-8')
    if PRELOAD_START not in html or PRELOAD_END not in html:
        print('  ! brak znaczników preloadu w index.html — pomijam')
        return

    data = {'src': entry['src']}
    if entry.get('sizes'):
        data['sizes'] = entry['sizes']
    if entry.get('srcset'):
        data['srcset'] = entry['srcset']
    payload = json.dumps(data, indent=2, ensure_ascii=False).replace('\n', '\n  ')

    block = (
        '<!-- preload:first-work -->\n'
        '  <script>\n'
        '    /* Pierwsza praca galerii (generowane przez tools/build-images.py):\n'
        '       dane dla <link rel="preload">, żeby obraz zaczął się pobierać\n'
        '       przed app.js, a nie dopiero po nim. */\n'
        '    window.PORTFOLIO_FIRST_IMAGE = ' + payload + ';\n'
        '  </script>\n'
        '<!-- /preload:first-work -->'
    )

    start = html.index(PRELOAD_START)
    end = html.index(PRELOAD_END) + len(PRELOAD_END)
    INDEX_HTML.write_text(html[:start] + block + html[end:], encoding='utf-8')


def kb(value):
    return '%.0f KB' % (value / 1024.0)


def asset_version():
    """Krótki skrót z zawartości plików strony — zmienia się przy każdej edycji."""
    digest = hashlib.sha1()
    for name in VERSIONED_ASSETS:
        path = ROOT / name
        if path.exists():
            digest.update(path.read_bytes())
    return digest.hexdigest()[:8]


def write_asset_versions():
    """Dopisuje ?v=<skrót> do <link>/<script> w index.html.

    Przeglądarka przy zwykłym odświeżeniu (F5 / Cmd+R) potrafi podać stary
    style.css albo app.js z pamięci podręcznej — przy otwieraniu pliku wprost
    z dysku (file://) zdarza się to nagminnie i wygląda jak „stara strona".
    Zmiana adresu o ?v=... wymusza pobranie świeżej wersji bez czyszczenia
    cache. Skrót liczę z treści plików, więc wystarczy uruchomić generator
    po każdej zmianie CSS/JS.
    """
    if not INDEX_HTML.exists():
        return
    html = INDEX_HTML.read_text(encoding='utf-8')
    version = asset_version()
    updated, count = ASSET_REF.subn(
        lambda m: '%s%s?v=%s%s' % (m.group('open'), m.group('name'), version, m.group('close')),
        html)
    if count == 0:
        print('  ! nie znalazłem odwołań do plików strony w index.html')
        return
    if updated != html:
        INDEX_HTML.write_text(updated, encoding='utf-8')
    print('Wersjonowanie: index.html -> ?v=%s (%d odwołań)' % (version, count))


def main(argv=None):
    args = list(sys.argv[1:] if argv is None else argv)

    if args and args[0] in ('-h', '--help'):
        print(USAGE)
        return 0

    if args and args[0] in ('--versions', '--only-versions'):
        # Szybki tryb: nie rusza obrazów, tylko podbija ?v= w index.html.
        # Do użycia po każdej zmianie style.css / app.js / data/*.js.
        if not features.check('webp'):
            print('Uwaga: Pillow nie umie WebP, ale ten tryb go nie potrzebuje.')
        write_asset_versions()
        return 0

    if args:
        print('Nieznany argument: %s\n' % args[0])
        print(USAGE)
        return 1

    if not features.check('webp'):
        print('Pillow nie umie WebP — zainstaluj pillow z libwebp.')
        return 1

    paths = read_image_paths()
    if not paths:
        print('Nie znalazłem żadnego pola "image" w data/works.js')
        return 1
    if not check_image_paths(paths):
        return 1

    print('Warianty: %s px, WebP q%d\n' % (', '.join(str(w) for w in WIDTHS), QUALITY))

    entries = {}
    stats = []
    for path in paths:
        print('  ' + path)
        built = build_entry(path)
        if built is None:
            continue
        entry, info = built
        entries[path] = entry
        stats.append((path, info))
        variant_sizes = '  '.join(
            '%dw:%s' % (size, kb((ROOT / variant_path).stat().st_size))
            for size, variant_path in sorted(info['variants'].items())
        )
        print('      %dx%d  %s  ->  %s  full:%s' % (
            info['width'], info['height'], kb(info['source_bytes']),
            variant_sizes or '(bez wariantów)', kb((ROOT / info['full']).stat().st_size)))

    write_manifest(entries)
    write_preload(paths[0], entries.get(paths[0]))
    write_asset_versions()

    print('\nZapisano: data/images.js (%d obrazów)' % len(entries))
    print('Zaktualizowano blok preloadu w index.html')

    first = stats[0][1] if stats else None
    if first:
        chosen = entries[paths[0]].get('src')
        after = (ROOT / chosen).stat().st_size if chosen else first['source_bytes']
        print('Pierwszy slajd: %s -> %s (%.1f%% oryginału)' % (
            kb(first['source_bytes']), kb(after), 100.0 * after / first['source_bytes']))

    before = sum(info['source_bytes'] for _, info in stats)
    after = 0
    for path, info in stats:
        entry = entries[path]
        after += (ROOT / entry['src']).stat().st_size
    print('Suma "na start" (po jednym obrazie na pracę): %s -> %s' % (kb(before), kb(after)))
    return 0


if __name__ == '__main__':
    sys.exit(main())
