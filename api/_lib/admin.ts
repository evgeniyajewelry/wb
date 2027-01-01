import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getDatabase } from 'firebase-admin/database';

const serviceAccountRaw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!serviceAccountRaw) throw new Error('Missing FIREBASE_SERVICE_ACCOUNT');
const serviceAccount = JSON.parse(serviceAccountRaw);

const credential = cert(serviceAccount);
const databaseURL = process.env.FIREBASE_DATABASE_URL || 'https://workbooks-68cf7-default-rtdb.europe-west1.firebasedatabase.app';
const app = getApps()[0] ?? initializeApp({ credential, databaseURL });

export const adminAuth = getAuth(app);
export const adminDb = getDatabase(app);
export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
export const OTP_HASH_SECRET = serviceAccount.private_key as string;

/**
 * Читання через REST: на відміну від SDK, не тримає WebSocket-з'єднання,
 * яке «засинає» разом із serverless-функцією між запитами.
 */
export async function readRest(path: string): Promise<unknown> {
  const { access_token: token } = await credential.getAccessToken();
  const response = await fetch(`${databaseURL.replace(/\/+$/, '')}/${path}.json`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Realtime Database REST: ${response.status}`);
  return response.json();
}

export function json(res: any, status: number, body: unknown) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8').send(JSON.stringify(body));
}
export function parseBody(req: any) {
  if (typeof req.body === 'object' && req.body) return req.body;
  try { return JSON.parse(req.body || '{}'); } catch { return {}; }
}
export function setCookie(res: any, name: string, value: string, maxAge: number) {
  const cookie = `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
  const current = res.getHeader('Set-Cookie');
  res.setHeader('Set-Cookie', current ? [...(Array.isArray(current) ? current : [current]), cookie] : cookie);
}
export function clearCookie(res: any, name: string) {
  const cookie = `${name}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
  const current = res.getHeader('Set-Cookie');
  res.setHeader('Set-Cookie', current ? [...(Array.isArray(current) ? current : [current]), cookie] : cookie);
}
export function getCookie(req: any, name: string): string | null {
  const raw = req.headers?.cookie || '';
  const item = raw.split(';').map((part: string) => part.trim()).find((part: string) => part.startsWith(name + '='));
  if (!item) return null;
  try { return decodeURIComponent(item.slice(name.length + 1)); } catch { return null; }
}
export async function requireAdmin(req: any) {
  const session = getCookie(req, 'sensum_admin_session');
  if (!session) return null;
  try {
    const decoded = await adminAuth.verifySessionCookie(session, true);
    const user = await adminAuth.getUser(decoded.uid);
    if (!user.emailVerified || !user.email || user.email.toLowerCase() !== ADMIN_EMAIL) return null;
    return { uid: user.uid, email: user.email };
  } catch { return null; }
}
export function methodNotAllowed(res: any, allowed: string) {
  res.setHeader('Allow', allowed);
  return json(res, 405, { error: 'Method not allowed' });
}
