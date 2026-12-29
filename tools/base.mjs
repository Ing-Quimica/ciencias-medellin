// GitHub Pages sirve la web en una subcarpeta (/ciencias-medellin/) y las rutas del código salen de la raíz:
// al terminar el build se les antepone la subcarpeta. Sin BASE (local, Vercel) no toca nada.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAICES = '_astro|img|rutas|herramientas|carreras|informacion|horario|datos|compartido|favicon|manifest|apple-touch-icon|sw\\.js|version\\.json';
const TEXTO = /\.(html|js|css|webmanifest|json|xml|txt)$/;

export function conBase(texto, base) {
  return texto
    .replace(new RegExp(`(["'\`(=])/(?=(?:${RAICES})\\b)`, 'g'), `$1${base}/`)
    // La portada es «/» a secas: solo donde es un enlace, no en split('/') ni parecidos
    .replace(/(href=|\burl: ?|"(?:id|start_url|scope)": ?|\bmatch\(|\[)(["'`])\/\2(?=[\s,>)\]}/]|$)/g, `$1$2${base}/$2`);
}

export default function rutasConBase(base = process.env.BASE?.replace(/\/$/, '')) {
  return {
    name: 'rutas-con-base',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        if (!base) return;
        const raiz = fileURLToPath(dir);
        for (const nombre of await readdir(raiz, { recursive: true })) {
          if (!TEXTO.test(nombre)) continue;
          const archivo = join(raiz, nombre), antes = await readFile(archivo, 'utf8'), despues = conBase(antes, base);
          if (despues !== antes) await writeFile(archivo, despues);
        }
      },
    },
  };
}
