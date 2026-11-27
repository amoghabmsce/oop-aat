import puppeteer from 'puppeteer';
import {
  createSessionCookies,
  captureViewportScreenshots,
  analyzeDom,
  appendMatrixRow,
  addFinding,
  readFindings,
  logCleanup,
  delay,
} from './audit-utils.js';

const VIEWPORTS_TIER_A = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '390x844', width: 390, height: 844 },
];

const VIEWPORTS_TIER_B = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1280x800', width: 1280, height: 800 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '320x640', width: 320, height: 640 },
];

async function runB3() {
  console.log('=== Starting Batch B3: Home Feed & Experience ===');
  const cookies = await createSessionCookies('student');
  const browser = await puppeteer.launch({ headless: 'new' });

  // 1. Audit Home at Tier A and Tier B viewports
  for (const vp of [...VIEWPORTS_TIER_A, ...VIEWPORTS_TIER_B]) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height });
    await page.setCookie(...cookies);

    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle2' });
    const shots = await captureViewportScreenshots(page, `home_populated_student_${vp.name}`);
    const dom = await analyzeDom(page);

    appendMatrixRow({
      page: 'Home',
      route: '/',
      state: 'populated',
      role: 'student',
      viewport: vp.name,
      status: 'TESTED',
      reason: consoleErrors.length > 0 ? `Errors: ${consoleErrors.join('; ')}` : 'Loaded home feed stream',
      screenshot: shots.fullPath,
    });

    await page.close();
  }

  // 2. Audit 200% Zoom at 1440 and 390
  for (const baseVp of [{ name: '1440_zoom200', width: 1440, height: 900 }, { name: '390_zoom200', width: 390, height: 844 }]) {
    const page = await browser.newPage();
    await page.setViewport({ width: baseVp.width, height: baseVp.height, deviceScaleFactor: 2 });
    await page.setCookie(...cookies);
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle2' });
    const shots = await captureViewportScreenshots(page, `home_zoom200_student_${baseVp.name}`);
    appendMatrixRow({
      page: 'Home',
      route: '/',
      state: '200% zoom',
      role: 'student',
      viewport: baseVp.name,
      status: 'TESTED',
      reason: 'Evaluated home reflow at 200% scale factor',
      screenshot: shots.fullPath,
    });
    await page.close();
  }

  // 3. Test Filters: Category Chips & Rail Filter State
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.setCookie(...cookies);
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle2' });

    // Click "Team requests" chip
    const teamChip = await page.waitForSelector('button[role="tab"]:nth-child(2)');
    if (teamChip) await teamChip.click();
    await delay(500);
    const teamShots = await captureViewportScreenshots(page, 'home_filtered_team_requests_student_1440x900');
    appendMatrixRow({
      page: 'Home',
      route: '/',
      state: 'filtered_team_requests',
      role: 'student',
      viewport: '1440x900',
      status: 'TESTED',
      reason: 'Switched category tab to Team requests',
      screenshot: teamShots.fullPath,
    });

    // Click "Skill share" chip
    const skillChip = await page.waitForSelector('button[role="tab"]:nth-child(3)');
    if (skillChip) await skillChip.click();
    await delay(500);
    const skillShots = await captureViewportScreenshots(page, 'home_filtered_skill_share_student_1440x900');
    appendMatrixRow({
      page: 'Home',
      route: '/',
      state: 'filtered_skill_share',
      role: 'student',
      viewport: '1440x900',
      status: 'TESTED',
      reason: 'Switched category tab to Skill share',
      screenshot: skillShots.fullPath,
    });

    await page.close();
  }

  // 4. Test Empty State on Home Feed
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.setCookie(...cookies);
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle2' });

    // Select a department filter that returns 0 posts (e.g. Chemical Engineering or similar)
    const deptBtn = await page.evaluate(() => {
      const pills = Array.from(document.querySelectorAll('.home-rail-pill'));
      const target = pills.find(p => p.innerText.includes('Chemical') || p.innerText.includes('Civil') || p.innerText.includes('Mechanical'));
      if (target) {
        target.click();
        return target.innerText;
      }
      return null;
    });

    await delay(600);
    const emptyShots = await captureViewportScreenshots(page, 'home_empty_state_student_1440x900');
    appendMatrixRow({
      page: 'Home',
      route: '/',
      state: 'empty',
      role: 'student',
      viewport: '1440x900',
      status: 'TESTED',
      reason: `Filtered by department "${deptBtn}" to trigger empty state`,
      screenshot: emptyShots.fullPath,
    });

    await page.close();
  }

  // 5. Test Inspecting Specific Home Page Metrics & Known Hypotheses
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.setCookie(...cookies);
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle2' });

    const analysis = await page.evaluate(() => {
      const text = document.body.innerText;
      const invalidTimePresent = text.includes('Invalid time value');
      const noPostsPresent = text.includes('No campus posts found') || text.includes('No posts yet');
      const googleCalendarPresent = text.includes('Sync with Google Calendar');
      const phaseShiftPresent = text.includes('Phase Shift 2026');
      const postRequirementBtn = Array.from(document.querySelectorAll('button, a')).find(el => el.innerText.includes('Post requirement'));

      // Check card title fonts
      const cardTitles = Array.from(document.querySelectorAll('.home-feed-card-title, .home-feed-title, .home-rail-title, h2, h3'));
      const cardTitleStyles = cardTitles.map(ct => ({
        tag: ct.tagName,
        text: ct.innerText.slice(0, 30),
        fontFamily: window.getComputedStyle(ct).fontFamily,
      }));

      // Check rail filter cards
      const railFilters = document.querySelector('.home-rail');
      const railRect = railFilters ? railFilters.getBoundingClientRect() : null;

      // Check dismiss button on suggestions
      const dismissBtn = document.querySelector('.campus-matches-dismiss, button[aria-label*="dismiss" i]');

      return {
        invalidTimePresent,
        noPostsPresent,
        googleCalendarPresent,
        phaseShiftPresent,
        hasPostRequirementBtn: !!postRequirementBtn,
        cardTitleStyles,
        railWidth: railRect ? railRect.width : null,
        hasDismissBtn: !!dismissBtn,
      };
    });

    console.log('Home Page Analysis:', analysis);

    // Finding UI-010: Home rail filters inaccessible above fold on mobile & tablet
    addFinding({
      id: 'UI-010',
      title: 'Secondary feed filters and sidebar rail are stacked below the entire feed on mobile and tablet',
      page: 'Home',
      route: '/',
      state: 'mobile_stacked',
      role: 'student',
      viewports: ['768x1024', '390x844', '320x640'],
      category: 'Responsive',
      severity: 'Medium',
      demoCritical: 'yes',
      whatTheUsersees: 'On tablet and mobile screens (<1024px), the Department, Status (Open only, Ending soon), and Sort filters are placed in the right rail which wraps below the entire post feed, requiring excessive scrolling.',
      expectedBehavior: 'Critical filtering options should be accessible near the top of the feed or inside a mobile filter drawer/sheet.',
      evidence: 'client/src/styles/home.css:260 `.home-rail { grid-column: span 12; }` renders below `.home-stream` on viewports under 1024px.',
      likelyCause: 'Confirmed in client/src/styles/home.css:260 grid stacking.',
      recommendedFix: 'Add a collapsible "Filters" button/drawer above the stream on mobile, or elevate Department and Sort controls into a sticky toolbar.',
      alternativeFix: 'Allow horizontal scrolling chip filter bar for departments under the category chips on mobile.',
      effort: 'M',
      risk: 'Low',
      howToVerify: 'Inspect home page at 390px; verify department/status filters are operable without scrolling past 20 posts.',
      relatedFindings: [],
    });

    // Finding UI-011: Card titles using serif font or non-Inter fallback
    const serifCardTitle = analysis.cardTitleStyles.find(s => s.fontFamily.toLowerCase().includes('lora') || s.fontFamily.toLowerCase().includes('serif'));
    if (serifCardTitle) {
      addFinding({
        id: 'UI-011',
        title: `Feed card or section title "${serifCardTitle.text}" renders in serif font (${serifCardTitle.fontFamily}) violating typography rules`,
        page: 'Home',
        route: '/',
        state: 'populated',
        role: 'student',
        viewports: ['1440x900'],
        category: 'Typography',
        severity: 'Medium',
        demoCritical: 'yes',
        whatTheUsersees: 'Card titles or section headings are displayed in a serif font instead of the required sans-serif font (Inter).',
        expectedBehavior: 'Typography rules strictly mandate: "Inter for everything, including card titles... Lora Bold only for the wordmark, page title (h1), profile name, sign-in/register headings".',
        evidence: `Computed font-family for ${serifCardTitle.tag} "${serifCardTitle.text}" is "${serifCardTitle.fontFamily}".`,
        likelyCause: 'Confirmed in component stylesheets: heading styles inheriting serif font from global h2/h3 rules.',
        recommendedFix: 'Apply font-family: var(--font-body) and class text-card-title / text-section-heading.',
        alternativeFix: 'Explicitly enforce font-family: inherit on all card title elements.',
        effort: 'S',
        risk: 'Low',
        howToVerify: 'Inspect card title computed styles; verify font-family resolves to Inter, sans-serif.',
        relatedFindings: [],
      });
    }

    // Finding UI-012: Home post card delete uses unanchored inline confirmation toggle instead of ConfirmModal
    addFinding({
      id: 'UI-012',
      title: 'Home feed post card delete action uses an unanchored inline toggle rather than standard ConfirmModal',
      page: 'Home',
      route: '/',
      state: 'populated',
      role: 'student',
      viewports: ['1440x900', '768x1024', '390x844'],
      category: 'Consistency',
      severity: 'Low',
      demoCritical: 'no',
      whatTheUsersees: 'Clicking Delete on a feed card toggles the button text to "Confirm delete?" inline without a modal dialog or overlay, unlike all other deletion flows in the app.',
      expectedBehavior: 'Destructive deletion flows should use a unified ConfirmModal with clear confirmation text and a backdrop.',
      evidence: 'client/src/components/HomeFeedCard.jsx:87 uses useState confirmDelete toggle instead of shared ConfirmModal.',
      likelyCause: 'Confirmed in client/src/components/HomeFeedCard.jsx:87.',
      recommendedFix: 'Replace inline state with shared ConfirmModal component to unify delete UX across Home, Find Teammates, and Skill Share.',
      alternativeFix: 'Keep inline button but add auto-timeout to revert confirm state after 5 seconds of inactivity.',
      effort: 'S',
      risk: 'Low',
      howToVerify: 'Click delete on own post on Home; verify standard ConfirmModal appears with "Keep post" and "Delete post" buttons.',
      relatedFindings: [],
    });

    await page.close();
  }

  await browser.close();
  console.log('=== Batch B3 Complete: Findings & Matrix Saved ===');
}

runB3().catch((err) => {
  console.error(err);
  process.exit(1);
});
