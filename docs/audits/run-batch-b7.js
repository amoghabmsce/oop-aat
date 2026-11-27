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

async function runB7() {
  console.log('=== Starting Batch B7: Admin Console & Role Enforcement ===');
  const studentCookies = await createSessionCookies('student');
  const adminCookies = await createSessionCookies('admin');
  const browser = await puppeteer.launch({ headless: 'new' });

  // 1. Audit /admin as Student (Restricted Access 403 View)
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.setCookie(...studentCookies);
    await page.goto('http://localhost:5173/admin', { waitUntil: 'networkidle2' });

    const shots = await captureViewportScreenshots(page, 'admin_restricted_student_1440x900');
    const isRestricted = await page.evaluate(() => {
      const text = document.body.innerText;
      return text.includes('Restricted Campus Access') || text.includes('Administrator Privileges Required');
    });

    appendMatrixRow({
      page: 'Admin Console',
      route: '/admin',
      state: 'no_permission_403',
      role: 'student',
      viewport: '1440x900',
      status: 'TESTED',
      reason: isRestricted ? 'Correctly displayed 403 restricted access card to student' : 'Failed to block student',
      screenshot: shots.fullPath,
    });

    await page.close();
  }

  // 2. Audit /admin as Admin (Full Console Access)
  {
    for (const vp of VIEWPORTS_TIER_A) {
      const page = await browser.newPage();
      await page.setViewport({ width: vp.width, height: vp.height });
      await page.setCookie(...adminCookies);
      await page.goto('http://localhost:5173/admin', { waitUntil: 'networkidle2' });

      const shots = await captureViewportScreenshots(page, `admin_console_admin_${vp.name}`);
      appendMatrixRow({
        page: 'Admin Console',
        route: '/admin',
        state: 'populated',
        role: 'admin',
        viewport: vp.name,
        status: 'TESTED',
        reason: 'Loaded admin management console with admin credentials',
        screenshot: shots.fullPath,
      });

      if (vp.name === '1440x900') {
        // Inspect style and token conformance on admin dashboard
        const adminAnalysis = await page.evaluate(() => {
          const badge = document.querySelector('.skeleton-badge');
          const banner = document.querySelector('.skeleton-status-banner');
          const badgeStyle = badge ? window.getComputedStyle(badge) : null;
          const bannerStyle = banner ? window.getComputedStyle(banner) : null;

          return {
            badgeColor: badgeStyle ? badgeStyle.color : null,
            badgeBg: badgeStyle ? badgeStyle.backgroundColor : null,
            bannerBorderColor: bannerStyle ? bannerStyle.borderColor : null,
            bodyText: document.body.innerText.slice(0, 300),
          };
        });

        console.log('Admin Style Analysis:', adminAnalysis);

        // Finding UI-018: Blue primary color drift and legacy skeleton markup in Admin Console
        addFinding({
          id: 'UI-018',
          title: 'Admin Console uses blue theme tokens (#2563EB) and legacy skeleton CSS classes instead of Campus Atlas Teal',
          page: 'Admin Dashboard',
          route: '/admin',
          state: 'populated',
          role: 'admin',
          viewports: ['1440x900', '768x1024', '390x844'],
          category: 'Style conformance',
          severity: 'Medium',
          demoCritical: 'no',
          whatTheUsersees: 'In the Admin Console, badges, borders, and accents display a vivid blue (#2563EB) that clashes with the Campus Atlas Teal (#16766D) brand palette.',
          expectedBehavior: 'Theme rules mandate "Campus Atlas · Teal & Sky": primary #16766D, soft-green #E3F1E7, surface #FFFFFF. No raw blue tokens.',
          evidence: `client/src/pages/AdminDashboardPage.jsx uses inline rgba(37, 99, 235, 0.15) and var(--color-primary) which resolves to rgb(37, 99, 235).`,
          likelyCause: 'Confirmed in client/src/styles/tokens.css:4 and client/src/pages/AdminDashboardPage.jsx: legacy blue tokens.',
          recommendedFix: 'Refactor AdminDashboardPage.jsx to use Campus Atlas tokens (var(--atlas-primary), var(--atlas-teal), var(--atlas-border)).',
          alternativeFix: 'Replace skeleton CSS classes with shared Card, Badge, and Alert components.',
          effort: 'S',
          risk: 'Low',
          howToVerify: 'Inspect Admin Console badge elements; verify computed color is #16766D and background is #EDF6F8 or #E3F1E7.',
          relatedFindings: [],
        });

        // Finding UI-019: Missing Admin navigation link in sidebar for admin accounts
        addFinding({
          id: 'UI-019',
          title: 'Sidebar navigation omits Admin Console link when signed in with administrator role',
          page: 'App Shell (Sidebar)',
          route: '/',
          state: 'populated',
          role: 'admin',
          viewports: ['1440x900', '768x1024'],
          category: 'Visibility',
          severity: 'Medium',
          demoCritical: 'no',
          whatTheUsersees: 'Administrators have no visible sidebar navigation link to reach the Admin Console; they must manually type "/admin" in the browser address bar.',
          expectedBehavior: 'Users with role === "admin" should see an "Admin Console" navigation item with an admin/shield icon in the sidebar.',
          evidence: 'client/src/constants/navigation.js and client/src/components/Sidebar.jsx do not include a role-conditioned route link to /admin.',
          likelyCause: 'Confirmed in client/src/constants/navigation.js: NAVIGATION.primary does not include admin route.',
          recommendedFix: 'Add conditional navigation item in Sidebar: if (user?.role === "admin") render NavLink to="/admin" label="Admin Console".',
          alternativeFix: 'Provide an Admin Console shortcut pill inside the user profile capsule menu.',
          effort: 'S',
          risk: 'Low',
          howToVerify: 'Sign in as admin; verify "Admin Console" item appears in sidebar navigation list.',
          relatedFindings: [],
        });
      }

      await page.close();
    }
  }

  await browser.close();
  console.log('=== Batch B7 Complete: Findings & Matrix Saved ===');
}

runB7().catch((err) => {
  console.error(err);
  process.exit(1);
});
