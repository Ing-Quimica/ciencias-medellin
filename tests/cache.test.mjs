// Lo que evita gastar CDN: cabeceras, versión del despliegue y service worker
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { listaSinInternet, minificar, versionDe } from '../tools/version.mjs';

const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const SW = leer('public/sw.js');
const MIN = 60000, DIA = 1440 * MIN;

// Un navegador de mentira con lo que usa sw.js: red, Cache Storage y reloj
function montar(codigo = SW) {
  const guardado = new Map(), oyentes = {}, pedidas = [], reloj = { t: 1e12 };
  const red = { archivos: {}, v: 'a', i: 'x', caida: false };
  const url = (k) => new URL(k, 'https://minas.test').href;
  const cache = {
    match: async (k) => guardado.get(url(k))?.clone(), put: async (k, r) => { guardado.set(url(k), r); },
    keys: async () => [...guardado.keys()], delete: async (k) => guardado.delete(k),
  };
  class Fecha extends Date { static now() { return reloj.t; } }
  const fetch = async (p, { cache: modo } = {}) => {
    const ruta = new URL(p.url ?? p, 'https://minas.test').pathname;
    pedidas.push(modo ? `${ruta} ${modo}` : ruta);
    if (red.caida) throw new TypeError('sin internet');
    const cuerpo = ruta === '/version.json' ? JSON.stringify({ v: red.v, i: red.i }) : red.archivos[ruta];
    const r = new Response(cuerpo ?? '', { status: cuerpo === undefined ? 404 : 200 });
    Object.defineProperty(r, 'type', { value: 'basic' });
    r.clone = () => new Response(cuerpo, { status: r.status });
    return r;
  };
  vm.runInNewContext(codigo, {
    self: { addEventListener: (n, f) => { oyentes[n] = f; }, skipWaiting() {}, clients: { claim: async () => {} } },
    caches: { open: async () => cache, match: cache.match, keys: async () => ['ciencias-v1'] },
    location: { origin: 'https://minas.test', href: 'https://minas.test/sw.js' }, Date: Fecha, fetch, Response, Headers, URL, setTimeout,
  });
  const pedir = async (ruta, { mode = 'navigate', cache: c = 'default' } = {}) => {
    const esperas = [];
    let respuesta;
    oyentes.fetch({ request: { url: `https://minas.test${ruta}`, method: 'GET', mode, cache: c }, waitUntil: (p) => esperas.push(p), respondWith: (p) => { respuesta = p; } });
    const texto = await (await respuesta).text();
    await Promise.all(esperas);
    return texto;
  };
  const instalar = async () => { const e = []; oyentes.install({ waitUntil: (p) => e.push(p) }); await Promise.all(e); };
  const gastadas = () => pedidas.splice(0);
  const app = async () => { const e = []; oyentes.message({ data: 'instalada', waitUntil: (p) => e.push(p) }); await Promise.all(e); };
  return { red, reloj, pedir, instalar, gastadas, app };
}
async function conInicio(codigo) {
  const n = montar(codigo);
  n.red.archivos = { '/': 'uno', '/datos/a.json': 'dato', '/img/logo.webp': 'logo', '/_astro/x.abc.js': 'js' };
  await n.instalar();
  for (const [r, o] of [['/'], ['/datos/a.json', { mode: 'cors' }], ['/img/logo.webp', { mode: 'no-cors' }], ['/_astro/x.abc.js', { mode: 'cors' }]]) await n.pedir(r, o);
  n.gastadas();
  return n;
}
const todo = async (n) => [await n.pedir('/'), await n.pedir('/datos/a.json', { mode: 'cors' }), await n.pedir('/img/logo.webp', { mode: 'no-cors' }), await n.pedir('/_astro/x.abc.js', { mode: 'cors' })];

