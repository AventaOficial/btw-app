// Lo carga verify.mjs. Requiere `npx playwright install chromium`
import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 356, height: 850 } });
await page.goto(`http://localhost:4173${process.env.BASE_PATH || '/'}`);
let bad = 0;
const measure = async (name) => {
  const px = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  console.log(name, px, 'px'); if (px > 0) bad++;
};
await measure('Onboarding');
const skip = page.getByRole('button', { name: 'Omitir e ir a Hoy' });
if (await skip.count()) await skip.click();
await page.getByRole('navigation').waitFor();
const nav = (name) => page.getByRole('navigation').getByRole('button', { name, exact: true });
for (const tab of ['Hoy', 'Salud', 'Finanzas', 'Mente']) {
  await nav(tab).click();
  await measure(tab);
}
for (const sub of ['Desarrollo', 'Cerebro', 'Árbol', 'Frutos', 'Mentores']) {
  await page.getByRole('button', { name: sub, exact: true }).click();
  await measure(sub);
}
await page.getByRole('button', { name: 'Cerebro', exact: true }).click();
await page.locator('svg[aria-label="Grafo de nodos"] text').first().click();
await measure('Ficha');
await b.close(); process.exitCode = bad ? 1 : 0;
