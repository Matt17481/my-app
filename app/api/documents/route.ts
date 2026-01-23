import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    const uploads = path.join(process.cwd(), 'public', 'uploads');
    const docs = [] as any[];

    if (fs.existsSync(uploads)) {
      const files = fs.readdirSync(uploads);
      for (const f of files) {
        docs.push({
          document_id: f,
          filename: f.replace(/^[0-9-]+-/, ''),
          num_pages: 1,
          status: 'done',
          created_at: fs.statSync(path.join(uploads, f)).ctime.toISOString(),
          fileUrl: `/uploads/${f}`,
        });
      }
    }

    return new Response(JSON.stringify(docs), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (err) {
    console.error('list docs error', err);
    return new Response('Failed', { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const body = await req.json();
    const documentId = body?.document_id;
    if (!documentId) return new Response('Missing document_id', { status: 400 });

    const uploads = path.join(process.cwd(), 'public', 'uploads');
    const target = path.join(uploads, documentId);
    if (fs.existsSync(target)) {
      fs.unlinkSync(target);
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }

    return new Response('Not found', { status: 404 });
  } catch (err) {
    console.error('delete doc error', err);
    return new Response('Failed', { status: 500 });
  }
}
