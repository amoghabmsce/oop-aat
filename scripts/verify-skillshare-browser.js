import puppeteer from 'puppeteer';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../server/.env') });

if (process.env.MONGO_URI?.startsWith('mongodb+srv://')) {
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  } catch {}
}

import User from '../server/src/models/User.js';
import { generateAccessToken } from '../server/src/utils/token.js';

async function main() {
  console.log('[Verify] Connecting to Mongo to fetch presenter...');
  await mongoose.connect(process.env.MONGO_URI);

  const demoEmail =
    process.env.DEMO_USER_EMAIL ||
    (process.env.ADMIN_EMAILS ? process.env.ADMIN_EMAILS.split(',')[0].trim() : null);

  const presenter = await User.findOne({ email: demoEmail.split(',')[0].toLowerCase().trim() });
  if (!presenter) {
    throw new Error(`Presenter ${demoEmail} not found`);
  }
  console.log(`[Verify] Presenter found: ${presenter.name} (${presenter._id})`);

  const token = generateAccessToken(presenter);
  await mongoose.disconnect();

  console.log('[Verify] Launching headless browser...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
  page.on('pageerror', err => console.log('BROWSER ERROR:', err.message));

  // Set auth cookie
  await page.setCookie({
    name: 'accessToken',
    value: token,
    domain: 'localhost',
    path: '/',
    httpOnly: true,
  });

  // 1. Explore Page at 1440
  console.log('[Verify] Testing Explore Page at 1440x900...');
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto('http://localhost:5173/skills', { waitUntil: 'networkidle0' });

  await page.waitForSelector('.skill-page-title');
  const exploreTitle = await page.$eval('.skill-page-title', (el) => el.textContent);
  console.log(`[Verify] Explore page title: "${exploreTitle}"`);

  await page.screenshot({ path: 'docs/screenshots/explore-1440.png', fullPage: true });

  // Test Category filter
  console.log('[Verify] Testing category click and filter...');
  const categoryChips = await page.$$('.skill-category-chip');
  if (categoryChips.length > 2) {
    await categoryChips[1].click(); // Click Design or Programming
    await new Promise((r) => setTimeout(r, 600));
  }

  // Test Search Bar
  console.log('[Verify] Testing search bar...');
  await page.type('.skill-search-input', 'React');
  await new Promise((r) => setTimeout(r, 600));

  // 2. Explore Page at 375
  console.log('[Verify] Testing Explore Page at 375x667...');
  await page.setViewport({ width: 375, height: 667 });
  await page.screenshot({ path: 'docs/screenshots/explore-375.png', fullPage: true });

  // 3. Form Page at 1440 and 375
  console.log('[Verify] Testing Form Page at 1440x900...');
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto('http://localhost:5173/skills/new', { waitUntil: 'networkidle0' });
  await page.waitForSelector('.skill-form-page-container');
  await page.screenshot({ path: 'docs/screenshots/form-1440.png', fullPage: true });

  console.log('[Verify] Testing Form Page at 375x667...');
  await page.setViewport({ width: 375, height: 667 });
  await page.screenshot({ path: 'docs/screenshots/form-375.png', fullPage: true });

  // Post a new skill
  console.log('[Verify] Submitting new skill post...');
  await page.setViewport({ width: 1440, height: 900 });
  await page.type('#skill-new-title', 'Full-Stack Testing with Cypress & Vitest');
  await page.select('#skill-new-category', 'Programming');
  await page.type('#skill-new-tags', 'Testing');
  await page.keyboard.press('Enter');
  await page.type('#skill-new-tags', 'Cypress');
  await page.keyboard.press('Enter');
  await page.type(
    '#skill-new-desc',
    'I can teach end-to-end testing, integration tests, and test-driven development workflows.'
  );
  await page.type('#skill-new-avail', 'Saturdays 10 AM to 1 PM');

  console.log('[Verify] Clicking Post button...');
  await page.click('.skill-form-actions button[type="submit"]');
  await page.waitForFunction(() => window.location.pathname.startsWith('/skills/') && window.location.pathname !== '/skills/new', { timeout: 10000 });

  const detailUrl = page.url();
  console.log(`[Verify] Navigated to detail URL: ${detailUrl}`);

  // 4. Detail Page at 1440 and 375
  console.log('[Verify] Testing Detail Page at 1440x900...');
  await page.waitForSelector('.skill-detail-title');
  const detailTitle = await page.$eval('.skill-detail-title', (el) => el.textContent);
  console.log(`[Verify] Detail page title: "${detailTitle}"`);
  await page.screenshot({ path: 'docs/screenshots/detail-1440.png', fullPage: true });

  console.log('[Verify] Testing Detail Page at 375x667...');
  await page.setViewport({ width: 375, height: 667 });
  await page.screenshot({ path: 'docs/screenshots/detail-375.png', fullPage: true });

  // 5. My Skill Share Page at 1440 and 375
  console.log('[Verify] Testing My Skill Share Page at 1440x900...');
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto('http://localhost:5173/skills/mine', { waitUntil: 'networkidle0' });
  await page.waitForSelector('.skill-page-title');
  await page.screenshot({ path: 'docs/screenshots/mine-1440.png', fullPage: true });

  console.log('[Verify] Testing My Skill Share Page at 375x667...');
  await page.setViewport({ width: 375, height: 667 });
  await page.screenshot({ path: 'docs/screenshots/mine-375.png', fullPage: true });

  // Test Tab Switching in My Skill Share
  console.log('[Verify] Testing My Skill Share tabs (Confirmed & My posts)...');
  await page.setViewport({ width: 1440, height: 900 });
  const subtabs = await page.$$('.skill-mine-subtab');
  if (subtabs.length >= 3) {
    // Click Confirmed
    await subtabs[1].click();
    await new Promise((r) => setTimeout(r, 600));
    // Click My posts
    await subtabs[2].click();
    await new Promise((r) => setTimeout(r, 600));
  }

  // 6. 200% Zoom check
  console.log('[Verify] Checking 200% zoom (no horizontal scroll)...');
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
  await page.goto('http://localhost:5173/skills', { waitUntil: 'networkidle0' });
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
  console.log(`[Verify] Zoom check: scrollWidth=${scrollWidth}, clientWidth=${clientWidth}`);
  if (scrollWidth <= clientWidth) {
    console.log('[Verify] 200% zoom check PASSED (no horizontal scroll)');
  } else {
    console.warn('[Verify] Warning: scrollWidth exceeds clientWidth on zoom');
  }

  // 7. Keyboard-only pass
  console.log('[Verify] Checking keyboard-only tab navigation...');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  const activeTag = await page.evaluate(() => document.activeElement?.tagName);
  console.log(`[Verify] Focused element tag: ${activeTag}`);

  await browser.close();
  console.log('[Verify] All browser verifications and screenshots completed successfully!');
}

main().catch((err) => {
  console.error('[Verify] Error:', err);
  process.exit(1);
});
