import puppeteer from 'puppeteer';
import jwt from 'jsonwebtoken';

const secret = 'campus_connect_jwt_access_fallback_secret_key';
const token = jwt.sign(
  {
    id: '6ae72fa2e4d781ce3e0280dc',
    email: 'amoghakrishna.cs25@bmsce.ac.in',
    role: 'student',
    name: 'Amogha Krishna B',
  },
  secret,
  { expiresIn: '1h' }
);

async function testSkills() {
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage();
  page.on('console', (msg) => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', (err) => console.log('PAGE ERROR:', err.message));

  await page.setCookie({
    name: 'accessToken',
    value: token,
    domain: 'localhost',
    path: '/',
    httpOnly: true,
  });

  const res = await page.goto('http://localhost:5173/skills', { waitUntil: 'networkidle2' });
  console.log('Status:', res.status());
  console.log('URL:', page.url());
  const title = await page.title();
  console.log('Title:', title);
  const cards = await page.$$('.skill-card');
  console.log('Skill cards found:', cards.length);

  await browser.close();
}

testSkills().catch(console.error);

