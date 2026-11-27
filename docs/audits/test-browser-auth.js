import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns';
import mongoose from 'mongoose';
import puppeteer from 'puppeteer';
import crypto from 'crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../server/.env') });
dotenv.config();

if (process.env.MONGO_URI?.startsWith('mongodb+srv://')) {
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  } catch {}
}

import User from '../../server/src/models/User.js';
import Session from '../../server/src/models/Session.js';
import { generateAccessToken, generateRefreshToken } from '../../server/src/utils/token.js';

async function createAuthCookies(email) {
  await mongoose.connect(process.env.MONGO_URI);
  const user = await User.findOne({ email });
  if (!user) throw new Error('User not found: ' + email);

  const sessionId = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await Session.create({
    _id: sessionId,
    userId: user._id,
    role: user.role,
    remember: true,
    expiresAt,
  });

  const accessToken = generateAccessToken(user, sessionId, 86400);
  const refreshToken = generateRefreshToken(user);

  await mongoose.disconnect();

  return [
    { name: 'accessToken', value: accessToken, domain: 'localhost', path: '/' },
    { name: 'refreshToken', value: refreshToken, domain: 'localhost', path: '/' }
  ];
}

async function testAuth() {
  const cookies = await createAuthCookies('amoghakrishna.cs25@bmsce.ac.in');
  console.log('Created tokens for demo student user');

  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  await page.setCookie(...cookies);
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle2' });

  const title = await page.title();
  const url = page.url();
  console.log('Page Title:', title, 'URL:', url);

  // Check if we are on Home page or redirected to Login
  const isAuth = !url.includes('/login');
  console.log('Authenticated successfully in browser:', isAuth);

  const userGreeting = await page.evaluate(() => {
    return document.querySelector('.user-profile-summary, .sidebar-profile-name, h1')?.innerText || document.body.innerText.slice(0, 100);
  });
  console.log('Page greeting/header snippet:', userGreeting.slice(0, 80));

  await browser.close();
}

testAuth().catch(err => {
  console.error(err);
  process.exit(1);
});
