import { clearCookie, json, methodNotAllowed } from '../_lib/admin.js';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  clearCookie(res, 'sensum_admin_session');
  clearCookie(res, 'sensum_admin_challenge');
  return json(res, 200, { ok: true });
}
