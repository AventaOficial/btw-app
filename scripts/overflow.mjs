// Lo carga verify.mjs. Requiere `npx playwright install chromium`
import { chromium } from 'playwright';
const b = await chromium.launch();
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
for (const tab of ['Hoy', 'Salud', 'Finanzas', 'Mente', 'Frutos', 'Mentores']) {
  await page.getByRole('button', { name: tab, exact: true }).click();
  await measure(tab);
}
await b.close(); process.exitCode = bad ? 1 : 0;
