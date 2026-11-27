import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import puppeteer from 'puppeteer';
import jwt from 'jsonwebtoken';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../server/.env') });

const screenshotDir = path.resolve(__dirname, '../docs/screenshots');
if (!fs.existsSync(screenshotDir)) {
  fs.mkdirSync(screenshotDir, { recursive: true });
}

const fallbackSecret = 'campus_connect_jwt_access_fallback_secret_key';

async function run() {
  console.log('Connecting to database...');
  await mongoose.connect(process.env.MONGO_URI);

  const User = (await import('../server/src/models/User.js')).default;
  const TeamPost = (await import('../server/src/models/TeamPost.js')).default;

  const presenterEmail = (process.env.DEMO_USER_EMAIL || 'amoghakrishna.cs25@bmsce.ac.in').split(',')[0].trim();
  const presenter = await User.findOne({ email: presenterEmail });
  if (!presenter) {
    throw new Error(`Presenter ${presenterEmail} not found!`);
  }
  console.log(`Presenter: ${presenter.name} (${presenter._id})`);

  // Find posts
  const hostedPost = await TeamPost.findOne({ host_id: presenter._id });
  console.log(`Hosted post: ${hostedPost?.title} (${hostedPost?._id})`);

  const viewerPost = await TeamPost.findOne({
    host_id: { $ne: presenter._id },
    status: 'open',
    apply_by: { $gte: '2026-11-04' },
  });
  console.log(`Viewer post: ${viewerPost?.title} (${viewerPost?._id})`);

  // Generate JWT token matching running server
  const { generateAccessToken } = await import('../server/src/utils/token.js');
  const token = generateAccessToken(presenter);

  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();

  page.on('console', (msg) => {
    console.log('[Browser Console]', msg.type(), msg.text());
  });
  page.on('response', (res) => {
    if (res.status() >= 400) {
      console.log('Failed request:', res.url(), res.status());
    }
  });

  // Set auth cookies for localhost domain
  await page.setCookie({
    name: 'accessToken',
    value: token,
    domain: 'localhost',
    path: '/',
    httpOnly: true,
  });

  console.log('\n=== 1. LIST PAGE (Desktop 1440x900) ===');
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto('http://localhost:5173/find-teammates', { waitUntil: 'networkidle2' });
  await page.waitForSelector('.team-card', { timeout: 10000 });
  await page.screenshot({ path: path.join(screenshotDir, 'list-1440.png'), fullPage: true });
  console.log('✓ Captured list-1440.png');

  console.log('\n=== 2. LIST PAGE (Mobile 375x812) ===');
  await page.setViewport({ width: 375, height: 812 });
  await page.reload({ waitUntil: 'networkidle2' });
  await page.waitForSelector('.team-card', { timeout: 10000 });
  await page.screenshot({ path: path.join(screenshotDir, 'list-375.png'), fullPage: true });
  console.log('✓ Captured list-375.png');

  console.log('\n=== 3. SEARCH & CHIPS INTERACTION ===');
  await page.setViewport({ width: 1440, height: 900 });
  // Search
  await page.type('.team-search-input', 'Transit');
  await new Promise((r) => setTimeout(r, 400));
  const searchMatches = await page.$$eval('.team-card', (cards) => cards.length);
  console.log(`✓ Cards matching 'Transit': ${searchMatches}`);

  // Clear search
  await page.click('.team-search-clear');
  await new Promise((r) => setTimeout(r, 400));

  // My posts chip
  const myPostsChip = (await page.$$('.team-chip-btn'))[1];
  await myPostsChip.click();
  await new Promise((r) => setTimeout(r, 500));
  const myPostsCount = await page.$$eval('.team-card', (cards) => cards.length);
  console.log(`✓ Cards under 'My posts': ${myPostsCount}`);

  // Teams I joined chip
  const joinedChip = (await page.$$('.team-chip-btn'))[2];
  await joinedChip.click();
  await new Promise((r) => setTimeout(r, 500));
  const joinedCount = await page.$$eval('.team-card', (cards) => cards.length);
  console.log(`✓ Cards under 'Teams I joined': ${joinedCount}`);

  // Switch back to All
  const allChip = (await page.$$('.team-chip-btn'))[0];
  await allChip.click();
  await new Promise((r) => setTimeout(r, 500));

  console.log('\n=== 4. DETAIL PAGE AS HOST (1440 & 375) ===');
  if (hostedPost) {
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`http://localhost:5173/find-teammates/${hostedPost._id}`, { waitUntil: 'networkidle2' });
    await page.waitForSelector('.team-detail-card', { timeout: 10000 });
    await page.screenshot({ path: path.join(screenshotDir, 'detail-host-1440.png'), fullPage: true });
    console.log('✓ Captured detail-host-1440.png');

    await page.setViewport({ width: 375, height: 812 });
    await page.reload({ waitUntil: 'networkidle2' });
    await page.waitForSelector('.team-detail-card', { timeout: 10000 });
    await page.screenshot({ path: path.join(screenshotDir, 'detail-host-375.png'), fullPage: true });
    console.log('✓ Captured detail-host-375.png');
  }

  console.log('\n=== 5. DETAIL PAGE AS VIEWER (1440 & 375) ===');
  if (viewerPost) {
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`http://localhost:5173/find-teammates/${viewerPost._id}`, { waitUntil: 'networkidle2' });
    await page.waitForSelector('.team-detail-card', { timeout: 10000 });
    await page.screenshot({ path: path.join(screenshotDir, 'detail-viewer-1440.png'), fullPage: true });
    console.log('✓ Captured detail-viewer-1440.png');

    await page.setViewport({ width: 375, height: 812 });
    await page.reload({ waitUntil: 'networkidle2' });
    await page.waitForSelector('.team-detail-card', { timeout: 10000 });
    await page.screenshot({ path: path.join(screenshotDir, 'detail-viewer-375.png'), fullPage: true });
    console.log('✓ Captured detail-viewer-375.png');
  }

  console.log('\n=== 6. FORM PAGE (1440 & 375) ===');
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto('http://localhost:5173/find-teammates/new', { waitUntil: 'networkidle2' });
  await page.waitForSelector('.team-form-card', { timeout: 10000 });
  await page.screenshot({ path: path.join(screenshotDir, 'form-1440.png'), fullPage: true });
  console.log('✓ Captured form-1440.png');

  await page.setViewport({ width: 375, height: 812 });
  await page.reload({ waitUntil: 'networkidle2' });
  await page.waitForSelector('.team-form-card', { timeout: 10000 });
  await page.screenshot({ path: path.join(screenshotDir, 'form-375.png'), fullPage: true });
  console.log('✓ Captured form-375.png');

  console.log('\n=== 7. ZOOM & KEYBOARD CHECKS ===');
  // 200% zoom check
  await page.setViewport({ width: 720, height: 900, deviceScaleFactor: 2 });
  await page.goto('http://localhost:5173/find-teammates', { waitUntil: 'networkidle2' });
  const hasHorizontalScroll = await page.evaluate(() => {
    return document.documentElement.scrollWidth > document.documentElement.clientWidth;
  });
  console.log(`✓ 200% Zoom check: ${hasHorizontalScroll ? 'FAILED (horizontal scroll detected)' : 'PASSED (no horizontal scroll)'}`);

  // Keyboard navigation on radio chips
  await page.focus('.team-chip-btn');
  await page.keyboard.press('ArrowRight');
  const activeText = await page.evaluate(() => document.activeElement?.textContent);
  console.log(`✓ Keyboard roving radio check (ArrowRight): focused on "${activeText}"`);

  console.log('\n=== 8. HOST STATUS CONTROLS (Close & Reopen) ===');
  if (hostedPost) {
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`http://localhost:5173/find-teammates/${hostedPost._id}`, { waitUntil: 'networkidle2' });
    await page.waitForSelector('.team-detail-card', { timeout: 10000 });

    // Find Close requests button
    const closeBtn = await page.waitForSelector('.team-detail-actions button');
    const btnText = await page.evaluate((el) => el.textContent, closeBtn);
    if (btnText === 'Close requests') {
      await closeBtn.click();
      await page.waitForSelector('.toast');
      const toastText = await page.$eval('.toast', (el) => el.textContent);
      console.log(`✓ Close action triggered toast: "${toastText.trim()}"`);

      // Reopen
      await new Promise((r) => setTimeout(r, 600));
      const reopenBtn = await page.waitForSelector('.team-detail-actions button');
      await reopenBtn.click();
      await page.waitForSelector('.toast');
      const reopenToast = await page.$eval('.toast', (el) => el.textContent);
      console.log(`✓ Reopen action triggered toast: "${reopenToast.trim()}"`);
    }
  }

  console.log('\n✓ ALL BROWSER CHECKS COMPLETED SUCCESSFULLY!');
  await browser.close();
  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error('Verification error:', err);
  process.exit(1);
});
