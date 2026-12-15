#!/usr/bin/env node
/* ===================================================================
   Testy dymne portfolio — bez przeglądarki, bez zależności.
   Uruchamianie:  node tools/smoke-test.js

   Co sprawdzają:
     1. scalanie manifestu obrazów z data/images.js do danych prac,
     2. setImage: srcset/sizes, pełna rozdzielczość w data-full, zaślepka LQIP,
     3. preload sąsiadów: ten sam wariant co <img>, bez duplikatów, pomijany
        przy oszczędzaniu danych i w sieci 2G,
     4. upgradeArtwork: pełny plik dopiero przy powiększeniu, jedna próba,
        brak podmiany po zmianie slajdu i przy błędzie pobrania,
     5. audyt plików: każda ścieżka z manifestu istnieje, LQIP to WebP,
        każdy obraz z data/works.js ma wpis w manifeście, blok preloadu
        w index.html zgadza się z pierwszą pracą,
     6. podpis pracy obok obrazu (tytuł / technika / wymiary · rok) — element
        widoczny tylko na desktopie,
     7. lupa obrazu: pokrycie pola (także przy skrajnych proporcjach) i
        panoramowanie do każdej krawędzi (granice liczone ze skalą),
     8. opisy pracy i bio: "\n" / "\n\n" w danych oraz white-space: pre-line
        w CSS (inaczej przeglądarka skleja złamania linii w spację),
     9. wyróżnienia w opisie i bio: *kursywa*, **bold**, ***bold italic***
        (renderRichText w app.js buduje <em>/<strong>, bez innerHTML).
   =================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;

function ok(name, condition, detail) {
  if (condition) {
    passed += 1;
    console.log('  OK   ' + name);
    return;
  }
  failed += 1;
  console.log('  FAIL ' + name + (detail === undefined ? '' : '\n       ' + detail));
}

function equal(name, actual, expected) {
  ok(name, actual === expected,
    'oczekiwano ' + JSON.stringify(expected) + ', jest ' + JSON.stringify(actual));
}

function contains(name, haystack, needle) {
  ok(name, typeof haystack === 'string' && haystack.indexOf(needle) !== -1,
    JSON.stringify(haystack) + ' nie zawiera ' + JSON.stringify(needle));
}

/* --- Minimalny DOM ------------------------------------------------- */

function createElement(tag) {
  const element = {
    tagName: String(tag).toUpperCase(),
    id: '',
    attributes: {},
    dataset: {},
    style: {},
    children: [],
    parentElement: null,
    alt: '',
    disabled: false,
    listeners: {},
    offsetWidth: 340,
    offsetHeight: 530,
    setAttribute(name, value) { this.attributes[name] = String(value); },
    getAttribute(name) {
      return Object.prototype.hasOwnProperty.call(this.attributes, name) ? this.attributes[name] : null;
    },
    // Jak w przeglądarce: img.src = "x" zapisuje atrybut (i removeAttribute go czyści).
    get src() { return this.attributes.src || ''; },
    set src(value) { this.attributes.src = String(value); },
    removeAttribute(name) { delete this.attributes[name]; },
    hasAttribute(name) { return Object.prototype.hasOwnProperty.call(this.attributes, name); },
    addEventListener(type, handler) {
      (this.listeners[type] = this.listeners[type] || []).push(handler);
    },
    dispatch(type, event) {
      (this.listeners[type] || []).forEach((handler) => handler(event || {}));
    },
    appendChild(child) {
      this.children.push(child);
      child.parentElement = this;
      return child;
    },
    getBoundingClientRect() {
      return { left: 0, top: 0, width: this.offsetWidth, height: this.offsetHeight };
    },
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };

  // Jak w przeglądarce: ustawienie textContent czyści dzieci. Korzystają z tego
  // renderCaption (podpis pracy) i setTitleLines, więc stub musi to odwzorować.
  let text = '';
  Object.defineProperty(element, 'textContent', {
    get() { return text; },
    set(value) {
      text = String(value);
      element.children.length = 0;
    }
  });

  const classes = new Set();
  element.classList = {
    add(name) { classes.add(name); },
    remove(name) { classes.delete(name); },
    contains(name) { return classes.has(name); },
    toggle(name, force) {
      const on = force === undefined ? !classes.has(name) : !!force;
      if (on) classes.add(name);
      else classes.delete(name);
      return on;
    },
    get value() { return Array.from(classes).join(' '); }
  };

  return element;
}

