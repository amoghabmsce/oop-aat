# Campus Connect Project Report Generator

This directory contains the scripted HTML/SVG/Puppeteer report pipeline for `Campus_Connect_Project_Report.pdf`.

## Files
- `build-report.js`: Two-pass Puppeteer A4 PDF generator (computes real TOC/LOF/LOT page numbers, injects scripted SVGs, enables PDF bookmarks via `outline: true`).
- `diagrams.js`: Scripted inline SVG generator derived from codebase models, routes, and Campus Atlas tokens.
- `capture-screenshots.js`: Reproducible Puppeteer script for capturing `@demo.invalid` demo screens when MongoDB is running.
- `sections/`: Modular report content (`front-matter.js`, `ch1-to-ch4.js`, `ch5-main.js`, `ch5-other.js`, `ch6-to-ch8.js`, `appendices.js`).

## Rebuilding the PDF
From the repository root:
```bash
npm run report:pdf
```
Output is written to `docs/report/Campus_Connect_Project_Report.pdf`.

## Filling Personal / College Placeholders
Search `docs/report/sections/front-matter.js` and `docs/report/build-report.js` for the bracketed placeholders:
`[STUDENT NAME]`, `[USN/REGISTER NO]`, `[COLLEGE]`, `[DEPARTMENT]`, `[UNIVERSITY]`, `[GUIDE NAME AND DESIGNATION]`, `[HOD NAME]`, `[ACADEMIC YEAR]`, `[SUBMISSION DATE]`.
Replace them with your institution details and re-run `npm run report:pdf`.
