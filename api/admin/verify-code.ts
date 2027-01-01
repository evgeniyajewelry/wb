import { createHmac, timingSafeEqual } from 'node:crypto';
import { ADMIN_EMAIL, OTP_HASH_SECRET, adminAuth, adminDb, json, parseBody, getCookie, setCookie, clearCookie, methodNotAllowed } from '../_lib/admin.js';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  const challengeId = getCookie(req, 'sensum_admin_challenge');
  const { code } = parseBody(req);
  if (!challengeId || typeof code !== 'string' || !/^\d{6}$/.test(code)) return json(res, 400, { error: 'Введіть шестизначний код із листа.' });
  try {
    const ref = adminDb.ref(`adminOtpChallenges/${challengeId}`);
    const snapshot = await ref.get();
    const challenge = snapshot.val() as { uid: string; idToken: string; codeHash: string; expiresAt: number; attempts: number } | null;
    if (!challenge) return json(res, 401, { error: 'Код недійсний. Запросіть новий.' });
    if (Date.now() > challenge.expiresAt) {
      await ref.remove(); clearCookie(res, 'sensum_admin_challenge');
      return json(res, 401, { error: 'Термін дії коду минув. Запросіть новий.' });
    }
    if (challenge.attempts >= 5) {
      await ref.remove(); clearCookie(res, 'sensum_admin_challenge');
      return json(res, 429, { error: 'Забагато спроб. Запросіть новий код.' });
    }
    const submitted = createHmac('sha256', OTP_HASH_SECRET).update(`${challengeId}:${code}`).digest();
    const expected = Buffer.from(challenge.codeHash, 'hex');
    const valid = expected.length === submitted.length && timingSafeEqual(expected, submitted);
    if (!valid) {
      await ref.child('attempts').set(challenge.attempts + 1);
      return json(res, 401, { error: 'Неправильний код. Перевірте лист і спробуйте ще раз.' });
    }
    const user = await adminAuth.getUser(challenge.uid);
    if (!user.emailVerified || !user.email || user.email.toLowerCase() !== ADMIN_EMAIL) {
      await ref.remove(); clearCookie(res, 'sensum_admin_challenge');
      return json(res, 403, { error: 'Цей обліковий запис не має прав адміністратора.' });
    }
    await ref.remove();
    const sessionCookie = await adminAuth.createSessionCookie(challenge.idToken, { expiresIn: 4 * 60 * 60 * 1000 });
    setCookie(res, 'sensum_admin_session', sessionCookie, 4 * 60 * 60);
    clearCookie(res, 'sensum_admin_challenge');
    return json(res, 200, { ok: true });
  } catch (error) {
    console.error('Admin OTP verification failed:', error);
    return json(res, 500, { error: 'Не вдалося підтвердити код. Спробуйте пізніше.' });
  }
}
