import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns';
import mongoose from 'mongoose';
import puppeteer from 'puppeteer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../server/.env') });
dotenv.config();

if (process.env.MONGO_URI?.startsWith('mongodb+srv://')) {
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  } catch {}
}

import TeamPost from '../../server/src/models/TeamPost.js';
import { createSessionCookies, delay } from './audit-utils.js';

async function verifyAllFixes() {
  console.log('=== Verifying Frontend Fixes ===');
  const cookies = await createSessionCookies('student');
  const adminCookies = await createSessionCookies('admin');

  await mongoose.connect(process.env.MONGO_URI);
  const firstPost = await TeamPost.findOne({});
  const postId = firstPost?._id?.toString();
  await mongoose.disconnect();

  const browser = await puppeteer.launch({ headless: 'new' });

  // 1. Check Home on Desktop & Mobile
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844 });
    await page.setCookie(...cookies);
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle2' });
    const hasBottomBar = await page.evaluate(() => {
      const bar = document.querySelector('.profile-bottom-tabs, nav[aria-label="Main"]');
      return !!bar;
    });
    const hasMobileFilter = await page.evaluate(() => {
      const btn = document.querySelector('.home-mobile-filter-btn');
      return !!btn;
    });

    console.log('[Mobile Home 390x844] Bottom Tab Bar Mounted:', hasBottomBar);
    console.log('[Mobile Home 390x844] Mobile Filter Bar Present:', hasMobileFilter);
    console.log('[Mobile Home 390x844] Console Errors:', errors.length);
    await page.close();
  }

  // 2. Check Find Teammates Detail Page with actual post ID (verify no useMemo ReferenceError!)
  if (postId) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.setCookie(...cookies);
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    const targetUrl = `http://localhost:5173/find-teammates/${postId}`;
    await page.goto(targetUrl, { waitUntil: 'networkidle2' });
    const pageText = await page.evaluate(() => document.body.innerText);
    const hasUseMemoError = pageText.includes('useMemo is not defined') || pageText.includes('ReferenceError');
    const title = await page.evaluate(() => document.querySelector('h1, #detail-title')?.innerText);

    console.log(`[Teammates Detail /find-teammates/${postId}] Title: "${title}"`);
    console.log(`[Teammates Detail] useMemo ReferenceError Present:`, hasUseMemoError);
    console.log(`[Teammates Detail] Console Errors:`, errors.length);
    await page.close();
  }

  // 3. Check /terms and /privacy
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto('http://localhost:5173/terms', { waitUntil: 'networkidle2' });
    const termsTitle = await page.evaluate(() => document.querySelector('h1')?.innerText);
    console.log('[/terms] Title:', termsTitle);

    await page.goto('http://localhost:5173/privacy', { waitUntil: 'networkidle2' });
    const privacyTitle = await page.evaluate(() => document.querySelector('h1')?.innerText);
    console.log('[/privacy] Title:', privacyTitle);
    await page.close();
  }

  // 4. Check 404 Page
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto('http://localhost:5173/nonexistent-route-audit', { waitUntil: 'networkidle2' });
    const title404 = await page.evaluate(() => document.querySelector('h1')?.innerText);
    console.log('[404 Page] Title:', title404);
    await page.close();
  }

  // 5. Check Admin Console
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.setCookie(...adminCookies);
    await page.goto('http://localhost:5173/admin', { waitUntil: 'networkidle2' });
    const adminTitle = await page.evaluate(() => document.querySelector('h1')?.innerText);
    console.log('[/admin] Title:', adminTitle);
    await page.close();
  }

  await browser.close();
  console.log('=== All Fix Verifications Complete ===');
}

verifyAllFixes().catch((err) => {
  console.error(err);
  process.exit(1);
});
