import { chromium } from 'playwright';
import fs from 'fs';

const BASE = process.env.BASE_URL || `http://localhost:4173${process.env.BASE_PATH || '/'}`;
const VIEWPORTS = [
  { name: 'fold', width: 356, height: 800 },
  { name: 'phone', width: 390, height: 844 },
  { name: 'desk', width: 1280, height: 800 },
];

const fails = [];
const note = (vp, msg) => fails.push(`${vp}: ${msg}`);

function watch(page, vp) {
  page.on('console', m => { if (m.type() === 'error') note(vp, `console.error ${m.text()}`); });
  page.on('pageerror', e => note(vp, `pageerror ${e.message}`));
  page.on('response', r => { if (r.status() >= 400) note(vp, `HTTP ${r.status()} ${r.url()}`); });
  page.on('requestfailed', r => note(vp, `requestfailed ${r.url()} ${r.failure()?.errorText || ''}`));
}

async function overflow(page, vp, name) {
  const px = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (px > 0) note(vp, `overflow ${name} ${px}px`);
}

async function skipOnboarding(page) {
  const skip = page.getByRole('button', { name: 'Omitir e ir a Hoy' });
  if (await skip.count()) await skip.click();
  await page.getByRole('navigation').waitFor();
}

async function nav(page, name) {
  await page.getByRole('navigation').getByRole('button', { name, exact: true }).click();
  await page.waitForTimeout(250);
}

async function step(vp, name, fn) {
  try { await fn(); }
  catch (err) { note(vp, `${name}: ${err.message.split('\n')[0]}`); }
}

