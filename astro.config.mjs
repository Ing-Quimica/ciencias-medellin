// @ts-check
import { defineConfig } from 'astro/config';
import version from './tools/version.mjs';
import rutasConBase from './tools/base.mjs';

// Vercel pone el dominio de producción al compilar: si algún día hay uno propio, el SEO lo sigue solo
const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'ciencias-medellin.vercel.app';

export default defineConfig({
  // En GitHub Pages la web vive en una subcarpeta: el workflow pasa SITIO y BASE
  site: process.env.SITIO ?? `https://${dominio}`,
  base: process.env.BASE || '/',
  build: { format: 'file' },
  integrations: [rutasConBase(), version()],
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
});
