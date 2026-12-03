import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

if (process.env.MONGO_URI?.startsWith('mongodb+srv://')) {
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  } catch {}
}

import mongoose from 'mongoose';
import User from '../src/models/User.js';
import TeamPost from '../src/models/TeamPost.js';
import TeamMember from '../src/models/TeamMember.js';
import TeamHistory from '../src/models/TeamHistory.js';
import SkillPost from '../src/models/SkillPost.js';
import SkillRequest from '../src/models/SkillRequest.js';
import SkillSession from '../src/models/SkillSession.js';
import Notification from '../src/models/Notification.js';
import SuggestionDismissal from '../src/models/SuggestionDismissal.js';
import { getTodayInCampusTz } from '../src/config/campus.js';

function addDays(isoDateStr, days) {
  const d = new Date(isoDateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

async function run() {
  if (process.env.NODE_ENV === 'production') {
    console.error('ERROR: Refusing to run demo seed in production.');
    process.exit(1);
  }

  if (!process.argv.includes('--yes')) {
    console.error('ERROR: You must pass --yes flag to confirm seeding demo data.');
    console.error('Usage: npm run seed:demo -- --yes');
    process.exit(1);
  }

  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('ERROR: MONGO_URI is missing from environment.');
    process.exit(1);
  }

  // Print only database host name, never credentials
  try {
    const parsed = new URL(
      uri.replace('mongodb+srv://', 'https://').replace('mongodb://', 'http://')
    );
    console.log(`[Demo Seed] Connected to database host: ${parsed.host}`);
  } catch {
    console.log('[Demo Seed] Connected to database.');
  }

  await mongoose.connect(uri);

  const demoEmail =
    process.env.DEMO_USER_EMAIL ||
    (process.env.ADMIN_EMAILS ? process.env.ADMIN_EMAILS.split(',')[0].trim() : null);

  if (!demoEmail) {
    console.error('ERROR: DEMO_USER_EMAIL is not set in environment.');
    process.exit(1);
  }

  const presenter = await User.findOne({ email: demoEmail.toLowerCase().trim() });
  if (!presenter) {
    console.error(
      `ERROR: Presenter user with email "${demoEmail}" was not found in the database. Please sign up first or configure DEMO_USER_EMAIL in server/.env.`
    );
    process.exit(1);
  }

  console.log(`[Demo Seed] Presenter found: ${presenter.name} (${presenter.email})`);

  if (process.argv.includes('--presenter-skills')) {
    presenter.skillsITeach = ['React', 'Git'];
    presenter.skillsIWantToLearn = ['Python', 'Figma'];
    await presenter.save();
    console.log(
      '[Demo Seed] Configured presenter skills: teach [React, Git], learn [Python, Figma]'
    );
  }

  // 1. Create or retrieve 8 fictional students (@demo.invalid)
  const fictionalProfiles = [
    {
      name: 'Aarav Sharma',
      email: 'aarav.sharma@demo.invalid',
      department: 'Computer Science',
      yearOfStudy: '3rd',
      skillsITeach: ['React', 'TypeScript', 'Node.js'],
      skillsToShare: ['React', 'GraphQL'],
    },
    {
      name: 'Diya Patel',
      username: 'diya_patel',
      email: 'diya.patel@demo.invalid',
      department: 'Information Science',
      yearOfStudy: '2nd',
      skillsITeach: ['Figma', 'UI/UX', 'CSS'],
      skillsToShare: ['Figma', 'User Research'],
    },
    {
      name: 'Rohan Rao',
      username: 'rohan_rao',
      email: 'rohan.rao@demo.invalid',
      department: 'Electronics & Comm',
      yearOfStudy: '4th',
      skillsITeach: ['Embedded C', 'IoT', 'Python'],
      skillsToShare: ['Microcontrollers', 'C++'],
    },
    {
      name: 'Ananya Iyer',
      username: 'ananya_iyer',
      email: 'ananya.iyer@demo.invalid',
      department: 'Data Science',
      yearOfStudy: '1st',
      skillsITeach: ['Python', 'SQL', 'Data Analytics'],
      skillsToShare: ['Statistics', 'Tableau'],
    },
    {
      name: 'Vikram Singh',
      username: 'vikram_singh',
      email: 'vikram.singh@demo.invalid',
      department: 'Mechanical',
      yearOfStudy: '3rd',
      skillsITeach: ['CAD', 'Robotics', 'MATLAB'],
      skillsToShare: ['3D Printing', 'ROS'],
    },
    {
      name: 'Sneha Kulkarni',
      username: 'sneha_kulkarni',
      email: 'sneha.kulkarni@demo.invalid',
      department: 'Artificial Intelligence',
      yearOfStudy: '2nd',
      skillsITeach: ['PyTorch', 'Machine Learning', 'OpenCV'],
      skillsToShare: ['Deep Learning', 'Computer Vision'],
    },
    {
      name: 'Karthik N',
      username: 'karthik_n',
      email: 'karthik.n@demo.invalid',
      department: 'Computer Science',
      yearOfStudy: '4th',
      skillsITeach: ['Go', 'Docker', 'Kubernetes'],
      skillsToShare: ['Cloud Architecture', 'DevOps'],
    },
    {
      name: 'Pooja Deshmukh',
      username: 'pooja_deshmukh',
      email: 'pooja.deshmukh@demo.invalid',
      department: 'Biotechnology',
      yearOfStudy: '3rd',
      skillsITeach: ['Bioinformatics', 'Python', 'Genomics'],
      skillsToShare: ['Data Mining', 'R'],
    },
  ];

  const demoUsers = [];
  for (const prof of fictionalProfiles) {
    let u = await User.findOne({ email: prof.email });
    if (!u) {
      u = await User.create({
        ...prof,
        password: 'demo-password-never-used',
        status: 'active',
        role: 'student',
        emailVerified: true,
      });
    } else {
      u.name = prof.name;
      if (!u.username && prof.username) u.username = prof.username;
      u.department = prof.department;
      u.yearOfStudy = prof.yearOfStudy;
      u.skillsITeach = prof.skillsITeach;
      u.skillsToShare = prof.skillsToShare;
      u.emailVerified = true;
      u.status = 'active';
      await u.save();
    }
    demoUsers.push(u);
  }

  const [uAarav, uDiya, uRohan, uAnanya, uVikram, uSneha, uKarthik, uPooja] = demoUsers;

  // 2. Remove previous demo posts and member rows to ensure idempotency
  const existingDemoPosts = await TeamPost.find({ title: { $regex: /^\[Demo\]/ } });
  const demoPostIds = existingDemoPosts.map((p) => p._id);
  await TeamMember.deleteMany({ post_id: { $in: demoPostIds } });
  await TeamPost.deleteMany({ _id: { $in: demoPostIds } });

  const allUserIds = [presenter._id, ...demoUsers.map((u) => u._id)];
  await Notification.deleteMany({ user_id: { $in: allUserIds } });
  await SuggestionDismissal.deleteMany({ user_id: presenter._id });

  const today = getTodayInCampusTz();

  // Helper to create post with members
  async function createDemoPost({
    host,
    eventName,
    eventDays,
    location,
    title,
    description,
    roles,
    skills,
    teamSize,
    applyDays,
    category = 'project',
    tagline = '',
    progressSoFar = '',
    nextMilestone = '',
    eventMode = 'campus',
    eventModeNote = '',
    prizePool = '',
    perksNote = '',
    projectLink = '',
    hostRole = '',
    status = 'open',
    members = [],
    pending = [],
    declined = [],
  }) {
    const post = await TeamPost.create({
      host_id: host._id,
      event_name: eventName,
      event_date: addDays(today, eventDays),
      event_location: location,
      title: `[Demo] ${title}`,
      description,
      roles,
      skills,
      team_size: teamSize,
      apply_by: addDays(today, applyDays),
      category,
      tagline,
      progress_so_far: progressSoFar,
      next_milestone: nextMilestone,
      event_mode: eventMode,
      event_mode_note: eventModeNote,
      prize_pool: prizePool,
      perks_note: perksNote,
      project_link: projectLink,
      host_role: hostRole,
      status,
    });

    // Host is always member
    await TeamMember.create({
      post_id: post._id,
      user_id: host._id,
      status: 'member',
    });

    for (const m of members) {
      if (String(m._id) !== String(host._id)) {
        await TeamMember.create({
          post_id: post._id,
          user_id: m._id,
          status: 'member',
        });
      }
    }

    for (const p of pending) {
      await TeamMember.create({
        post_id: post._id,
        user_id: p._id,
        status: 'pending',
      });
    }

    for (const d of declined) {
      await TeamMember.create({
        post_id: post._id,
        user_id: d._id,
        status: 'declined',
      });
    }

    return post;
  }

  // 3. Create the 8+ required scenarios:
  // Post 1: Hosted by presenter (1 member + 2 pending applicants)
  await createDemoPost({
    host: presenter,
    eventName: 'Campus Hackathon 2026',
    eventDays: 20,
    location: 'Main Auditorium, Tech Block',
    title: 'Smart Campus Transit Tracker',
    tagline: 'Real-time telemetry and predictive occupancy for campus shuttles',
    category: 'hackathon',
    eventMode: 'hybrid',
    eventModeNote: 'On-Campus Finale',
    prizePool: '₹50,000 + Cloud Credits',
    perksNote: 'Access to high-precision GPS sensors, lab workspace, and meal passes',
    progressSoFar: 'Core ESP32 telemetry hardware prototype built and tested on Route 1',
    nextMilestone:
      'Deploy live WebSocket gateway and connect interactive mobile dashboard',
    projectLink: 'https://github.com/campusconnect/transit-tracker',
    hostRole: 'Systems Lead',
    description:
      'Building a real-time shuttle tracker and occupancy predictor for campus buses using IoT sensors and an interactive mobile web app.',
    roles: [
      { name: 'Frontend Engineer', skills: ['React', 'TypeScript', 'Tailwind CSS'] },
      { name: 'Hardware Hacker', skills: ['C++', 'ESP32', 'MQTT'] },
    ],
    skills: ['React', 'TypeScript', 'Node.js', 'Tailwind CSS'],
    teamSize: 4,
    applyDays: 10,
    members: [uAarav],
    pending: [uDiya, uRohan],
  });

  // Post 2: Presenter is member
  await createDemoPost({
    host: uVikram,
    eventName: 'Autonomous Systems Challenge',
    eventDays: 25,
    location: 'Robotics Lab 3',
    title: 'Autonomous Drone Delivery Fleet',
    description:
      'Designing indoor quadcopter navigation with computer vision to deliver lab supplies across science buildings.',
    roles: ['Full Stack Developer', 'Computer Vision'],
    skills: ['Python', 'OpenCV', 'React', 'FastAPI'],
    teamSize: 4,
    applyDays: 12,
    members: [presenter, uSneha],
  });

  // Post 3: Presenter has pending request
  await createDemoPost({
    host: uAnanya,
    eventName: 'EdTech Sprint 2026',
    eventDays: 18,
    location: 'Innovation Center',
    title: 'AI Course Assistant & Note Summarizer',
    description:
      'Developing a fine-tuned RAG assistant trained on lecture slides to answer student questions and generate flashcards.',
    roles: ['Frontend Developer', 'NLP Specialist'],
    skills: ['Python', 'PyTorch', 'Next.js', 'PostgreSQL'],
    teamSize: 3,
    applyDays: 8,
    pending: [presenter, uKarthik],
  });

  // Post 4: Presenter declined
  await createDemoPost({
    host: uKarthik,
    eventName: 'Web3 Collegiate Summit',
    eventDays: 30,
    location: 'Seminar Hall 2',
    title: 'Decentralized Academic Credential Ledger',
    description:
      'Issuing verifiable diploma credentials on Ethereum L2 with zero-knowledge verification for student identity.',
    roles: ['Solidity Developer', 'Frontend UI'],
    skills: ['Solidity', 'Ethers.js', 'React'],
    teamSize: 3,
    applyDays: 14,
    declined: [presenter],
  });

  // Post 5: Open post with roles and skills
  await createDemoPost({
    host: uDiya,
    eventName: 'Designathon 2026',
    eventDays: 14,
    location: 'Design Studio B',
    title: 'EcoTrack: Green Campus Energy Dashboard',
    description:
      'Visualizing real-time hostel water and solar metrics to incentivize dorm conservation through gamified leaderboards.',
    roles: ['UI/UX Designer', 'Frontend Dev'],
    skills: ['Figma', 'React', 'Chart.js', 'CSS'],
    teamSize: 3,
    applyDays: 3,
  });

  // Post 6: Open post with different skills
  await createDemoPost({
    host: uSneha,
    eventName: 'FinTech Hack Bangalore',
    eventDays: 22,
    location: 'MBA Block Auditorium',
    title: 'Micro-Invest: Student Budgeting & SIP Engine',
    description:
      'An automated round-up savings app with risk-profiled mutual fund simulations for university undergraduates.',
    roles: ['Backend Engineer', 'Data Analyst'],
    skills: ['Python', 'FastAPI', 'Pandas', 'PostgreSQL'],
    teamSize: 4,
    applyDays: 15,
  });

  // Post 7: Full team (member_count == team_size)
  await createDemoPost({
    host: uRohan,
    eventName: 'RoboWars 2026',
    eventDays: 16,
    location: 'Mechanical Workshop',
    title: 'BattleBot Heavyweight Arena Crusher',
    description:
      'Constructing a 15kg pneumatic flipper bot with hardened titanium chassis and low-latency RF controls.',
    roles: ['Power Electronics', 'Mechanical CAD'],
    skills: ['CAD', 'Embedded C', 'Robotics'],
    teamSize: 3,
    applyDays: 5,
    members: [uAarav, uPooja],
  });

  // Post 8: Closed post
  await createDemoPost({
    host: uPooja,
    eventName: 'BioHacks 2026',
    eventDays: 15,
    location: 'Biotech Department',
    title: 'DNA Sequence Pattern Matcher',
    description:
      'High-throughput bioinformatics pipeline using suffix trees to detect CRISPR off-target cut sites.',
    roles: ['Algorithm Engineer'],
    skills: ['Python', 'Biopython', 'C++'],
    teamSize: 3,
    applyDays: 6,
    status: 'closed',
  });

  // Post 9: Expired post (apply_by in the past)
  await createDemoPost({
    host: uVikram,
    eventName: 'GameCraft 2026',
    eventDays: 5,
    location: 'Computer Center 1',
    title: 'Multiplayer Procedural Dungeon Crawler',
    description:
      'A top-down roguelike built in Godot with rollback netcode and procedural room generation.',
    roles: ['Game Programmer', 'Pixel Artist'],
    skills: ['Godot', 'C#', 'Game Design'],
    teamSize: 4,
    applyDays: -3, // In past
  });

  console.log(
    '[Demo Seed] Successfully created 9 demo team posts with realistic relationships!'
  );

  // ==========================================
  // SKILL SHARE DEMO SEED
  // ==========================================
  console.log('[Demo Seed] Seeding Skill Share demo posts, requests, and sessions...');

  // Helper to create a skill post
  const createSkillDemoPost = async ({
    author,
    type,
    title,
    category,
    tags,
    description,
    availability = 'Flexible',
    status = 'open',
    daysAgo = 1,
  }) => {
    const post = await SkillPost.create({
      authorId: author._id,
      type,
      title: `[Demo] ${title}`,
      category,
      tags,
      description,
      availability,
      status,
      createdAt: new Date(Date.now() - daysAgo * 86400000),
    });
    return post;
  };

  // 1. Two posts created by the presenter:
  // Post A: Presenter teaches React & State Management (has 2 incoming pending requests from demo users)
  const spPresenter1 = await createSkillDemoPost({
    author: presenter,
    type: 'teach',
    title: 'Modern React 19 & Architecture',
    category: 'Programming',
    tags: ['React', 'JavaScript', 'Frontend'],
    description:
      'Master custom hooks, performance tuning, and scalable component hierarchies.',
    availability: 'Evenings after 6 PM',
    status: 'open',
    daysAgo: 2,
  });

  // Incoming pending requests from Diya and Rohan
  await SkillRequest.create({
    postId: spPresenter1._id,
    postTitle: spPresenter1.title,
    fromId: uDiya._id,
    toId: presenter._id,
    message:
      'Would love to understand how to design modular React components for our design system!',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 5),
  });

  await SkillRequest.create({
    postId: spPresenter1._id,
    postTitle: spPresenter1.title,
    fromId: uRohan._id,
    toId: presenter._id,
    message: 'Need help connecting my IoT backend to a clean React dashboard.',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 2),
  });

  // Post B: Presenter wants to learn UI/UX Prototyping (has 1 confirmed connection with Aarav and a session TOMORROW)
  const spPresenter2 = await createSkillDemoPost({
    author: presenter,
    type: 'learn',
    title: 'Figma Design Tokens & Prototyping',
    category: 'Design',
    tags: ['Figma', 'UI/UX', 'Tokens'],
    description:
      'Looking for a peer designer to teach me token architecture and responsive frames.',
    availability: 'Wednesday afternoons',
    status: 'open',
    daysAgo: 3,
  });

  const reqConfirmed = await SkillRequest.create({
    postId: spPresenter2._id,
    postTitle: spPresenter2.title,
    fromId: uAarav._id,
    toId: presenter._id,
    message: 'I can guide you through Figma tokens! I do this daily for campus apps.',
    status: 'confirmed',
    createdAt: new Date(Date.now() - 86400000),
  });

  // Session scheduled TOMORROW at 11:00 AM
  const tomorrowStart = new Date(Date.now() + 86400000);
  tomorrowStart.setHours(11, 0, 0, 0);
  const tomorrowEnd = new Date(tomorrowStart.getTime() + 3600000); // 1 hour

  await SkillSession.create({
    requestId: reqConfirmed._id,
    title: 'Figma Tokens & Design System Hands-On',
    startAt: tomorrowStart,
    endAt: tomorrowEnd,
    place: 'Campus Library 2nd Floor Study Room B',
    notes: 'Bring Figma desktop app and sample project wireframes.',
    status: 'upcoming',
    createdBy: uAarav._id,
  });

  // Session scheduled TODAY in ~2 hours
  const sessionSoonStart = new Date(Date.now() + 2 * 60 * 60 * 1000);
  const sessionSoonEnd = new Date(sessionSoonStart.getTime() + 60 * 60 * 1000);

  await SkillSession.create({
    requestId: reqConfirmed._id,
    title: 'React Architecture & Code Walkthrough',
    startAt: sessionSoonStart,
    endAt: sessionSoonEnd,
    place: 'Tech Hub Lounge, Hall B',
    notes: 'Reviewing component modularity and custom hook patterns.',
    status: 'upcoming',
    createdBy: presenter._id,
  });

  // 2. Post where the presenter requested connection (status: pending)
  const spDiya = await createSkillDemoPost({
    author: uDiya,
    type: 'teach',
    title: 'Interactive UI Animation with Framer Motion',
    category: 'Design',
    tags: ['Framer', 'Animation', 'CSS'],
    description: 'Learn layout transitions, spring physics, and micro-interactions.',
    availability: 'Fridays',
    status: 'open',
    daysAgo: 2,
  });

  await SkillRequest.create({
    postId: spDiya._id,
    postTitle: spDiya.title,
    fromId: presenter._id,
    toId: uDiya._id,
    message: 'Excited to level up motion design for our web apps!',
    status: 'pending',
    createdAt: new Date(Date.now() - 3600000 * 12),
  });

  // 3. Post where the presenter requested connection and was declined
  const spVikram = await createSkillDemoPost({
    author: uVikram,
    type: 'teach',
    title: '3D CAD Modeling & Rapid 3D Printing',
    category: 'Academics',
    tags: ['CAD', 'SolidWorks', '3DPrinting'],
    description: 'Hands-on training for rapid prototyping of robotics parts.',
    availability: 'Saturdays',
    status: 'open',
    daysAgo: 4,
  });

  await SkillRequest.create({
    postId: spVikram._id,
    postTitle: spVikram.title,
    fromId: presenter._id,
    toId: uVikram._id,
    message: 'Interested in 3D printing custom drone frames.',
    status: 'declined',
    createdAt: new Date(Date.now() - 86400000 * 2),
  });

  // 4. One closed skill post
  await createSkillDemoPost({
    author: uAnanya,
    type: 'teach',
    title: 'Applied Machine Learning with PyTorch',
    category: 'Programming',
    tags: ['PyTorch', 'Python', 'ML'],
    description: 'Deep learning crash course from tensors to convolutional networks.',
    status: 'closed',
    daysAgo: 5,
  });

  // 5. Additional diverse open posts across categories (Total >= 12 posts)
  await createSkillDemoPost({
    author: uAarav,
    type: 'learn',
    title: 'Conversational German for Beginners (A1)',
    category: 'Languages',
    tags: ['German', 'Language', 'Grammar'],
    description: 'Seeking a language exchange partner to practice spoken German.',
    daysAgo: 1,
  });

  await createSkillDemoPost({
    author: uSneha,
    type: 'teach',
    title: 'Acoustic Guitar Fingerpicking & Chords',
    category: 'Music',
    tags: ['Guitar', 'Music', 'Chords'],
    description: 'Learn fingerstyle rhythm, pop chord progressions, and tab reading.',
    daysAgo: 2,
  });

  await createSkillDemoPost({
    author: uKarthik,
    type: 'teach',
    title: 'Technical Interview Prep: LeetCode Patterns',
    category: 'Career',
    tags: ['DSA', 'LeetCode', 'Interview'],
    description: 'Master binary search, two pointers, graphs, and dynamic programming.',
    daysAgo: 3,
  });

  await createSkillDemoPost({
    author: uPooja,
    type: 'learn',
    title: 'Competitive Badminton Footwork & Drills',
    category: 'Sports',
    tags: ['Badminton', 'Sports', 'Fitness'],
    description:
      'Looking for an experienced player to drill baseline smash and footwork.',
    daysAgo: 1,
  });

  await createSkillDemoPost({
    author: uRohan,
    type: 'teach',
    title: 'Introduction to Analog Film Photography',
    category: 'Other',
    tags: ['Photography', 'Film', 'Composition'],
    description: 'Learn 35mm exposure triangle, zone focusing, and composition framing.',
    daysAgo: 4,
  });

  await createSkillDemoPost({
    author: uAnanya,
    type: 'teach',
    title: 'SQL & Relational Database Indexing',
    category: 'Academics',
    tags: ['SQL', 'PostgreSQL', 'Databases'],
    description: 'Query optimization, explain plans, and normalization principles.',
    daysAgo: 2,
  });

  await createSkillDemoPost({
    author: uKarthik,
    type: 'learn',
    title: 'Western Vocal Warm-ups & Breath Control',
    category: 'Music',
    tags: ['Vocal', 'Singing', 'Music'],
    description: 'Want to learn pitch control and vocal resonance techniques.',
    daysAgo: 3,
  });

  console.log(
    '[Demo Seed] Successfully created 12+ demo skill posts with rich relationships!'
  );

  // 6. Demo notifications for presenter (including important and normal items)
  await Notification.create([
    {
      user_id: presenter._id,
      actor_id: uAarav._id,
      type: 'request_received',
      priority: 'important',
      tone: 'action-needed',
      ref_type: 'skill_request',
      ref_id: reqConfirmed._id,
      payload: {
        actorName: uAarav.name,
        actorAvatar: uAarav.avatarUrl || '',
        postTitle: spPresenter2.title,
      },
      created_at: new Date(Date.now() - 1800000),
    },
    {
      user_id: presenter._id,
      actor_id: uAnanya._id,
      type: 'join_request_received',
      priority: 'important',
      tone: 'action-needed',
      ref_type: 'team_post',
      ref_id: presenter._id,
      payload: {
        actorName: uAnanya.name,
        actorAvatar: uAnanya.avatarUrl || '',
        postTitle: 'EcoTrack: Green Campus Energy Dashboard',
      },
      created_at: new Date(Date.now() - 3600000),
    },
    {
      user_id: presenter._id,
      actor_id: uDiya._id,
      type: 'request_confirmed',
      priority: 'normal',
      tone: 'positive',
      ref_type: 'skill_request',
      ref_id: reqConfirmed._id,
      payload: {
        actorName: uDiya.name,
        actorAvatar: uDiya.avatarUrl || '',
        postTitle: 'Figma Tokens & Design System Hands-On',
      },
      created_at: new Date(Date.now() - 7200000),
    },
  ]);
  console.log('[Demo Seed] Seeded realistic unread notifications for presenter.');

  // Seed fictional past teams for presenter (including one with a former member)
  await TeamHistory.deleteMany({ title: { $regex: /^\[Demo\]/ } });
  const formerMemberId = new mongoose.Types.ObjectId();
  await TeamHistory.create([
    {
      ownerId: presenter._id,
      teammateIds: [uAarav._id, uDiya._id],
      title: '[Demo] Smart Campus Map',
      eventName: 'Campus Buildathon 2026',
      eventDate: daysOffset(-25),
    },
    {
      ownerId: presenter._id,
      teammateIds: [uRohan._id, formerMemberId],
      title: '[Demo] Hostel Mess Feedback Bot',
      eventName: 'Spring Civic Hack 2026',
      eventDate: daysOffset(-60),
    },
    {
      ownerId: presenter._id,
      teammateIds: [uAnanya._id, uSneha._id],
      title: '[Demo] Lab Equipment Tracker',
      eventName: 'Engineering Week 2026',
      eventDate: daysOffset(-95),
    },
  ]);
  console.log('[Demo Seed] Seeded 3 demo past team history entries for presenter.');

  console.log('[Demo Seed] Done.');
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('[Demo Seed] Error:', err);
  process.exit(1);
});
