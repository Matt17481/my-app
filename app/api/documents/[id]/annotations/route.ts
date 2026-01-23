import fs from 'fs';
import path from 'path';

export async function GET(_req: Request, context: { params: { id: string } }) {
  try {
    const { id } = context.params;
    const uploads = path.join(process.cwd(), 'public', 'uploads');
    const annotationsPath = path.join(uploads, `${id}.annotations.json`);
    if (!fs.existsSync(annotationsPath)) return new Response('Not found', { status: 404 });
    const raw = fs.readFileSync(annotationsPath, 'utf-8');
    return new Response(raw, { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (err) {
    console.error('read annotations error', err);
    return new Response('Failed', { status: 500 });
  }
}

export async function POST(req: Request, context: { params: { id: string } }) {
  try {
    const { id } = context.params;
    const body = await req.json();
    if (!body || !('annotations' in body)) return new Response('Missing annotations', { status: 400 });

    const uploads = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploads)) fs.mkdirSync(uploads, { recursive: true });

    const annotationsPath = path.join(uploads, `${id}.annotations.json`);
    fs.writeFileSync(annotationsPath, JSON.stringify(body.annotations, null, 2), 'utf-8');

    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (err) {
    console.error('save annotations error', err);
    return new Response('Failed', { status: 500 });
  }
}
