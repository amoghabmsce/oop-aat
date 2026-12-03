import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { DEPARTMENTS } from '../../../shared/constants/departments.js';
import { YEAR_OF_STUDY_OPTIONS } from '../constants/profileOptions.js';
import { REMEMBER_ME_HELPER_TEXT } from '../constants/auth.js';
import { useUsernameAvailability } from '../hooks/useUsernameAvailability.js';
import CampusConnectIdField from '../components/CampusConnectIdField.jsx';
import '../styles/tokens.css';
import '../styles/login-spec.css';
import '../styles/identity.css';

const assetPathPrefix = '/assets';
const imgCampusConnectionTrail = `${assetPathPrefix}/9995b.png`;
const imgCampusEmblemGlyph = `${assetPathPrefix}/46ff4.svg`;
const imgCampusLandEdge = `${assetPathPrefix}/ba2c4.svg`;
const imgCampusIsland = `${assetPathPrefix}/21a06.svg`;
const imgCampusLawnPlots = `${assetPathPrefix}/1598e.svg`;
const imgCampusWaterways = `${assetPathPrefix}/5a1d7.svg`;
const imgWaterRipples = `${assetPathPrefix}/8f27a.svg`;
const imgCampusPathways = `${assetPathPrefix}/5fa62.svg`;
const imgCampusBuilding = `${assetPathPrefix}/e5e59.svg`;
const imgCampusBuilding1 = `${assetPathPrefix}/fd36d.svg`;
const imgCampusBuilding2 = `${assetPathPrefix}/bbd75.svg`;
const imgCampusBuilding3 = `${assetPathPrefix}/bdca8.svg`;
const imgCampusTree = `${assetPathPrefix}/4aea1.svg`;
const imgCampusTree1 = `${assetPathPrefix}/df555.svg`;
const imgBookOpen = `${assetPathPrefix}/3cf0b.svg`;
const imgUsersRound = `${assetPathPrefix}/c2daf.svg`;
const imgCalendarDays = `${assetPathPrefix}/2cb3d.svg`;
const imgMessagesSquare = `${assetPathPrefix}/6b52a.svg`;
const imgYouAreHerePin = `${assetPathPrefix}/d4ff0.svg`;
const imgCompassRing = `${assetPathPrefix}/6e7e7.svg`;
const imgCompassNeedle = `${assetPathPrefix}/336a4.svg`;
const imgCompassTail = `${assetPathPrefix}/bdbf2.svg`;
const imgDestinationMarker = `${assetPathPrefix}/e90e5.svg`;
const imgSymbol = `${assetPathPrefix}/dbf4a.svg`;
const imgCampusEmblemGlyph1 = `${assetPathPrefix}/aa272.svg`;
const imgSymbol6 = `${assetPathPrefix}/6e93d.svg`;
const imgSymbol7 = `${assetPathPrefix}/888be.svg`;
const imgSymbol8 = `${assetPathPrefix}/bac4c.svg`;
const imgSymbol9 = `${assetPathPrefix}/cdd08.svg`;

const AUTH_ERROR_MESSAGES = {
  auth_state_expired: 'Your sign-in took too long or was already used. Please try again.',
  auth_state_invalid: "We couldn't verify this sign-in. Please try again.",
  auth_user_cancelled: 'Sign in was cancelled.',
  auth_wrong_domain: 'Use your verified college email to sign in.',
  auth_email_unverified: 'Your Google email address is not verified.',
  auth_account_suspended:
    'This account has been suspended. Please contact campus administration.',
  auth_pending_approval: 'Your account is pending approval.',
  auth_account_pending_approval: 'Your account is pending approval.',
  auth_signup_profile_required:
    'Choose your department and year of study, then try again.',
  auth_google_exchange_failed: "Google couldn't complete sign-in. Please try again.",
  auth_google_verification_failed:
    "Google couldn't verify your sign-in. Please try again.",
  auth_invalid_profile: 'Please provide a valid profile with a name between 2 and 60 characters.',
  auth_server_unreachable:
    'Cannot reach the backend server on port 5000. Please ensure the backend is running.',
  auth_network_error:
    'A network error interrupted sign-in. Check your connection and try again.',
  auth_server_error: 'The sign-in service is temporarily unavailable. Please try again.',
};

const getAuthErrorCode = (error) => {
  const candidates =
    typeof error === 'string'
      ? [error]
      : [
          error?.code,
          error?.errorCode,
          error?.error?.code,
          error?.data?.error?.code,
        ];
  return candidates.find((code) => typeof code === 'string') || '';
};

const getFriendlyAuthError = (error) => {
  const normalizedCode = getAuthErrorCode(error).toLowerCase();
  return (
    AUTH_ERROR_MESSAGES[normalizedCode] ||
    "Google sign-in couldn't be completed. Please try again."
  );
};

