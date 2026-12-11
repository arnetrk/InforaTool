import crypto from 'node:crypto';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'infora_admin_session';

function secret() {
  return process.env.ADMIN_PASSWORD || 'admin123';
}

function sign(value) {
  return crypto.createHmac('sha256', secret()).update(value).digest('hex');
}

export function createSession() {
  return `admin.${sign('admin')}`;
}

export async function isAdmin() {
  const store = await cookies();
  const session = store.get(COOKIE_NAME)?.value;
  if (!session) return false;
  const [value, mac] = session.split('.');
  if (value !== 'admin') return false;
  const expected = sign('admin');
  const a = Buffer.from(mac || '');
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function requireAdmin() {
  if (!(await isAdmin())) {
    throw new Error('Nicht autorisiert');
  }
}

export { COOKIE_NAME };
