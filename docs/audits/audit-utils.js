import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns';
import mongoose from 'mongoose';
import crypto from 'crypto';
import fs from 'fs';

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

export const SCREENSHOTS_DIR = path.resolve(__dirname, 'screenshots');
if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

export const FINDINGS_FILE = path.resolve(__dirname, 'findings.json');
export const MATRIX_FILE = path.resolve(__dirname, 'coverage-matrix.csv');
export const CLEANUP_FILE = path.resolve(__dirname, 'cleanup.md');

// Initialize coverage matrix if not present
if (!fs.existsSync(MATRIX_FILE)) {
  fs.writeFileSync(
    MATRIX_FILE,
    'page,route,state,role,viewport,status,reason,screenshot\n',
    'utf8'
  );
}

// Initialize findings if not present
if (!fs.existsSync(FINDINGS_FILE)) {
  fs.writeFileSync(FINDINGS_FILE, '[]', 'utf8');
}

// Initialize cleanup if not present
if (!fs.existsSync(CLEANUP_FILE)) {
  fs.writeFileSync(
    CLEANUP_FILE,
    '# Test Artifacts & Cleanup Log\n\n| Item Type | Record ID / Key | Creation Details | Cleanup Status | Notes |\n|---|---|---|---|---|\n',
    'utf8'
  );
}

export async function createSessionCookies(role = 'student') {
  await mongoose.connect(process.env.MONGO_URI);
  let user;
  if (role === 'admin') {
    user = await User.findOne({ email: 'amoghamooladka@gmail.com' });
  } else {
    user = await User.findOne({ email: 'amoghakrishna.cs25@bmsce.ac.in' });
  }

  if (!user) {
    await mongoose.disconnect();
    throw new Error(`User with role ${role} not found in DB`);
  }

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
    { name: 'refreshToken', value: refreshToken, domain: 'localhost', path: '/' },
  ];
}

export const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function logCleanup(itemType, id, details, status = 'PENDING') {
  const row = `| ${itemType} | \`${id}\` | ${details} | ${status} | Created during UI audit |\n`;
  fs.appendFileSync(CLEANUP_FILE, row, 'utf8');
}

export function appendMatrixRow(row) {
  // row: { page, route, state, role, viewport, status, reason, screenshot }
  const line = `"${row.page}","${row.route}","${row.state}","${row.role}","${row.viewport}","${row.status}","${(row.reason || '').replace(/"/g, '""')}","${row.screenshot || ''}"\n`;
  fs.appendFileSync(MATRIX_FILE, line, 'utf8');
}

export function readFindings() {
  try {
    return JSON.parse(fs.readFileSync(FINDINGS_FILE, 'utf8'));
  } catch {
    return [];
  }
}

export function saveFindings(findings) {
  fs.writeFileSync(FINDINGS_FILE, JSON.stringify(findings, null, 2), 'utf8');
}

export function addFinding(finding) {
  const current = readFindings();
  // check if id already exists
  const existingIdx = current.findIndex((f) => f.id === finding.id);
  if (existingIdx >= 0) {
    current[existingIdx] = finding;
  } else {
    current.push(finding);
  }
  saveFindings(current);
}

/**
 * Capture full page and above-the-fold screenshots
 */
export async function captureViewportScreenshots(page, baseName) {
  const vpPath = path.join(SCREENSHOTS_DIR, `${baseName}_fold.png`);
  const fullPath = path.join(SCREENSHOTS_DIR, `${baseName}_full.png`);

  await page.screenshot({ path: vpPath, fullPage: false });
  await page.screenshot({ path: fullPath, fullPage: true });

  return { vpPath: `docs/audits/screenshots/${baseName}_fold.png`, fullPath: `docs/audits/screenshots/${baseName}_full.png` };
}

/**
 * Inspect page DOM, typography, colors, tap targets, and text issues
 */
export async function analyzeDom(page) {
  return await page.evaluate(() => {
    const findings = [];
    const elements = Array.from(document.querySelectorAll('*'));
    
    // Check horizontal overflow
    const bodyScrollWidth = document.body.scrollWidth;
    const bodyClientWidth = document.documentElement.clientWidth;
    const hasHorizontalOverflow = bodyScrollWidth > bodyClientWidth;

    // Check tap targets for buttons, links, inputs
    const interactiveTargets = [];
    const interactives = Array.from(document.querySelectorAll('button, a, input, select, textarea, [role="button"], [role="tab"]'));
    for (const el of interactives) {
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      if (rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden') {
        const text = (el.innerText || el.getAttribute('aria-label') || el.value || el.placeholder || '').trim();
        if (rect.width < 44 || rect.height < 44) {
          interactiveTargets.push({
            tag: el.tagName.toLowerCase(),
            text: text.slice(0, 30),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
            selector: el.className ? `.${el.className.split(' ').join('.')}` : el.id ? `#${el.id}` : el.tagName.toLowerCase(),
          });
        }
      }
    }

    // Typography audit
    const fontUsage = {};
    for (const el of elements) {
      if (el.children.length === 0 && el.innerText && el.innerText.trim().length > 0) {
        const style = window.getComputedStyle(el);
        const ff = style.fontFamily;
        const fs = style.fontSize;
        const fw = style.fontWeight;
        const key = `${ff} | ${fs} | ${fw}`;
        fontUsage[key] = (fontUsage[key] || 0) + 1;
      }
    }

    // Text search for forbidden / dev copy strings
    const bannedPatterns = [
      'Phase', 'Step 0', 'Skeleton', 'bulletin', 'Dashboard', 'Sign out',
      'Jr', 'Soph', 'Lorem', 'TODO', 'dummy', 'demo', 'sample', 'aaaa',
      'Invalid time value', 'NaN', 'null', 'undefined', '[object Object]'
    ];
    const textIssues = [];
    const fullText = document.body.innerText;
    for (const pat of bannedPatterns) {
      const regex = new RegExp(`\\b${pat}\\b`, 'i');
      if (regex.test(fullText)) {
        textIssues.push(pat);
      }
    }

    // Heading hierarchy & landmarks
    const h1s = Array.from(document.querySelectorAll('h1')).map(h => h.innerText.trim());
    const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6')).map(h => ({
      tag: h.tagName.toLowerCase(),
      text: h.innerText.trim().slice(0, 40)
    }));

    return {
      bodyScrollWidth,
      bodyClientWidth,
      hasHorizontalOverflow,
      sub44TapTargets: interactiveTargets,
      fontUsage,
      textIssues,
      h1Count: h1s.length,
      h1Texts: h1s,
      headings,
    };
  });
}
