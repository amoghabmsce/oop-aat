import fs from 'fs';
import path from 'path';

const findingsPath = path.resolve('docs/audits/findings.json');
const findings = JSON.parse(fs.readFileSync(findingsPath, 'utf8'));

const ui005 = {
  id: 'UI-005',
  title: 'Sidebar profile card truncates multi-word departments with split(" ")[0] ("Student · Computer")',
  page: 'App Shell (Sidebar)',
  route: '/',
  state: 'populated',
  role: 'student',
  viewports: ['1440x900', '768x1024', '390x844'],
  category: 'Content/Copy',
  severity: 'Medium',
  demoCritical: 'yes',
  whatTheUsersees: 'The sidebar profile capsule card displays "Student · Computer" instead of the actual department name "Computer Science".',
  expectedBehavior: 'The user profile card must display the full department title or standard campus abbreviation without arbitrary string splitting.',
  evidence: 'client/src/components/Sidebar.jsx:13 defines `const userSubtitle = `${userRole} · ${user?.department ? user.department.split(" ")[0] : "Member"}`;` which takes only the first word.',
  likelyCause: 'Confirmed in client/src/components/Sidebar.jsx:13 user.department.split(" ")[0].',
  recommendedFix: 'Remove .split(" ")[0] and render user.department directly, relying on CSS ellipsis for overflow.',
  alternativeFix: 'Map department to approved campus acronyms (e.g. "CSE", "ISE", "AIML").',
  effort: 'S',
  risk: 'Low',
  howToVerify: 'Sign in as a student with department "Computer Science"; verify sidebar capsule renders "Student · Computer Science".',
  relatedFindings: ['UI-006'],
};

// Check if already present
if (!findings.some((f) => f.id === 'UI-005')) {
  findings.push(ui005);
}

// Sort by severity (Blocker, High, Medium, Low, Nit)
const severityOrder = { Blocker: 1, High: 2, Medium: 3, Low: 4, Nit: 5 };
findings.sort((a, b) => {
  const diff = (severityOrder[a.severity] || 99) - (severityOrder[b.severity] || 99);
  if (diff !== 0) return diff;
  if (a.demoCritical === 'yes' && b.demoCritical !== 'yes') return -1;
  if (a.demoCritical !== 'yes' && b.demoCritical === 'yes') return 1;
  return a.id.localeCompare(b.id);
});

fs.writeFileSync(findingsPath, JSON.stringify(findings, null, 2), 'utf8');
console.log('Saved findings. Total count:', findings.length);
