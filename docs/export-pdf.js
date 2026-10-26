import { mdToPdf } from 'md-to-pdf';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function generatePDF() {
  const inputPath = path.join(__dirname, 'CampusConnect.md');
  const outputPath = path.join(__dirname, 'CampusConnect.pdf');

  if (!fs.existsSync(inputPath)) {
    console.error(`[Docs] Source file not found: ${inputPath}`);
    process.exit(1);
  }

  console.log(`[Docs] Generating ${outputPath} from ${inputPath}...`);

  const pdf = await mdToPdf(
    { path: inputPath },
    {
      dest: outputPath,
      pdf_options: {
        format: 'A4',
        margin: {
          top: '20mm',
          right: '20mm',
          bottom: '20mm',
          left: '20mm',
        },
        printBackground: true,
        displayHeaderFooter: true,
        headerTemplate:
          '<div style="font-size: 9px; width: 100%; text-align: center; color: #888;">Campus Connect - Architecture & Reference Documentation</div>',
        footerTemplate:
          '<div style="font-size: 9px; width: 100%; text-align: center; color: #888;">Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>',
      },
      css: `
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; font-size: 11pt; line-height: 1.6; color: #1e293b; }
        h1 { color: #0f172a; border-bottom: 2px solid #2563eb; padding-bottom: 8px; font-size: 24pt; margin-top: 24px; }
        h2 { color: #1e3a8a; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; font-size: 16pt; margin-top: 20px; }
        h3 { color: #1e40af; font-size: 13pt; margin-top: 16px; }
        code { background-color: #f1f5f9; padding: 2px 5px; border-radius: 4px; font-family: Consolas, monospace; font-size: 9pt; }
        pre { background-color: #0f172a; color: #f8fafc; padding: 12px; border-radius: 6px; overflow-x: auto; font-size: 9pt; }
        pre code { background-color: transparent; color: inherit; padding: 0; }
        table { border-collapse: collapse; width: 100%; margin: 16px 0; font-size: 10pt; }
        th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }
        th { background-color: #f8fafc; font-weight: 600; color: #334155; }
        blockquote { border-left: 4px solid #2563eb; padding-left: 12px; color: #475569; margin: 16px 0; }
        hr { border: none; border-top: 1px solid #e2e8f0; margin: 24px 0; }
      `,
    }
  );

  if (pdf) {
    console.log(`[Docs] PDF successfully created: ${outputPath}`);
  }
}

generatePDF().catch((err) => {
  console.error('[Docs] PDF export failed:', err);
  process.exit(1);
});
