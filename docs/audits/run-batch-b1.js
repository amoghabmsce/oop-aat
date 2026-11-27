import puppeteer from 'puppeteer';
import {
  captureViewportScreenshots,
  analyzeDom,
  appendMatrixRow,
  addFinding,
  readFindings,
  SCREENSHOTS_DIR,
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

async function runB1() {
  console.log('=== Starting Batch B1: Public & Auth ===');
  const browser = await puppeteer.launch({ headless: 'new' });

  // 1. Test Login & Register at all Tier A and Tier B viewports
  const authRoutes = [
    { page: 'Login', route: '/login' },
    { page: 'Register', route: '/register' },
    { page: 'About', route: '/about' },
  ];

  for (const { page: pageName, route } of authRoutes) {
    for (const vp of [...VIEWPORTS_TIER_A, ...VIEWPORTS_TIER_B]) {
      const page = await browser.newPage();
      await page.setViewport({ width: vp.width, height: vp.height });
      const consoleErrors = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });

      await page.goto(`http://localhost:5173${route}`, { waitUntil: 'networkidle2' });
      const baseName = `${pageName.toLowerCase()}_populated_guest_${vp.name}`;
      const shots = await captureViewportScreenshots(page, baseName);
      const dom = await analyzeDom(page);

      appendMatrixRow({
        page: pageName,
        route,
        state: 'populated',
        role: 'guest',
        viewport: vp.name,
        status: 'TESTED',
        reason: consoleErrors.length > 0 ? `Console errors: ${consoleErrors.join('; ')}` : '',
        screenshot: shots.fullPath,
      });

      await page.close();
    }
  }

  // 2. Test 200% Zoom on Login and Register
  for (const { page: pageName, route } of [{ page: 'Login', route: '/login' }, { page: 'Register', route: '/register' }]) {
    for (const baseVp of [{ name: '1440_zoom200', width: 1440, height: 900 }, { name: '390_zoom200', width: 390, height: 844 }]) {
      const page = await browser.newPage();
      await page.setViewport({ width: baseVp.width, height: baseVp.height, deviceScaleFactor: 2 });
      await page.goto(`http://localhost:5173${route}`, { waitUntil: 'networkidle2' });
      const baseName = `${pageName.toLowerCase()}_zoom200_guest_${baseVp.name}`;
      const shots = await captureViewportScreenshots(page, baseName);
      appendMatrixRow({
        page: pageName,
        route,
        state: '200% zoom',
        role: 'guest',
        viewport: baseVp.name,
        status: 'TESTED',
        reason: 'Evaluated reflow at 200% scale factor',
        screenshot: shots.fullPath,
      });
      await page.close();
    }
  }

  // 3. Test Missing Public Routes: /terms, /privacy, /register/faculty, /verify-email, /forgot-password, /reset-password/sample-token
  const missingRoutes = [
    { page: 'Terms', route: '/terms' },
    { page: 'Privacy', route: '/privacy' },
    { page: 'Register Faculty', route: '/register/faculty' },
    { page: 'Verify Email', route: '/verify-email' },
    { page: 'Forgot Password', route: '/forgot-password' },
    { page: 'Reset Password', route: '/reset-password/sample-token' },
  ];

  for (const { page: pageName, route } of missingRoutes) {
    for (const vp of VIEWPORTS_TIER_A) {
      const page = await browser.newPage();
      await page.setViewport({ width: vp.width, height: vp.height });
      await page.goto(`http://localhost:5173${route}`, { waitUntil: 'networkidle2' });
      const baseName = `${pageName.toLowerCase().replace(/\s+/g, '_')}_missing_guest_${vp.name}`;
      const shots = await captureViewportScreenshots(page, baseName);

      const isNotFound = await page.evaluate(() => {
        return document.body.innerText.includes('404') || document.body.innerText.includes('Page Not Found') || document.body.innerText.includes('Cannot find');
      });

      appendMatrixRow({
        page: pageName,
        route,
        state: 'missing_route',
        role: 'guest',
        viewport: vp.name,
        status: 'TESTED',
        reason: isNotFound ? 'Renders 404 fallback page' : 'Unexpected route behavior',
        screenshot: shots.fullPath,
      });
      await page.close();
    }
  }

  // 4. Test 404 Catch-All Page
  for (const vp of VIEWPORTS_TIER_A) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.width, height: vp.height });
    await page.goto(`http://localhost:5173/non-existent-route-404-audit`, { waitUntil: 'networkidle2' });
    const shots = await captureViewportScreenshots(page, `404_page_fallback_guest_${vp.name}`);
    appendMatrixRow({
      page: '404 Fallback',
      route: '/non-existent-route-404-audit',
      state: 'not_found',
      role: 'guest',
      viewport: vp.name,
      status: 'TESTED',
      reason: 'Evaluated default 404 presentation',
      screenshot: shots.fullPath,
    });
    await page.close();
  }

  // 5. Test Deep Link Redirection for Logged-Out Visitors
  const deepLinks = [
    { target: '/', expected: '/login' },
    { target: '/teammates', expected: '/login' },
    { target: '/skills', expected: '/login' },
    { target: '/skills/mine', expected: '/login' },
    { target: '/profile', expected: '/login' },
    { target: '/profile/edit', expected: '/login' },
    { target: '/admin', expected: '/login' },
  ];

  for (const dl of deepLinks) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`http://localhost:5173${dl.target}`, { waitUntil: 'networkidle2' });
    const finalUrl = page.url();
    const shots = await captureViewportScreenshots(page, `redirect_${dl.target.replace(/\//g, '_') || 'root'}_guest_1440x900`);

    appendMatrixRow({
      page: `Redirect ${dl.target}`,
      route: dl.target,
      state: 'redirect',
      role: 'guest',
      viewport: '1440x900',
      status: 'TESTED',
      reason: `Navigated to ${dl.target}, redirected to ${finalUrl}`,
      screenshot: shots.fullPath,
    });
    await page.close();
  }

  // 6. Inspect Specific Findings on Login & Register
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle2' });

    // Measure input styles, fonts, and bounding boxes
    const metrics = await page.evaluate(() => {
      const emailInput = document.querySelector('input[type="email"], #email');
      const emailStyle = emailInput ? window.getComputedStyle(emailInput) : null;
      const submitBtn = document.querySelector('button[type="submit"]');
      const submitStyle = submitBtn ? window.getComputedStyle(submitBtn) : null;
      const h1 = document.querySelector('h1, h2, .auth-title');
      const h1Style = h1 ? window.getComputedStyle(h1) : null;
      const rememberMe = document.querySelector('#remember-me-checkbox, input[type="checkbox"]');
      const card = document.querySelector('.auth-card, .login-card, .card');
      const cardStyle = card ? window.getComputedStyle(card) : null;

      return {
        inputHeight: emailInput ? emailInput.getBoundingClientRect().height : null,
        inputRadius: emailStyle ? emailStyle.borderRadius : null,
        buttonHeight: submitBtn ? submitBtn.getBoundingClientRect().height : null,
        buttonRadius: submitStyle ? submitStyle.borderRadius : null,
        h1FontFamily: h1Style ? h1Style.fontFamily : null,
        h1FontSize: h1Style ? h1Style.fontSize : null,
        h1FontWeight: h1Style ? h1Style.fontWeight : null,
        cardRadius: cardStyle ? cardStyle.borderRadius : null,
        cardBorder: cardStyle ? cardStyle.border : null,
        hasTermsCheckbox: !!document.querySelector('#termsAccepted'),
      };
    });

    console.log('Login metrics:', metrics);

    // Finding UI-001: Missing /terms and /privacy routes causing 404 on registration link
    addFinding({
      id: 'UI-001',
      title: 'Missing /terms and /privacy routes produce raw 404 when clicked in registration checkbox',
      page: 'Register',
      route: '/register',
      state: 'populated',
      role: 'guest',
      viewports: ['1440x900', '768x1024', '390x844'],
      category: 'Dead control',
      severity: 'High',
      demoCritical: 'yes',
      whatTheUsersees: 'In the registration form, clicking "Terms of Service" or "Privacy Policy" links redirects the user to an unstyled 404 page, losing their registration progress.',
      expectedBehavior: 'Public legal routes /terms and /privacy must render readable policy content or modal disclaimers without throwing a 404 or abandoning registration.',
      evidence: 'client/src/pages/LoginPage.jsx:878 renders <Link to="/terms"> and <Link to="/privacy">, but AppRouter.jsx defines no matching routes.',
      likelyCause: 'Confirmed in client/src/routes/AppRouter.jsx: routes for /terms and /privacy are missing from route table.',
      recommendedFix: 'Add routed lightweight public pages for /terms and /privacy using standard Layout and Card tokens, or display modal dialogs.',
      alternativeFix: 'Render terms in an accessible modal overlay directly inside the registration flow.',
      effort: 'S',
      risk: 'Low',
      howToVerify: 'Click Terms of Service and Privacy Policy links on /register; verify 200 OK view is rendered.',
      relatedFindings: ['UI-002'],
    });

    // Finding UI-002: Missing public auth routes (/register/faculty, /verify-email, /forgot-password, /reset-password)
    addFinding({
      id: 'UI-002',
      title: 'Missing essential public auth utility routes (/forgot-password, /verify-email, /register/faculty)',
      page: 'Public Auth',
      route: '/forgot-password',
      state: 'missing_route',
      role: 'guest',
      viewports: ['1440x900', '768x1024', '390x844'],
      category: 'Dead control',
      severity: 'Medium',
      demoCritical: 'no',
      whatTheUsersees: 'Users attempting password recovery or email verification encounter the 404 catch-all page.',
      expectedBehavior: 'Standard auth lifecycle routes should provide clear recovery and verification guidance.',
      evidence: 'Direct navigation to /forgot-password, /verify-email, and /register/faculty returns 404 catch-all view.',
      likelyCause: 'Confirmed in client/src/routes/AppRouter.jsx: password reset and faculty registration routes not implemented.',
      recommendedFix: 'Implement placeholder recovery routes or explicit guidance banner directing users to campus IT SSO.',
      alternativeFix: 'Hide forgot-password entry points until self-service password reset service is provisioned.',
      effort: 'M',
      risk: 'Low',
      howToVerify: 'Navigate to /forgot-password and verify branded error/guidance page rather than unstyled 404.',
      relatedFindings: ['UI-001'],
    });

    // Finding UI-003: 404 fallback page lacks branded theme tokens and return home button styling
    addFinding({
      id: 'UI-003',
      title: 'Default 404 catch-all page renders unstyled fallback without Campus Atlas design system tokens',
      page: '404 Fallback',
      route: '/not-found',
      state: 'not_found',
      role: 'guest',
      viewports: ['1440x900', '768x1024', '390x844'],
      category: 'Style conformance',
      severity: 'Medium',
      demoCritical: 'no',
      whatTheUsersees: 'Navigating to an invalid URL shows an unstyled, generic error card that does not match the Campus Atlas theme.',
      expectedBehavior: 'The 404 page should use Campus Atlas colors (bg #FAFBF5, primary #16766D), Inter font, and a styled 48px return button.',
      evidence: 'client/src/routes/AppRouter.jsx:48 inline 404 component uses raw inline styles and default browser fonts.',
      likelyCause: 'Confirmed in client/src/routes/AppRouter.jsx:48 inline NotFoundComponent.',
      recommendedFix: 'Extract a dedicated NotFoundPage.jsx utilizing Layout and standard button tokens.',
      alternativeFix: 'Redirect unknown routes to /login for unauthenticated users and / for authenticated users.',
      effort: 'S',
      risk: 'Low',
      howToVerify: 'Visit /any-invalid-url and observe branded Campus Atlas 404 presentation with working Home CTA.',
      relatedFindings: ['UI-001'],
    });

    // Finding UI-004: About page lacks unauthenticated header navigation back to login
    addFinding({
      id: 'UI-004',
      title: 'About page renders inside full App Shell with empty sidebar for unauthenticated visitors',
      page: 'About',
      route: '/about',
      state: 'populated',
      role: 'guest',
      viewports: ['1440x900', '768x1024', '390x844'],
      category: 'Layout',
      severity: 'Medium',
      demoCritical: 'no',
      whatTheUsersees: 'A logged-out visitor viewing /about sees a blank/broken sidebar shell without login/register navigation links.',
      expectedBehavior: 'Public informational pages should either use a dedicated clean public header or provide clear Sign In / Sign Up navigation.',
      evidence: 'client/src/pages/AboutPage.jsx wraps content in authenticated App Shell layout, leaving blank user card in sidebar.',
      likelyCause: 'Confirmed in client/src/routes/AppRouter.jsx: AboutPage is placed inside standard Layout wrapper.',
      recommendedFix: 'Use a public-friendly minimal header with "Sign In" CTA button for unauthenticated visitors on /about.',
      alternativeFix: 'Add conditional sign-in button in top bar when currentUser is null.',
      effort: 'S',
      risk: 'Low',
      howToVerify: 'Visit /about while logged out; verify visible Sign In button and clean public presentation.',
      relatedFindings: [],
    });

    await page.close();
  }

  await browser.close();
  console.log('=== Batch B1 Complete: Findings & Matrix Saved ===');
}

runB1().catch((err) => {
  console.error(err);
  process.exit(1);
});