function createDocument() {
  const byId = new Map();
  const document = {
    documentElement: createElement('html'),
    head: createElement('head'),
    body: createElement('body'),
    stage: createElement('div'),
    listeners: {},
    getElementById(id) { return byId.get(id) || null; },
    register(id, element) {
      const node = element || createElement('div');
      node.id = id;
      byId.set(id, node);
      return node;
    },
    querySelector(selector) { return selector === '.stage' ? document.stage : null; },
    querySelectorAll() { return []; },
    createElement,
    // Węzeł tekstowy — potrzebny renderRichText i setTitleLines.
    createTextNode(value) {
      return { nodeType: 3, textContent: String(value) };
    },
    addEventListener(type, handler) {
      (document.listeners[type] = document.listeners[type] || []).push(handler);
    }
  };
  return document;
}

/* --- Środowisko: app.js w vm + atrapy ------------------------------ */

const APP_SOURCE = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');

// data/works.js i data/images.js ustawiają window.PORTFOLIO_* — czytamy je tak
// samo jak przeglądarka, więc testy używają PRAWDZIWYCH danych projektu.
function loadDataFile(name) {
  const context = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(path.join(ROOT, name), 'utf8'), context, { filename: name });
  return context.window;
}

const IMAGES_WINDOW = loadDataFile(path.join('data', 'images.js'));
const WORKS_WINDOW = loadDataFile(path.join('data', 'works.js'));
const MANIFEST = IMAGES_WINDOW.PORTFOLIO_IMAGES || {};
const WORKS = WORKS_WINDOW.PORTFOLIO_DATA || {};

function createApp(options) {
  const opts = options || {};
  const document = createDocument();

  // Ekran A i D: <img class="artwork-image"> wewnątrz .artwork-container.
  const frameA = createElement('div');
  const imgA = frameA.appendChild(createElement('img'));
  document.register('artwork-img', imgA);

  const frameD = createElement('div');
  const imgD = frameD.appendChild(createElement('img'));
  document.register('other-artwork-img', imgD);

  // Podpis pracy obok obrazu (ekrany A i D) — na telefonie ukryty CSS-em.
  const captionA = document.register('artwork-caption');
  const captionD = document.register('other-artwork-caption');

  const images = [];
  const sandbox = {
    console,
    document,
    navigator: opts.connection ? { connection: opts.connection } : {},
    URLSearchParams,
    setTimeout,
    clearTimeout,
    location: { hash: '' },
    history: { replaceState() {} },
    matchMedia() { return { matches: false, addEventListener() {} }; },
    getComputedStyle() { return { transform: 'none', getPropertyValue() { return ''; } }; },
    addEventListener() {},
    screen: {},
    innerWidth: 390,
    innerHeight: 844,
    devicePixelRatio: 3,
    // Atrapa Image: zapisuje instancje i pozwala sterować powodzeniem dekodowania.
    Image: function Image() {
      const instance = {
        src: '',
        srcset: '',
        sizes: '',
        naturalWidth: 0,
        decode() {
          if (opts.decodeFails) return Promise.reject(new Error('brak pliku'));
          instance.naturalWidth = 1200;
          return Promise.resolve();
        }
      };
      images.push(instance);
      return instance;
    }
  };

  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.PORTFOLIO_IMAGES = opts.manifest === null ? undefined : (opts.manifest || MANIFEST);
  sandbox.PORTFOLIO_DATA = opts.data || WORKS;

  const context = vm.createContext(sandbox);
  vm.runInContext(APP_SOURCE, context, { filename: 'app.js' });

  return {
    sandbox,
    document,
    images,
    frameA,
    imgA,
    frameD,
    imgD,
    captionA,
    captionD,
    get(name) { return vm.runInContext(name, context); },
    call(expression) { return vm.runInContext(expression, context); }
  };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));


/* --- 1. Scalanie manifestu ----------------------------------------- */

