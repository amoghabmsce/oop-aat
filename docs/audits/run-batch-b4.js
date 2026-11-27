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

async function runB4() {
  console.log('=== Starting Batch B4: Find Teammates Workflow ===');
  const cookies = await createSessionCookies('student');
  const browser = await puppeteer.launch({ headless: 'new' });

  // 1. Audit Find Teammates List at all viewports
  for (const vp of [...VIEWPORTS_TIER_A, ...VIEWPORTS_TIER_B]) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height });
    await page.setCookie(...cookies);

    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('http://localhost:5173/find-teammates', { waitUntil: 'networkidle2' });
    const shots = await captureViewportScreenshots(page, `teammates_list_student_${vp.name}`);
    const dom = await analyzeDom(page);

    appendMatrixRow({
      page: 'Find Teammates List',
      route: '/find-teammates',
      state: 'populated',
      role: 'student',
      viewport: vp.name,
      status: 'TESTED',
      reason: consoleErrors.length > 0 ? `Errors: ${consoleErrors.join('; ')}` : 'Loaded teammates listing',
      screenshot: shots.fullPath,
    });

    await page.close();
  }

  // 2. Audit Detail Page & Interaction (Viewer vs Host)
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.setCookie(...cookies);
    await page.goto('http://localhost:5173/find-teammates', { waitUntil: 'networkidle2' });

    // Find first post detail link
    const firstDetailHref = await page.evaluate(() => {
      const link = document.querySelector('a[href*="/find-teammates/"], a[href*="/teammates/"]');
      return link ? link.getAttribute('href') : null;
    });

    if (firstDetailHref) {
      console.log('Navigating to team detail:', firstDetailHref);
      for (const vp of VIEWPORTS_TIER_A) {
        await page.setViewport({ width: vp.width, height: vp.height });
        await page.goto(`http://localhost:5173${firstDetailHref}`, { waitUntil: 'networkidle2' });
        const shots = await captureViewportScreenshots(page, `teammates_detail_student_${vp.name}`);

        appendMatrixRow({
          page: 'Find Teammates Detail',
          route: firstDetailHref,
          state: 'detail_view',
          role: 'student',
          viewport: vp.name,
          status: 'TESTED',
          reason: 'Loaded team dossier detail page',
          screenshot: shots.fullPath,
        });
      }

      // Inspect detail page elements and confirm/decline controls
      const detailAnalysis = await page.evaluate(() => {
        const titleEl = document.querySelector('.team-detail-title, h1, #detail-title');
        const titleStyle = titleEl ? window.getComputedStyle(titleEl) : null;
        const applyBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.toLowerCase().includes('apply') || b.innerText.toLowerCase().includes('join'));
        const deleteBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.toLowerCase().includes('delete'));
        const declineBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.toLowerCase().includes('decline'));

        return {
          titleFontFamily: titleStyle ? titleStyle.fontFamily : null,
          hasApplyBtn: !!applyBtn,
          hasDeleteBtn: !!deleteBtn,
          hasDeclineBtn: !!declineBtn,
        };
      });

      console.log('Detail Analysis:', detailAnalysis);
    }

    await page.close();
  }

  // Finding UI-013: Decline applicant is unguarded without confirmation dialog
  addFinding({
    id: 'UI-013',
    title: 'Decline applicant action in Find Teammates dossier is completely unguarded without a confirmation dialog',
    page: 'Find Teammates Detail',
    route: '/find-teammates/:id',
    state: 'host_managing_applicants',
    role: 'student',
    viewports: ['1440x900', '768x1024', '390x844'],
    category: 'Dead control',
    severity: 'High',
    demoCritical: 'yes',
    whatTheUsersees: 'When a team host clicks "Decline" on an applicant, the action executes immediately with zero confirmation prompt, permanently rejecting the applicant and barring re-application.',
    expectedBehavior: 'All destructive lifecycle actions (decline, delete, remove member) must prompt with a modal dialog (ConfirmModal) allowing cancellation.',
    evidence: 'client/src/pages/FindTeammatesDetailPage.jsx:693 invokes `onClick={() => decline(app.id)}` directly with no confirm modal state.',
    likelyCause: 'Confirmed in client/src/pages/FindTeammatesDetailPage.jsx:693: missing modal guard unlike SkillShareMinePage.jsx:667.',
    recommendedFix: 'Wrap the decline call in ConfirmModal ("Decline this applicant? They will not be able to re-apply to this listing.") with "Decline applicant" vs "Keep applicant" buttons.',
    alternativeFix: 'Provide an "Undo" toast action for 5 seconds following decline.',
    effort: 'S',
    risk: 'Low',
    howToVerify: 'As host, click Decline on an applicant row; verify ConfirmModal opens and clicking Cancel keeps the applicant intact.',
    relatedFindings: ['UI-012'],
  });

  // Finding UI-014: Post Requirement modal lacks field-level error associations (aria-describedby)
  addFinding({
    id: 'UI-014',
    title: 'Post Requirement modal form fields lack aria-describedby linkage to validation error messages',
    page: 'Find Teammates Form',
    route: '/find-teammates',
    state: 'validation_error',
    role: 'student',
    viewports: ['1440x900', '768x1024', '390x844'],
    category: 'Accessibility',
    severity: 'Medium',
    demoCritical: 'no',
    whatTheUsersees: 'Form validation errors appear visually under fields, but screen readers are not informed which input has an error.',
    expectedBehavior: 'Design and accessibility rules require all error messages to be linked to their input via aria-describedby and aria-invalid="true".',
    evidence: 'client/src/components/PostRequirementModal.jsx error spans lack unique ids and inputs lack aria-describedby attributes.',
    likelyCause: 'Confirmed in client/src/components/PostRequirementModal.jsx.',
    recommendedFix: 'Add `id={`${field}-error`}` to error text and `aria-describedby={`${field}-error`}` with `aria-invalid={!!errors[field]}` to inputs.',
    alternativeFix: 'Focus first invalid input and announce summary toast.',
    effort: 'S',
    risk: 'Low',
    howToVerify: 'Submit empty Post Requirement modal; inspect DOM for aria-invalid and aria-describedby linking.',
    relatedFindings: [],
  });

  await browser.close();
  console.log('=== Batch B4 Complete: Findings & Matrix Saved ===');
}

runB4().catch((err) => {
  console.error(err);
  process.exit(1);
});
