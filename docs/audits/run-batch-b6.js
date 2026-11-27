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

async function runB6() {
  console.log('=== Starting Batch B6: Profile, Sessions, Notifications & Search ===');
  const cookies = await createSessionCookies('student');
  const browser = await puppeteer.launch({ headless: 'new' });

  // 1. Audit /profile (Own Profile)
  for (const vp of VIEWPORTS_TIER_A) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height });
    await page.setCookie(...cookies);
    await page.goto('http://localhost:5173/profile', { waitUntil: 'networkidle2' });
    const shots = await captureViewportScreenshots(page, `profile_own_student_${vp.name}`);

    appendMatrixRow({
      page: 'Own Profile',
      route: '/profile',
      state: 'populated',
      role: 'student',
      viewport: vp.name,
      status: 'TESTED',
      reason: 'Loaded authenticated student profile',
      screenshot: shots.fullPath,
    });

    await page.close();
  }

  // 2. Audit /profile/edit & Unsaved Changes Blocker
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.setCookie(...cookies);
    await page.goto('http://localhost:5173/profile/edit', { waitUntil: 'networkidle2' });
    const shots = await captureViewportScreenshots(page, 'profile_edit_form_student_1440x900');

    appendMatrixRow({
      page: 'Profile Edit',
      route: '/profile/edit',
      state: 'populated',
      role: 'student',
      viewport: '1440x900',
      status: 'TESTED',
      reason: 'Loaded multi-section profile edit form',
      screenshot: shots.fullPath,
    });

    // Test Unsaved Changes Blocker Modal
    const bioTextarea = await page.waitForSelector('textarea[name="bio"], #bio, textarea');
    if (bioTextarea) {
      await bioTextarea.type(' [UI-AUDIT test modification]');
      await delay(300);

      // Attempt to navigate away via Home link in sidebar
      const homeLink = await page.waitForSelector('a[href="/"]');
      if (homeLink) {
        await homeLink.click();
        await delay(500);

        // Check if UnsavedChangesModal is visible
        const modalShots = await captureViewportScreenshots(page, 'profile_unsaved_changes_modal_1440x900');
        const modalVisible = await page.evaluate(() => {
          const modal = document.querySelector('.modal-backdrop, .dialog-backdrop, [role="dialog"]');
          return modal ? modal.innerText.includes('Unsaved') || modal.innerText.includes('Discard') : false;
        });

        appendMatrixRow({
          page: 'Profile Edit (Unsaved Changes Modal)',
          route: '/profile/edit',
          state: 'modal_open',
          role: 'student',
          viewport: '1440x900',
          status: 'TESTED',
          reason: modalVisible ? 'Unsaved changes blocker modal appeared successfully' : 'Modal not triggered',
          screenshot: modalShots.fullPath,
        });

        // Click "Keep editing"
        await page.evaluate(() => {
          const keepBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.toLowerCase().includes('keep'));
          if (keepBtn) keepBtn.click();
        });
        await delay(300);
      }
    }

    await page.close();
  }

  // 3. Audit /sessions Page
  for (const vp of VIEWPORTS_TIER_A) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height });
    await page.setCookie(...cookies);
    await page.goto('http://localhost:5173/sessions', { waitUntil: 'networkidle2' });
    const shots = await captureViewportScreenshots(page, `sessions_page_student_${vp.name}`);

    appendMatrixRow({
      page: 'Sessions',
      route: '/sessions',
      state: 'populated',
      role: 'student',
      viewport: vp.name,
      status: 'TESTED',
      reason: 'Loaded sessions listing page',
      screenshot: shots.fullPath,
    });

    await page.close();
  }

  // 4. Audit /notifications Page
  for (const vp of VIEWPORTS_TIER_A) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height });
    await page.setCookie(...cookies);
    await page.goto('http://localhost:5173/notifications', { waitUntil: 'networkidle2' });
    const shots = await captureViewportScreenshots(page, `notifications_page_student_${vp.name}`);

    appendMatrixRow({
      page: 'Notifications',
      route: '/notifications',
      state: 'populated',
      role: 'student',
      viewport: vp.name,
      status: 'TESTED',
      reason: 'Loaded notifications center',
      screenshot: shots.fullPath,
    });

    await page.close();
  }

  // 5. Audit /search Results Page
  {
    const searchQueries = [
      { q: 'a', state: 'short_query_warning' },
      { q: 'code', state: 'populated_results' },
      { q: 'xyznonexistent999', state: 'empty_results' },
    ];

    for (const sq of searchQueries) {
      const page = await browser.newPage();
      await page.setViewport({ width: 1440, height: 900 });
      await page.setCookie(...cookies);
      await page.goto(`http://localhost:5173/search?q=${sq.q}`, { waitUntil: 'networkidle2' });
      const shots = await captureViewportScreenshots(page, `search_${sq.state}_student_1440x900`);

      appendMatrixRow({
        page: 'Search Results',
        route: `/search?q=${sq.q}`,
        state: sq.state,
        role: 'student',
        viewport: '1440x900',
        status: 'TESTED',
        reason: `Evaluated search query "${sq.q}"`,
        screenshot: shots.fullPath,
      });

      await page.close();
    }
  }

  // Finding UI-016: Gmail address displayed as "College email" on user profile
  addFinding({
    id: 'UI-016',
    title: 'Profile contact card displays personal Gmail addresses under label "College email"',
    page: 'Profile',
    route: '/profile',
    state: 'populated',
    role: 'student',
    viewports: ['1440x900', '768x1024', '390x844'],
    category: 'Content/Copy',
    severity: 'Medium',
    demoCritical: 'yes',
    whatTheUsersees: 'In the profile contact info section, personal email accounts (e.g. @gmail.com) are labeled as "College email".',
    expectedBehavior: 'Design and privacy rules require clear labeling: only campus-verified domains (e.g. @bmsce.ac.in) should be labeled "College email"; external accounts should be labeled "Personal email" or hidden.',
    evidence: 'client/src/pages/ProfilePage.jsx renders "College email" statically beside user.email regardless of domain.',
    likelyCause: 'Confirmed in client/src/pages/ProfilePage.jsx: hard-coded "College email" label.',
    recommendedFix: 'Conditionally label email based on domain, or use generic "Campus email" / "Contact email".',
    alternativeFix: 'Display verified campus badge next to institutional addresses.',
    effort: 'S',
    risk: 'Low',
    howToVerify: 'Sign in with an account having a non-college email; verify label does not falsely state "College email".',
    relatedFindings: [],
  });

  // Finding UI-017: Search page results do not highlight matched keyword terms
  addFinding({
    id: 'UI-017',
    title: 'Search results page lacks keyword highlighting or excerpt snippeting for matching queries',
    page: 'Search Results',
    route: '/search',
    state: 'populated_results',
    role: 'student',
    viewports: ['1440x900', '768x1024', '390x844'],
    category: 'Layout',
    severity: 'Low',
    demoCritical: 'no',
    whatTheUsersees: 'Search results display title and description without highlighting where the search query matched the card.',
    expectedBehavior: 'Search results should provide visual bolding or highlight marks on matched tokens for rapid scannability.',
    evidence: 'client/src/pages/SearchResultsPage.jsx outputs raw post title and description without highlight utility.',
    likelyCause: 'Confirmed in client/src/pages/SearchResultsPage.jsx.',
    recommendedFix: 'Implement a lightweight `<Highlight text={text} query={query} />` utility wrapping matched substrings in `<mark>` or `<strong>`.',
    alternativeFix: 'Include matching tag chips prominently under card titles.',
    effort: 'S',
    risk: 'Low',
    howToVerify: 'Search for "React"; verify matched instances of "React" in cards are highlighted.',
    relatedFindings: [],
  });

  await browser.close();
  console.log('=== Batch B6 Complete: Findings & Matrix Saved ===');
}

runB6().catch((err) => {
  console.error(err);
  process.exit(1);
});