// El mismo comportamiento en el archivo original y en el que se publica
for (const [cual, codigo] of [['original', SW], ['minificado', minificar('sw.js', SW)]]) {
  test(`sw ${cual}: antes de 30 minutos no se pide nada, y después solo la versión`, async () => {
    const n = await conInicio(codigo);
    assert.deepEqual(await todo(n), ['uno', 'dato', 'logo', 'js']);
    assert.deepEqual(n.gastadas(), []);
    n.reloj.t += 31 * MIN;
    await todo(n);
    assert.deepEqual(n.gastadas(), ['/version.json no-store']);
  });

  test(`sw ${cual}: tras un despliegue llega lo nuevo y no se vuelve a pedir lo que no cambia`, async () => {
    const n = await conInicio(codigo);
    Object.assign(n.red, { v: 'b' }); n.red.archivos['/'] = 'dos'; n.red.archivos['/datos/a.json'] = 'dato nuevo';
    n.reloj.t += 31 * MIN;
    assert.deepEqual(await todo(n), ['dos', 'dato nuevo', 'logo', 'js']);
    assert.deepEqual(n.gastadas(), ['/version.json no-store', '/ no-cache', '/datos/a.json no-cache']);
    await todo(n);
    assert.deepEqual(n.gastadas(), []);
  });
}

test('sw: al recargar se pregunta de una vez por la versión', async () => {
  const n = await conInicio();
  n.red.v = 'b'; n.red.archivos['/'] = 'dos';
  assert.equal(await n.pedir('/'), 'uno');
  assert.equal(await n.pedir('/', { cache: 'no-cache' }), 'dos');
});

test('sw: sin internet sirve la copia aunque sea de una versión vieja', async () => {
  const n = await conInicio();
  n.red.v = 'b'; n.reloj.t += 31 * MIN;
  await n.pedir('/datos/a.json', { mode: 'cors' }); // se entera de la versión nueva y se va la red
  n.red.caida = true;
  assert.equal(await n.pedir('/'), 'uno');
  assert.equal(await n.pedir('/pagina-sin-copia'), 'uno');
  n.reloj.t += 3 * DIA;
  assert.deepEqual(await todo(n), ['uno', 'dato', 'logo', 'js']);
});

test('sw: las imágenes duran 30 días, o hasta que un despliegue cambie alguna', async () => {
  const n = await conInicio(), logo = () => n.pedir('/img/logo.webp', { mode: 'no-cors' });
  n.reloj.t += 29 * DIA; await logo();
  assert.deepEqual(n.gastadas(), []);
  n.reloj.t += 2 * DIA; await logo();
  assert.deepEqual(n.gastadas(), ['/img/logo.webp no-cache']);
  Object.assign(n.red, { v: 'b', i: 'y' }); n.red.archivos['/img/logo.webp'] = 'logo nuevo';
  await n.pedir('/', { cache: 'reload' });
  assert.equal(await logo(), 'logo nuevo');
});

test('sw: la dirección con «?» usa la misma copia', async () => {
  const n = await conInicio();
  assert.equal(await n.pedir('/?utm_source=ig'), 'uno');
  assert.deepEqual(n.gastadas(), []);
});

test('la versión sale del contenido: las imágenes van aparte y el propio sello no cuenta', () => {
  const d = mkdtempSync(join(tmpdir(), 'version-'));
  mkdirSync(join(d, 'img'));
  const poner = (f, t) => { writeFileSync(join(d, f), t); return versionDe(d); };
  poner('index.html', 'a');
  const uno = poner('img/l.webp', '1');
  assert.deepEqual(poner('version.json', '{}'), uno);
  const dos = poner('img/l.webp', '2');
  assert.equal(dos.v, uno.v); assert.notEqual(dos.i, uno.i);
  const tres = poner('index.html', 'b');
  assert.notEqual(tres.v, dos.v); assert.equal(tres.i, dos.i);
});