function testManifestMerge() {
  console.log('\n1. Manifest obrazów (data/images.js -> dane prac)');

  const firstKey = WORKS.works[0].image;
  const firstVariant = MANIFEST[firstKey];
  ok('manifest ma wpis dla pierwszej pracy', !!firstVariant, firstKey);

  const app = createApp();
  const merged = app.call('normalizeData(window.PORTFOLIO_DATA)');
  const work = merged.works[0];

  equal('liczba prac w galerii startowej', merged.works.length, WORKS.works.length);
  equal('src = wariant 1024 px', work.image, firstVariant.src);
  equal('srcset z manifestu', work.srcset, firstVariant.srcset);
  equal('sizes z manifestu', work.sizes, firstVariant.sizes);
  equal('full = oryginał (tylko do lupy)', work.full, firstKey);
  contains('lqip to data URI WebP', work.lqip, 'data:image/webp;base64,');
  contains('sizes bez funkcji CSS (zgodność przeglądarek)', work.sizes, 'vw');
  ok('sizes nie używa min()/calc()', work.sizes.indexOf('min(') === -1 && work.sizes.indexOf('calc(') === -1, work.sizes);
  equal('dane źródłowe nietknięte', WORKS.works[0].image, firstKey);

  const noManifest = createApp({ manifest: null }).call('normalizeData(window.PORTFOLIO_DATA)');
  equal('brak manifestu = oryginalny plik', noManifest.works[0].image, firstKey);
  equal('brak manifestu = bez srcset', noManifest.works[0].srcset, undefined);

  const partial = createApp({ manifest: { [firstKey]: firstVariant } }).call('normalizeData(window.PORTFOLIO_DATA)');
  equal('praca bez wpisu zostaje w jednym rozmiarze', partial.works[1].image, WORKS.works[1].image);
  equal('praca z wpisem dostaje wariant', partial.works[0].image, firstVariant.src);

  const otherKey = WORKS.otherWorks[0].image;
  const otherMerged = merged.otherWorks[0];
  ok('"inne prace" też dostają warianty', otherMerged.image !== otherKey && !!MANIFEST[otherKey], otherMerged.image);

  // Pełna wersja do lupy to zawsze WebP. Dla źródeł JPEG/PNG powstaje osobny
  // plik w katalogu full/ (oryginał waży 2–4 MB), a dla źródeł WebP zostaje
  // oryginał — chyba że przekracza limit wymiarów z tools/build-images.py.
  ok('pełna wersja "innych prac" to WebP', /\.webp$/.test(otherMerged.full), otherMerged.full);

  const jpgSources = WORKS.works.concat(WORKS.otherWorks)
    .map((work) => work.image)
    .filter((image) => /\.(?:jpe?g|png)$/i.test(image));
  const jpgBad = jpgSources.filter((image) => !MANIFEST[image]
    || !/\.webp$/.test(MANIFEST[image].full) || MANIFEST[image].full === image);
  ok('źródła JPEG/PNG mają pełny WebP zamiast wielomegabajtowego JPG',
    jpgSources.length > 0 && jpgBad.length === 0,
    jpgBad.join(', ') || 'źródeł JPG/PNG: ' + jpgSources.length);

  // 4000 / 6000 px to MAX_FULL_WIDTH / MAX_FULL_HEIGHT z tools/build-images.py.
  // Większy oryginał (np. skan 7134 × 10701 px) jest zmniejszany do pliku
  // w full/, bo telefon nie zdekoduje 76 megapikseli.
  const oversized = Object.keys(MANIFEST).filter((key) => {
    const entry = MANIFEST[key];
    return entry.width > 4000 || entry.height > 6000;
  });
  const oversizedBad = oversized.filter((key) => {
    const entry = MANIFEST[key];
    return entry.full === key
      || fs.statSync(path.join(ROOT, entry.full)).size >= fs.statSync(path.join(ROOT, key)).size;
  });
  ok('obrazy ponad limit 4000 × 6000 px mają zmniejszony pełny WebP',
    oversized.length > 0 && oversizedBad.length === 0,
    oversizedBad.join(', ') || 'obrazów ponad limit: ' + oversized.length);
}

/* --- 2. setImage + zaślepka ---------------------------------------- */

function testSetImage() {
  console.log('\n2. setImage: warianty, pełna rozdzielczość, LQIP');

  const app = createApp();
  const work = app.call('normalizeData(window.PORTFOLIO_DATA)').works[0];
  const setImage = app.get('setImage');

  setImage(app.imgA, work);

  equal('img.src = wariant 1024 px', app.imgA.src, work.image);
  equal('img[srcset]', app.imgA.getAttribute('srcset'), work.srcset);
  equal('img[sizes]', app.imgA.getAttribute('sizes'), work.sizes);
  equal('data-full = oryginał', app.imgA.dataset.full, work.full);
  equal('data-full-loaded wyzerowane', app.imgA.dataset.fullLoaded, '');
  ok('alt z tytułu, bez "|"', app.imgA.alt.length > 0 && app.imgA.alt.indexOf('|') === -1, app.imgA.alt);
  equal('object-position z danych', app.imgA.style.objectPosition, work.focus);

  equal('tło pola = LQIP', app.frameA.style.backgroundImage, 'url("' + work.lqip + '")');

  // Po wczytaniu obrazu zaślepka jest zbędna — jej zaokrąglone proporcje
  // (24 px szerokości) mogłyby wystawać spod obrazu jako rozmyta ramka.
  app.imgA.dispatch('load');
  equal('po wczytaniu obrazu: LQIP zdjęty', app.frameA.style.backgroundImage, '');

  equal('setImage nie pobiera pełnego pliku', app.images.length, 0);

  setImage(app.imgA, null);
  equal('bez pracy: srcset zdjęty', app.imgA.getAttribute('srcset'), null);
  equal('bez pracy: src zdjęty', app.imgA.src, '');
  equal('bez pracy: data-full puste', app.imgA.dataset.full, '');
  equal('bez pracy: alt pusty', app.imgA.alt, '');
  equal('bez pracy: tło wyczyszczone', app.frameA.style.backgroundImage, '');
}


