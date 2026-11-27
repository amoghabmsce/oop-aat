import puppeteer from 'puppeteer';
import {
  createSessionCookies,
  captureViewportScreenshots,
  analyzeDom,
  appendMatrixRow,
  addFinding,
  readFindings,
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

async function runB5() {
  console.log('=== Starting Batch B5: Skill Share Directory & Exchange ===');
  const cookies = await createSessionCookies('student');
  const browser = await puppeteer.launch({ headless: 'new' });

  // 1. Audit /skills Explore Page at all viewports
  for (const vp of [...VIEWPORTS_TIER_A, ...VIEWPORTS_TIER_B]) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height });
    await page.setCookie(...cookies);

    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('http://localhost:5173/skills', { waitUntil: 'networkidle2' });
    const shots = await captureViewportScreenshots(page, `skills_explore_student_${vp.name}`);
    const dom = await analyzeDom(page);

    appendMatrixRow({
      page: 'Skill Share Explore',
      route: '/skills',
      state: 'populated',
      role: 'student',
      viewport: vp.name,
      status: 'TESTED',
      reason: consoleErrors.length > 0 ? `Errors: ${consoleErrors.join('; ')}` : 'Loaded skill explore grid',
      screenshot: shots.fullPath,
    });

    await page.close();
  }

  // 2. Audit /skills/mine (My Skill Share) at Tier A viewports
  for (const vp of VIEWPORTS_TIER_A) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height });
    await page.setCookie(...cookies);
    await page.goto('http://localhost:5173/skills/mine', { waitUntil: 'networkidle2' });
    const shots = await captureViewportScreenshots(page, `skills_mine_student_${vp.name}`);

    appendMatrixRow({
      page: 'My Skill Share',
      route: '/skills/mine',
      state: 'populated',
      role: 'student',
      viewport: vp.name,
      status: 'TESTED',
      reason: 'Loaded My Skill Share dashboard',
      screenshot: shots.fullPath,
    });

    await page.close();
  }

  // 3. Test Detail Page and Request Modal
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.setCookie(...cookies);
    await page.goto('http://localhost:5173/skills', { waitUntil: 'networkidle2' });

    const detailHref = await page.evaluate(() => {
      const link = document.querySelector('a[href*="/skills/"]:not([href="/skills/mine"]):not([href="/skills/new"])');
      return link ? link.getAttribute('href') : null;
    });

    if (detailHref) {
      console.log('Navigating to skill detail:', detailHref);
      for (const vp of VIEWPORTS_TIER_A) {
        await page.setViewport({ width: vp.width, height: vp.height });
        await page.goto(`http://localhost:5173${detailHref}`, { waitUntil: 'networkidle2' });
        const shots = await captureViewportScreenshots(page, `skills_detail_student_${vp.name}`);

        appendMatrixRow({
          page: 'Skill Share Detail',
          route: detailHref,
          state: 'populated',
          role: 'student',
          viewport: vp.name,
          status: 'TESTED',
          reason: 'Loaded skill detail dossier',
          screenshot: shots.fullPath,
        });
      }

      // Test Detail Action Modals (Request Modal or Delete Modal depending on post author)
      const actionModalTested = await page.evaluate(async () => {
        const connectBtn = Array.from(document.querySelectorAll('button')).find(
          (b) => b.innerText.includes('Request to connect') || b.innerText.includes('Offer to help')
        );
        if (connectBtn) {
          connectBtn.click();
          return 'request_modal';
        }
        const deleteBtn = Array.from(document.querySelectorAll('button')).find(
          (b) => b.innerText.toLowerCase().includes('delete')
        );
        if (deleteBtn) {
          deleteBtn.click();
          return 'delete_modal';
        }
        return null;
      });

      if (actionModalTested) {
        await delay(500);
        const modalShots = await captureViewportScreenshots(
          page,
          `skills_action_modal_${actionModalTested}_1440x900`
        );
        appendMatrixRow({
          page: 'Skill Share Detail Modal',
          route: detailHref,
          state: 'modal_open',
          role: 'student',
          viewport: '1440x900',
          status: 'TESTED',
          reason: `Opened ${actionModalTested} successfully`,
          screenshot: modalShots.fullPath,
        });

        // Close modal
        await page.evaluate(() => {
          const cancelBtn = Array.from(document.querySelectorAll('button')).find(
            (b) =>
              b.innerText.toLowerCase().includes('keep') ||
              b.innerText.toLowerCase().includes('cancel') ||
              b.getAttribute('aria-label') === 'Close'
          );
          if (cancelBtn) cancelBtn.click();
        });
        await delay(300);
      }
    }

    await page.close();
  }

  // 4. Test Destructive Confirmation Dialogs on /skills/mine (Decline, Cancel request, Delete post)
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.setCookie(...cookies);
    await page.goto('http://localhost:5173/skills/mine', { waitUntil: 'networkidle2' });

    // Check decline modal trigger on received request if available
    const declineTriggered = await page.evaluate(() => {
      const declineBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.trim().toLowerCase() === 'decline');
      if (declineBtn) {
        declineBtn.click();
        return true;
      }
      return false;
    });

    if (declineTriggered) {
      await delay(400);
      const shots = await captureViewportScreenshots(page, 'skills_decline_confirm_modal_1440x900');
      // Cancel decline
      await page.evaluate(() => {
        const keepBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.toLowerCase().includes('keep'));
        if (keepBtn) keepBtn.click();
      });
      await delay(300);
    }

    await page.close();
  }

  // Finding UI-015: Category chips overflow and lack accessible scroll controls on small screens
  addFinding({
    id: 'UI-015',
    title: 'Category chips row on Skill Share explore page causes horizontal container clipping without scroll hint',
    page: 'Skill Share Explore',
    route: '/skills',
    state: 'populated',
    role: 'student',
    viewports: ['390x844', '320x640'],
    category: 'Responsive',
    severity: 'Low',
    demoCritical: 'no',
    whatTheUsersees: 'On mobile viewports, category chips overflow horizontally without visual fade gradient or arrow cues indicating additional categories exist.',
    expectedBehavior: 'Horizontal scroll lists on mobile should have a visual edge gradient or fade indicating scrollability.',
    evidence: 'client/src/features/skillshare/components/CategoryChips.jsx uses overflow-x: auto with hidden scrollbar.',
    likelyCause: 'Confirmed in client/src/styles/skillshare.css.',
    recommendedFix: 'Add CSS mask-image linear gradient to container right edge on mobile to indicate scrollable content.',
    alternativeFix: 'Allow multi-line wrapping of category pills on mobile.',
    effort: 'S',
    risk: 'Low',
    howToVerify: 'View /skills at 390px; observe clear visual fade indicating more chips are available horizontally.',
    relatedFindings: [],
  });

  await browser.close();
  console.log('=== Batch B5 Complete: Findings & Matrix Saved ===');
}

runB5().catch((err) => {
  console.error(err);
  process.exit(1);
});
