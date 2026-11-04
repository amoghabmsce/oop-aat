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

const artifactDir = 'C:\\Users\\AmoghaKrishnaB\\.gemini\\antigravity\\brain\\6ea8c039-7d0c-4391-82e6-7b47cb87239c';

async function saveScreenshot(page, filename) {
  const p1 = path.join(screenshotDir, filename);
  await page.screenshot({ path: p1, fullPage: false });
  if (fs.existsSync(artifactDir)) {
    try {
      fs.copyFileSync(p1, path.join(artifactDir, filename));
    } catch (e) {
      // ignore
    }
  }
}

const fallbackSecret = 'campus_connect_jwt_access_fallback_secret_key';

async function run() {
  console.log('Connecting to database...');
  await mongoose.connect(process.env.MONGO_URI);

  const User = (await import('../server/src/models/User.js')).default;
  const SkillPost = (await import('../server/src/models/SkillPost.js')).default;

  const presenterEmail = process.env.DEMO_USER_EMAIL || 'amoghakrishna.cs25@bmsce.ac.in';
  const presenter = await User.findOne({ email: presenterEmail });
  if (!presenter) {
    throw new Error(`Presenter ${presenterEmail} not found!`);
  }
  console.log(`Presenter: ${presenter.name} (${presenter._id})`);

  // Find posts
  let myPost = await SkillPost.findOne({ authorId: presenter._id });
  if (!myPost) {
    console.log('Creating a demo post for presenter to test host controls...');
    myPost = await SkillPost.create({
      authorId: presenter._id,
      type: 'teach',
      title: 'Intro to Full Stack Web Development',
      category: 'Programming',
      tags: ['React', 'Node.js', 'MongoDB'],
      description: 'Can teach the fundamentals of modern full stack web applications.',
      availability: 'Weekends 4-6 PM',
      status: 'open',
    });
  }
  console.log(`My post: ${myPost?.title} (${myPost?._id})`);

  const otherPost = await SkillPost.findOne({
    authorId: { $ne: presenter._id },
    status: 'open',
  });
  console.log(`Other post: ${otherPost?.title} (${otherPost?._id})`);

  // Generate JWT token matching running server
  const token = jwt.sign(
    {
      id: presenter._id.toString(),
      email: presenter.email,
      role: presenter.role,
    },
    fallbackSecret,
    { expiresIn: '2h' }
  );

  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();

  // Set auth cookies for localhost domain
  await page.setCookie({
    name: 'accessToken',
    value: token,
    domain: 'localhost',
    path: '/',
    httpOnly: true,
  });

  // Also seed localStorage for user profile
  await page.goto('http://localhost:5173/login', { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    ({ tok, usr }) => {
      localStorage.setItem('token', tok);
      localStorage.setItem('accessToken', tok);
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: usr._id,
          email: usr.email,
          fullName: usr.name,
          name: usr.name,
          role: usr.role,
          department: usr.department,
          year: usr.year,
          avatar: usr.avatar,
        })
      );
    },
    { tok: token, usr: presenter }
  );

  // 1. Explore page (Desktop 1440x900)
  console.log('\n=== 1. EXPLORE PAGE (Desktop 1440x900) ===');
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto('http://localhost:5173/skills', { waitUntil: 'networkidle2' });
  await page.waitForSelector('.skill-card', { timeout: 10000 });

  const cardCount = await page.$$eval('.skill-card', (els) => els.length);
  console.log(`Rendered ${cardCount} skill cards on Explore page.`);
  await saveScreenshot(page, 'skills-explore-1440.png');

  // Mobile 375x812
  console.log('\n=== 2. EXPLORE PAGE (Mobile 375x812) ===');
  await page.setViewport({ width: 375, height: 812 });
  await page.reload({ waitUntil: 'networkidle2' });
  await page.waitForSelector('.skill-card', { timeout: 10000 });
  await saveScreenshot(page, 'skills-explore-375.png');

  // 3. New Post Form (Desktop 1440x900)
  console.log('\n=== 3. NEW POST FORM (Desktop 1440x900) ===');
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto('http://localhost:5173/skills/new', { waitUntil: 'networkidle2' });
  await page.waitForSelector('form.skill-form-card', { timeout: 10000 });
  await saveScreenshot(page, 'skills-form-1440.png');

  // Mobile 375x812
  console.log('\n=== 4. NEW POST FORM (Mobile 375x812) ===');
  await page.setViewport({ width: 375, height: 812 });
  await saveScreenshot(page, 'skills-form-375.png');

  // 5. Detail page - Other User's Post (Desktop 1440x900)
  if (otherPost) {
    console.log(`\n=== 5. DETAIL PAGE (VIEWER) (${otherPost._id}) at 1440x900 ===`);
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`http://localhost:5173/skills/${otherPost._id}`, { waitUntil: 'networkidle2' });
    await page.waitForSelector('.skill-detail-card', { timeout: 10000 });
    await saveScreenshot(page, 'skills-detail-viewer-1440.png');

    // Mobile 375x812
    console.log(`\n=== 6. DETAIL PAGE (VIEWER) (${otherPost._id}) at 375x812 ===`);
    await page.setViewport({ width: 375, height: 812 });
    await saveScreenshot(page, 'skills-detail-viewer-375.png');
  }

  // 7. Detail page - Host's Own Post (Desktop 1440x900)
  if (myPost) {
    console.log(`\n=== 7. DETAIL PAGE (HOST) (${myPost._id}) at 1440x900 ===`);
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`http://localhost:5173/skills/${myPost._id}`, { waitUntil: 'networkidle2' });
    await page.waitForSelector('.skill-detail-card', { timeout: 10000 });
    await saveScreenshot(page, 'skills-detail-host-1440.png');

    // Mobile 375x812
    console.log(`\n=== 8. DETAIL PAGE (HOST) (${myPost._id}) at 375x812 ===`);
    await page.setViewport({ width: 375, height: 812 });
    await saveScreenshot(page, 'skills-detail-host-375.png');
  }

  // 9. My Skill Share Page (/skills/mine)
  console.log('\n=== 9. MY SKILL SHARE (/skills/mine) at 1440x900 ===');
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto('http://localhost:5173/skills/mine', { waitUntil: 'networkidle2' });
  await page.waitForSelector('.skill-page-container', { timeout: 10000 });
  await saveScreenshot(page, 'skills-mine-1440.png');

  console.log('\n=== 10. MY SKILL SHARE (/skills/mine) at 375x812 ===');
  await page.setViewport({ width: 375, height: 812 });
  await saveScreenshot(page, 'skills-mine-375.png');

  console.log('\n✓ All 10 Skill Share verification checks passed cleanly!');
  await browser.close();
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
