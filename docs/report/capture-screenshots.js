import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import puppeteer from 'puppeteer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const OUT_DIR = path.join(__dirname, 'screenshots');

const SCREENS = [
  { name: 'login-1440', path: '/login', width: 1440, height: 900, auth: false },
  { name: 'register-1440', path: '/register', width: 1440, height: 900, auth: false },
  { name: 'home-1440', path: '/', width: 1440, height: 900, auth: true },
  { name: 'skills-explore-1440', path: '/skills', width: 1440, height: 900, auth: true },
  { name: 'skills-new-1440', path: '/skills/new', width: 1440, height: 900, auth: true },
  { name: 'skills-mine-1440', path: '/skills/mine', width: 1440, height: 900, auth: true },
  { name: 'teammates-list-1440', path: '/find-teammates', width: 1440, height: 900, auth: true },
  { name: 'teammates-new-1440', path: '/find-teammates/new', width: 1440, height: 900, auth: true },
  { name: 'sessions-1440', path: '/sessions', width: 1440, height: 900, auth: true },
  { name: 'search-1440', path: '/search', width: 1440, height: 900, auth: true },
  { name: 'copilot-history-1440', path: '/copilot/history', width: 1440, height: 900, auth: true },
  { name: 'profile-own-1440', path: '/profile', width: 1440, height: 900, auth: true },
  { name: 'profile-edit-1440', path: '/profile/edit', width: 1440, height: 900, auth: true },
  { name: 'notifications-1440', path: '/notifications', width: 1440, height: 900, auth: true },
];

async function capture() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await puppeteer.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const demoEmail = process.env.DEMO_USER_EMAIL;
    const demoPassword = process.env.DEMO_USER_PASSWORD;

    if (demoEmail && demoPassword) {
      await page.setViewport({ width: 1440, height: 900 });
      await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
      await page.type('input[type="email"]', demoEmail);
      await page.type('input[type="password"]', demoPassword);
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {}),
        page.click('button[type="submit"]'),
      ]);
    }

    for (const screen of SCREENS) {
      if (screen.auth && (!demoEmail || !demoPassword)) continue;
      await page.setViewport({ width: screen.width, height: screen.height });
      await page.goto(`${BASE_URL}${screen.path}`, { waitUntil: 'networkidle2' });
      const dest = path.join(OUT_DIR, `${screen.name}.png`);
      await page.screenshot({ path: dest, fullPage: false });
      console.log(`[Screenshots] Saved ${dest}`);
    }
  } finally {
    await browser.close();
  }
}

capture().catch((err) => {
  console.error('[Screenshots] Failed:', err);
  process.exit(1);
});
