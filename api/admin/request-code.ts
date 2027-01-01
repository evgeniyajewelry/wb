import { createHmac, randomInt, randomUUID } from 'node:crypto';
import { ADMIN_EMAIL, OTP_HASH_SECRET, adminAuth, adminDb, json, parseBody, setCookie, methodNotAllowed } from '../_lib/admin.js';

const WINDOW_MS = 5 * 60 * 1000;
const OTP_TTL_MS = 5 * 60 * 1000;

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  if (!process.env.FIREBASE_WEB_API_KEY || !process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL || !ADMIN_EMAIL) {
    return json(res, 500, { error: 'Авторизацію адміністратора не налаштовано: перевірте змінні середовища.' });
  }
  const { email, password } = parseBody(req);
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return json(res, 400, { error: 'Введіть email і пароль.' });
  }
  if (email.trim().toLowerCase() !== ADMIN_EMAIL) return json(res, 401, { error: 'Неправильний email або пароль.' });

  try {
    const authResponse = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${process.env.FIREBASE_WEB_API_KEY}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), password, returnSecureToken: true }),
    });
    if (!authResponse.ok) return json(res, 401, { error: 'Неправильний email або пароль.' });
    const credentials = await authResponse.json() as { idToken: string; localId: string; email: string };
    const decoded = await adminAuth.verifyIdToken(credentials.idToken);
    const user = await adminAuth.getUser(decoded.uid);
    if (!user.emailVerified || !user.email || user.email.toLowerCase() !== ADMIN_EMAIL) {
      return json(res, 403, { error: 'Підтвердьте email адміністратора у Firebase.' });
    }

    const now = Date.now();
    const recent = await adminDb.ref(`adminOtpRate/${user.uid}`).get();
    const rate = recent.val() as { windowStart?: number; count?: number } | null;
    if (rate?.windowStart && now - rate.windowStart < WINDOW_MS && (rate.count || 0) >= 3) {
      return json(res, 429, { error: 'Забагато запитів. Спробуйте через 5 хвилин.' });
    }
    const nextRate = rate?.windowStart && now - rate.windowStart < WINDOW_MS
      ? { windowStart: rate.windowStart, count: (rate.count || 0) + 1 }
      : { windowStart: now, count: 1 };
    await adminDb.ref(`adminOtpRate/${user.uid}`).set(nextRate);

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const challengeId = randomUUID();
    const codeHash = createHmac('sha256', OTP_HASH_SECRET).update(`${challengeId}:${code}`).digest('hex');
    await adminDb.ref(`adminOtpChallenges/${challengeId}`).set({
      uid: user.uid, idToken: credentials.idToken, codeHash, expiresAt: now + OTP_TTL_MS, attempts: 0, createdAt: now,
    });

    const mailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL,
        to: [ADMIN_EMAIL],
        subject: 'Код входу в Sensum Admin',
        html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#172033"><h2>Sensum Admin</h2><p>Використайте цей код, щоб підтвердити вхід:</p><div style="font-size:32px;font-weight:700;letter-spacing:8px;padding:20px;background:#f3f4f6;border-radius:12px;text-align:center">${code}</div><p>Код дійсний 5 хвилин, його можна використати лише один раз.</p><p style="color:#667085;font-size:12px">Якщо ви не намагалися увійти, проігноруйте цей лист.</p></div>`,
      }),
    });
    if (!mailResponse.ok) {
      await adminDb.ref(`adminOtpChallenges/${challengeId}`).remove();
      const detail = await mailResponse.text();
      console.error('Resend delivery failed:', detail);
      return json(res, 502, { error: 'Не вдалося надіслати лист. Перевірте налаштування Resend.' });
    }
    setCookie(res, 'sensum_admin_challenge', challengeId, 5 * 60);
    return json(res, 200, { ok: true, message: 'Код надіслано на пошту адміністратора.' });
  } catch (error) {
    console.error('Admin OTP request failed:', error);
    return json(res, 500, { error: 'Не вдалося розпочати авторизацію. Спробуйте пізніше.' });
  }
}
