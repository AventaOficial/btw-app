// Requiere `npm run preview` en otra terminal y `npx playwright install chromium`
import { chromium } from 'playwright';
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 356, height: 850 } });
await page.goto('http://localhost:4173');
let bad = 0;
for (const tab of ['Hoy', 'Salud', 'Finanzas', 'Mente', 'Frutos', 'Mentores']) {
  await page.getByRole('button', { name: tab, exact: true }).click();
  const px = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  console.log(tab, px, 'px'); if (px > 0) bad++;
}
await b.close(); process.exitCode = bad ? 1 : 0;
