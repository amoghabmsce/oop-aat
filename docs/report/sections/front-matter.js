function renderTocList(entries) {
  if (!entries.length) {
    return '<p><em>Table of Contents is populated during PDF generation.</em></p>';
  }
  return `<ul class="toc-list">${entries
    .map(
      (e) =>
        `<li class="toc-row level-${e.level}"><a href="#${e.id}">${e.title}</a><span class="toc-page">${e.page}</span></li>`
    )
    .join('')}</ul>`;
}

export function getFrontMatter(tocEntries = [], lofEntries = [], lotEntries = []) {
  return `
<!-- TITLE PAGE -->
<section class="title-page">
  <p style="font-size:12pt;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#115f58;">[UNIVERSITY]</p>
  <p style="font-size:11.5pt;font-weight:600;color:#334155;">[COLLEGE] · [DEPARTMENT]</p>

  <p style="margin-top:26pt;font-size:11pt;text-transform:uppercase;letter-spacing:0.08em;color:#475569;">A Project Report on</p>
  <div class="title-main">CAMPUS CONNECT</div>
  <div class="title-sub">A Full-Stack MERN Campus Collaboration Platform for Skill Sharing, Team Formation, and Scoped AI Assistance</div>

  <p style="font-size:11pt;margin-top:18pt;">Submitted in partial fulfillment of the requirements for the Full Stack Development course</p>

  <div class="title-box">
    <p><strong>Submitted by:</strong> [STUDENT NAME]</p>
    <p><strong>USN / Register No.:</strong> [USN/REGISTER NO]</p>
    <p><strong>Department:</strong> [DEPARTMENT]</p>
    <p><strong>Project Guide:</strong> [GUIDE NAME AND DESIGNATION]</p>
    <p><strong>Head of Department:</strong> [HOD NAME]</p>
    <p><strong>Academic Year:</strong> [ACADEMIC YEAR]</p>
    <p><strong>Submission Date:</strong> [SUBMISSION DATE]</p>
  </div>

  <p style="margin-top:30pt;font-size:10.5pt;color:#475569;">[COLLEGE], [UNIVERSITY]</p>
</section>

<!-- CERTIFICATE -->
<div class="page-break"></div>
<h1 data-skip-toc="true" style="text-align:center;">CERTIFICATE</h1>
<p>This is to certify that the project work entitled <strong>&ldquo;Campus Connect&rdquo;</strong> is a bona fide work carried out by <strong>[STUDENT NAME]</strong> (USN / Register No.: <strong>[USN/REGISTER NO]</strong>) in partial fulfillment of the requirements for the Full Stack Development course in the Department of <strong>[DEPARTMENT]</strong> at <strong>[COLLEGE]</strong>, affiliated to <strong>[UNIVERSITY]</strong>, during the academic year <strong>[ACADEMIC YEAR]</strong>.</p>
<p>The software system, database architecture, automated test suite, and technical documentation presented in this report have been verified against the implemented codebase and satisfy the academic standards of the department.</p>
<div class="sig-grid">
  <div class="sig-col"><strong>[GUIDE NAME AND DESIGNATION]</strong><br/>Project Guide</div>
  <div class="sig-col"><strong>[HOD NAME]</strong><br/>Head of Department, [DEPARTMENT]</div>
</div>
<div class="sig-grid" style="margin-top:44pt;">
  <div class="sig-col">Internal Examiner</div>
  <div class="sig-col">External Examiner</div>
</div>

<!-- DECLARATION -->
<div class="page-break"></div>
<h1 data-skip-toc="true" style="text-align:center;">DECLARATION</h1>
<p>I, <strong>[STUDENT NAME]</strong> (USN / Register No.: <strong>[USN/REGISTER NO]</strong>), hereby declare that the project report titled <strong>&ldquo;Campus Connect&rdquo;</strong> submitted to the Department of <strong>[DEPARTMENT]</strong>, <strong>[COLLEGE]</strong>, <strong>[UNIVERSITY]</strong>, is an original record of work carried out by me under the guidance of <strong>[GUIDE NAME AND DESIGNATION]</strong> during the academic year <strong>[ACADEMIC YEAR]</strong>.</p>
<p>All architectural descriptions, API specifications, database schemas, code excerpts, and verification results documented herein reflect the actual implemented MERN-stack application. This work has not been submitted elsewhere for the award of any other degree or diploma.</p>
<div class="sig-grid" style="margin-top:48pt;">
  <div class="sig-col">Date: [SUBMISSION DATE]</div>
  <div class="sig-col"><strong>[STUDENT NAME]</strong><br/>[USN/REGISTER NO]</div>
</div>

<!-- ACKNOWLEDGEMENT -->
<div class="page-break"></div>
<h1 data-skip-toc="true" style="text-align:center;">ACKNOWLEDGEMENT</h1>
<p>I express my sincere gratitude to <strong>[GUIDE NAME AND DESIGNATION]</strong> for continuous technical guidance, structured feedback, and encouragement throughout the design and implementation of Campus Connect.</p>
<p>I am grateful to <strong>[HOD NAME]</strong>, Head of the Department of <strong>[DEPARTMENT]</strong>, and the Principal of <strong>[COLLEGE]</strong> for providing the academic environment and resources required to complete this full-stack engineering project.</p>
<p>Finally, I thank my peers and family for their support and constructive testing feedback across desktop and mobile viewports.</p>

<!-- ABSTRACT -->
<div class="page-break"></div>
<h1 id="sec-abstract">ABSTRACT</h1>
<p>Campus collaboration within universities frequently suffers from fragmented communication channels, where students rely on unstructured messaging groups, physical notice boards, and generic social networks to find peer tutors or hackathon partners. <strong>Campus Connect</strong> is a full-stack MERN (MongoDB, Express.js, React 18, Node.js) web application engineered as a unified, campus-scoped collaboration platform for verified college students, faculty, and administrators.</p>
<p>The platform is built around three core collaborative pillars: <strong>Skill Share</strong>, <strong>Find Teammates</strong>, and <strong>Campus Copilot</strong>. <em>Skill Share</em> enables students to publish peer teaching or learning offers, send connection requests with pending-request limits, confirm peer matches, and schedule study sessions with non-blocking overlap detection. <em>Find Teammates</em> allows project and hackathon leads to publish structured team requirements with role-specific skill tags, enforce campus-timezone application deadlines and three-team membership quotas, and admit applicants atomically using MongoDB transactions with concurrency locking. <em>Campus Copilot</em> provides an in-app assistant drawer backed by a dedicated agent configuration database, deterministic prompt-injection strike tracking, a zero-cost knowledge fast path, scoped tool execution via Google Gemini, strict output guards, conversation history, personalized suggestions, and confirm-before-write profile update proposals.</p>
<p>Supporting subsystems include JWT authentication with <code>httpOnly</code> refresh-token rotation and Google OAuth 2.0 PKCE, unique Campus Connect IDs (<code>@username</code>) with onboarding enforcement, a chronological home feed, a unified sessions and past-teammates archive, debounced search with recommendations, prioritized notifications, an admin Copilot governance dashboard, and automated MongoDB Atlas free-tier retention policies. The implemented system comprises 22 React page components, 85 Express API endpoints, and 20 Mongoose models, verified by 109 passing automated server tests and a clean Vite production build.</p>

<!-- TABLE OF CONTENTS -->
<div class="page-break"></div>
<h1 data-skip-toc="true">TABLE OF CONTENTS</h1>
${renderTocList(tocEntries)}

<!-- LIST OF FIGURES -->
<div class="page-break"></div>
<h1 data-skip-toc="true">LIST OF FIGURES</h1>
${
  lofEntries.length
    ? `<ul class="toc-list">${lofEntries
        .map(
          (f) =>
            `<li class="toc-row level-1"><a href="#${f.id}">${f.title}</a><span class="toc-page">${f.page}</span></li>`
        )
        .join('')}</ul>`
    : '<p><em>List of Figures is populated during PDF generation.</em></p>'
}

<!-- LIST OF TABLES -->
<div class="page-break"></div>
<h1 data-skip-toc="true">LIST OF TABLES</h1>
${
  lotEntries.length
    ? `<ul class="toc-list">${lotEntries
        .map(
          (t) =>
            `<li class="toc-row level-1"><a href="#${t.id}">${t.title}</a><span class="toc-page">${t.page}</span></li>`
        )
        .join('')}</ul>`
    : '<p><em>List of Tables is populated during PDF generation.</em></p>'
}

<!-- LIST OF ABBREVIATIONS -->
<div class="page-break"></div>
<h1 data-skip-toc="true">LIST OF ABBREVIATIONS</h1>
<table>
  <thead><tr><th style="width:24%;">Abbreviation</th><th>Full Form / Description</th></tr></thead>
  <tbody>
    <tr><td>API</td><td>Application Programming Interface</td></tr>
    <tr><td>CORS</td><td>Cross-Origin Resource Sharing</td></tr>
    <tr><td>CSRF</td><td>Cross-Site Request Forgery</td></tr>
    <tr><td>DFD</td><td>Data Flow Diagram</td></tr>
    <tr><td>DOM</td><td>Document Object Model</td></tr>
    <tr><td>ER</td><td>Entity&ndash;Relationship</td></tr>
    <tr><td>GSD</td><td>Get Shit Done (Spec-Driven Phase Methodology)</td></tr>
    <tr><td>HOD</td><td>Head of Department</td></tr>
    <tr><td>HTTP / HTTPS</td><td>Hypertext Transfer Protocol (Secure)</td></tr>
    <tr><td>JSON</td><td>JavaScript Object Notation</td></tr>
    <tr><td>JWT</td><td>JSON Web Token</td></tr>
    <tr><td>MERN</td><td>MongoDB, Express.js, React, Node.js</td></tr>
    <tr><td>MIME</td><td>Multipurpose Internet Mail Extensions</td></tr>
    <tr><td>OAuth / PKCE</td><td>Open Authorization / Proof Key for Code Exchange</td></tr>
    <tr><td>RBAC</td><td>Role-Based Access Control</td></tr>
    <tr><td>REST</td><td>Representational State Transfer</td></tr>
    <tr><td>SPA</td><td>Single-Page Application</td></tr>
    <tr><td>SVG</td><td>Scalable Vector Graphics</td></tr>
    <tr><td>TTL</td><td>Time-To-Live (MongoDB automatic document expiry index)</td></tr>
    <tr><td>UI / UX</td><td>User Interface / User Experience</td></tr>
    <tr><td>UML</td><td>Unified Modeling Language</td></tr>
    <tr><td>WCAG</td><td>Web Content Accessibility Guidelines</td></tr>
  </tbody>
</table>
`;
}
