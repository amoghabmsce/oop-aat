import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../client/src');
const tokenFile = path.join(root, 'styles', 'tokens.css');
const files = [];
const problems = [];

function visit(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) visit(file);
    else if (/\.(?:css|scss|js|jsx|ts|tsx)$/i.test(entry.name)) files.push(file);
  }
}

function addProblem(file, source, offset, message) {
  const line = source.slice(0, offset).split('\n').length;
  problems.push(`${path.relative(root, file)}:${line} ${message}`);
}

visit(root);
for (const file of files) {
  const source = fs.readFileSync(file, 'utf8');
  const isTokens = file === tokenFile;
  const ignoredStart = source.indexOf('font-check-ignore: begin');
  const ignoredEnd = source.indexOf('font-check-ignore: end');
  const ignoredBlock =
    ignoredStart >= 0 &&
    ignoredEnd > ignoredStart &&
    /aria-hidden=["']true["']/.test(source.slice(ignoredStart, ignoredEnd));

  for (const match of source.matchAll(/font-family\s*:/gi)) {
    if (!isTokens)
      addProblem(
        file,
        source,
        match.index,
        'font-family is allowed only in styles/tokens.css'
      );
  }
  for (const match of source.matchAll(/\b(?:Inter|Lora|DM Sans)\b/gi)) {
    if (!isTokens)
      addProblem(
        file,
        source,
        match.index,
        'font family name must be defined in styles/tokens.css'
      );
  }
  for (const match of source.matchAll(
    /@import\s+(?:url\()?[^;]*(?:fonts\.googleapis|fonts\.gstatic|font-family)/gi
  )) {
    addProblem(
      file,
      source,
      match.index,
      'load web fonts from client/index.html, not a stylesheet'
    );
  }
  for (const match of source.matchAll(/--atlas-font-(?:heading|body|ui)\b/g)) {
    if (!isTokens && !file.endsWith(`${path.sep}text-styles.css`)) {
      addProblem(
        file,
        source,
        match.index,
        'font token usage belongs in text-styles.css or tokens.css'
      );
    }
  }

  const sizes =
    /(?:font-size|fontSize)\s*:\s*['"]?(\d*\.?\d+)\s*(px|rem|em)|text-\[\s*(\d*\.?\d+)\s*(px|rem|em)\s*\]/gi;
  for (const match of source.matchAll(sizes)) {
    const value = Number(match[1] || match[3]);
    const unit = (match[2] || match[4]).toLowerCase();
    const belowMinimum = unit === 'px' ? value < 12 : value < 0.75;
    const isIgnored =
      ignoredBlock && match.index > ignoredStart && match.index < ignoredEnd;
    if (belowMinimum && !isIgnored) {
      addProblem(file, source, match.index, `font size ${value}${unit} is below 12px`);
    }
  }
}

const tokenSource = fs.readFileSync(tokenFile, 'utf8');
const declaredFamilies = [
  ...tokenSource.matchAll(
    /--(?:atlas-font-(?:heading|body|ui)|font-family-base)\s*:\s*['"]([^'"]+)['"]/g
  ),
].map((match) => match[1]);
if (declaredFamilies.some((family) => !['Inter', 'Lora'].includes(family))) {
  problems.push('styles/tokens.css declares a font family outside Inter and Lora');
}
if (new Set(declaredFamilies).size !== 2) {
  problems.push(
    'styles/tokens.css must define both Inter and Lora as its only font families'
  );
}

if (problems.length) {
  console.error(
    `Font check failed:\n${problems.map((problem) => `- ${problem}`).join('\n')}`
  );
  process.exitCode = 1;
} else {
  console.log('Font check passed.');
}
