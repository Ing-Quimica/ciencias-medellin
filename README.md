# Ciencias Medellín

Hub estudiantil de la Facultad de Ciencias (UNAL Medellín): reúne sus pregrados, las rutas intercampus, herramientas e información. Sitio estático hecho con [Astro](https://astro.build), GSAP y Lenis.

Publicada en https://s3scobar.github.io/ciencias-medellin/ (GitHub Pages, con cada cambio en main).

## Usarlo

Necesitas Node 22.23.4 o superior.

```bash
npm install
npm run dev      # http://localhost:4321
npm test         # cálculos, datos y la guardia del repositorio
npm run build    # deja el sitio listo en dist/
```

Antes de cambiar algo, lee [CONTRIBUTING.md](CONTRIBUTING.md): ramas, commits, qué no se puede subir y cómo se publica una versión. Los cambios de cada versión están en [CHANGELOG.md](CHANGELOG.md).

## Qué cambiar y dónde

| Quiero… | Archivo |
| --- | --- |
| Activar o agregar una carrera | `src/data/carreras.js` (sin `url` muestra «Pronto») |
| Actualizar horarios de buses y metro | `src/data/intercampus.json` (y `finPeriodo`). A las webs de las carreras les llega solo, en más o menos una hora |
| Cambiar el calendario académico | `src/data/calendario.json` y las dos fechas de `src/components/info/Calendario.astro` |
| Editar convenios o trámites | `src/data/convenios.json`, `src/data/tramites.json` |
| Editar un tema de Información | `src/components/info/` |
| Cambiar la galería | `src/data/fotos.js` y `public/img/` |
| Actualizar cupos y grupos de «Cuadra tu horario» | `node tools/importar-horarios.mjs <carpeta con los archivos del SIA> <semestre, como 2027-1>` (con `--parcial` si son de la sesión de un estudiante). El archivo de libre elección va en la misma carpeta y sale en todas las carreras |
| Lo mismo, con el archivo de un solo estudiante | Igual, con `--parcial` al final: actualiza las materias que vienen y deja las demás |
| Colores y letras | variables al inicio de `src/styles/global.css` |

Cada página tiene su CSS en `src/styles` y su lógica en `src/scripts`. Los cálculos puros viven en `src/scripts/calculos.js`, que es lo que prueban los tests.

## Créditos

Desarrollada por Santiago Escobar Arias y Jerónimo Hoyos Botero. Proyecto estudiantil, no es un sitio oficial de la Universidad Nacional de Colombia.

Fotos: ver los créditos de cada imagen en la web. Íconos de [Lucide](https://lucide.dev) (ISC). Fuentes Alfa Slab One, Graduate y Barlow (OFL).

## Licencia

Código visible, no abierto. Ver [LICENSE](LICENSE).
