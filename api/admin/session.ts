import { json, requireAdmin, methodNotAllowed } from '../_lib/admin.js';

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  const admin = await requireAdmin(req);
  if (!admin) return json(res, 401, { authenticated: false });
  return json(res, 200, { authenticated: true, email: admin.email });
}
