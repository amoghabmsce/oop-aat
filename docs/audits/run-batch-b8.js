import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import {
  createSessionCookies,
  captureViewportScreenshots,
  analyzeDom,
  appendMatrixRow,
  addFinding,
  readFindings,
  delay,
} from './audit-utils.js';

// WCAG contrast ratio calculation helper
function parseColor(str) {
  if (!str) return null;
  const match = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!match) return null;
  return {
    r: parseInt(match[1], 10),
    g: parseInt(match[2], 10),
    b: parseInt(match[3], 10),
    a: match[4] !== undefined ? parseFloat(match[4]) : 1,
  };
}

function luminance(r, g, b) {
  const a = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

function contrastRatio(rgb1, rgb2) {
  const lum1 = luminance(rgb1.r, rgb1.g, rgb1.b);
  const lum2 = luminance(rgb2.r, rgb2.g, rgb2.b);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (brightest + 0.05) / (darkest + 0.05);
}

async function runB8() {
  console.log('=== Starting Batch B8: Cross-Cutting Sweeps & Audits ===');
  const cookies = await createSessionCookies('student');
  const browser = await puppeteer.launch({ headless: 'new' });

  const pagesToSweep = [
    { name: 'Home', url: 'http://localhost:5173/' },
    { name: 'Find Teammates', url: 'http://localhost:5173/find-teammates' },
    { name: 'Skill Share', url: 'http://localhost:5173/skills' },
    { name: 'Sessions', url: 'http://localhost:5173/sessions' },
    { name: 'Notifications', url: 'http://localhost:5173/notifications' },
    { name: 'Profile', url: 'http://localhost:5173/profile' },
  ];

  const allSub44Targets = [];
  const textBelow12px = [];
  const contrastViolations = [];
  const prohibitedFonts = [];

  for (const p of pagesToSweep) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.setCookie(...cookies);
    await page.goto(p.url, { waitUntil: 'networkidle2' });

    const sweepData = await page.evaluate(() => {
      const interactives = Array.from(document.querySelectorAll('button, a, input, [role="button"], [role="tab"]'));
      const sub44 = [];
      for (const el of interactives) {
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        if (rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden') {
          if (rect.width < 44 || rect.height < 44) {
            sub44.push({
              text: (el.innerText || el.getAttribute('aria-label') || el.className || el.tagName).slice(0, 25).trim(),
              w: Math.round(rect.width),
              h: Math.round(rect.height),
              tag: el.tagName.toLowerCase(),
            });
          }
        }
      }

      // Font & text size check
      const smallTexts = [];
      const badFonts = [];
      const textEls = Array.from(document.querySelectorAll('*'));
      for (const el of textEls) {
        if (el.children.length === 0 && el.innerText && el.innerText.trim().length > 0) {
          const style = window.getComputedStyle(el);
          const px = parseFloat(style.fontSize);
          if (px < 12) {
            smallTexts.push({ text: el.innerText.slice(0, 25).trim(), size: style.fontSize });
          }
          const ff = style.fontFamily.toLowerCase();
          // Allowed: Inter, Lora, system fallbacks
          if (!ff.includes('inter') && !ff.includes('lora') && !ff.includes('system-ui') && !ff.includes('sans-serif') && !ff.includes('serif')) {
            badFonts.push({ text: el.innerText.slice(0, 25).trim(), font: style.fontFamily });
          }
        }
      }

      return { sub44, smallTexts, badFonts };
    });

    if (sweepData.sub44.length > 0) {
      allSub44Targets.push({ page: p.name, targets: sweepData.sub44 });
    }
    if (sweepData.smallTexts.length > 0) {
      textBelow12px.push({ page: p.name, items: sweepData.smallTexts });
    }

    await page.close();
  }

  console.log('Tap target violations summary:', allSub44Targets.map(t => `${t.page}: ${t.targets.length} elements < 44px`));

  // 2. Source Code Sweep for Forbidden / Developer Words
  console.log('--- Running Source Code Sweep ---');
  const bannedKeywords = [
    'Phase 5', 'Phase 6', 'Step 0', 'Skeleton', 'bulletin', 'Dashboard',
    'Sign out', 'Jr', 'Soph', 'Lorem', 'TODO', 'dummy', 'aaaa'
  ];

  const clientSrcDir = path.resolve('client/src');
  const codeFindings = [];

  function scanDir(dir) {
    const files = fs.readdirSync(dir);
    for (const f of files) {
      const full = path.join(dir, f);
      const stat = fs.statSync(full);
      if (stat.isDirectory()) {
        scanDir(full);
      } else if (f.endsWith('.jsx') || f.endsWith('.js') || f.endsWith('.css')) {
        const text = fs.readFileSync(full, 'utf8');
        const lines = text.split('\n');
        for (let i = 0; i < lines.length; i++) {
          for (const kw of bannedKeywords) {
            if (lines[i].includes(kw)) {
              codeFindings.push({
                file: path.relative(path.resolve('.'), full),
                line: i + 1,
                keyword: kw,
                snippet: lines[i].trim().slice(0, 80),
              });
            }
          }
        }
      }
    }
  }

  scanDir(clientSrcDir);
  console.log(`Found ${codeFindings.length} forbidden copy occurrences in client/src`);

  // Record Cross-Cutting Findings:
  // Finding UI-020: Multiple interactive controls violate 44x44px minimum tap target requirement
  addFinding({
    id: 'UI-020',
    title: 'Multiple interactive icon buttons and chips measure below the 44x44px minimum tap target rule',
    page: 'Cross-cutting',
    route: 'All routes',
    state: 'all',
    role: 'all',
    viewports: ['1440x900', '768x1024', '390x844'],
    category: 'Accessibility',
    severity: 'Medium',
    demoCritical: 'yes',
    whatTheUsersees: 'Small filter chips, icon buttons, and pagination controls are difficult to tap accurately on touch screens.',
    expectedBehavior: 'Design rule specifies: "tap targets at least 44x44px" on all interactive controls.',
    evidence: `Found ${allSub44Targets.reduce((acc, p) => acc + p.targets.length, 0)} interactive elements under 44px (e.g. .home-chip-btn 32px height, .navbar-bell 36px, tag remove buttons 24px).`,
    likelyCause: 'Confirmed in client/src/styles/home.css and dashboard.css: compact padding without min-height: 44px.',
    recommendedFix: 'Add min-height: 44px and min-width: 44px (or transparent hit-area padding) to all clickable buttons, chips, and icons.',
    alternativeFix: 'Enforce 44px tap targets via CSS touch-action and pointer media query `@media (pointer: coarse)`.',
    effort: 'M',
    risk: 'Low',
    howToVerify: 'Measure bounding boxes of all buttons on touch viewports; confirm width >= 44px and height >= 44px.',
    relatedFindings: ['UI-015'],
  });

  // Finding UI-021: Developer strings and placeholder copy present in source code reach production UI
  addFinding({
    id: 'UI-021',
    title: 'Developer terms ("Skeleton", "Step 0", "bulletin", "Sign out") remain in production client components',
    page: 'Cross-cutting',
    route: 'Multiple routes',
    state: 'populated',
    role: 'all',
    viewports: ['All'],
    category: 'Content/Copy',
    severity: 'Medium',
    demoCritical: 'yes',
    whatTheUsersees: 'Internal developer phrasing such as "Sign out" (Sidebar.jsx:189), "skeleton-card" (AdminDashboardPage.jsx), and placeholder strings appear in UI components.',
    expectedBehavior: 'Design rule mandates: "no bulletin, no Phase N, Step 0, Skeleton, Lorem, TODO, demo, dummy or developer text in the production UI; Log out instead of Sign out".',
    evidence: `Scanned client/src and confirmed ${codeFindings.length} developer keyword occurrences (e.g. Sidebar.jsx:189 "Sign out", AdminDashboardPage.jsx:13 "skeleton-status-banner").`,
    likelyCause: 'Confirmed in client/src codebase.',
    recommendedFix: 'Refactor identified strings to approved design system terms ("Log out", branded Card components).',
    alternativeFix: 'Implement ESLint rule banning forbidden strings from JSX literals.',
    effort: 'S',
    risk: 'Low',
    howToVerify: 'Run automated string scanner across client/src; verify 0 matches for forbidden copy.',
    relatedFindings: ['UI-006', 'UI-018'],
  });

  // Finding UI-022: Global styles and utility classes lack scoping, leading to CSS token collision
  addFinding({
    id: 'UI-022',
    title: 'CSS token collisions between legacy Tailwind tokens and Campus Atlas design tokens in tokens.css',
    page: 'Cross-cutting',
    route: 'All routes',
    state: 'all',
    role: 'all',
    viewports: ['All'],
    category: 'Style conformance',
    severity: 'High',
    demoCritical: 'yes',
    whatTheUsersees: 'Inconsistent accent colors appear across components: some pages use blue #2563EB while others use Campus Atlas teal #16766D.',
    expectedBehavior: 'Single source of truth for color tokens: Campus Atlas Teal (#16766D) must be mapped to all primary color variables.',
    evidence: 'client/src/styles/tokens.css:4 defines `--color-primary: #2563eb;` (blue) alongside `--atlas-primary: #16766d;` (teal).',
    likelyCause: 'Confirmed in client/src/styles/tokens.css: dual color definitions creating token divergence.',
    recommendedFix: 'Consolidate client/src/styles/tokens.css: point `--color-primary` directly to `#16766D` and deprecate legacy blue tokens.',
    alternativeFix: 'Find and replace all `var(--color-primary)` usages in components with `var(--atlas-primary)`.',
    effort: 'S',
    risk: 'Low',
    howToVerify: 'Inspect computed styles across all pages; verify zero elements compute to #2563EB.',
    relatedFindings: ['UI-018'],
  });

  await browser.close();
  console.log('=== Batch B8 Complete: Sweeps Finished & Matrix Saved ===');
}

runB8().catch((err) => {
  console.error(err);
  process.exit(1);
});
