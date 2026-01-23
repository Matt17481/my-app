import fs from 'fs';
import path from 'path';

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get('file') as unknown as File | null;
    if (!file) return new Response('No file', { status: 400 });

    const filename = `${Date.now()}-${(file as any).name}`;
    const arrayBuffer = await (file as any).arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploads = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploads)) fs.mkdirSync(uploads, { recursive: true });

    const outPath = path.join(uploads, filename);
    fs.writeFileSync(outPath, buffer);

    const doc = {
      document_id: filename,
      filename: (file as any).name,
      num_pages: 1,
      status: 'done',
      created_at: new Date().toISOString(),
      fileUrl: `/uploads/${filename}`,
    };

    return new Response(JSON.stringify(doc), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (err) {
    console.error('upload error', err);
    return new Response('Upload failed', { status: 500 });
  }
}
