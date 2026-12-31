# BTW — Born To Win
PWA en Vite, React, TypeScript y Tailwind. Objetivo: Galaxy Z Fold 6 cerrado (356 px). Interfaz glass monocromática, navegación flotante y Motion.

## Instalar
Node 20+.
```bash
npm install
npx playwright install chromium
npm run dev       # desarrollo
npm run verify    # build + desborde en 6 vistas
```
Después del primer `npm install`, sube `package-lock.json` para builds reproducibles.

## Comandos
- `npm run dev`: desarrollo.
- `npm run build`: revisa tipos y genera `dist/`.
- `npm run preview`: sirve `dist/` en el puerto 4173.
- `npm run check:overflow`: levanta la vista previa y mide el desborde (requiere build).
- `npm run check:e2e`: recorre los flujos contra `vite preview` en 356, 390 y 1280 px.
- `npm run verify`: build y medición.

## Onboarding
La primera visita pide 3 pasos (identidad y modo Supervivencia / 1%, meta y ¿Por qué?, 3 misiones). Se puede omitir. El estado queda en `btw.onboarding`.

## Importar datos del HTML anterior (`btw_fold6_v5`)
1. Abre el HTML viejo en el mismo navegador donde guardaste los datos.
2. En la consola (PC): `copy(localStorage.getItem('btw_fold6_v5'))`.
3. En la app: Hoy, "Importar datos del HTML anterior", pega y toca "Importar y reemplazar".

Reemplaza misiones, hábitos, salud y saldo inicial. Movimientos y notas antiguos quedan respaldados, sin mostrarse.
No guardes ese texto en el repositorio: contiene tus finanzas.

## Instalar en el Galaxy Z Fold 6
1. Publica por HTTPS (GitHub Pages o Vercel).
2. Abre la URL en Chrome con el teléfono cerrado.
3. Menú de tres puntos, "Añadir a pantalla de inicio" o "Instalar app", y confirma.
4. Ábrela una vez con internet y luego prueba en modo avión.

## Publicar en GitHub Pages
1. Crea en GitHub un repositorio vacío llamado `btw-app`.
2. En Settings, Pages, Source: **GitHub Actions**.
3. En esta carpeta:
```bash
git init -b main
git add .
git commit -m "BTW sprint 1"
git remote add origin https://github.com/TU_USUARIO/btw-app.git
git push -u origin main
```
La URL será `https://TU_USUARIO.github.io/btw-app/`. Solo se publica si `verify` pasa.

## Alternativa: Vercel
Importa el repositorio en vercel.com; `vercel.json` ya define el build. No definas `BASE_PATH`.
Vercel publica aunque falle el workflow.

## Privacidad
El sitio publicado es público y el código incluye metas y cifras de ejemplo (Domo, ingreso base).
Lo que registras se queda en tu navegador. No subas respaldos ni claves.

## Hero de partículas en Hoy
Hoy muestra las seis obras de BTW como nubes de partículas blancas sobre negro, con telemetría, código y líneas de targeting. La primera obra interpola caída y ascenso según el progreso. El atleta 3D permanece en el código como motor previo.

## Persistencia
Todo vive en `localStorage`. En Hoy, **Respaldo** descarga o restaura un JSON. Las misiones se desmarcan al cambiar de día, sin borrar el historial de salud, agenda ni finanzas.

## Pendiente / Plus
Foto a escultura o trazo con IA, animaciones 3D de ejercicios y notificaciones nativas.

Android: ver `docs/android.md`.
