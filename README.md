# kovex-web

Sitio web oficial de **Kovex Studio** (`kovex.studio`). HTML, CSS y JS 100 % estático, sin paso de build.

## Qué incluye
- **Diseño editorial + modo claro/oscuro nativo** (`color-scheme: light dark`, `light-dark()` con fallbacks y script anti-FOUC).
- **Animaciones en compositor**: View Transitions entre páginas (MPA), barra de progreso scroll-driven, orbes ambientales aurora, spotlight reactivo al cursor, escenario 3D inclinable y `<dialog>` lightbox nativo con `@starting-style`.
- **Showcase completo de Ruma v1.3.3**:
  - Las 9 capturas reales en `assets/ruma/screens/`.
  - Mini-mesa interactiva de **Modo Fiesta Multi-Teléfono** (2/4/6 celulares, ola arcoíris `#1 → #N`, cometa y carta 3D).
  - Mini-demo del **Espacio de Parejas** (Latido en vivo y Pregunta Diaria con Velo).
  - Recorrido pantalla por pantalla (6 pasos) y galería filtrable con lightbox.
  - Arquitectura técnica y los **4 planes oficiales** (`Basic`, `Parejas`, `Plus`, `Extra`).

## Páginas
`index.html`, `apps.html`, `nosotros.html`, `contacto.html`, `privacidad.html`, `terminos.html`.

## Publicar en Cloudflare Pages o GitHub Pages
- Sin comando de build.
- Directorio de salida: `/`.
- Dominio personalizado: `kovex.studio` (configúralo en Settings → Pages antes de cambiar el DNS).
- Las fuentes viven en `assets/fonts/`; el sitio no llama a servicios externos.

## Correos usados en el sitio
`hola@kovex.studio`, `soporte@kovex.studio` y `ruma@kovex.studio` (con `kovex.apps@gmail.com` como contacto alterno de Ruma).

## Portada inmersiva
- `js/home.js` se genera desde `src/home.js` (three.js incluido) y es lo que se publica.
- Para recompilar: `npm i three esbuild` y `npx esbuild src/home.js --bundle --minify --format=esm --outfile=js/home.js`.
- El logo vive en `src/logo.js` (geometría), `assets/kovex-mark.svg` y `assets/favicon.svg`.
- Sin WebGL, sin JavaScript o con movimiento reducido, la portada se muestra como una página normal.

## Paginas internas
- `css/pages.css` y `js/pages.js` (sin dependencias ni compilacion): fondo, estrella guia, carrusel y lineas animadas.

## Portada
- Presenta el estudio: las tres piezas del logo cuentan diseño, desarrollo y acompañamiento (`ORDER` y `apart` en `src/home.js`).
- Para sumar un proyecto, duplica el bloque `article.project` de `index.html`.
- Las capturas y el ajolote de Ruma están en `assets/ruma/`; el origen es el repo `ruma-web`.