async function runViewport(browser, vp) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, acceptDownloads: true });
  const page = await context.newPage();
  watch(page, vp.name);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await overflow(page, vp.name, 'onboarding');
  await skipOnboarding(page);
  await overflow(page, vp.name, 'hoy');

  await step(vp.name, 'misiones', async () => {
    await page.getByRole('button', { name: 'Añadir misión' }).click();
    await page.getByRole('textbox', { name: 'Supervivencia', exact: true }).fill('Caminar 2 min');
    await page.getByRole('textbox', { name: 'Modo 1%', exact: true }).fill('Caminar 20 min');
    await page.getByRole('button', { name: 'Guardar', exact: true }).click();
    if (!(await page.getByText('Caminar 2 min').count())) note(vp.name, 'misión no se añadió');
    await page.locator('article').filter({ hasText: 'Caminar 2 min' }).getByRole('button', { name: 'Editar' }).click();
    await page.getByRole('textbox', { name: 'Supervivencia', exact: true }).fill('Caminar 3 min');
    await page.getByRole('button', { name: 'Guardar', exact: true }).click();
    if (!(await page.getByText('Caminar 3 min').count())) note(vp.name, 'misión no se editó');
    await page.getByRole('checkbox', { name: 'Caminar 3 min' }).click();
    await page.waitForTimeout(200);
    await page.waitForTimeout(500);
    const checked = await page.getByRole('checkbox', { name: 'Caminar 3 min' }).getAttribute('aria-checked');
    if (checked !== 'true') note(vp.name, 'la misión no quedó marcada');
    await page.locator('.toast-pill').last().getByRole('button', { name: 'Deshacer' }).click();
    if (await page.getByRole('checkbox', { name: 'Caminar 3 min' }).getAttribute('aria-checked') === 'true') note(vp.name, 'deshacer misión no revirtió');
    await page.locator('article').filter({ hasText: 'Caminar 3 min' }).getByRole('button', { name: 'Quitar' }).click();
    if (await page.getByText('Caminar 3 min').count()) note(vp.name, 'misión no se quitó');
    await page.locator('.toast-pill').last().getByRole('button', { name: 'Deshacer' }).click();
    if (!(await page.getByText('Caminar 3 min').count())) note(vp.name, 'deshacer baja de misión falló');
  });

  await step(vp.name, 'salud', async () => {
    await nav(page, 'Salud');
    await overflow(page, vp.name, 'salud');
    await page.getByLabel('Qué comiste').fill('Avena');
    await page.getByLabel('kcal').fill('320');
    await page.getByLabel('Proteína g').fill('18');
    await page.getByRole('button', { name: 'Guardar comida' }).click();
    if (!(await page.getByText('Avena').count())) note(vp.name, 'comida no aparece');
    await page.getByRole('button', { name: 'Empezar' }).click();
    await page.waitForTimeout(1200);
    await nav(page, 'Hoy');
    await nav(page, 'Salud');
    await page.waitForTimeout(800);
    const t2 = await page.locator('.bento .mono').first().innerText();
    if (t2 === '00:00') note(vp.name, 'cronómetro no persistió al cambiar de pestaña');
    await page.getByRole('button', { name: 'Pausar' }).click();
  });

  await step(vp.name, 'finanzas', async () => {
    await nav(page, 'Finanzas');
    await overflow(page, vp.name, 'finanzas');
    await page.getByLabel('Saldo inicial').fill('1000');
    await page.getByRole('button', { name: 'Guardar saldo inicial' }).click();
    await page.getByLabel('Concepto').fill('Venta Aventa');
    await page.getByLabel('Monto').fill('250');
    await page.getByRole('button', { name: 'Guardar movimiento' }).click();
    const toast = page.locator('.toast-pill').filter({ hasText: 'Movimiento guardado' }).locator('p');
    await toast.waitFor();
    await page.waitForTimeout(300);
    const truncated = await toast.evaluate(el => el.scrollWidth > el.clientWidth + 1);
    const text = await toast.innerText();
    if (truncated || text !== 'Movimiento guardado') note(vp.name, `toast ilegible: "${text}" truncado=${truncated} ${await toast.evaluate(el => `${el.clientWidth}/${el.scrollWidth}`)}`);
    await page.getByLabel('Concepto').fill('Comida fuera');
    await page.getByLabel('Monto').fill('80');
    await page.getByLabel('Tipo').selectOption('exp');
    await page.getByRole('button', { name: 'Guardar movimiento' }).click();
    await page.waitForTimeout(600);
    const balance = await page.getByText('Balance').locator('xpath=..').innerText();
    if (!/1[,.]?170/.test(balance)) note(vp.name, `balance inesperado: ${balance}`);
    const path = await page.locator('svg path.draw').getAttribute('d');
    if (!path) note(vp.name, 'gráfica sin trazo');
    await page.locator('div.flex').filter({ hasText: 'Comida fuera' }).getByRole('button', { name: 'Quitar' }).click();
    if (await page.getByText('Comida fuera').count()) note(vp.name, 'gasto no se quitó');
    await page.locator('.toast-pill').last().getByRole('button', { name: 'Deshacer' }).click();
    if (!(await page.getByText('Comida fuera').count())) note(vp.name, 'deshacer gasto falló');
  });

  await step(vp.name, 'agenda', async () => {
    await nav(page, 'Hoy');
    await page.getByText('Agregar bloque').click();
    await page.getByLabel('Hora').fill('09:30');
    await page.getByLabel('Título').fill('Bloque mañana');
    await page.getByLabel('Minutos').fill('20');
    await page.getByRole('button', { name: 'Guardar bloque' }).click();
    await page.getByLabel('Hora').fill('15:00');
    await page.getByLabel('Título').fill('Bloque tarde');
    await page.getByLabel('Minutos').fill('15');
    await page.getByRole('button', { name: 'Guardar bloque' }).click();
    await page.getByRole('button', { name: 'Mañana', exact: true }).click();
    if (!(await page.getByText('Bloque mañana').count()) || await page.getByText('Bloque tarde').count()) note(vp.name, 'filtro Mañana falló');
    await page.getByRole('button', { name: 'Tarde', exact: true }).click();
    if (!(await page.getByText('Bloque tarde').count()) || await page.getByText('Bloque mañana').count()) note(vp.name, 'filtro Tarde falló');
    await page.getByRole('button', { name: 'Noche', exact: true }).click();
    if (await page.getByText('Bloque mañana').count()) note(vp.name, 'filtro Noche mostró mañana');
    await page.getByRole('button', { name: 'Todo', exact: true }).click();
    await page.locator('article').filter({ hasText: 'Bloque tarde' }).getByRole('button', { name: 'Quitar' }).click();
    if (await page.getByText('Bloque tarde').count()) note(vp.name, 'bloque no se quitó');
    await page.locator('article').filter({ hasText: 'Bloque mañana' }).getByRole('button', { name: 'Empezar' }).click();
    await page.getByRole('button', { name: 'Saltar preparación' }).click();
    await page.getByRole('button', { name: 'Saltar tiempo' }).click();
    await page.getByRole('button', { name: 'Marcar como hecha' }).click();
    if (!(await page.getByText('Hechos hoy').count())) note(vp.name, 'bloque no quedó hecho');
  });

  await step(vp.name, 'mente', async () => {
    await nav(page, 'Mente');
    await page.getByRole('button', { name: 'Frutos', exact: true }).click();
    await overflow(page, vp.name, 'frutos');
    await page.getByLabel('Avance de Familia').fill('40');
    await page.waitForTimeout(250);
    const familiaCard = page.locator('article').filter({ hasText: 'Familia' });
    if (!(await familiaCard.getByText('40%').count()) && !(await familiaCard.getByText('40').count())) note(vp.name, 'slider Familia no reflejó 40');
    await page.getByRole('button', { name: 'Mentores', exact: true }).click();
    await page.getByLabel('Link de YouTube').fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    await page.getByLabel('Mentor o título').fill('Mentor prueba');
    await page.getByRole('button', { name: 'Guardar mentor' }).click();
    if (!(await page.getByText('Mentor prueba').count())) note(vp.name, 'mentor no se guardó');
    await page.getByRole('button', { name: 'Quitar' }).click();
    if (await page.getByText('Mentor prueba').count()) note(vp.name, 'mentor no se quitó');
    await page.locator('.toast-pill').last().getByRole('button', { name: 'Deshacer' }).click();
    if (!(await page.getByText('Mentor prueba').count())) note(vp.name, 'deshacer mentor falló');
    await page.getByRole('button', { name: 'Cerebro', exact: true }).click();
    await page.locator('svg[aria-label="Grafo de nodos"] text').first().click();
    await page.getByRole('button', { name: 'Notas', exact: true }).click();
    await page.locator('[role="dialog"] textarea').fill('Nota E2E');
    await page.getByRole('button', { name: 'Ideas', exact: true }).click();
    await page.getByLabel('Añadir a Ideas').fill('Idea E2E');
    await page.getByRole('button', { name: 'Añadir', exact: true }).click();
    if (!(await page.getByText('Idea E2E').count())) note(vp.name, 'idea no se guardó');
    await page.getByRole('button', { name: 'Cerrar' }).click();
  });

  await step(vp.name, 'persistencia', async () => {
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByRole('navigation').waitFor();
    if (!(await page.getByText('Caminar 3 min').count())) note(vp.name, 'misión no persistió');
    if (!(await page.getByText('Hechos hoy').count())) note(vp.name, 'agenda no persistió');
    await nav(page, 'Salud');
    if (!(await page.getByText('Avena').count())) note(vp.name, 'comida no persistió');
    await nav(page, 'Finanzas');
    if (!(await page.getByText('Venta Aventa').count())) note(vp.name, 'ingreso no persistió');
    await nav(page, 'Mente');
    await page.getByRole('button', { name: 'Mentores', exact: true }).click();
    if (!(await page.getByText('Mentor prueba').count())) note(vp.name, 'mentor no persistió');
  });

  await step(vp.name, 'respaldo', async () => {
    await nav(page, 'Hoy');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Descargar respaldo' }).click(),
    ]);
    const raw = fs.readFileSync(await download.path(), 'utf8');
    let parsed;
    try { parsed = JSON.parse(raw); } catch { note(vp.name, 'respaldo no es JSON'); }
    if (!parsed?.['btw.missions'] || !parsed?.['btw.meals'] || !parsed?.['btw.txs'] || !parsed?.['btw.mentors']) note(vp.name, 'respaldo incompleto');
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });
    await skipOnboarding(page);
    await page.getByLabel('JSON de respaldo').fill(raw);
    await page.getByRole('button', { name: 'Restaurar respaldo' }).click();
    await page.waitForTimeout(500);
    await page.getByRole('navigation').waitFor();
    if (!(await page.getByText('Caminar 3 min').count())) note(vp.name, 'restore no recuperó misión');
    await nav(page, 'Salud');
    if (!(await page.getByText('Avena').count())) note(vp.name, 'restore no recuperó comida');
    await nav(page, 'Hoy');
    await page.getByLabel('JSON de respaldo').fill('{nope');
    await page.getByRole('button', { name: 'Restaurar respaldo' }).click();
    if (!(await page.getByText('Ese texto no es un respaldo válido.').count())) note(vp.name, 'JSON inválido no mostró error');
    if (!(await page.getByRole('navigation').count())) note(vp.name, 'JSON inválido rompió la app');
  });

  await step(vp.name, 'assets', async () => {
    const root = BASE.endsWith('/') ? BASE : `${BASE}/`;
    for (const asset of ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'poses/caida.png', 'poses/ascenso.png', 'art/caida-ascenso.jpg', 'art/why-not-me.jpg', 'art/sisyphus.jpg', 'art/vitruvian.jpg', 'art/shadow-punch.jpg', 'art/atlas.jpg']) {
      const res = await page.request.get(new URL(asset, root).href);
      if (res.status() !== 200) note(vp.name, `asset ${asset} ${res.status()}`);
    }
    await overflow(page, vp.name, 'final');
    const small = await page.evaluate(() => {
      const bad = [];
      for (const el of document.querySelectorAll('button')) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        const style = getComputedStyle(el);
        if (style.pointerEvents === 'none' || Number(style.opacity) === 0) continue;
        if (r.height < 40) bad.push(`${(el.textContent || el.getAttribute('aria-label') || '').trim()} ${Math.round(r.height)}px`);
      }
      return bad.slice(0, 12);
    });
    if (small.length) note(vp.name, `botones <40px: ${small.join(', ')}`);
  });

  await context.close();
}

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
for (const vp of VIEWPORTS) await runViewport(browser, vp);
await browser.close();
if (fails.length) {
  console.log(fails.join('\n'));
  process.exit(1);
}
console.log('E2E_OK');
