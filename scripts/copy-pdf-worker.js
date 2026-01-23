const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const srcCandidates = [
  path.join(projectRoot, 'node_modules', 'pdfjs-dist', 'legacy', 'build', 'pdf.worker.min.js'),
  path.join(projectRoot, 'node_modules', 'pdfjs-dist', 'legacy', 'build', 'pdf.worker.min.mjs'),
  path.join(projectRoot, 'node_modules', 'pdfjs-dist', 'build', 'pdf.worker.min.js'),
  path.join(projectRoot, 'node_modules', 'pdfjs-dist', 'build', 'pdf.worker.min.mjs'),
];
const destDir = path.join(projectRoot, 'public');
const dest = path.join(destDir, 'pdf.worker.min.js');

try {
  if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });

  let found = null;
  for (const p of srcCandidates) {
    if (fs.existsSync(p)) { found = p; break; }
  }

  if (!found) {
    console.warn('pdf.worker not found in node_modules. Install pdfjs-dist or run npm/yarn install first.');
    process.exit(0);
  }

  fs.copyFileSync(found, dest);
  console.log('Copied', found, '->', dest);
} catch (err) {
  console.error('Failed to copy pdf.worker:', err);
  process.exit(1);
}
