import { NextResponse } from 'next/server';
import { isAdmin } from '../../../../lib/auth';
import { buildFimExport } from '../../../../lib/fim-export';
import { queryOne } from '../../../../lib/db';

export const dynamic = 'force-dynamic';

export async function GET(_request, { params }) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Nicht autorisiert' }, { status: 401 });
  }
  const { id } = await params;
  const form = queryOne('SELECT * FROM forms WHERE id = ?', [id]);
  if (!form) {
    return NextResponse.json({ error: 'Formular nicht gefunden' }, { status: 404 });
  }
  if (form.status !== 'approved') {
    return NextResponse.json({ error: 'Formular ist noch nicht final freigegeben' }, { status: 409 });
  }
  const data = buildFimExport(id);
  return NextResponse.json(data, {
    headers: { 'Content-Disposition': `attachment; filename="fim-export-${id}.json"` },
  });
}
