import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, '../sql/seed.sql');

// Deterministic Mulberry32 PRNG
function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const seedArg = process.argv.find((a) => a.startsWith('--seed='));
const SEED = seedArg ? Number.parseInt(seedArg.split('=')[1], 10) || 20261219 : 20261219;
const rng = createRng(SEED);
const randInt = (min, max) => Math.floor(rng() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const esc = (val) => `'${String(val).replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;

function formatDateTime(d) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

function formatDate(d) {
  return formatDateTime(d).slice(0, 10);
}

const DEPARTMENTS = [
  'Computer Science',
  'Electronics & Communication',
  'Mechanical Engineering',
  'Civil Engineering',
  'Biotechnology',
  'Humanities & Design',
];

// Uneven student counts per department summing to 60
const DEPT_QUOTAS = [18, 12, 10, 8, 7, 5];

const FIRST_NAMES = [
  'Aarav', 'Aditi', 'Akash', 'Ananya', 'Arjun', 'Bhavana', 'Chetan', 'Deepika',
  'Dev', 'Divya', 'Esha', 'Farhan', 'Gaurav', 'Harini', 'Ishaan', 'Jhanvi',
  'Kabir', 'Kavya', 'Kiran', 'Lakshmi', 'Manav', 'Meera', 'Nikhil', 'Nisha',
  'Omkar', 'Pallavi', 'Pranav', 'Priya', 'Rahul', 'Rhea', 'Rohan', 'Sana',
  'Siddharth', 'Sneha', 'Tanvi', 'Tarun', 'Uday', 'Varun', 'Vidya', 'Yash',
];

const LAST_NAMES = [
  'Nair', 'Sharma', 'Patel', 'Reddy', 'Iyer', 'Kulkarni', 'Verma', 'Menon',
  'Rao', 'Gupta', 'Joshi', 'Das', 'Bhat', 'Kapoor', 'Malhotra', 'Chatterjee',
  'Deshmukh', 'Pillai', 'Shetty', 'Bose',
];

const YEARS = ['1st', '2nd', '3rd', '4th', 'Postgraduate'];

const CATEGORIES = [
  'Web Development',
  'Data & AI',
  'Cloud & DevOps',
  'Embedded & IoT',
  'CAD & Hardware',
  'UI/UX & Design',
  'Research & Writing',
  'Competitive Coding',
];

const SKILLS = [
  // Web Dev (1-5)
  'HTML & CSS', 'JavaScript', 'React', 'Node.js', 'REST APIs',
  // Data & AI (6-10)
  'Python', 'SQL', 'Pandas', 'Machine Learning', 'Data Visualization',
  // Cloud & DevOps (11-15)
  'Docker', 'Linux', 'Git & GitHub', 'CI/CD', 'Cloud Deployment',
  // Embedded & IoT (16-20)
  'Arduino', 'Raspberry Pi', 'C Programming', 'Sensor Interfacing', 'MQTT',
  // CAD & Hardware (21-25)
  'AutoCAD', 'SolidWorks', '3D Printing', 'PCB Design', 'MATLAB',
  // UI/UX & Design (26-30)
  'Figma', 'Wireframing', 'Accessibility', 'Design Systems', 'User Research',
  // Research & Writing (31-35)
  'Technical Writing', 'LaTeX', 'Literature Review', 'Presentation Skills', 'Grant Drafting',
  // Competitive Coding (36-40)
  'Data Structures', 'Graph Algorithms', 'Dynamic Programming', 'C++', 'System Design',
];

// Category-to-skill index ranges (1-based)
const CAT_SKILL_RANGES = [
  [1, 5], [6, 10], [11, 15], [16, 20], [21, 25], [26, 30], [31, 35], [36, 40],
];

const HEADLINES = [
  'Exploring full-stack projects and peer study groups',
  'Interested in sustainable tech and campus hackathons',
  'Happy to mentor juniors in core lab tools',
  'Building interdisciplinary prototypes with fellow students',
  'Focused on data analytics and reproducible research',
];

// 1. Students (60)
const students = [];
let sid = 1;
const usedNames = new Set();
for (let dIdx = 0; dIdx < DEPARTMENTS.length; dIdx++) {
  const deptId = dIdx + 1;
  const count = DEPT_QUOTAS[dIdx];
  for (let i = 0; i < count; i++) {
    let fullName = '';
    do {
      fullName = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
    } while (usedNames.has(fullName));
    usedNames.add(fullName);

    const slug = fullName.toLowerCase().replace(/[^a-z]+/g, '.');
    const email = `${slug}.${sid}@example.invalid`;
    // Uneven year distribution
    const yearRoll = rng();
    const year =
      yearRoll < 0.25 ? '1st' : yearRoll < 0.50 ? '2nd' : yearRoll < 0.75 ? '3rd' : yearRoll < 0.90 ? '4th' : 'Postgraduate';
    const created = new Date(Date.UTC(2026, 7, 1 + randInt(0, 28), randInt(8, 19), randInt(0, 59), 0));
    students.push({
      student_id: sid++,
      department_id: deptId,
      full_name: fullName,
      email,
      year_of_study: year,
      headline: pick(HEADLINES),
      created_at: formatDateTime(created),
    });
  }
}

// 2. Skill Posts (80: ~44 teach, ~36 learn)
// Deliberate supply/demand imbalance:
// - Web Dev (1): mostly teach
// - Data & AI (2) & Cloud & DevOps (3): mostly learn (under-supplied!)
// - Humanities/Biotech students slightly less active
const skillPosts = [];
const postSkills = [];

const POST_TOPIC_PREFIX = {
  teach: ['Peer Workshop:', 'Hands-on Guide to', '1-on-1 Coaching:', 'Starter Bootcamp:'],
  learn: ['Looking to Learn', 'Need Study Buddy for', 'Beginner Help Needed:', 'Project Prep:'],
};

for (let pid = 1; pid <= 80; pid++) {
  // Pick category with uneven distribution
  const catRoll = rng();
  const categoryId =
    catRoll < 0.20 ? 1 :
    catRoll < 0.40 ? 2 :
    catRoll < 0.56 ? 3 :
    catRoll < 0.68 ? 4 :
    catRoll < 0.78 ? 5 :
    catRoll < 0.87 ? 6 :
    catRoll < 0.94 ? 7 : 8;

  // Enforce supply/demand skew
  let postType;
  if (categoryId === 1 || categoryId === 8) {
    postType = rng() < 0.75 ? 'teach' : 'learn';
  } else if (categoryId === 2 || categoryId === 3) {
    postType = rng() < 0.30 ? 'teach' : 'learn';
  } else {
    postType = pid <= 44 ? 'teach' : 'learn';
  }

  // Teachers skew toward 3rd/4th/PG; learners skew toward 1st/2nd
  const candidateAuthors = students.filter((s) =>
    postType === 'teach'
      ? ['3rd', '4th', 'Postgraduate'].includes(s.year_of_study)
      : ['1st', '2nd', '3rd'].includes(s.year_of_study)
  );
  const author = pick(candidateAuthors.length ? candidateAuthors : students);

  const [sMin, sMax] = CAT_SKILL_RANGES[categoryId - 1];
  const primarySkillId = randInt(sMin, sMax);
  const primarySkillName = SKILLS[primarySkillId - 1];
  const title = `${pick(POST_TOPIC_PREFIX[postType])} ${primarySkillName}`;
  const description =
    postType === 'teach'
      ? `Offering structured peer sessions covering ${primarySkillName} fundamentals, practical exercises, and Q&A.`
      : `Seeking a peer mentor to walk through ${primarySkillName} concepts and review a small campus project.`;

  const created = new Date(
    Date.UTC(2026, 8 + randInt(0, 3), randInt(1, 28), randInt(9, 20), randInt(0, 59), 0)
  );
  const status = rng() < 0.85 ? 'open' : 'closed';

  skillPosts.push({
    post_id: pid,
    author_id: author.student_id,
    category_id: categoryId,
    post_type: postType,
    title,
    description,
    availability: pick(['Weekdays 4-6 PM', 'Tue & Thu evenings', 'Sat mornings', 'Flexible on campus']),
    status,
    created_at: formatDateTime(created),
    created_date: created,
  });

  // Attach 2-3 skills (first is primarySkillId)
  const chosenSkills = new Set([primarySkillId]);
  const extraCount = randInt(1, 2);
  for (let k = 0; k < extraCount; k++) {
    chosenSkills.add(randInt(sMin, sMax));
  }
  for (const skId of chosenSkills) {
    postSkills.push({ post_id: pid, skill_id: skId });
  }
}

// 3. Skill Requests (150)
// Respects: author_id !== from_student_id, unique(post_id, from_student_id), max 5 pending per student
const skillRequests = [];
const reqPairs = new Set();
const pendingCountByStudent = new Map();

// Intentionally leave ~8 learn posts with 0 confirmed requests for Insight 3
const zeroConfirmLearnIds = new Set(
  skillPosts.filter((p) => p.post_type === 'learn').slice(0, 8).map((p) => p.post_id)
);

let rid = 1;
let attempts = 0;
while (skillRequests.length < 150 && attempts < 5000) {
  attempts++;
  const post = pick(skillPosts);
  // 1st/2nd years request more often
  const pool = rng() < 0.65
    ? students.filter((s) => ['1st', '2nd'].includes(s.year_of_study))
    : students;
  const requester = pick(pool);

  if (requester.student_id === post.author_id) continue;
  const key = `${post.post_id}:${requester.student_id}`;
  if (reqPairs.has(key)) continue;

  // Uneven confirmation rate by category/department
  let status;
  const rRoll = rng();
  if (zeroConfirmLearnIds.has(post.post_id)) {
    status = rRoll < 0.55 ? 'pending' : 'declined';
  } else if (post.category_id === 3 || requester.department_id >= 5) {
    // Lower confirmation rate for Cloud & DevOps or smaller depts
    status = rRoll < 0.25 ? 'confirmed' : rRoll < 0.65 ? 'pending' : rRoll < 0.88 ? 'declined' : 'cancelled';
  } else {
    status = rRoll < 0.52 ? 'confirmed' : rRoll < 0.78 ? 'pending' : rRoll < 0.92 ? 'declined' : 'cancelled';
  }

  if (status === 'pending') {
    const curPending = pendingCountByStudent.get(requester.student_id) || 0;
    if (curPending >= 5) {
      status = 'declined';
    } else {
      pendingCountByStudent.set(requester.student_id, curPending + 1);
    }
  }

  reqPairs.add(key);
  const reqDate = new Date(post.created_date.getTime() + randInt(1, 14) * 86400000);
  skillRequests.push({
    request_id: rid++,
    post_id: post.post_id,
    from_student_id: requester.student_id,
    message: `Hi! I would love to collaborate on ${post.title}.`,
    status,
    created_at: formatDateTime(reqDate),
    created_date: reqDate,
  });
}

// 4. Skill Sessions (40: 28 completed in past, 12 scheduled in future)
const confirmedRequests = skillRequests.filter((r) => r.status === 'confirmed');
const skillSessions = [];
const PLACES = [
  'Central Library Study Room 2',
  'CS Block Seminar Hall',
  'Innovation Lab B',
  'Student Activity Center 104',
  'Design Studio Pod A',
];

for (let i = 0; i < Math.min(40, confirmedRequests.length); i++) {
  const req = confirmedRequests[i];
  const isCompleted = i < 28;
  const start = isCompleted
    ? new Date(Date.UTC(2026, 8 + (i % 3), randInt(2, 26), randInt(10, 17), 0, 0))
    : new Date(Date.UTC(2026, 11, randInt(20, 29), randInt(10, 17), 0, 0));
  const durationMins = pick([60, 90, 120]);
  const end = new Date(start.getTime() + durationMins * 60000);

  skillSessions.push({
    session_id: i + 1,
    request_id: req.request_id,
    start_at: formatDateTime(start),
    end_at: formatDateTime(end),
    place: pick(PLACES),
    status: isCompleted ? 'completed' : 'scheduled',
  });
}

// 5. Team Posts (25)
const EVENTS = [
  { name: 'Campus Hack 2026', date: new Date(Date.UTC(2026, 11, 28)), loc: 'Main Auditorium' },
  { name: 'EcoTech Sustainability Challenge', date: new Date(Date.UTC(2027, 0, 15)), loc: 'Green Innovation Hub' },
  { name: 'Robotics Buildathon', date: new Date(Date.UTC(2027, 0, 25)), loc: 'Mechanical Workshop' },
  { name: 'Open Data Datathon', date: new Date(Date.UTC(2027, 1, 8)), loc: 'CS Seminar Hall' },
  { name: 'Design Sprint Week', date: new Date(Date.UTC(2027, 1, 18)), loc: 'Design Studio' },
  { name: 'Smart Campus Ideathon', date: new Date(Date.UTC(2027, 2, 5)), loc: 'Innovation Center' },
];

const teamPosts = [];
const teamPostSkills = [];
for (let tid = 1; tid <= 25; tid++) {
  const ev = EVENTS[(tid - 1) % EVENTS.length];
  const host = pick(students);
  const teamSize = randInt(3, 5);
  const applyBy = new Date(ev.date.getTime() - randInt(3, 10) * 86400000);
  const created = new Date(applyBy.getTime() - randInt(5, 20) * 86400000);
  const status = tid <= 21 ? 'open' : 'closed';

  teamPosts.push({
    team_post_id: tid,
    host_id: host.student_id,
    title: `Team ${ev.name.split(' ')[0]} #${tid}`,
    event_name: ev.name,
    event_date: formatDate(ev.date),
    event_location: ev.loc,
    description: `Building a multidisciplinary team for ${ev.name}. Looking for reliable collaborators.`,
    team_size: teamSize,
    apply_by: formatDate(applyBy),
    status,
    created_at: formatDateTime(created),
    host_dept: host.department_id,
  });

  const chosen = new Set();
  while (chosen.size < randInt(2, 3)) {
    chosen.add(randInt(1, SKILLS.length));
  }
  for (const skId of chosen) {
    teamPostSkills.push({ team_post_id: tid, skill_id: skId });
  }
}

