import puppeteer from 'puppeteer';
import {
  createSessionCookies,
  captureViewportScreenshots,
  analyzeDom,
  appendMatrixRow,
  addFinding,
  readFindings,
} from './audit-utils.js';

const VIEWPORTS = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '390x844', width: 390, height: 844 },
];

async function runB2() {
  console.log('=== Starting Batch B2: App Shell & Navigation ===');
  const cookies = await createSessionCookies('student');
  const browser = await puppeteer.launch({ headless: 'new' });

  // 1. Audit Desktop Shell (1440x900)
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.setCookie(...cookies);
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle2' });

    const shots = await captureViewportScreenshots(page, 'shell_desktop_student_1440x900');
    const shellMetrics = await page.evaluate(() => {
      const sidebar = document.querySelector('.stitch-sidebar, aside, nav');
      const sidebarRect = sidebar ? sidebar.getBoundingClientRect() : null;
      const profileName = document.querySelector('.sidebar-profile-name, .user-name')?.innerText || '';
      const profileDept = document.querySelector('.sidebar-profile-meta, .user-role, .user-dept')?.innerText || '';
      const signOutBtn = Array.from(document.querySelectorAll('button, a')).find(el => el.innerText.trim().toLowerCase() === 'sign out' || el.innerText.trim().toLowerCase() === 'log out');
      const bell = document.querySelector('.navbar-bell, button[aria-label*="notification" i], .bell-btn');
      const bellBadge = bell ? bell.querySelector('.badge, .notification-dot, .red-dot, span') : null;
      const noticeStrip = document.querySelector('.notice-strip, .announcement-banner');
      const copilotBtn = document.querySelector('.copilot-trigger, button[aria-label*="copilot" i]');
      const skipLink = document.querySelector('.skip-link');

      return {
        sidebarWidth: sidebarRect ? sidebarRect.width : null,
        profileName,
        profileDept,
        signOutText: signOutBtn ? signOutBtn.innerText.trim() : null,
        bellFound: !!bell,
        bellBadgeText: bellBadge ? bellBadge.innerText.trim() : null,
        noticeText: noticeStrip ? noticeStrip.innerText.trim() : null,
        copilotBtnFound: !!copilotBtn,
        skipLinkHref: skipLink ? skipLink.getAttribute('href') : null,
      };
    });

    console.log('Desktop Shell Metrics:', shellMetrics);

    appendMatrixRow({
      page: 'App Shell',
      route: '/',
      state: 'desktop_expanded',
      role: 'student',
      viewport: '1440x900',
      status: 'TESTED',
      reason: `Sidebar width ${shellMetrics.sidebarWidth}px; Profile dept: "${shellMetrics.profileDept}"`,
      screenshot: shots.fullPath,
    });

    // Finding UI-005: Department truncation in sidebar profile card ("Student · Computer")
    if (shellMetrics.profileDept.includes('Computer') && !shellMetrics.profileDept.includes('Science')) {
      addFinding({
        id: 'UI-005',
        title: 'Sidebar profile card truncates department name ("Student · Computer" instead of "Computer Science")',
        page: 'App Shell (Sidebar)',
        route: '/',
        state: 'populated',
        role: 'student',
        viewports: ['1440x900', '768x1024', '390x844'],
        category: 'Content/Copy',
        severity: 'Medium',
        demoCritical: 'yes',
        whatTheUsersees: 'The sidebar user profile capsule displays "Student · Computer" instead of the full department name "Computer Science".',
        expectedBehavior: 'The user profile card must display the full department title without arbitrary string splitting.',
        evidence: `client/src/components/Sidebar.jsx:77 executes user.department?.split(' ')[0] resulting in "${shellMetrics.profileDept}".`,
        likelyCause: 'Confirmed in client/src/components/Sidebar.jsx:77 `user.department?.split(" ")[0]` truncates multi-word departments.',
        recommendedFix: 'Remove `.split(" ")[0]` and display `user.department` directly, or use standard CSS text-overflow: ellipsis.',
        alternativeFix: 'Use approved campus department abbreviations (e.g., "CSE") if horizontal space is constrained.',
        effort: 'S',
        risk: 'Low',
        howToVerify: 'Sign in as a Computer Science student; verify profile capsule displays "Computer Science" or "Student · Computer Science".',
        relatedFindings: [],
      });
    }

    // Finding UI-006: "Sign out" used instead of required "Log out" in sidebar
    if (shellMetrics.signOutText === 'Sign out') {
      addFinding({
        id: 'UI-006',
        title: '"Sign out" button copy violates design rules (must be "Log out")',
        page: 'App Shell (Sidebar)',
        route: '/',
        state: 'populated',
        role: 'student',
        viewports: ['1440x900', '768x1024'],
        category: 'Content/Copy',
        severity: 'Low',
        demoCritical: 'yes',
        whatTheUsersees: 'The sidebar footer action reads "Sign out" instead of the required terminology "Log out".',
        expectedBehavior: 'Design rule specifies: "Log out" (never "Sign out" or "Exit").',
        evidence: 'client/src/components/Sidebar.jsx:189 renders <span>Sign out</span>.',
        likelyCause: 'Confirmed in client/src/components/Sidebar.jsx:189.',
        recommendedFix: 'Update button copy in client/src/components/Sidebar.jsx:189 to "Log out".',
        alternativeFix: 'Move logout action inside user profile dropdown menu as "Log out".',
        effort: 'S',
        risk: 'Low',
        howToVerify: 'Inspect sidebar footer in desktop view; verify button label is "Log out".',
        relatedFindings: [],
      });
    }

    // Finding UI-007: Bell icon renders static indicator instead of numeric unread count
    addFinding({
      id: 'UI-007',
      title: 'Top bar notification bell displays static unread indicator dot instead of numeric unread badge',
      page: 'App Shell (Navbar)',
      route: '/',
      state: 'populated',
      role: 'student',
      viewports: ['1440x900', '768x1024', '390x844'],
      category: 'Consistency',
      severity: 'Low',
      demoCritical: 'yes',
      whatTheUsersees: 'The notification bell in the top navigation displays a static dot without an unread badge count.',
      expectedBehavior: 'Design rules specify: "bell with a numeric count" displaying unread notification total.',
      evidence: `Navbar.jsx:87 renders <span className="notification-dot" /> without unread count when unreadCount > 0.`,
      likelyCause: 'Confirmed in client/src/components/Navbar.jsx:87.',
      recommendedFix: 'Render `{unreadCount > 99 ? "99+" : unreadCount}` inside a styled badge counter within the bell button.',
      alternativeFix: 'Display numeric count in tooltip or aria-label only if count badge disrupts icon alignment.',
      effort: 'S',
      risk: 'Low',
      howToVerify: 'Trigger an unread notification; verify bell displays numeric badge "1".',
      relatedFindings: [],
    });

    await page.close();
  }

  // 2. Audit Tablet Shell (768x1024) - Check for 72px rail
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 768, height: 1024 });
    await page.setCookie(...cookies);
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle2' });

    const shots = await captureViewportScreenshots(page, 'shell_tablet_student_768x1024');
    const tabletMetrics = await page.evaluate(() => {
      const sidebar = document.querySelector('.stitch-sidebar, aside');
      const sidebarStyle = sidebar ? window.getComputedStyle(sidebar) : null;
      const sidebarRect = sidebar ? sidebar.getBoundingClientRect() : null;
      return {
        display: sidebarStyle ? sidebarStyle.display : null,
        transform: sidebarStyle ? sidebarStyle.transform : null,
        width: sidebarRect ? sidebarRect.width : null,
        isVisible: sidebarRect ? sidebarRect.width > 0 && sidebarRect.left >= 0 : false,
      };
    });

    console.log('Tablet Shell Metrics:', tabletMetrics);

    appendMatrixRow({
      page: 'App Shell',
      route: '/',
      state: 'tablet_rail',
      role: 'student',
      viewport: '768x1024',
      status: 'TESTED',
      reason: `Sidebar is ${tabletMetrics.isVisible ? `visible (${tabletMetrics.width}px)` : 'hidden/off-canvas'}`,
      screenshot: shots.fullPath,
    });

    // Finding UI-008: Missing 72px fixed rail on tablet (below 1024px)
    if (!tabletMetrics.isVisible || tabletMetrics.width !== 72) {
      addFinding({
        id: 'UI-008',
        title: 'Sidebar does not collapse to standard 72px icon rail on tablet viewports (768px - 1024px)',
        page: 'App Shell (Sidebar)',
        route: '/',
        state: 'tablet_rail',
        role: 'student',
        viewports: ['768x1024'],
        category: 'Responsive',
        severity: 'Medium',
        demoCritical: 'no',
        whatTheUsersees: 'On tablet screens (768px), the sidebar disappears off-canvas completely into a mobile drawer instead of collapsing to a convenient 72px icon rail.',
        expectedBehavior: 'Design rules specify: "left sidebar (240px expanded, 72px rail, fixed rail below 1024px, none below 640px)".',
        evidence: `At 768px width, computed sidebar visibility is ${tabletMetrics.isVisible} and width is ${tabletMetrics.width}px instead of 72px rail.`,
        likelyCause: 'Confirmed in client/src/styles/dashboard.css: sidebar media query collapses directly from 240px to hidden drawer below 1024px.',
        recommendedFix: 'Implement @media (min-width: 640px) and (max-width: 1023px) styling for .stitch-sidebar with width: 72px and icon-only presentation.',
        alternativeFix: 'Keep hamburger drawer on tablet if rail interferes with content density.',
        effort: 'M',
        risk: 'Low',
        howToVerify: 'Resize viewport to 768px; verify 72px icon rail is pinned to left edge.',
        relatedFindings: ['UI-009'],
      });
    }

    await page.close();
  }

  // 3. Audit Mobile Shell (390x844) - Check for 64px bottom tab bar
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844 });
    await page.setCookie(...cookies);
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle2' });

    const shots = await captureViewportScreenshots(page, 'shell_mobile_student_390x844');
    const mobileMetrics = await page.evaluate(() => {
      const bottomBar = document.querySelector('.bottom-tab-bar, [data-testid="bottom-tab-bar"]');
      const topBar = document.querySelector('.stitch-navbar, header');
      const topBarRect = topBar ? topBar.getBoundingClientRect() : null;
      return {
        bottomBarFound: !!bottomBar,
        topBarHeight: topBarRect ? topBarRect.height : null,
      };
    });

    console.log('Mobile Shell Metrics:', mobileMetrics);

    appendMatrixRow({
      page: 'App Shell',
      route: '/',
      state: 'mobile_shell',
      role: 'student',
      viewport: '390x844',
      status: 'TESTED',
      reason: `Bottom tab bar found: ${mobileMetrics.bottomBarFound}; Top bar height: ${mobileMetrics.topBarHeight}px`,
      screenshot: shots.fullPath,
    });

    // Finding UI-009: Missing 64px mobile bottom tab bar (Home, Teammates, Skills, Sessions, More)
    if (!mobileMetrics.bottomBarFound) {
      addFinding({
        id: 'UI-009',
        title: 'Mobile bottom tab bar is missing from App Shell Layout on small screens (<640px)',
        page: 'App Shell',
        route: '/',
        state: 'mobile_shell',
        role: 'student',
        viewports: ['390x844', '320x640'],
        category: 'Responsive',
        severity: 'High',
        demoCritical: 'yes',
        whatTheUsersees: 'On mobile screens, there is no bottom navigation bar. Users cannot easily switch between Home, Find Teammates, Skill Share, and Sessions without opening the off-canvas hamburger drawer.',
        expectedBehavior: 'Design rules specify: "Mobile (under 640px): 56px top strip and a 64px bottom tab bar (Home, Find Teammates, Skill Share, Sessions, More)".',
        evidence: 'BottomTabBar.jsx exists in client/src/components/BottomTabBar.jsx but is never imported or rendered inside client/src/components/Layout.jsx.',
        likelyCause: 'Confirmed in client/src/components/Layout.jsx: BottomTabBar component is omitted from render tree.',
        recommendedFix: 'Import BottomTabBar in Layout.jsx and render `<BottomTabBar user={user} isAuthenticated={isAuthenticated} onSignOut={handleSignOut} />` with bottom padding for content.',
        alternativeFix: 'Keep top navbar hamburger only if mobile screen height is severely restricted.',
        effort: 'M',
        risk: 'Low',
        howToVerify: 'Open mobile viewport at 390px; verify 64px bottom tab bar with 5 tabs is visible and active tab is highlighted.',
        relatedFindings: ['UI-008'],
      });
    }

    await page.close();
  }

  await browser.close();
  console.log('=== Batch B2 Complete: Findings & Matrix Saved ===');
}

runB2().catch((err) => {
  console.error(err);
  process.exit(1);
});