test('minificar no renombra lo global y conserva la autoría', () => {
  const m = minificar('a.js', '/*! by: Santiago Escobar */\n// nota\nfunction global(largo) { return largo + 1; }\nconst otra = global(1);');
  assert.match(m, /by: Santiago Escobar/);
  assert.match(m, /function global\(/); assert.match(m, /otra/); assert.doesNotMatch(m, /nota|largo/);
});

test('cada archivo tiene su Cache-Control, y solo uno', () => {
  const { headers } = JSON.parse(leer('vercel.json'));
  const de = (ruta) => headers.filter((r) => new RegExp(`^${r.source}$`).test(ruta)).flatMap((r) => r.headers).filter((h) => h.key === 'Cache-Control').map((h) => h.value);
  const espera = {
    '/_astro/Base.abc.css': 'public, max-age=31536000, immutable', '/_astro/pdf.abc.mjs': 'public, max-age=31536000, immutable',
    '/img/app/icono-192.png': 'public, max-age=2592000', '/favicon.svg': 'public, max-age=2592000', '/apple-touch-icon.png': 'public, max-age=2592000',
    '/datos/intercampus.json': 'public, max-age=600', '/suelto.js': 'public, max-age=600', '/estilos/a.css': 'public, max-age=600',
    '/sw.js': 'public, max-age=3600', '/version.json': 'public, max-age=0, must-revalidate',
  };
  for (const [ruta, valor] of Object.entries(espera)) assert.deepEqual(de(ruta), [valor], ruta);
  assert.deepEqual(de('/rutas'), []); // las páginas siguen revalidando para quien llega sin service worker
});

test('todos los registros del service worker aprovechan la caché', () => {
  for (const f of ['src/scripts/instalar.js', 'src/pages/compartido/rutas.astro']) assert.match(leer(f), /register\('\/sw\.js', \{ updateViaCache: 'all' \}\)/, f);
  // Las demás páginas lo registran con el botón de instalar
  for (const f of ['src/layouts/Base.astro', 'src/pages/horario.astro']) assert.match(leer(f), /import '\.\.\/scripts\/instalar\.js'/, f);
});

for (const [cual, codigo] of [['original', SW], ['minificado', minificar('sw.js', SW)]]) {
  test(`sw ${cual}: instalada baja todo una vez, abre sin internet y luego solo pide lo que cambió`, async () => {
    const n = montar(codigo);
    n.red.archivos = { '/precache.json': '["./","rutas","_astro/x.abc.js","img/logo.webp"]', '/': 'uno', '/rutas': 'rutas', '/_astro/x.abc.js': 'js', '/img/logo.webp': 'logo' };
    await n.instalar(); await n.app();
    n.gastadas();
    await n.app();
    assert.deepEqual(n.gastadas(), [], 'ya la tiene completa');
    n.red.caida = true;
    assert.equal(await n.pedir('/rutas'), 'rutas');
    assert.equal(await n.pedir('/img/logo.webp', { mode: 'no-cors' }), 'logo');
    n.red.caida = false; n.red.v = 'b'; n.red.archivos['/rutas'] = 'rutas nuevas'; n.reloj.t += 31 * MIN;
    await n.pedir('/'); n.gastadas();
    await n.app();
    assert.deepEqual(n.gastadas().filter((p) => /logo|_astro/.test(p)), [], 'ni imágenes ni archivos con huella');
    n.red.caida = true;
    assert.equal(await n.pedir('/rutas'), 'rutas nuevas');
  });
}

test('la lista para usar sin internet trae páginas, datos y estilos, y deja lo que no se usa', () => {
  const d = mkdtempSync(join(tmpdir(), 'lista-'));
  for (const c of ['img/app', 'datos/horarios', '_astro']) mkdirSync(join(d, c), { recursive: true });
  for (const f of ['index.html', 'rutas.html', '404.html', 'sw.js', 'version.json', 'robots.txt', 'img/og.jpg', 'img/app/pantalla-inicio.webp', 'datos/horarios/a.txt', '_astro/a.js']) writeFileSync(join(d, f), 'x');
  assert.deepEqual(listaSinInternet(d), ['./', '_astro/a.js', 'datos/horarios/a.txt', 'rutas']);
});
