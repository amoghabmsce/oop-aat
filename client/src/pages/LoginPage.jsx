import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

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

export default function LoginPage() {
  const { user, isAuthenticated, login, register, logout, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/';

  // Toggle between 'register' and 'login'
  const [mode, setMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [invalidField, setInvalidField] = useState('');

  // Auto redirect if already authenticated
  React.useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  // Read any error messages passed back from OAuth callback
  React.useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlMessage = params.get('message');
    const urlError = params.get('error');
    if (urlMessage) {
      setErrorMsg(urlMessage);
    } else if (urlError) {
      setErrorMsg(urlError);
    }
  }, [location.search]);

  // Handle Google OAuth 2.0 flow
  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setIsGoogleLoading(true);

    try {
      if (typeof signInWithGoogle === 'function') {
        await signInWithGoogle();
      } else {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
        window.location.href = `${apiUrl}/auth/google`;
      }
    } catch (err) {
      setIsGoogleLoading(false);
      setErrorMsg(err.message || 'Failed to initiate Google sign in.');
    }
  };

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    department: '',
    termsAccepted: false,
  });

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
      if (!formData.email.trim()) {
        setErrorMsg('Please enter your college email.');
        setInvalidField('email');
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
          password: formData.password,
          department: formData.department,
        });
        setSuccessMsg('Account created successfully! Welcome to Campus Connect.');
        setTimeout(() => navigate(from, { replace: true }), 700);
      } catch (err) {
        setErrorMsg(err.message || 'Registration failed. Email may already be in use.');
        setInvalidField('email');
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
        });
        setSuccessMsg('Welcome back! Redirecting...');
        setTimeout(() => navigate(from, { replace: true }), 700);
      } catch (err) {
        setErrorMsg(err.message || 'Invalid email or password.');
        setInvalidField('password');
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <div
      className="bg-[#fafbf5] content-stretch flex flex-col items-start relative size-full min-h-screen"
      data-node-id="22:3270"
      data-name="Prototype 05 · Campus Atlas · Teal & Sky"
    >
      {/* ===================== HEADER ===================== */}
      <header
        className="border-[#d2dfda] border-b border-solid content-stretch flex h-[80px] items-center overflow-clip px-[40px] md:px-[85px] relative shrink-0 w-full bg-[#fafbf5] z-10"
        data-node-id="22:3271"
        data-name="Header"
      >
        <div
          className="content-stretch flex items-start overflow-clip relative shrink-0 w-[355px]"
          data-node-id="22:3272"
          data-name="Brand region"
        >
          <Link
            to="/"
            className="content-stretch flex gap-[12px] items-center overflow-clip relative shrink-0 no-underline"
            data-node-id="22:3273"
            data-name="Campus Connect identity"
          >
            <div
              className="bg-[#16766d] content-stretch flex items-center justify-center overflow-clip relative rounded-[100px] shrink-0 size-[36px]"
              data-node-id="22:3274"
              data-name="Campus emblem"
            >
              <div
                className="relative shrink-0 size-[29px]"
                data-node-id="22:3275"
                data-name="Campus emblem glyph"
              >
                <img
                  alt="Campus Emblem"
                  className="absolute block inset-0 max-w-none size-full"
                  src={imgCampusEmblemGlyph}
                />
              </div>
            </div>
            <p
              className="[word-break:break-word] font-['Lora:Bold'] font-bold leading-[normal] relative shrink-0 text-[#174c49] text-[21px] whitespace-nowrap m-0"
              data-node-id="22:3277"
            >
              Campus Connect
            </p>
          </Link>
        </div>

        <nav
          className="[word-break:break-word] content-stretch flex font-['Inter:Regular'] font-normal gap-[30px] md:gap-[40px] items-center leading-[normal] not-italic overflow-clip relative shrink-0 text-[#174c49] text-[13px] whitespace-nowrap"
          data-node-id="22:3278"
          data-name="Navigation"
        >
          <Link
            className="relative shrink-0 hover:text-[#16766d] no-underline text-[#174c49]"
            to="/"
          >
            Home
          </Link>
          <Link
            className="relative shrink-0 hover:text-[#16766d] no-underline text-[#174c49]"
            to="/skills"
          >
            Skill Share
          </Link>
          <Link
            className="relative shrink-0 hover:text-[#16766d] no-underline text-[#174c49]"
            to="/hackathon"
          >
            Hackathons
          </Link>
          <Link
            className="relative shrink-0 hover:text-[#16766d] no-underline text-[#174c49]"
            to="/profile"
          >
            Profile
          </Link>
        </nav>

        <div
          className="flex-[1_0_0] h-px min-w-px relative"
          data-name="Navigation breathing room"
        />

        <div
          className="content-stretch flex gap-[16px] items-center overflow-clip relative shrink-0"
          data-node-id="22:3286"
          data-name="Existing member"
        >
          {isAuthenticated && user ? (
            <div className="flex items-center gap-[12px]">
              <span className="text-[12px] font-['Inter:Medium'] text-[#174c49]">
                Signed in as <strong>{user.name}</strong> ({user.role})
              </span>
              <button
                type="button"
                onClick={logout}
                className="border border-[#16766d] border-solid flex h-[36px] items-center px-[14px] rounded-[8px] transition-colors hover:bg-[#e3f1e7] text-[#16766d] text-[13px] font-['Inter:Medium']"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <>
              <p className="[word-break:break-word] font-['Inter:Regular'] font-normal leading-[normal] not-italic relative shrink-0 text-[#174c49] text-[11px] whitespace-nowrap m-0 hidden sm:block">
                {mode === 'register' ? 'Already have an account?' : 'Need a new account?'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'register' ? 'login' : 'register');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className="border border-[#16766d] border-solid content-stretch flex h-[36px] items-center overflow-clip px-[14px] relative rounded-[8px] shrink-0 transition-colors hover:bg-[#e3f1e7] bg-transparent cursor-pointer"
                data-name="Sign in"
              >
                <p className="font-['Inter:Medium'] font-medium leading-[normal] not-italic relative shrink-0 text-[#16766d] text-[13px] whitespace-nowrap m-0">
                  {mode === 'register' ? 'Sign In' : 'Create Account'}
                </p>
              </button>
            </>
          )}
        </div>
      </header>

      {/* ===================== MAIN CONTENT ===================== */}
      <main
        className="content-stretch flex flex-col lg:flex-row gap-[40px] items-start justify-center overflow-visible px-[20px] md:px-[60px] lg:px-[85px] py-[39px] pb-[64px] relative shrink-0 w-full max-w-[1440px] mx-auto"
        data-node-id="22:3290"
        data-name="Signup content"
      >
        {/* Left Side: Illustrated Campus Atlas & Community Message */}
        <div
          className="content-stretch flex flex-col gap-[38px] items-start relative shrink-0 w-full lg:w-[690px]"
          data-node-id="22:3291"
          data-name="Campus community"
        >
          {/* Atlas Map Visual Container */}
          <div
            className="hidden lg:block bg-[#edf6f8] border border-[#d3e6e8] border-solid h-[472px] overflow-hidden relative rounded-[12px] shrink-0 w-full shadow-[0px_4px_16px_rgba(23,76,73,0.06)]"
            data-node-id="22:3292"
            data-name="Illustrated campus atlas"
          >
            {/* Grid lines */}
            {[
              684, 644, 604, 564, 524, 484, 444, 404, 364, 324, 284, 244, 204, 164, 124,
              84, 44, 4,
            ].map((leftPos) => (
              <div
                key={`v-${leftPos}`}
                className="absolute bg-[#dceaed] h-[472px] top-[-1px] w-px pointer-events-none"
                style={{ left: `${leftPos}px` }}
              />
            ))}
            {[447, 407, 367, 327, 287, 247, 207, 167, 127, 87, 47, 7].map((topPos) => (
              <div
                key={`h-${topPos}`}
                className="absolute bg-[#dceaed] h-px left-[-1px] w-[690px] pointer-events-none"
                style={{ top: `${topPos}px` }}
              />
            ))}

            <p className="absolute font-['Inter:Semi_Bold'] font-semibold leading-[normal] left-[25px] text-[#174c49] text-[10px] top-[23px] whitespace-nowrap m-0">
              THE CAMPUS ATLAS
            </p>
            <p className="absolute font-['Inter:Regular'] font-normal leading-[normal] left-[25px] text-[#697f7d] text-[9px] top-[42px] whitespace-nowrap m-0">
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
              <img alt="" className="block max-w-none size-full" src={imgWaterRipples} />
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
              <img alt="" className="block max-w-none size-full" src={imgCampusTree} />
            </div>
            <div className="absolute h-[54px] left-[154px] top-[155px] w-[28px] pointer-events-none">
              <img alt="" className="block max-w-none size-full" src={imgCampusTree} />
            </div>
            <div className="absolute h-[40px] left-[88px] top-[209px] w-[20px] pointer-events-none">
              <img alt="" className="block max-w-none size-full" src={imgCampusTree1} />
            </div>
            <div className="absolute h-[54px] left-[228px] top-[299px] w-[28px] pointer-events-none">
              <img alt="" className="block max-w-none size-full" src={imgCampusTree} />
            </div>
            <div className="absolute h-[54px] left-[251px] top-[286px] w-[28px] pointer-events-none">
              <img alt="" className="block max-w-none size-full" src={imgCampusTree} />
            </div>
            <div className="absolute h-[40px] left-[553px] top-[219px] w-[20px] pointer-events-none">
              <img alt="" className="block max-w-none size-full" src={imgCampusTree1} />
            </div>
            <div className="absolute h-[54px] left-[531px] top-[208px] w-[28px] pointer-events-none">
              <img alt="" className="block max-w-none size-full" src={imgCampusTree} />
            </div>
            <div className="absolute h-[54px] left-[349px] top-[144px] w-[28px] pointer-events-none">
              <img alt="" className="block max-w-none size-full" src={imgCampusTree} />
            </div>
            <div className="absolute h-[40px] left-[320px] top-[127px] w-[20px] pointer-events-none">
              <img alt="" className="block max-w-none size-full" src={imgCampusTree1} />
            </div>

            {/* Destination Labels */}
            <div className="absolute bg-[#fffef8] border border-[#c7dad4] border-solid flex gap-[6px] h-[32px] items-center left-[173px] px-[10px] rounded-[6px] shadow-[0px_4px_5px_0px_rgba(23,76,73,0.04)] top-[84px]">
              <img alt="" className="size-[14px]" src={imgBookOpen} />
              <p className="font-['Inter:Semi_Bold'] font-semibold text-[#174c49] text-[10px] m-0">
                Study
              </p>
            </div>
            <div className="absolute bg-[#fffef8] border border-[#c7dad4] border-solid flex gap-[6px] h-[32px] items-center left-[451px] px-[10px] rounded-[6px] shadow-[0px_4px_5px_0px_rgba(23,76,73,0.04)] top-[122px]">
              <img alt="" className="size-[14px]" src={imgUsersRound} />
              <p className="font-['Inter:Semi_Bold'] font-semibold text-[#174c49] text-[10px] m-0">
                Clubs
              </p>
            </div>
            <div className="absolute bg-[#fffef8] border border-[#c7dad4] border-solid flex gap-[6px] h-[32px] items-center left-[344px] px-[10px] rounded-[6px] shadow-[0px_4px_5px_0px_rgba(23,76,73,0.04)] top-[369px]">
              <img alt="" className="size-[14px]" src={imgCalendarDays} />
              <p className="font-['Inter:Semi_Bold'] font-semibold text-[#174c49] text-[10px] m-0">
                Events
              </p>
            </div>
            <div className="absolute bg-[#fffef8] border border-[#c7dad4] border-solid flex gap-[6px] h-[32px] items-center left-[64px] px-[10px] rounded-[6px] shadow-[0px_4px_5px_0px_rgba(23,76,73,0.04)] top-[337px]">
              <img alt="" className="size-[14px]" src={imgMessagesSquare} />
              <p className="font-['Inter:Semi_Bold'] font-semibold text-[#174c49] text-[10px] m-0">
                Conversations
              </p>
            </div>

            {/* You Are Here Marker */}
            <div className="absolute h-[64px] left-[314px] top-[208px] w-[46px] pointer-events-none">
              <img alt="" className="block max-w-none size-full" src={imgYouAreHerePin} />
            </div>
            <div className="absolute bg-[#16766d] flex h-[23px] items-center left-[282px] px-[9px] rounded-[100px] top-[272px] shadow-sm">
              <p className="font-['Inter:Bold'] font-bold text-[8px] text-white whitespace-nowrap m-0">
                YOUR NEXT CHAPTER
              </p>
            </div>

            {/* Compass */}
            <div className="absolute h-[68px] left-[598px] top-[25px] w-[54px] pointer-events-none">
              <p className="absolute font-['Inter:Semi_Bold'] font-semibold left-[23px] text-[#174c49] text-[9px] top-0 m-0">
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
                <p className="font-['Inter:Regular'] text-[#174c49] text-[9px] m-0">
                  Places to belong
                </p>
              </div>
              <div className="flex gap-[6px] items-center">
                <div className="bg-[#6b9e89] h-[2px] w-[17px]" />
                <p className="font-['Inter:Regular'] text-[#174c49] text-[9px] m-0">
                  Paths to connect
                </p>
              </div>
            </div>
            <p className="absolute font-['Inter:Regular'] left-[487px] text-[#174c49] text-[9px] top-[432px] m-0">
              EXPLORE. CONNECT. BELONG.
            </p>
          </div>

          {/* Community Message */}
          <div className="flex flex-col gap-[14px] items-start pl-[8px] w-full">
            <div className="font-['Lora:Bold'] font-bold text-[#174c49] text-[38px] md:text-[54px] leading-tight">
              <p className="mb-0">Your campus.</p>
              <p className="m-0">Your community.</p>
            </div>
            <div className="font-['Inter:Regular'] text-[#697f7d] text-[18px] md:text-[20px] leading-relaxed">
              <p className="mb-0">Discover people, join clubs, and stay connected</p>
              <p className="m-0">to everything happening on campus.</p>
            </div>
            <div className="flex items-start">
              <div className="bg-[#16766d] h-[5px] w-[60px]" />
              <div className="bg-[#bce3f2] h-[5px] w-[60px]" />
              <div className="bg-[#16766d] h-[5px] w-[60px]" />
            </div>
          </div>
        </div>

        {/* Right Side: Account Panel */}
        <div className="bg-white border border-[#d2dfda] border-solid flex flex-col items-start pb-[36px] pt-[35px] px-[28px] md:px-[42px] relative rounded-[12px] shadow-[0px_6px_26px_0px_rgba(84,45,40,0.03)] shrink-0 w-full max-w-[500px] lg:max-w-none lg:w-[600px] mx-auto lg:mx-0">
          {/* Welcome Header */}
          <div className="flex flex-col gap-[12px] items-start w-full">
            <div className="bg-[#e3f1e7] flex gap-[8px] h-[29px] items-center px-[12px] rounded-[100px] shrink-0">
              <img alt="" className="size-[15px]" src={imgSymbol} />
              <p className="font-['Inter:Medium'] font-medium text-[#174c49] text-[11px] m-0">
                {mode === 'register' ? 'Join Campus Connect' : 'Welcome Back'}
              </p>
            </div>
            <div className="flex flex-col gap-[6px] items-start w-full">
              <h2 className="font-['Lora:Bold'] font-bold leading-[38px] md:leading-[41px] text-[#174c49] text-[28px] md:text-[33px] m-0">
                {mode === 'register' ? 'Create your account' : 'Sign in to your account'}
              </h2>
              <p className="font-['Inter:Regular'] text-[#697f7d] text-[15px] md:text-[16px] m-0">
                {mode === 'register'
                  ? 'Be a part of a more connected campus.'
                  : 'Access your campus collaboration & skill-sharing network.'}
              </p>
            </div>
          </div>

          {/* Feedback Alerts */}
          {errorMsg && (
            <div className="w-full mt-[16px] p-[12px] rounded-[8px] bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] text-[13px] flex items-center gap-[8px]">
              <span className="font-bold">Error:</span> {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="w-full mt-[16px] p-[12px] rounded-[8px] bg-[#f0fdf4] border border-[#bbf7d0] text-[#15803d] text-[13px] flex items-center gap-[8px]">
              <span className="font-bold">Success:</span> {successMsg}
            </div>
          )}

          {/* Form */}
          <form
            onSubmit={handleAuthSubmit}
            className="flex flex-col gap-[20px] items-start pt-[20px] w-full"
          >
            {/* If Register: Full Name */}
            {mode === 'register' && (
              <div className="flex flex-col gap-[8px] items-start w-full">
                <label className="font-['Inter:Semi_Bold'] font-semibold text-[#174c49] text-[14px]">
                  Full name
                </label>
                <input
                  className={`border ${invalidField === 'name' ? 'border-[#b3261e] focus:border-[#b3261e] focus:shadow-[0_0_0_2px_#ffffff,0_0_0_4px_#b3261e]' : 'border-[#7a9692] focus:border-[#16766d] focus:shadow-[0_0_0_2px_#ffffff,0_0_0_4px_#16766d]'} border-solid h-[48px] px-[16px] rounded-[8px] w-full bg-white text-[#174c49] text-[14px] font-['Inter:Regular'] outline-none placeholder:text-[#5b7270] transition-all`}
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  autoComplete="name"
                  placeholder="Enter your full name"
                  required
                  aria-invalid={invalidField === 'name' ? 'true' : 'false'}
                  disabled={submitting}
                />
              </div>
            )}

            {/* Email Field */}
            <div className="flex flex-col gap-[8px] items-start w-full">
              <label className="font-['Inter:Semi_Bold'] font-semibold text-[#174c49] text-[14px]">
                College email
              </label>
              <input
                className={`border ${invalidField === 'email' ? 'border-[#b3261e] focus:border-[#b3261e] focus:shadow-[0_0_0_2px_#ffffff,0_0_0_4px_#b3261e]' : 'border-[#7a9692] focus:border-[#16766d] focus:shadow-[0_0_0_2px_#ffffff,0_0_0_4px_#16766d]'} border-solid h-[48px] px-[16px] rounded-[8px] w-full bg-white text-[#174c49] text-[14px] font-['Inter:Regular'] outline-none placeholder:text-[#5b7270] transition-all`}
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
            </div>

            {/* Department (Register Only) */}
            {mode === 'register' && (
              <div className="flex flex-col gap-[8px] items-start w-full">
                <label className="font-['Inter:Semi_Bold'] font-semibold text-[#174c49] text-[14px]">
                  Department
                </label>
                <input
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  className="border border-[#7a9692] border-solid h-[48px] px-[16px] rounded-[8px] w-full bg-white text-[#174c49] text-[14px] font-['Inter:Regular'] outline-none focus:border-[#16766d] focus:shadow-[0_0_0_2px_#ffffff,0_0_0_4px_#16766d] placeholder:text-[#5b7270] transition-all"
                  placeholder="e.g. Computer Science"
                  disabled={submitting}
                />
              </div>
            )}

            {/* Password */}
            <div className="flex flex-col gap-[8px] items-start w-full">
              <div className="flex justify-between items-center w-full">
                <label className="font-['Inter:Semi_Bold'] font-semibold text-[#174c49] text-[14px]">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSuccessMsg('');
                      setErrorMsg(
                        'To reset your password, please contact admin@campus.edu or your department administrator.'
                      );
                    }}
                    className="text-[12px] text-[#16766d] hover:underline bg-transparent border-none p-0 cursor-pointer min-h-[44px] flex items-center focus:outline-none focus:shadow-[0_0_0_2px_#ffffff,0_0_0_4px_#16766d] rounded-[4px]"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative w-full">
                <input
                  className={`border ${invalidField === 'password' ? 'border-[#b3261e] focus:border-[#b3261e] focus:shadow-[0_0_0_2px_#ffffff,0_0_0_4px_#b3261e]' : 'border-[#7a9692] focus:border-[#16766d] focus:shadow-[0_0_0_2px_#ffffff,0_0_0_4px_#16766d]'} border-solid h-[48px] pl-[16px] pr-[48px] rounded-[8px] w-full bg-white text-[#174c49] text-[14px] font-['Inter:Regular'] outline-none placeholder:text-[#5b7270] transition-all`}
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  placeholder={
                    mode === 'register'
                      ? 'Create a secure password'
                      : 'Enter your password'
                  }
                  required
                  aria-invalid={invalidField === 'password' ? 'true' : 'false'}
                  disabled={submitting}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-[2px] top-1/2 -translate-y-1/2 bg-transparent border-none cursor-pointer flex items-center justify-center size-[44px] text-[#5b7270] hover:text-[#174c49] rounded-[4px] focus:outline-none focus:shadow-[0_0_0_2px_#ffffff,0_0_0_4px_#16766d]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  disabled={submitting}
                >
                  {showPassword ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password (Register Only) */}
            {mode === 'register' && (
              <div className="flex flex-col gap-[8px] items-start w-full">
                <label className="font-['Inter:Semi_Bold'] font-semibold text-[#174c49] text-[14px]">
                  Confirm password
                </label>
                <div className="relative w-full">
                  <input
                    className={`border ${invalidField === 'confirmPassword' ? 'border-[#b3261e] focus:border-[#b3261e] focus:shadow-[0_0_0_2px_#ffffff,0_0_0_4px_#b3261e]' : 'border-[#7a9692] focus:border-[#16766d] focus:shadow-[0_0_0_2px_#ffffff,0_0_0_4px_#16766d]'} border-solid h-[48px] pl-[16px] pr-[48px] rounded-[8px] w-full bg-white text-[#174c49] text-[14px] font-['Inter:Regular'] outline-none placeholder:text-[#5b7270] transition-all`}
                    type={showPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                    placeholder="Confirm your password"
                    required
                    aria-invalid={invalidField === 'confirmPassword' ? 'true' : 'false'}
                    disabled={submitting}
                  />
                </div>
              </div>
            )}

            {/* Terms Agreement (Register Only) */}
            {mode === 'register' && (
              <div
                className="flex gap-[10px] items-center pt-[6px] w-full"
                data-name="Terms agreement"
              >
                <input
                  id="terms"
                  type="checkbox"
                  name="termsAccepted"
                  checked={formData.termsAccepted}
                  onChange={handleChange}
                  aria-label="Agree to the Terms of Service and Privacy Policy"
                  className="accent-[#16766d] size-[18px] cursor-pointer"
                  required
                />
                <label
                  htmlFor="terms"
                  className="font-['Inter:Regular'] text-[#697f7d] text-[12px] cursor-pointer m-0"
                >
                  <span>I agree to the </span>
                  <span className="text-[#16766d] underline font-medium">
                    Terms of Service
                  </span>
                  <span> and </span>
                  <span className="text-[#16766d] underline font-medium">
                    Privacy Policy
                  </span>
                </label>
              </div>
            )}

            {/* Action Button */}
            <div
              className="flex flex-col items-start pt-[4px] w-full"
              data-name="Create account action"
            >
              <button
                type="submit"
                disabled={submitting}
                className="bg-[#16766d] flex gap-[8px] h-[48px] items-center justify-center rounded-[10px] w-full transition-all hover:bg-[#115f58] hover:-translate-y-[1px] hover:shadow-[0_6px_16px_rgba(22,118,109,0.24)] active:translate-y-0 active:scale-[0.99] text-white cursor-pointer border-none shadow-sm disabled:opacity-60"
                data-name="Create account"
              >
                <span className="font-['Inter:Semi_Bold'] font-semibold text-[15px]">
                  {submitting
                    ? 'Processing...'
                    : mode === 'register'
                      ? 'Create account'
                      : 'Sign in'}
                </span>
              </button>
            </div>

            {/* Switch Mode Prompt */}
            <div
              className="flex flex-col items-center w-full pt-[4px]"
              data-name="Existing account action"
            >
              <p className="font-['Inter:Regular'] text-[#697f7d] text-[13px] m-0">
                <span>
                  {mode === 'register'
                    ? 'Already have an account? '
                    : "Don't have an account yet? "}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'register' ? 'login' : 'register');
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className="font-['Inter:Medium'] font-medium text-[#16766d] underline bg-transparent border-none p-0 cursor-pointer text-[13px] min-h-[44px] focus:outline-none focus:shadow-[0_0_0_2px_#ffffff,0_0_0_4px_#16766d] rounded-[4px]"
                >
                  {mode === 'register' ? 'Sign in' : 'Create an account'}
                </button>
              </p>
            </div>

            {/* Divider */}
            <div className="flex gap-[14px] items-center w-full">
              <div className="bg-[#d2dfda] flex-1 h-px" />
              <p className="font-['Inter:Regular'] text-[#697f7d] text-[12px] m-0">or</p>
              <div className="bg-[#d2dfda] flex-1 h-px" />
            </div>

            {/* Google Sign-In at Bottom */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={submitting || isGoogleLoading}
              className="border border-[#7a9692] border-solid flex h-[48px] items-center justify-center gap-[12px] px-[16px] rounded-[8px] w-full bg-white hover:bg-[#eaf5ed] hover:border-[#16766d] transition-all cursor-pointer disabled:opacity-60 focus:outline-none focus:shadow-[0_0_0_2px_#ffffff,0_0_0_4px_#16766d]"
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
              <span className="font-['Inter:Medium'] font-medium text-[#174c49] text-[14px]">
                {isGoogleLoading
                  ? 'Redirecting to Google...'
                  : mode === 'register'
                    ? 'Sign up with Google'
                    : 'Continue with Google'}
              </span>
            </button>
          </form>
        </div>
      </main>

      {/* ===================== FOOTER ===================== */}
      <footer
        className="border-[#d2dfda] border-solid border-t flex flex-col md:flex-row h-auto md:h-[86px] items-center justify-between px-[40px] md:px-[85px] py-[20px] md:py-0 relative shrink-0 w-full mt-auto bg-[#fafbf5] gap-[16px]"
        data-node-id="22:3506"
        data-name="Footer"
      >
        <div className="flex gap-[11px] items-center" data-name="Campus Connect identity">
          <div className="bg-[#16766d] flex items-center justify-center rounded-[100px] size-[30px]">
            <img alt="" className="size-[25px]" src={imgCampusEmblemGlyph1} />
          </div>
          <p className="font-['Lora:Bold'] font-bold text-[#174c49] text-[15px] m-0">
            Campus Connect
          </p>
        </div>

        <div
          className="flex gap-[20px] md:gap-[31px] items-center text-[#174c49] text-[12px] font-['Inter:Regular']"
          data-name="Footer links"
        >
          <span className="hover:text-[#16766d] cursor-pointer">Privacy Policy</span>
          <div className="bg-[#d2dfda] h-[18px] w-px" />
          <span className="hover:text-[#16766d] cursor-pointer">Terms of Service</span>
          <div className="bg-[#d2dfda] h-[18px] w-px" />
          <span className="hover:text-[#16766d] cursor-pointer">Help</span>
        </div>

        <div
          className="flex gap-[20px] md:gap-[26px] items-center"
          data-name="Social links"
        >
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
      </footer>
    </div>
  );
}
