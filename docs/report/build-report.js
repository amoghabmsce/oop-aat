import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import puppeteer from 'puppeteer';
import { getDiagrams } from './diagrams.js';
import { getFrontMatter } from './sections/front-matter.js';
import { getChapters1to4 } from './sections/ch1-to-ch4.js';
import { getChapter5Main } from './sections/ch5-main.js';
import { getChapter5Other } from './sections/ch5-other.js';
import { getChapters6to8 } from './sections/ch6-to-ch8.js';
import { getAppendices } from './sections/appendices.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');

export function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function readCodeSnippet(relPath, startLine, endLine) {
  const fullPath = path.join(ROOT_DIR, relPath);
  const lines = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/);
  const slice = lines.slice(startLine - 1, endLine);
  return slice
    .map((line, i) => `${String(startLine + i).padStart(4, ' ')} | ${line}`)
    .join('\n');
}

export function loadScreenshotDataUri(relPath) {
  const fullPath = path.join(ROOT_DIR, relPath);
  if (!fs.existsSync(fullPath)) return null;
  const b64 = fs.readFileSync(fullPath).toString('base64');
  return `data:image/png;base64,${b64}`;
}

function buildHtml(tocEntries = [], lofEntries = [], lotEntries = []) {
  const diagrams = getDiagrams();
  const front = getFrontMatter(tocEntries, lofEntries, lotEntries);
  const ch1to4 = getChapters1to4(diagrams);
  const ch5main = getChapter5Main(diagrams, { readCodeSnippet, escHtml });
  const ch5other = getChapter5Other();
  const ch6to8 = getChapters6to8({ loadScreenshotDataUri, escHtml });
  const appendices = getAppendices();

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Campus Connect — Full Stack Development Project Report</title>
<meta name="author" content="[STUDENT NAME]" />
<meta name="subject" content="Campus Connect MERN Stack Web Application Project Report" />
<style>
  @page {
    size: A4;
    margin: 20mm 20mm 20mm 25mm;
  }
  @page :first {
    margin: 20mm 20mm 20mm 25mm;
  }
  * {
    box-sizing: border-box;
  }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #1e293b;
    font-family: Georgia, "Times New Roman", serif;
    font-size: 12pt;
    line-height: 1.42;
  }
  .page-break {
    page-break-before: always;
    break-before: page;
  }
  h1, h2, h3, h4 {
    font-family: "Segoe UI", Arial, Helvetica, sans-serif;
    color: #174c49;
    break-after: avoid;
    page-break-after: avoid;
    margin-top: 18pt;
    margin-bottom: 8pt;
    line-height: 1.25;
  }
  h1 {
    font-size: 18pt;
    border-bottom: 2px solid #16766d;
    padding-bottom: 4pt;
    margin-top: 0;
  }
  h2 {
    font-size: 14pt;
    color: #115f58;
    border-bottom: 1px solid #d2dfda;
    padding-bottom: 3pt;
  }
  h3 {
    font-size: 12pt;
    color: #174c49;
  }
  h4 {
    font-size: 11pt;
    color: #334155;
  }
  p {
    text-align: justify;
    margin: 0 0 9pt 0;
    orphans: 3;
    widows: 3;
  }
  ul, ol {
    margin: 0 0 10pt 0;
    padding-left: 18pt;
  }
  li {
    margin-bottom: 4pt;
    text-align: justify;
  }
  a {
    color: #115f58;
    text-decoration: none;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 10pt 0 14pt 0;
    font-family: "Segoe UI", Arial, Helvetica, sans-serif;
    font-size: 9pt;
    line-height: 1.35;
    table-layout: fixed;
    word-wrap: break-word;
    overflow-wrap: break-word;
  }
  thead {
    display: table-header-group;
  }
  tr {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  th, td {
    border: 1px solid #cbd5e1;
    padding: 5pt 6pt;
    text-align: left;
    vertical-align: top;
  }
  th {
    background: #edf6f8;
    color: #174c49;
    font-weight: 700;
  }
  tbody tr:nth-child(even) {
    background: #fafbf5;
  }
  .table-caption, .figure-caption, .code-caption {
    font-family: "Segoe UI", Arial, Helvetica, sans-serif;
    font-size: 9.5pt;
    font-weight: 600;
    color: #174c49;
    margin: 6pt 0 4pt 0;
    text-align: center;
    break-after: avoid;
    page-break-after: avoid;
  }
  .code-caption {
    text-align: left;
    margin-top: 10pt;
  }
  figure {
    margin: 12pt 0 16pt 0;
    padding: 8pt;
    border: 1px solid #d2dfda;
    border-radius: 6px;
    background: #ffffff;
    break-inside: avoid;
    page-break-inside: avoid;
    text-align: center;
  }
  figure img {
    max-width: 100%;
    max-height: 155mm;
    width: auto;
    height: auto;
    object-fit: contain;
    border: 1px solid #e2e8f0;
    border-radius: 4px;
    display: block;
    margin: 0 auto 6pt auto;
  }
  figure.mobile-shot img {
    max-height: 135mm;
    max-width: 72mm;
  }
  pre {
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-left: 3px solid #16766d;
    border-radius: 4px;
    padding: 7pt 9pt;
    font-family: Consolas, "Courier New", monospace;
    font-size: 8.2pt;
    line-height: 1.35;
    white-space: pre-wrap;
    word-break: break-word;
    overflow-wrap: anywhere;
    margin: 0 0 12pt 0;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  code {
    font-family: Consolas, "Courier New", monospace;
    font-size: 9.5pt;
    background: #f1f5f9;
    padding: 1pt 3pt;
    border-radius: 3px;
  }
  pre code {
    background: transparent;
    padding: 0;
    font-size: inherit;
  }
  .title-page {
    text-align: center;
    padding-top: 18mm;
  }
  .title-page p {
    text-align: center;
  }
  .title-main {
    font-family: "Segoe UI", Arial, sans-serif;
    font-size: 26pt;
    font-weight: 700;
    color: #174c49;
    margin: 14pt 0 8pt 0;
  }
  .title-sub {
    font-family: "Segoe UI", Arial, sans-serif;
    font-size: 13.5pt;
    color: #16766d;
    margin-bottom: 24pt;
  }
  .title-box {
    border: 1.5px solid #16766d;
    background: #fafbf5;
    border-radius: 8px;
    padding: 14pt 18pt;
    margin: 18pt auto;
    width: 86%;
    text-align: left;
  }
  .title-box p {
    text-align: left;
    margin: 4pt 0;
    font-size: 11pt;
  }
  .sig-grid {
    display: flex;
    justify-content: space-between;
    margin-top: 38pt;
    font-family: "Segoe UI", Arial, sans-serif;
    font-size: 10.5pt;
  }
  .sig-col {
    width: 44%;
    border-top: 1px solid #334155;
    padding-top: 6pt;
    text-align: center;
  }
  .toc-list {
    list-style: none;
    padding-left: 0;
    font-family: "Segoe UI", Arial, sans-serif;
    font-size: 10.5pt;
  }
  .toc-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    border-bottom: 1px dotted #cbd5e1;
    padding: 3pt 0;
  }
  .toc-row.level-2 {
    padding-left: 14pt;
    font-size: 9.8pt;
  }
  .toc-row.level-3 {
    padding-left: 28pt;
    font-size: 9.2pt;
    color: #475569;
  }
  .toc-page {
    font-weight: 600;
    color: #174c49;
    margin-left: 8pt;
    white-space: nowrap;
  }
</style>
</head>
<body>
${front}
${ch1to4}
${ch5main}
${ch5other}
${ch6to8}
${appendices}
</body>
</html>`;
}

async function generateReport() {
  const outPdf = path.join(__dirname, 'Campus_Connect_Project_Report.pdf');
  const outHtml = path.join(__dirname, 'Campus_Connect_Project_Report.html');

  const browser = await puppeteer.launch({ headless: true });
  try {
    const page = await browser.newPage();

    // Pass 1: measure layout page numbers for TOC, LOF, and LOT
    const pass1Html = buildHtml([], [], []);
    await page.setContent(pass1Html, { waitUntil: 'load' });
    await page.emulateMediaType('print');

    const measured = await page.evaluate(() => {
      // Printable A4 height at 96 DPI: (297mm - 40mm margins) * 96 / 25.4 ≈ 971.34px
      const pageHeightPx = ((297 - 40) * 96) / 25.4;
      const pageOf = (el) => {
        const rect = el.getBoundingClientRect();
        const absTop = rect.top + window.scrollY;
        return Math.max(1, Math.floor(absTop / pageHeightPx) + 1);
      };

      const toc = [];
      document.querySelectorAll('h1[id], h2[id], h3[id]').forEach((el) => {
        if (el.dataset.skipToc === 'true') return;
        const level = el.tagName === 'H1' ? 1 : el.tagName === 'H2' ? 2 : 3;
        toc.push({
          id: el.id,
          title: el.textContent.trim(),
          level,
          page: pageOf(el),
        });
      });

      const lof = [];
      document.querySelectorAll('figure[id]').forEach((el) => {
        const cap = el.querySelector('figcaption, .figure-caption');
        if (cap) {
          lof.push({
            id: el.id,
            title: cap.textContent.trim(),
            page: pageOf(el),
          });
        }
      });

      const lot = [];
      document.querySelectorAll('.table-caption[id]').forEach((el) => {
        lot.push({
          id: el.id,
          title: el.textContent.trim(),
          page: pageOf(el),
        });
      });

      return { toc, lof, lot };
    });

    // Pass 2: render final HTML with accurate page numbers & generate PDF
    const finalHtml = buildHtml(measured.toc, measured.lof, measured.lot);
    fs.writeFileSync(outHtml, finalHtml, 'utf8');
    await page.setContent(finalHtml, { waitUntil: 'load' });

    await page.pdf({
      path: outPdf,
      format: 'A4',
      printBackground: true,
      outline: true,
      displayHeaderFooter: true,
      margin: {
        top: '20mm',
        right: '20mm',
        bottom: '20mm',
        left: '25mm',
      },
      headerTemplate:
        '<div style="font-family: Arial, sans-serif; font-size: 8.5pt; color: #64748b; width: 100%; padding: 0 20mm 0 25mm; display: flex; justify-content: space-between; border-bottom: 0.5pt solid #e2e8f0;"><span>Campus Connect — Full Stack Development Project Report</span><span>[ACADEMIC YEAR]</span></div>',
      footerTemplate:
        '<div style="font-family: Arial, sans-serif; font-size: 8.5pt; color: #475569; width: 100%; text-align: center;">Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>',
    });

    console.log(`[Report] Generated PDF: ${outPdf}`);
    console.log(
      `[Report] TOC entries: ${measured.toc.length}, Figures: ${measured.lof.length}, Tables: ${measured.lot.length}`
    );
  } finally {
    await browser.close();
  }
}

generateReport().catch((err) => {
  console.error('[Report] Build failed:', err);
  process.exit(1);
});
