import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conBase } from '../tools/base.mjs';

test('antepone la subcarpeta a enlaces, imágenes y la portada', () => {
  const entrada = `<a href="/">i</a><img src="/img/a.webp"><a href=/rutas>r</a> url(/img/b.svg) ['/', 'Inicio'] {"start_url": "/"} cache.match('/', x)`;
  assert.equal(conBase(entrada, '/web'),
    `<a href="/web/">i</a><img src="/web/img/a.webp"><a href=/web/rutas>r</a> url(/web/img/b.svg) ['/web/', 'Inicio'] {"start_url": "/web/"} cache.match('/web/', x)`);
});

test('no toca barras sueltas, dominios ajenos ni lo que ya tiene la subcarpeta', () => {
  const entrada = `a.split('/') "//cdn.com/x" "https://x.com/img/a" "/web/_astro/a.js"`;
  assert.equal(conBase(entrada, '/web'), entrada);
});