// 6. Team Members (100)
const teamMembers = [];
const tmPairs = new Set();
const admittedPerTeam = new Map();

let tmAttempts = 0;
while (teamMembers.length < 100 && tmAttempts < 4000) {
  tmAttempts++;
  const tp = pick(teamPosts);
  // Encourage cross-department applications
  const crossDeptPool = students.filter((s) => s.department_id !== tp.host_dept && s.student_id !== tp.host_id);
  const applicant = rng() < 0.72 && crossDeptPool.length ? pick(crossDeptPool) : pick(students);

  if (applicant.student_id === tp.host_id) continue;
  const key = `${tp.team_post_id}:${applicant.student_id}`;
  if (tmPairs.has(key)) continue;

  const curAdmitted = admittedPerTeam.get(tp.team_post_id) || 0;
  const canAdmit = 1 + curAdmitted < tp.team_size;

  let status;
  const r = rng();
  if (canAdmit && r < 0.52) {
    status = 'member';
    admittedPerTeam.set(tp.team_post_id, curAdmitted + 1);
  } else if (r < 0.82) {
    status = 'pending';
  } else {
    status = 'declined';
  }

  tmPairs.add(key);
  const appliedAt = new Date(Date.UTC(2026, 10, randInt(1, 28), randInt(9, 21), 0, 0));
  teamMembers.push({
    team_post_id: tp.team_post_id,
    student_id: applicant.student_id,
    status,
    applied_at: formatDateTime(appliedAt),
  });
}

