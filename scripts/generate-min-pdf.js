const fs = require('fs');
const path = require('path');

function buildPDF() {
  const objects = [];

  // 1: Catalog
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  // 2: Pages
  objects.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  // 3: Page
  objects.push('3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 4 0 R >>\nendobj\n');
  // 4: Contents stream (we'll include simple text)
  const text = 'BT /F1 24 Tf 100 700 Td (Teste PDF) Tj ET';
  const stream = `4 0 obj\n<< /Length ${text.length} >>\nstream\n${text}\nendstream\nendobj\n`;
  objects.push(stream);
  // 5: Font
  objects.push('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');

  // Build header
  const header = '%PDF-1.4\n%âãÏÓ\n';

  // compute offsets
  let offset = header.length;
  const offsets = [];
  let body = '';
  for (let i = 0; i < objects.length; i++) {
    offsets.push(offset);
    body += objects[i];
    offset += objects[i].length;
  }

  // xref
  const xrefStart = offset;
  let xref = 'xref\n0 ' + (objects.length + 1) + '\n';
  xref += ('0000000000 65535 f \n');
  for (let i = 0; i < offsets.length; i++) {
    const off = String(offsets[i]).padStart(10, '0');
    xref += `${off} 00000 n \n`;
  }

  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return header + body + xref + trailer;
}

const dest = path.join(__dirname, '..', 'public', 'teste.pdf');
try {
  if (!fs.existsSync(path.dirname(dest))) fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buildPDF());
  console.log('Generated', dest);
} catch (err) {
  console.error('Failed to generate PDF', err);
  process.exit(1);
}