/* --- 3. Preload sąsiadów (ten sam wariant, z głową) ---------------- */

function testPreload() {
  console.log('\n3. Preload sąsiadów');

  const app = createApp();
  const works = app.call('normalizeData(window.PORTFOLIO_DATA)').works;
  const preloadNeighbours = app.get('preloadNeighbours');

  preloadNeighbours(works, 1);
  equal('dwa sąsiednie obrazy (0 i 2)', app.images.length, 2);
  equal('sąsiad: src = ten sam wariant co <img>', app.images[0].src, works[0].image);
  equal('sąsiad: srcset przekazany', app.images[0].srcset, works[0].srcset);
  equal('sąsiad: sizes przekazany', app.images[0].sizes, works[0].sizes);
  equal('drugi sąsiad = slajd +1', app.images[1].src, works[2].image);

  preloadNeighbours(works, 1);
  equal('bez powtórnego pobierania', app.images.length, 2);

  preloadNeighbours(works, 0);
  equal('skrajny slajd: tylko jeden sąsiad', app.images.length, 3);

  const saveData = createApp({ connection: { saveData: true, effectiveType: '4g' } });
  saveData.get('preloadNeighbours')(saveData.call('normalizeData(window.PORTFOLIO_DATA)').works, 1);
  equal('oszczędzanie danych = bez preloadu', saveData.images.length, 0);

  const slow = createApp({ connection: { effectiveType: '2g' } });
  slow.get('preloadNeighbours')(slow.call('normalizeData(window.PORTFOLIO_DATA)').works, 1);
  equal('sieć 2G = bez preloadu', slow.images.length, 0);

  const slowest = createApp({ connection: { effectiveType: 'slow-2g' } });
  slowest.get('preloadNeighbours')(slowest.call('normalizeData(window.PORTFOLIO_DATA)').works, 1);
  equal('sieć slow-2g = bez preloadu', slowest.images.length, 0);

  const fast = createApp({ connection: { effectiveType: '3g' } });
  fast.get('preloadNeighbours')(fast.call('normalizeData(window.PORTFOLIO_DATA)').works, 1);
  equal('sieć 3G = preload działa', fast.images.length, 2);
}

/* --- 4. Pełna rozdzielczość dopiero przy powiększeniu -------------- */

async function testUpgrade() {
  console.log('\n4. upgradeArtwork: pełny plik tylko na żądanie');

  const app = createApp();
  const work = app.call('normalizeData(window.PORTFOLIO_DATA)').works[0];
  const setImage = app.get('setImage');
  const upgradeArtwork = app.get('upgradeArtwork');

  setImage(app.imgA, work);
  equal('przed powiększeniem: zero pobrań', app.images.length, 0);

  upgradeArtwork(app.imgA);
  equal('powiększenie: pobierany oryginał', app.images.length, 1);
  equal('probe.src = pełna rozdzielczość', app.images[0].src, work.full);
  await tick();
  equal('po wczytaniu: srcset zdjęty', app.imgA.getAttribute('srcset'), null);
  equal('po wczytaniu: sizes zdjęty', app.imgA.getAttribute('sizes'), null);
  equal('po wczytaniu: src = pełna rozdzielczość', app.imgA.src, work.full);

  upgradeArtwork(app.imgA);
  equal('kolejne tapnięcia: bez nowego pobrania', app.images.length, 1);

  const broken = createApp({ decodeFails: true });
  const brokenWork = broken.call('normalizeData(window.PORTFOLIO_DATA)').works[0];
  broken.get('setImage')(broken.imgA, brokenWork);
  broken.get('upgradeArtwork')(broken.imgA);
  await tick();
  equal('błąd pobrania: zostaje wariant 1024 px', broken.imgA.src, brokenWork.image);
  ok('błąd pobrania: srcset nietknięty', broken.imgA.getAttribute('srcset') === brokenWork.srcset, broken.imgA.getAttribute('srcset'));
  broken.get('upgradeArtwork')(broken.imgA);
  equal('błąd pobrania: tylko jedna próba (bez pętli)', broken.images.length, 1);

  const late = createApp();
  const lateWorks = late.call('normalizeData(window.PORTFOLIO_DATA)').works;
  late.get('setImage')(late.imgA, lateWorks[0]);
  late.get('upgradeArtwork')(late.imgA);
  late.get('setImage')(late.imgA, lateWorks[1]); // slajd zmieniony w trakcie pobierania
  await tick();
  equal('zmiana slajdu: bez podmiany pliku', late.imgA.src, lateWorks[1].image);
  equal('zmiana slajdu: srcset nowej pracy', late.imgA.getAttribute('srcset'), lateWorks[1].srcset);
}


