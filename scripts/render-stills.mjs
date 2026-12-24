// Redraws public/stills/*.webp. Only needed after you add or change a giant object.
// Needs Playwright once: npm i -D playwright && npx playwright install chromium
import { writeFileSync, mkdirSync } from 'node:fs';
import { dev } from 'astro';
import { chromium } from 'playwright';

const server = await dev({ server: { port: 4399 }, logLevel: 'error' });
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.goto('http://localhost:4399/about/');
const load = () => page.evaluate(async () => (await import('/src/world/stills.js')).renderAll());
const stills = await load().catch(async () => { await page.waitForTimeout(3000); return load(); });
mkdirSync('public/stills', { recursive: true });
for (const [name, data] of Object.entries(stills)) writeFileSync(`public/stills/${name}.webp`, Buffer.from(data.split(',')[1], 'base64'));
console.log(`${Object.keys(stills).length} stills drawn`);
await browser.close();
await server.stop();
process.exit(0);