export default function LoginPage({ defaultMode = 'login' }) {
  const { user, isAuthenticated, loading, login, register, logout, signInWithGoogle } =
    useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const returnLocation = location.state?.from;
  const queryReturnTo = new URLSearchParams(location.search).get('returnTo');
  const requestedReturnTo =
    typeof returnLocation === 'string'
      ? returnLocation
      : returnLocation
        ? `${returnLocation.pathname || '/'}${returnLocation.search || ''}${returnLocation.hash || ''}`
        : queryReturnTo;
  const from =
    typeof requestedReturnTo === 'string' &&
    requestedReturnTo.startsWith('/') &&
    !requestedReturnTo.startsWith('//') &&
    !requestedReturnTo.includes('\\')
      ? requestedReturnTo
      : '/';

  // Determine initial mode based on route or prop
  const initialMode = location.pathname === '/register' ? 'register' : defaultMode;
  const [mode, setMode] = useState(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [invalidField, setInvalidField] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  // Keep mode in sync with route URL
  useEffect(() => {
    if (location.pathname === '/register') {
      setMode('register');
    } else if (location.pathname === '/login') {
      setMode('login');
    }
  }, [location.pathname]);

  // Responsive scale handler for the Campus Atlas canvas
  const atlasRef = useRef(null);
  const [atlasScale, setAtlasScale] = useState(1);

  useEffect(() => {
    if (!atlasRef.current) return;
    const updateScale = () => {
      if (atlasRef.current) {
        const width = atlasRef.current.clientWidth;
        if (width > 0) {
          setAtlasScale(width / 690);
        }
      }
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(atlasRef.current);
    return () => observer.disconnect();
  }, []);

  // Auto redirect if already authenticated
  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, loading, navigate, from]);

  // Display OAuth errors once, then remove them from the address bar.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlError = params.get('error');
    if (!urlError) return;

    setErrorCode(urlError);
    setErrorMsg(getFriendlyAuthError(urlError));
    if (urlError.toLowerCase() === 'auth_signup_profile_required') {
      setMode('register');
    }
    params.delete('error');
    params.delete('message');
    const search = params.toString();
    navigate(
      {
        pathname: location.pathname,
        search: search ? `?${search}` : '',
        hash: location.hash,
      },
      { replace: true, state: location.state }
    );
  }, [location.hash, location.pathname, location.search, location.state, navigate]);

  // Mode switcher handler with URL sync
  const handleSwitchMode = (targetMode) => {
    setMode(targetMode);
    setErrorMsg('');
    setErrorCode('');
    setSuccessMsg('');
    setInvalidField('');
    setRememberMe(false);
    navigate(targetMode === 'register' ? '/register' : '/login', { replace: true });
  };

  // Google OAuth flow
  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setErrorCode('');
    setSuccessMsg('');
    if (mode === 'register') {
      if (!formData.department) {
        setErrorMsg('Please choose your department.');
        setInvalidField('department');
        return;
      }
      if (!formData.yearOfStudy) {
        setErrorMsg('Please choose your year of study.');
        setInvalidField('yearOfStudy');
        return;
      }
      if (usernameAvailability.status !== 'available') {
        setErrorMsg(usernameAvailability.message || 'Please choose an available Campus Connect ID.');
        setInvalidField('username');
        return;
      }
      if (usernameAvailability.status !== 'available') {
        setErrorMsg(usernameAvailability.message || 'Please choose an available Campus Connect ID.');
        setInvalidField('username');
        return;
      }
    }
    setIsGoogleLoading(true);

    try {
      if (typeof signInWithGoogle === 'function') {
        await signInWithGoogle(
          mode === 'register'
            ? {
                department: formData.department,
                yearOfStudy: formData.yearOfStudy,
                username: usernameAvailability.normalized || formData.username.trim().toLowerCase(),
                returnTo: from,
              }
            : { returnTo: from, rememberMe }
        );
      } else {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        const params = new URLSearchParams();
        if (mode === 'register') {
          params.set('department', formData.department);
          params.set('yearOfStudy', formData.yearOfStudy);
          params.set('username', usernameAvailability.normalized || formData.username.trim().toLowerCase());
        } else if (rememberMe) {
          params.set('rememberMe', 'true');
        }
        params.set('returnTo', from);
        window.location.href = `${apiUrl}/auth/google${params.size ? `?${params}` : ''}`;
      }
    } catch (err) {
      setIsGoogleLoading(false);
      const code = getAuthErrorCode(err) || 'auth_network_error';
      setErrorCode(code);
      setErrorMsg(getFriendlyAuthError(code));
    }
  };

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
    department: '',
    yearOfStudy: '',
    termsAccepted: false,
  });

  const usernameAvailability = useUsernameAvailability(
    mode === 'register' ? formData.username : '',
    { seedName: formData.name }
  );

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (invalidField === name) {
      setInvalidField('');
    }
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setInvalidField('');

    if (mode === 'register') {
      if (!formData.name.trim()) {
        setErrorMsg('Please enter your full name.');
        setInvalidField('name');
        return;
      }
      if (formData.name.trim().length < 2 || formData.name.trim().length > 60) {
        setErrorMsg('Full name must be between 2 and 60 characters.');
        setInvalidField('name');
        return;
      }
      if (!formData.email.trim()) {
        setErrorMsg('Please enter your college email.');
        setInvalidField('email');
        return;
      }
      if (!formData.department) {
        setErrorMsg('Please choose your department.');
        setInvalidField('department');
        return;
      }
      if (!formData.yearOfStudy) {
        setErrorMsg('Please choose your year of study.');
        setInvalidField('yearOfStudy');
        return;
      }
      if (usernameAvailability.status !== 'available') {
        setErrorMsg(usernameAvailability.message || 'Please choose an available Campus Connect ID.');
        setInvalidField('username');
        return;
      }
      if (!formData.password) {
        setErrorMsg('Please create a password.');
        setInvalidField('password');
        return;
      }
      if (formData.password.length < 6) {
        setErrorMsg('Password must be at least 6 characters long.');
        setInvalidField('password');
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        setErrorMsg('Passwords do not match.');
        setInvalidField('confirmPassword');
        return;
      }
      if (!formData.termsAccepted) {
        setErrorMsg('Please agree to the Terms of Service and Privacy Policy.');
        setInvalidField('termsAccepted');
        return;
      }

      setSubmitting(true);
      try {
        await register({
          name: formData.name.trim(),
          email: formData.email.toLowerCase().trim(),
          username: usernameAvailability.normalized || formData.username.trim().toLowerCase(),
          password: formData.password,
          department: formData.department,
          yearOfStudy: formData.yearOfStudy,
        });
        setErrorCode('');
        setErrorMsg('');
        setSuccessMsg('Account created successfully! Welcome to Campus Connect.');
        setTimeout(() => navigate(from, { replace: true }), 700);
      } catch (err) {
        setErrorMsg(err.message || 'Registration failed. Email may already be in use.');
        setInvalidField(err.data?.error?.field || err.details?.field || err.details?.error?.field || 'email');
      } finally {
        setSubmitting(false);
      }
    } else {
      // Sign In mode
      if (!formData.email.trim()) {
        setErrorMsg('Please enter your email.');
        setInvalidField('email');
        return;
      }
      if (!formData.password) {
        setErrorMsg('Please enter your password.');
        setInvalidField('password');
        return;
      }

      setSubmitting(true);
      try {
        await login({
          email: formData.email.toLowerCase().trim(),
          password: formData.password,
          rememberMe,
        });
        setErrorCode('');
        setErrorMsg('');
        setSuccessMsg('Welcome back! Redirecting...');
        setTimeout(() => navigate(from, { replace: true }), 700);
      } catch (err) {
        setErrorMsg(err.message || 'Invalid email or password.');
        setInvalidField(err.data?.error?.field || err.details?.field || 'password');
      } finally {
        setSubmitting(false);
      }
    }
  };

  if (loading || isAuthenticated) {
    return (
      <div className="auth-loading" role="status" aria-live="polite">
        <span className="auth-loading-spinner" aria-hidden="true" />
        <p>{loading ? 'Checking your session…' : 'Redirecting…'}</p>
      </div>
    );
  }

  return (
    <div className="auth-page">
      {/* ===================== NAVBAR ON AUTH PAGES ===================== */}
      <header className="auth-header">
        <div className="auth-container auth-nav-container">
          {/* Left: Logo & Wordmark */}
          <Link to="/" className="auth-brand" aria-label="Campus Connect Home">
            <div className="auth-emblem-wrap">
              <div className="auth-emblem-glyph">
                <img
                  alt="Campus Emblem"
                  className="block size-full"
                  src={imgCampusEmblemGlyph}
                />
              </div>
            </div>
            <p className="auth-brand-wordmark">
              Campus<span className="auth-brand-space"> </span>
              <br className="auth-brand-br" />
              Connect
            </p>
          </Link>

          {/* Right: Prompt Text + Secondary Action Button Only */}
          <div className="auth-nav-action">
            {isAuthenticated && user ? (
              <div className="flex items-center gap-[12px]">
                <span className="text-[12px] text-[#174c49]">
                  Signed in as <strong>{user.name}</strong> ({user.role})
                </span>
                <button type="button" onClick={logout} className="auth-secondary-btn">
                  Sign Out
                </button>
              </div>
            ) : (
              <>
                <p className="auth-nav-prompt">
                  {mode === 'register'
                    ? 'Already have an account?'
                    : 'Need a new account?'}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    handleSwitchMode(mode === 'register' ? 'login' : 'register')
                  }
                  className="auth-secondary-btn"
                >
                  {mode === 'register' ? 'Sign In' : 'Create Account'}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ===================== MAIN TWO-COLUMN CONTENT ===================== */}
      <main className="auth-main">
        <div className="auth-container auth-layout-grid">
          {/* Left Side: Illustrated Campus Atlas & Community Message (Desktop Sticky) */}
          <div className="auth-left-panel">
            {/* Scaled Atlas Illustration */}
            {/* font-check-ignore: begin */}
            <div
              ref={atlasRef}
              className="auth-atlas-container"
              data-name="Illustrated campus atlas"
              aria-hidden="true"
            >
              <div
                className="auth-atlas-canvas"
                style={{
                  transform: `scale(${atlasScale})`,
                }}
              >
                {/* Grid lines */}
                {[
                  684, 644, 604, 564, 524, 484, 444, 404, 364, 324, 284, 244, 204, 164,
                  124, 84, 44, 4,
                ].map((leftPos) => (
                  <div
                    key={`v-${leftPos}`}
                    className="absolute bg-[#dceaed] h-[472px] top-[-1px] w-px pointer-events-none"
                    style={{ left: `${leftPos}px` }}
                  />
                ))}
                {[447, 407, 367, 327, 287, 247, 207, 167, 127, 87, 47, 7].map(
                  (topPos) => (
                    <div
                      key={`h-${topPos}`}
                      className="absolute bg-[#dceaed] h-px left-[-1px] w-[690px] pointer-events-none"
                      style={{ top: `${topPos}px` }}
                    />
                  )
                )}

                <p className="absolute font-semibold leading-[normal] left-[25px] text-[#174c49] text-[10px] top-[23px] whitespace-nowrap m-0">
                  THE CAMPUS ATLAS
                </p>
                <p className="absolute font-normal leading-[normal] left-[25px] text-[#697f7d] text-[9px] top-[42px] whitespace-nowrap m-0">
                  A world of connections, mapped for you.
                </p>

                {/* Map Art Layers */}
                <div className="absolute h-[316px] left-[40px] top-[98px] w-[608px] pointer-events-none">
                  <img
                    alt=""
                    className="absolute block inset-0 max-w-none size-full"
                    src={imgCampusLandEdge}
                  />
                </div>
                <div className="absolute h-[315px] left-[40px] top-[84px] w-[608px] pointer-events-none">
                  <img
                    alt=""
                    className="absolute block inset-0 max-w-none size-full"
                    src={imgCampusIsland}
                  />
                </div>
                <div className="absolute h-[256px] left-[81px] top-[116px] w-[505px] pointer-events-none">
                  <img
                    alt=""
                    className="absolute block inset-0 max-w-none size-full"
                    src={imgCampusLawnPlots}
                  />
                </div>
                <div className="absolute h-[108px] left-[431px] top-[229px] w-[170px] pointer-events-none">
                  <img
                    alt=""
                    className="absolute block inset-0 max-w-none size-full"
                    src={imgCampusWaterways}
                  />
                </div>
                <div className="absolute h-[44px] left-[476px] top-[272px] w-[81px] pointer-events-none">
                  <img
                    alt=""
                    className="block max-w-none size-full"
                    src={imgWaterRipples}
                  />
                </div>
                <div className="absolute h-[210px] left-[112px] top-[144px] w-[452px] pointer-events-none">
                  <img
                    alt=""
                    className="block max-w-none size-full"
                    src={imgCampusPathways}
                  />
                </div>
                <div className="absolute h-[210px] left-[112px] top-[144px] w-[452px] pointer-events-none">
                  <img
                    alt=""
                    className="block max-w-none size-full"
                    height="211"
                    src={imgCampusConnectionTrail}
                    width="453"
                  />
                </div>

                {/* Buildings */}
                <div className="absolute h-[113px] left-[183px] top-[116px] w-[108px] pointer-events-none">
                  <img
                    alt=""
                    className="block max-w-none size-full"
                    src={imgCampusBuilding}
                  />
                </div>
                <div className="absolute h-[113px] left-[406px] top-[147px] w-[108px] pointer-events-none">
                  <img
                    alt=""
                    className="block max-w-none size-full"
                    src={imgCampusBuilding1}
                  />
                </div>
                <div className="absolute h-[113px] left-[289px] top-[267px] w-[108px] pointer-events-none">
                  <img
                    alt=""
                    className="block max-w-none size-full"
                    src={imgCampusBuilding2}
                  />
                </div>
                <div className="absolute h-[113px] left-[110px] top-[232px] w-[108px] pointer-events-none">
                  <img
                    alt=""
                    className="block max-w-none size-full"
                    src={imgCampusBuilding3}
                  />
                </div>

                {/* Trees */}
                <div className="absolute h-[54px] left-[430px] top-[329px] w-[28px] pointer-events-none">
                  <img
                    alt=""
                    className="block max-w-none size-full"
                    src={imgCampusTree}
                  />
                </div>
                <div className="absolute h-[54px] left-[154px] top-[155px] w-[28px] pointer-events-none">
                  <img
                    alt=""
                    className="block max-w-none size-full"
                    src={imgCampusTree}
                  />
                </div>
                <div className="absolute h-[40px] left-[88px] top-[209px] w-[20px] pointer-events-none">
                  <img
                    alt=""
                    className="block max-w-none size-full"
                    src={imgCampusTree1}
                  />
                </div>
                <div className="absolute h-[54px] left-[228px] top-[299px] w-[28px] pointer-events-none">
                  <img
                    alt=""
                    className="block max-w-none size-full"
                    src={imgCampusTree}
                  />
                </div>
                <div className="absolute h-[54px] left-[251px] top-[286px] w-[28px] pointer-events-none">
                  <img
                    alt=""
                    className="block max-w-none size-full"
                    src={imgCampusTree}
                  />
                </div>
                <div className="absolute h-[40px] left-[553px] top-[219px] w-[20px] pointer-events-none">
                  <img
                    alt=""
                    className="block max-w-none size-full"
                    src={imgCampusTree1}
                  />
                </div>
                <div className="absolute h-[54px] left-[531px] top-[208px] w-[28px] pointer-events-none">
                  <img
                    alt=""
                    className="block max-w-none size-full"
                    src={imgCampusTree}
                  />
                </div>
                <div className="absolute h-[54px] left-[349px] top-[144px] w-[28px] pointer-events-none">
                  <img
                    alt=""
                    className="block max-w-none size-full"
                    src={imgCampusTree}
                  />
                </div>
                <div className="absolute h-[40px] left-[320px] top-[127px] w-[20px] pointer-events-none">
                  <img
                    alt=""
                    className="block max-w-none size-full"
                    src={imgCampusTree1}
                  />
                </div>

                {/* Destination Labels */}
                <div className="absolute bg-[#fffef8] border border-[#c7dad4] border-solid flex gap-[6px] h-[32px] items-center left-[173px] px-[10px] rounded-[6px] shadow-[0px_4px_5px_0px_rgba(23,76,73,0.04)] top-[84px]">
                  <img alt="" className="size-[14px]" src={imgBookOpen} />
                  <p className="font-semibold text-[#174c49] text-[10px] m-0">Study</p>
                </div>
                <div className="absolute bg-[#fffef8] border border-[#c7dad4] border-solid flex gap-[6px] h-[32px] items-center left-[451px] px-[10px] rounded-[6px] shadow-[0px_4px_5px_0px_rgba(23,76,73,0.04)] top-[122px]">
                  <img alt="" className="size-[14px]" src={imgUsersRound} />
                  <p className="font-semibold text-[#174c49] text-[10px] m-0">Clubs</p>
                </div>
                <div className="absolute bg-[#fffef8] border border-[#c7dad4] border-solid flex gap-[6px] h-[32px] items-center left-[344px] px-[10px] rounded-[6px] shadow-[0px_4px_5px_0px_rgba(23,76,73,0.04)] top-[369px]">
                  <img alt="" className="size-[14px]" src={imgCalendarDays} />
                  <p className="font-semibold text-[#174c49] text-[10px] m-0">Events</p>
                </div>
                <div className="absolute bg-[#fffef8] border border-[#c7dad4] border-solid flex gap-[6px] h-[32px] items-center left-[64px] px-[10px] rounded-[6px] shadow-[0px_4px_5px_0px_rgba(23,76,73,0.04)] top-[337px]">
                  <img alt="" className="size-[14px]" src={imgMessagesSquare} />
                  <p className="font-semibold text-[#174c49] text-[10px] m-0">
                    Conversations
                  </p>
                </div>

                {/* You Are Here Marker */}
                <div className="absolute h-[64px] left-[314px] top-[208px] w-[46px] pointer-events-none">
                  <img
                    alt=""
                    className="block max-w-none size-full"
                    src={imgYouAreHerePin}
                  />
                </div>
                <div className="absolute bg-[#16766d] flex h-[23px] items-center left-[282px] px-[9px] rounded-[100px] top-[272px] shadow-sm">
                  <p className="font-bold text-[8px] text-white whitespace-nowrap m-0">
                    YOUR NEXT CHAPTER
                  </p>
                </div>

                {/* Compass */}
                <div className="absolute h-[68px] left-[598px] top-[25px] w-[54px] pointer-events-none">
                  <p className="absolute font-semibold left-[23px] text-[#174c49] text-[9px] top-0 m-0">
                    N
                  </p>
                  <img
                    alt=""
                    className="absolute left-[5px] size-[44px] top-[19px]"
                    src={imgCompassRing}
                  />
                  <img
                    alt=""
                    className="absolute h-[49px] left-[18px] top-[17px] w-[18px]"
                    src={imgCompassNeedle}
                  />
                  <img
                    alt=""
                    className="absolute h-[26px] left-[18px] top-[39px] w-[18px]"
                    src={imgCompassTail}
                  />
                </div>

                {/* Legend */}
                <div className="absolute flex gap-[18px] items-center left-[25px] top-[430px]">
                  <div className="flex gap-[6px] items-center">
                    <img alt="" className="size-[6px]" src={imgDestinationMarker} />
                    <p className="text-[#174c49] text-[9px] m-0">Places to belong</p>
                  </div>
                  <div className="flex gap-[6px] items-center">
                    <div className="bg-[#6b9e89] h-[2px] w-[17px]" />
                    <p className="text-[#174c49] text-[9px] m-0">Paths to connect</p>
                  </div>
                </div>
                <p className="absolute left-[487px] text-[#174c49] text-[9px] top-[432px] m-0">
                  EXPLORE. CONNECT. BELONG.
                </p>
              </div>
            </div>
            {/* font-check-ignore: end */}

            {/* Community Message */}
            <div className="auth-community-message">
              <h1 className="auth-community-headline">
                Your campus.
                <br />
                Your community.
              </h1>
              <p className="auth-community-subtext">
                Discover people, join clubs, and stay connected
                <br />
                to everything happening on campus.
              </p>
              <div className="auth-community-bars">
                <div className="auth-community-bar bg-[#16766d]" />
                <div className="auth-community-bar bg-[#bce3f2]" />
                <div className="auth-community-bar bg-[#16766d]" />
              </div>
            </div>
          </div>

          {/* Right Side: Account Form Card */}
          <div className="auth-card-column">
            <div className="auth-card">
              {/* 1. Chip */}
              <div className="auth-chip">
                <img alt="" className="size-[15px]" src={imgSymbol} />
                <p className="auth-chip-text">
                  {mode === 'register' ? 'Join Campus Connect' : 'Welcome Back'}
                </p>
              </div>

              {/* 2. Heading */}
              <h2 className="auth-card-heading">
                {mode === 'register' ? 'Create your account' : 'Sign in to your account'}
              </h2>

              {/* 3. Subtitle */}
              <p className="auth-card-subtitle">
                {mode === 'register'
                  ? 'Be a part of a more connected campus.'
                  : 'Access your campus collaboration & skill-sharing network.'}
              </p>

              {/* Feedback Alerts */}
              {errorMsg && (
                <div className="auth-alert auth-alert-error" role="alert">
                  <svg
                    className="auth-alert-icon"
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 8v5m0 3h.01" />
                  </svg>
                  <span className="auth-alert-copy">{errorMsg}</span>
                  {getAuthErrorCode(errorCode).toLowerCase() ===
                    'auth_state_expired' && (
                    <button
                      type="button"
                      className="auth-alert-action"
                      onClick={handleGoogleSignIn}
                      disabled={isGoogleLoading}
                    >
                      Try again
                    </button>
                  )}
                </div>
              )}
              {successMsg && (
                <div className="auth-alert auth-alert-success" role="status">
                  <span className="auth-alert-copy">{successMsg}</span>
                </div>
              )}

              {/* Form Content */}
              <form onSubmit={handleAuthSubmit} className="auth-form" noValidate>
                {mode === 'login' ? (
                  /* ===================== LOGIN ORDER =====================
                     1. chip (above)
                     2. heading (above)
                     3. subtitle (above)
                     4. College email
                     5. Password row with "Forgot password?"
                     6. Sign in button
                     7. Divider "or"
                     8. "Continue with Google" button
                     9. "Don't have an account? Create an account" link (centered, space-6 above)
                  */
                  <>
                    {/* 4. College email */}
                    <div className="auth-field">
                      <label htmlFor="login-email" className="auth-label">
                        College email
                      </label>
                      <input
                        id="login-email"
                        className={`auth-input ${invalidField === 'email' ? 'is-invalid' : ''}`}
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        autoComplete="email"
                        placeholder="you@college.edu"
                        required
                        aria-invalid={invalidField === 'email' ? 'true' : 'false'}
                        disabled={submitting}
                      />
                      {invalidField === 'email' && errorMsg && (
                        <span className="auth-field-error">{errorMsg}</span>
                      )}
                    </div>

                    {/* 5. Password row */}
                    <div className="auth-field auth-field-password-login">
                      <label htmlFor="login-password" className="auth-label">
                        Password
                      </label>
                      <div className="auth-input-wrapper">
                        <input
                          id="login-password"
                          className={`auth-input auth-input-password ${invalidField === 'password' ? 'is-invalid' : ''}`}
                          type={showPassword ? 'text' : 'password'}
                          name="password"
                          value={formData.password}
                          onChange={handleChange}
                          autoComplete="current-password"
                          placeholder="Enter your password"
                          required
                          aria-invalid={invalidField === 'password' ? 'true' : 'false'}
                          disabled={submitting}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="auth-password-toggle"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          aria-pressed={showPassword}
                          disabled={submitting}
                        >
                          {showPassword ? (
                            <svg
                              width="20"
                              height="20"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                              <line x1="1" y1="1" x2="23" y2="23" />
                            </svg>
                          ) : (
                            <svg
                              width="20"
                              height="20"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          )}
                        </button>
                      </div>
                      {invalidField === 'password' && errorMsg && (
                        <span className="auth-field-error">{errorMsg}</span>
                      )}
                    </div>

                    {/* Remember me row & helper text */}
                    <div className="auth-remember-row">
                      <label className="auth-remember-label" htmlFor="login-remember">
                        <input
                          id="login-remember"
                          type="checkbox"
                          name="rememberMe"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          aria-describedby="login-remember-helper"
                          className="auth-remember-checkbox"
                          disabled={submitting}
                        />
                        <span className="auth-remember-text">Remember me</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setSuccessMsg('');
                          setErrorMsg(
                            'To reset your password, please contact admin@campus.edu or your department administrator.'
                          );
                        }}
                        className="auth-forgot-link"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <p id="login-remember-helper" className="auth-remember-helper">
                      {REMEMBER_ME_HELPER_TEXT}
                    </p>

                    {/* 6. Sign in button */}
                    <button
                      type="submit"
                      disabled={submitting}
                      className="auth-primary-btn"
                    >
                      {submitting ? 'Signing in...' : 'Sign in'}
                    </button>

                    {/* 7. Divider "or" */}
                    <div className="auth-divider">
                      <div className="auth-divider-line" />
                      <span className="auth-divider-text">or</span>
                      <div className="auth-divider-line" />
                    </div>

                    {/* 8. Continue with Google button */}
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={submitting || isGoogleLoading}
                      className="auth-google-btn"
                    >
                      <svg
                        className="size-[19px] shrink-0"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          fill="#4285F4"
                        />
                        <path
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          fill="#34A853"
                        />
                        <path
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                          fill="#FBBC05"
                        />
                        <path
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                          fill="#EA4335"
                        />
                      </svg>
                      <span>
                        {isGoogleLoading
                          ? 'Redirecting to Google...'
                          : 'Continue with Google'}
                      </span>
                    </button>

                    {/* 9. Don't have an account? Create an account (last, centered, space-6 above) */}
                    <p className="auth-switch-prompt">
                      Don&apos;t have an account yet?
                      <button
                        type="button"
                        onClick={() => handleSwitchMode('register')}
                        className="auth-switch-link"
                      >
                        Create an account
                      </button>
                    </p>
                  </>
                ) : (
                  /* ===================== REGISTER ORDER =====================
                     1. chip (above)
                     2. heading (above)
                     3. subtitle (above)
                     4. Full name
                     5. College email
                     6. Department
                     7. Password
                     8. Confirm password
                     9. Terms checkbox row
                     10. Create account button
                     11. Divider "or" + "Sign up with Google" button
                     12. "Already have an account? Sign in" link (last, centered, space-6 above)
                  */
                  <>
                    {/* 4. Full name */}
                    <div className="auth-field">
                      <label htmlFor="register-name" className="auth-label">
                        Full name
                      </label>
                      <input
                        id="register-name"
                        className={`auth-input ${invalidField === 'name' ? 'is-invalid' : ''}`}
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        autoComplete="name"
                        placeholder="Enter your full name"
                        required
                        aria-invalid={invalidField === 'name' ? 'true' : 'false'}
                        disabled={submitting}
                      />
                      {invalidField === 'name' && errorMsg && (
                        <span className="auth-field-error">{errorMsg}</span>
                      )}
                    </div>

                    {/* 5. College email */}
                    <div className="auth-field">
                      <label htmlFor="register-email" className="auth-label">
                        College email
                      </label>
                      <input
                        id="register-email"
                        className={`auth-input ${invalidField === 'email' ? 'is-invalid' : ''}`}
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        autoComplete="email"
                        placeholder="you@college.edu"
                        required
                        aria-invalid={invalidField === 'email' ? 'true' : 'false'}
                        disabled={submitting}
                      />
                      {invalidField === 'email' && errorMsg && (
                        <span className="auth-field-error">{errorMsg}</span>
                      )}
                    </div>

                    {/* 6. Department */}
                    <div className="auth-field">
                      <label htmlFor="register-dept" className="auth-label">
                        Department
                      </label>
                      <select
                        id="register-dept"
                        className="auth-input"
                        name="department"
                        value={formData.department}
                        onChange={handleChange}
                        autoComplete="organization"
                        required
                        aria-invalid={invalidField === 'department'}
                        disabled={submitting}
                      >
                        <option value="">Select your department</option>
                        {DEPARTMENTS.map((department) => (
                          <option key={department} value={department}>
                            {department}
                          </option>
                        ))}
                      </select>
                      {invalidField === 'department' && errorMsg && (
                        <span className="auth-field-error">{errorMsg}</span>
                      )}
                    </div>

                    <div className="auth-field">
                      <label htmlFor="register-year" className="auth-label">
                        Year of study
                      </label>
                      <select
                        id="register-year"
                        className="auth-input"
                        name="yearOfStudy"
                        value={formData.yearOfStudy}
                        onChange={handleChange}
                        required
                        aria-invalid={invalidField === 'yearOfStudy'}
                        disabled={submitting}
                      >
                        <option value="">Select your year</option>
                        {YEAR_OF_STUDY_OPTIONS.map((year) => (
                          <option key={year} value={year}>
                            {year === 'Postgraduate' ? year : `${year} year`}
                          </option>
                        ))}
                      </select>
                      {invalidField === 'yearOfStudy' && errorMsg && (
                        <span className="auth-field-error">{errorMsg}</span>
                      )}
                    </div>

                    {/* 6b. Campus Connect ID */}
                    <div className="auth-field">
                      <CampusConnectIdField
                        id="register-username"
                        required
                        value={formData.username}
                        onChange={(val) => {
                          if (invalidField === 'username') setInvalidField('');
                          setFormData((prev) => ({ ...prev, username: val }));
                        }}
                        availability={usernameAvailability}
                        disabled={submitting}
                        error={invalidField === 'username' ? errorMsg : ''}
                      />
                    </div>

                    {/* 7. Password */}
                    <div className="auth-field">
                      <label htmlFor="register-password" className="auth-label">
                        Password
                      </label>
                      <div className="auth-input-wrapper">
                        <input
                          id="register-password"
                          className={`auth-input auth-input-password ${invalidField === 'password' ? 'is-invalid' : ''}`}
                          type={showPassword ? 'text' : 'password'}
                          name="password"
                          value={formData.password}
                          onChange={handleChange}
                          autoComplete="new-password"
                          placeholder="Create a secure password"
                          required
                          aria-invalid={invalidField === 'password' ? 'true' : 'false'}
                          disabled={submitting}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="auth-password-toggle"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          aria-pressed={showPassword}
                          disabled={submitting}
                        >
                          {showPassword ? (
                            <svg
                              width="20"
                              height="20"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                              <line x1="1" y1="1" x2="23" y2="23" />
                            </svg>
                          ) : (
                            <svg
                              width="20"
                              height="20"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          )}
                        </button>
                      </div>
                      {invalidField === 'password' && errorMsg && (
                        <span className="auth-field-error">{errorMsg}</span>
                      )}
                    </div>

                    {/* 8. Confirm password (same eye toggle as password) */}
                    <div className="auth-field">
                      <label htmlFor="register-confirm-password" className="auth-label">
                        Confirm password
                      </label>
                      <div className="auth-input-wrapper">
                        <input
                          id="register-confirm-password"
                          className={`auth-input auth-input-password ${invalidField === 'confirmPassword' ? 'is-invalid' : ''}`}
                          type={showConfirmPassword ? 'text' : 'password'}
                          name="confirmPassword"
                          value={formData.confirmPassword}
                          onChange={handleChange}
                          autoComplete="new-password"
                          placeholder="Confirm your password"
                          required
                          aria-invalid={
                            invalidField === 'confirmPassword' ? 'true' : 'false'
                          }
                          disabled={submitting}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="auth-password-toggle"
                          aria-label={
                            showConfirmPassword
                              ? 'Hide confirm password'
                              : 'Show confirm password'
                          }
                          aria-pressed={showConfirmPassword}
                          disabled={submitting}
                        >
                          {showConfirmPassword ? (
                            <svg
                              width="20"
                              height="20"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                              <line x1="1" y1="1" x2="23" y2="23" />
                            </svg>
                          ) : (
                            <svg
                              width="20"
                              height="20"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          )}
                        </button>
                      </div>
                      {invalidField === 'confirmPassword' && errorMsg && (
                        <span className="auth-field-error">{errorMsg}</span>
                      )}
                    </div>

                    {/* 9. Terms checkbox row */}
                    <label className="auth-terms-row" htmlFor="terms">
                      <input
                        id="terms"
                        type="checkbox"
                        name="termsAccepted"
                        checked={formData.termsAccepted}
                        onChange={handleChange}
                        aria-label="Agree to the Terms of Service and Privacy Policy"
                        className="auth-terms-checkbox"
                        required
                      />
                      <span className="auth-terms-text">
                        I agree to the{' '}
                        <span className="auth-terms-link">Terms of Service</span> and{' '}
                        <span className="auth-terms-link">Privacy Policy</span>
                      </span>
                    </label>

                    {/* 10. Create account button */}
                    <button
                      type="submit"
                      disabled={submitting}
                      className="auth-primary-btn"
                    >
                      {submitting ? 'Creating account...' : 'Create account'}
                    </button>

                    {/* 11. Divider + Sign up with Google */}
                    <div className="auth-divider">
                      <div className="auth-divider-line" />
                      <span className="auth-divider-text">or</span>
                      <div className="auth-divider-line" />
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={submitting || isGoogleLoading}
                      className="auth-google-btn"
                    >
                      <svg
                        className="size-[19px] shrink-0"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          fill="#4285F4"
                        />
                        <path
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          fill="#34A853"
                        />
                        <path
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                          fill="#FBBC05"
                        />
                        <path
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                          fill="#EA4335"
                        />
                      </svg>
                      <span>
                        {isGoogleLoading
                          ? 'Redirecting to Google...'
                          : 'Sign up with Google'}
                      </span>
                    </button>

                    {/* 12. Already have an account? Sign in (last, centered, space-6 above) */}
                    <p className="auth-switch-prompt">
                      Already have an account?
                      <button
                        type="button"
                        onClick={() => handleSwitchMode('login')}
                        className="auth-switch-link"
                      >
                        Sign in
                      </button>
                    </p>
                  </>
                )}
              </form>
            </div>
          </div>
        </div>
      </main>

      {/* ===================== FOOTER ON AUTH PAGES ===================== */}
      <footer className="auth-footer">
        <div className="auth-container auth-footer-container">
          <div className="auth-footer-brand">
            <div className="bg-[#16766d] flex items-center justify-center rounded-[100px] size-[30px]">
              <img alt="" className="size-[25px]" src={imgCampusEmblemGlyph1} />
            </div>
            <p className="auth-footer-brand-name font-bold text-[#174c49] text-[15px] m-0">
              Campus Connect
            </p>
          </div>

          <div className="auth-footer-links">
            <span className="auth-footer-link">Privacy Policy</span>
            <div className="bg-[#d2dfda] h-[18px] w-px" />
            <span className="auth-footer-link">Terms of Service</span>
            <div className="bg-[#d2dfda] h-[18px] w-px" />
            <span className="auth-footer-link">Help</span>
          </div>

          <div className="auth-footer-socials">
            <img
              alt="Social"
              className="size-[17px] opacity-70 hover:opacity-100 cursor-pointer"
              src={imgSymbol6}
            />
            <img
              alt="Social"
              className="size-[17px] opacity-70 hover:opacity-100 cursor-pointer"
              src={imgSymbol7}
            />
            <img
              alt="Social"
              className="size-[17px] opacity-70 hover:opacity-100 cursor-pointer"
              src={imgSymbol8}
            />
            <img
              alt="Social"
              className="size-[17px] opacity-70 hover:opacity-100 cursor-pointer"
              src={imgSymbol9}
            />
          </div>
        </div>
      </footer>
    </div>
  );
}