/* --- 5. Audyt plików i spójności HTML ------------------------------ */

function testFileAudit() {
  console.log('\n5. Pliki, manifest i index.html');

  const keys = Object.keys(MANIFEST);
  ok('manifest nie jest pusty', keys.length >= WORKS.works.length + WORKS.otherWorks.length,
    'wpisów: ' + keys.length);

  let missing = [];
  let badLqip = [];
  let badDimensions = [];
  let badSrcset = [];
  let fullInSrcset = [];

  keys.forEach((key) => {
    const entry = MANIFEST[key];
    if (!fs.existsSync(path.join(ROOT, key))) missing.push(key);
    if (!entry.src || !fs.existsSync(path.join(ROOT, entry.src))) missing.push(entry.src);
    if (!entry.full || !fs.existsSync(path.join(ROOT, entry.full))) missing.push(entry.full);

    (entry.srcset || '').split(',').forEach((candidate) => {
      const url = candidate.trim().split(/\s+/)[0];
      if (!url) return;
      if (!fs.existsSync(path.join(ROOT, url))) missing.push(url);
      if (url === key) fullInSrcset.push(url);
    });

    const prefix = 'data:image/webp;base64,';
    if (!entry.lqip || entry.lqip.indexOf(prefix) !== 0) {
      badLqip.push(key);
    } else {
      const buffer = Buffer.from(entry.lqip.slice(prefix.length), 'base64');
      const isWebp = buffer.slice(0, 4).toString('ascii') === 'RIFF'
        && buffer.slice(8, 12).toString('ascii') === 'WEBP';
      if (!isWebp) badLqip.push(key);
      if (buffer.length > 1024) badLqip.push(key + ' (za duży: ' + buffer.length + ' B)');
    }

    if (!(entry.width > 0 && entry.height > 0)) badDimensions.push(key + ' (wymiary)');
    if (!entry.srcset || entry.srcset.split(',').length < 2) badSrcset.push(key);
  });

  ok('wszystkie ścieżki z manifestu istnieją', missing.length === 0, missing.join(', '));
  ok('każde LQIP to miniaturka WebP (<1 KB)', badLqip.length === 0, badLqip.join(', '));
  ok('każdy wpis ma wymiary obrazu', badDimensions.length === 0, badDimensions.join(', '));
  ok('każdy wpis ma co najmniej 2 warianty', badSrcset.length === 0, badSrcset.join(', '));
  ok('pełna rozdzielczość nie trafia do srcset', fullInSrcset.length === 0, fullInSrcset.join(', '));

  const withoutEntry = WORKS.works.concat(WORKS.otherWorks)
    .map((work) => work.image)
    .filter((image) => !MANIFEST[image]);
  ok('każda praca z data/works.js ma wpis w manifeście', withoutEntry.length === 0, withoutEntry.join(', '));

  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  contains('index.html ładuje manifest obrazów', html, 'src="data/images.js');
  contains('index.html ma znaczniki preloadu', html, '<!-- /preload:first-work -->');
  contains('index.html wnioskuje preload z srcset', html, 'imagesrcset');

  // Wersja w adresie (?v=...) wymusza świeży CSS/JS po odświeżeniu — bez niej
  // przeglądarka potrafi pokazać starą stronę z pamięci podręcznej.
  const versioned = ['style.css', 'app.js', 'data/images.js', 'data/works.js']
    .filter((name) => !new RegExp('(?:href|src)="' + name.replace(/[.]/g, '\\.')
      + '\\?v=[0-9a-z]+"').test(html));
  ok('wszystkie pliki strony mają ?v= w adresie', versioned.length === 0,
    versioned.join(', '));

  const versions = (html.match(/\?v=([0-9a-z]+)"/g) || [])
    .map((match) => match.slice(3, -1));
  ok('wersja jest ta sama we wszystkich odwołaniach',
    versions.length === 4 && versions.every((value) => value === versions[0]),
    versions.join(' / '));

  const firstKey = WORKS.works[0].image;
  const firstEntry = MANIFEST[firstKey];
  contains('preload pierwszej pracy = jej wariant', html, '"src": "' + firstEntry.src + '"');
  contains('preload pierwszej pracy ma ten sam srcset', html, firstEntry.srcset);

  const firstBytes = fs.statSync(path.join(ROOT, firstEntry.src)).size;
  ok('pierwszy slajd < 250 KB', firstBytes < 250 * 1024, (firstBytes / 1024).toFixed(0) + ' KB');

  const totalBytes = WORKS.works.reduce((sum, work) => {
    const entry = MANIFEST[work.image];
    return sum + (entry ? fs.statSync(path.join(ROOT, entry.src)).size : 0);
  }, 0);
  ok('cała galeria startowa < 1,6 MB', totalBytes < 1.6 * 1024 * 1024, (totalBytes / 1024).toFixed(0) + ' KB');

  const originalBytes = WORKS.works.reduce(
    (sum, work) => sum + fs.statSync(path.join(ROOT, work.image.replace(/\/\d+\//, '/'))).size, 0);
  console.log('       (przed: ' + (originalBytes / 1024).toFixed(0) + ' KB, teraz: '
    + (totalBytes / 1024).toFixed(0) + ' KB)');
}

/* --- 6. Podpis pracy (ekrany A i D, widoczny na desktopie) --------- */

function testCaption() {
  console.log('\n6. Podpis pracy obok obrazu (desktop)');

  const app = createApp();
  const works = app.call('normalizeData(window.PORTFOLIO_DATA)').works;
  const otherWorks = app.call('normalizeData(window.PORTFOLIO_DATA)').otherWorks;
  const renderCaption = app.get('renderCaption');

  const work = works[0];
  renderCaption(app.captionA, work);

  const lines = app.captionA.children;
  equal('podpis: tytuł, technika, wymiary · rok (3 linijki)', lines.length, 3);
  equal('podpis: pierwsza linijka = tytuł', lines[0].className, 'caption-title');
  equal('podpis: tytuł sklejony i bez "|"', lines[0].textContent, work.title.pl.join(' '));
  equal('podpis: druga linijka = technika', lines[1].className, 'caption-technique');
  equal('podpis: technika z danych', lines[1].textContent, work.technique.pl);
  equal('podpis: trzecia linijka = metryczka', lines[2].className, 'caption-meta');
  equal('podpis: wymiary · rok', lines[2].textContent, work.dimensions + ' · ' + work.year);

  renderCaption(app.captionD, otherWorks[0]);
  equal('ekran D ma własny podpis', app.captionD.children[0].textContent, otherWorks[0].title.pl.join(' '));

  renderCaption(app.captionA, null);
  equal('bez pracy: nic nie zostaje', app.captionA.children.length, 0);
  equal('bez pracy: treść pusta', app.captionA.textContent, '');
}

/* --- 7. Lupa: pokrycie pola i panoramowanie do krawędzi ------------- */

function testZoom() {
  console.log('\n7. Lupa obrazu: granice panoramowania i pokrycie pola');

  const app = createApp();
  const work = app.call('normalizeData(window.PORTFOLIO_DATA)').works[0];
  const setImage = app.get('setImage');
  const zoomGeometry = app.get('zoomGeometry');
  const zoomPanLimits = app.get('zoomPanLimits');

  // Pole 340 × 530 (jak na telefonie) i panorama 3385 × 1093 (3,1:1) —
  // skrajny przypadek: przy 2× obraz miałby 600 px wysokości, czyli NIE
  // pokrywałby pola (stąd pas LQIP i brak dojazdu do krawędzi).
  app.imgA.naturalWidth = 3385;
  app.imgA.naturalHeight = 1093;
  setImage(app.imgA, work);

  const geometry = zoomGeometry(app.frameA, app.imgA);
  const expectedBaseHeight = 340 * 1093 / 3385;
  ok('geometria: obraz wpisany w pole z zachowaniem proporcji',
    !!geometry
      && Math.abs(geometry.baseWidth - 340) < 0.001
      && Math.abs(geometry.baseHeight - expectedBaseHeight) < 0.001
      && Math.abs(geometry.offsetY - (530 - expectedBaseHeight) / 2) < 0.001,
    JSON.stringify(geometry));

  // Gdy powiększenie nie pokrywa osi, obraz ma być wyśrodkowany — zakres
  // min/max musi być poprawny (wcześniej był odwrócony: min > max).
  const centered = zoomPanLimits(300, 686, 2);
  ok('oś bez pokrycia: wyśrodkowanie zamiast odwróconego zakresu',
    centered.min === centered.max && Math.abs(centered.min + 343) < 0.001,
    JSON.stringify(centered));

  const zoom = app.get('createZoom')(app.frameA, app.imgA);
  const drag = (dx, dy, id) => {
    app.frameA.dispatch('pointerdown', {
      pointerId: id, button: 0, clientX: 170, clientY: 265, preventDefault() {}
    });
    app.frameA.dispatch('pointermove', { pointerId: id, clientX: 170 + dx, clientY: 265 + dy });
    app.frameA.dispatch('pointerup', { pointerId: id, clientX: 170 + dx, clientY: 265 + dy });
  };

  // Tap nad obrazem (w białym marginesie pola): zoom ma się zakotwiczyć na
  // krawędzi OBRAZU i pokryć całe pole.
  app.frameA.dispatch('pointerdown', {
    pointerId: 1, button: 0, clientX: 170, clientY: 10, preventDefault() {}
  });
  app.frameA.dispatch('pointerup', { pointerId: 1, clientX: 170, clientY: 10 });

  const state = zoom.state;
  const top = state.ty + geometry.offsetY * state.z;
  const bottom = top + geometry.baseHeight * state.z;
  const cover = Math.max(geometry.width / geometry.baseWidth, geometry.height / geometry.baseHeight);
  ok('zoom pokrywa całe pole (skala >= cover)',
    state.z >= cover - 0.000001, 'z=' + state.z + ', cover=' + cover);
  ok('tap nad obrazem: obraz pokrywa górną krawędź pola',
    top <= 0.0001, 'top=' + top);
  ok('tap nad obrazem: żadnego pasa LQIP na dole',
    bottom >= geometry.height - 0.01, 'bottom=' + bottom);

  // Poziomo: obraz jest szerszy niż pole, więc dojazd do OBU krawędzi.
  drag(10000, 0, 2);
  equal('pan w prawo: lewa krawędź obrazu = lewa krawędź pola',
    Math.round(state.tx * 100) / 100, 0);

  drag(-10000, 0, 3);
  const minX = geometry.width - geometry.baseWidth * state.z;
  ok('pan w lewo: prawa krawędź obrazu = prawa krawędź pola',
    Math.abs(state.tx - minX) < 0.01, 'tx=' + state.tx + ', minX=' + minX);

  // Pionowo: panorama po powiększeniu pokrywa pole, więc też dojazd do obu
  // krawędzi (wcześniej granice kończyły się w połowie drogi).
  drag(0, 10000, 4);
  ok('pan w dół: górna krawędź obrazu = górna krawędź pola',
    Math.abs(state.ty + geometry.offsetY * state.z) < 0.01, 'ty=' + state.ty);

  drag(0, -10000, 5);
  ok('pan w górę: dolna krawędź obrazu = dolna krawędź pola',
    Math.abs(state.ty + geometry.offsetY * state.z + geometry.baseHeight * state.z - geometry.height) < 0.01,
    'ty=' + state.ty);
}

/* --- 8. Złamania linii w opisie pracy i bio ----------------------- */

function testTextLines() {
  console.log('\n8. Opis pracy i bio: złamania linii i pusta linia');

  const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  const rule = (selector) => {
    const start = css.indexOf(selector + ' {');
    if (start === -1) return '';
    return css.slice(start, css.indexOf('}', start));
  };

  // Bez pre-line przeglądarka zamienia \n na spację — "pusta linia" z danych
  // zniknęłaby, a akapity zlałyby się w jeden blok.
  contains('.bio-text zachowuje \\n (white-space: pre-line)',
    rule('.bio-text'), 'white-space: pre-line');
  contains('.about-description zachowuje \\n (white-space: pre-line)',
    rule('.about-description'), 'white-space: pre-line');

  const bio = WORKS.bio && WORKS.bio.pl ? WORKS.bio.pl : '';
  ok('bio ma akapity rozdzielone \\n\\n', bio.indexOf('\n\n') !== -1,
    JSON.stringify(bio.slice(0, 100)));
  ok('bio nie używa "|" (znak łamie tylko tytuł)', bio.indexOf('|') === -1,
    JSON.stringify((bio.match(/.{0,25}\|.{0,25}/) || [''])[0]));

  // Opis pracy i bio to zwykłe stringi: każdy "|" zostałby wyświetlony jako
  // tekst na środku zdania, więc pilnujemy, żeby nikt go tam nie użył.
  const descriptions = WORKS.works.concat(WORKS.otherWorks || [])
    .reduce((all, work) => {
      const text = work.text || {};
      if (typeof text.pl === 'string') all.push(text.pl);
      if (typeof text.en === 'string') all.push(text.en);
      return all;
    }, []);
  const pipes = descriptions.filter((text) => / \| /.test(text));
  ok('opisy prac nie używają "|" jako łamania', pipes.length === 0,
    pipes.join(' || ').slice(0, 120));
}

/* --- 9. Wyróżnienia w opisie pracy i bio -------------------------- */

function testRichText() {
  console.log('\n9. Wyróżnienia w opisie i bio: *kursywa*, **bold**, ***bold italic***');

  ok('app.js nie wstrzykuje HTML (brak przypisań do innerHTML)',
    !/\.innerHTML\s*=/.test(APP_SOURCE));
  contains('opis pracy idzie przez renderRichText', APP_SOURCE,
    'renderRichText(dom.aboutDescription');
  contains('bio idzie przez renderRichText', APP_SOURCE,
    'renderRichText(dom.bioText');

  const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  ok('CSS: .bio-text strong ma wagę 700',
    /\.bio-text strong \{[^}]*font-weight: 700/.test(css));
  ok('CSS: .bio-text em jest kursywą',
    /\.bio-text em \{[^}]*font-style: italic/.test(css));

  const app = createApp();
  const box = app.document.register('rich-text-test');
  app.call('renderRichText(document.getElementById("rich-text-test"),'
    + ' "zwykły *kursywa* **bold** ***oba*** koniec")');

  const tags = box.children.map((child) => (child.nodeType === 3 ? '#text' : child.tagName));
  equal('kolejność węzłów: tekst, em, strong, strong > em, tekst',
    tags.join(','), '#text,EM,#text,STRONG,#text,STRONG,#text');
  equal('*kursywa* bez gwiazdek', box.children[1].textContent, 'kursywa');
  equal('**bold** bez gwiazdek', box.children[3].textContent, 'bold');
  equal('***oba*** to strong > em', box.children[5].children[0].tagName, 'EM');
  equal('***oba*** bez gwiazdek', box.children[5].children[0].textContent, 'oba');
  equal('tekst poza wyróżnieniami zostaje nietknięty',
    box.children[6].textContent, ' koniec');

  // Niedomknięta gwiazdka ma zostać zwykłym tekstem, a nie zjeść reszty tekstu.
  app.call('renderRichText(document.getElementById("rich-text-test"), "a * b ** c")');
  equal('niedomknięte gwiazdki zostają tekstem',
    box.children.map((child) => child.textContent).join(''), 'a * b ** c');

  // W danych każda gwiazdka musi mieć parę — inaczej na stronie widać "*".
  const stripMarkup = (value) => String(value || '')
    .replace(/\*\*\*([^*]+)\*\*\*|\*\*([^*]+)\*\*|\*([^*]+)\*/g, '$1$2$3');
  const bio = WORKS.bio && WORKS.bio.pl ? WORKS.bio.pl : '';
  ok('bio używa wyróżnień', bio.indexOf('*') !== -1,
    JSON.stringify(bio.slice(0, 100)));
  equal('bio: każda gwiazdka domyka się', stripMarkup(bio).indexOf('*'), -1);

  const descriptions = WORKS.works.concat(WORKS.otherWorks || [])
    .reduce((all, work) => {
      const text = work.text || {};
      if (typeof text.pl === 'string') all.push(text.pl);
      if (typeof text.en === 'string') all.push(text.en);
      return all;
    }, []);
  const unbalanced = descriptions.filter((text) => stripMarkup(text).indexOf('*') !== -1);
  ok('opisy prac: każda gwiazdka domyka się', unbalanced.length === 0,
    unbalanced.join(' || ').slice(0, 120));
}

/* --- Start --------------------------------------------------------- */

(async function main() {
  testManifestMerge();
  testSetImage();
  testPreload();
  await testUpgrade();
  testFileAudit();
  testCaption();
  testZoom();
  testTextLines();
  testRichText();

  console.log('\n' + passed + ' OK / ' + failed + ' FAIL');
  if (failed > 0) process.exitCode = 1;
})();

