import { createHmac, timingSafeEqual } from 'node:crypto';
import { ADMIN_EMAIL, OTP_HASH_SECRET, adminAuth, adminDb, json, parseBody, getCookie, setCookie, clearCookie, methodNotAllowed } from '../_lib/admin';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  const challengeId = getCookie(req, 'sensum_admin_challenge');
  const { code } = parseBody(req);
  if (!challengeId || typeof code !== 'string' || !/^\d{6}$/.test(code)) return json(res, 400, { error: 'Введите шестизначный код из письма.' });
  try {
    const ref = adminDb.ref(`adminOtpChallenges/${challengeId}`);
    const snapshot = await ref.get();
    const challenge = snapshot.val() as { uid: string; codeHash: string; expiresAt: number; attempts: number } | null;
    if (!challenge) return json(res, 401, { error: 'Код недействителен. Запросите новый.' });
    if (Date.now() > challenge.expiresAt) {
      await ref.remove(); clearCookie(res, 'sensum_admin_challenge');
      return json(res, 401, { error: 'Срок действия кода истёк. Запросите новый.' });
    }
    if (challenge.attempts >= 5) {
      await ref.remove(); clearCookie(res, 'sensum_admin_challenge');
      return json(res, 429, { error: 'Превышено число попыток. Запросите новый код.' });
    }
    const submitted = createHmac('sha256', OTP_HASH_SECRET).update(`${challengeId}:${code}`).digest();
    const expected = Buffer.from(challenge.codeHash, 'hex');
    const valid = expected.length === submitted.length && timingSafeEqual(expected, submitted);
    if (!valid) {
      await ref.child('attempts').set(challenge.attempts + 1);
      return json(res, 401, { error: 'Неверный код. Проверьте письмо и попробуйте ещё раз.' });
    }
    const user = await adminAuth.getUser(challenge.uid);
    if (!user.emailVerified || !user.email || user.email.toLowerCase() !== ADMIN_EMAIL) {
      await ref.remove(); clearCookie(res, 'sensum_admin_challenge');
      return json(res, 403, { error: 'У этой учётной записи нет прав администратора.' });
    }
    await ref.remove();
    const sessionCookie = await adminAuth.createSessionCookie(
      // A fresh custom token is not an ID token; mint a custom claim-bound session from a verified sign-in token instead.
      // The ID token is stored only in the server-side challenge during the next revision.
      '', { expiresIn: 4 * 60 * 60 * 1000 },
    );
    setCookie(res, 'sensum_admin_session', sessionCookie, 4 * 60 * 60);
    clearCookie(res, 'sensum_admin_challenge');
    return json(res, 200, { ok: true });
  } catch (error) {
    console.error('Admin OTP verification failed:', error);
    return json(res, 500, { error: 'Не удалось подтвердить код. Попробуйте позже.' });
  }
}