// Build SQL output
const lines = [
  '-- ============================================================================',
  '-- Campus Connect DBMS — Deterministic Fictional Seed Data',
  `-- Generated by server/scripts/generate-seed.js (seed=${SEED})`,
  '-- All names are fictional; emails use @example.invalid.',
  '-- ============================================================================',
  '',
  'INSERT INTO departments (department_id, name) VALUES',
  DEPARTMENTS.map((d, i) => `  (${i + 1}, ${esc(d)})`).join(',\n') + ';',
  '',
  'INSERT INTO students (student_id, department_id, full_name, email, year_of_study, headline, created_at) VALUES',
  students
    .map(
      (s) =>
        `  (${s.student_id}, ${s.department_id}, ${esc(s.full_name)}, ${esc(s.email)}, ${esc(s.year_of_study)}, ${esc(s.headline)}, ${esc(s.created_at)})`
    )
    .join(',\n') + ';',
  '',
  'INSERT INTO skill_categories (category_id, name) VALUES',
  CATEGORIES.map((c, i) => `  (${i + 1}, ${esc(c)})`).join(',\n') + ';',
  '',
  'INSERT INTO skills (skill_id, name) VALUES',
  SKILLS.map((sk, i) => `  (${i + 1}, ${esc(sk)})`).join(',\n') + ';',
  '',
  'INSERT INTO skill_posts (post_id, author_id, category_id, post_type, title, description, availability, status, created_at) VALUES',
  skillPosts
    .map(
      (p) =>
        `  (${p.post_id}, ${p.author_id}, ${p.category_id}, ${esc(p.post_type)}, ${esc(p.title)}, ${esc(p.description)}, ${esc(p.availability)}, ${esc(p.status)}, ${esc(p.created_at)})`
    )
    .join(',\n') + ';',
  '',
  'INSERT INTO skill_post_skills (post_id, skill_id) VALUES',
  postSkills.map((ps) => `  (${ps.post_id}, ${ps.skill_id})`).join(',\n') + ';',
  '',
  'INSERT INTO skill_requests (request_id, post_id, from_student_id, message, status, created_at) VALUES',
  skillRequests
    .map(
      (r) =>
        `  (${r.request_id}, ${r.post_id}, ${r.from_student_id}, ${esc(r.message)}, ${esc(r.status)}, ${esc(r.created_at)})`
    )
    .join(',\n') + ';',
  '',
  'INSERT INTO skill_sessions (session_id, request_id, start_at, end_at, place, status) VALUES',
  skillSessions
    .map(
      (ss) =>
        `  (${ss.session_id}, ${ss.request_id}, ${esc(ss.start_at)}, ${esc(ss.end_at)}, ${esc(ss.place)}, ${esc(ss.status)})`
    )
    .join(',\n') + ';',
  '',
  'INSERT INTO team_posts (team_post_id, host_id, title, event_name, event_date, event_location, description, team_size, apply_by, status, created_at) VALUES',
  teamPosts
    .map(
      (tp) =>
        `  (${tp.team_post_id}, ${tp.host_id}, ${esc(tp.title)}, ${esc(tp.event_name)}, ${esc(tp.event_date)}, ${esc(tp.event_location)}, ${esc(tp.description)}, ${tp.team_size}, ${esc(tp.apply_by)}, ${esc(tp.status)}, ${esc(tp.created_at)})`
    )
    .join(',\n') + ';',
  '',
  'INSERT INTO team_post_skills (team_post_id, skill_id) VALUES',
  teamPostSkills.map((tps) => `  (${tps.team_post_id}, ${tps.skill_id})`).join(',\n') + ';',
  '',
  'INSERT INTO team_members (team_post_id, student_id, status, applied_at) VALUES',
  teamMembers
    .map(
      (tm) =>
        `  (${tm.team_post_id}, ${tm.student_id}, ${esc(tm.status)}, ${esc(tm.applied_at)})`
    )
    .join(',\n') + ';',
  '',
];

fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(
  `[generate-seed] Wrote ${outPath}: departments=${DEPARTMENTS.length}, students=${students.length}, categories=${CATEGORIES.length}, skills=${SKILLS.length}, skill_posts=${skillPosts.length}, skill_post_skills=${postSkills.length}, skill_requests=${skillRequests.length}, skill_sessions=${skillSessions.length}, team_posts=${teamPosts.length}, team_post_skills=${teamPostSkills.length}, team_members=${teamMembers.length}`
);
