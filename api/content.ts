import { json, methodNotAllowed, readRest } from './_lib/admin.js';

/** Публічний контент сайту. null означає, що з адмінки ще нічого не публікували. */
export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  try {
    const data = await readRest('cms/published/data');
    const chapters = typeof data === 'string' ? JSON.parse(data) : null;
    // Без кешу: після публікації читачі одразу отримують нову версію.
    res.setHeader('Cache-Control', 'no-store');
    return json(res, 200, { chapters });
  } catch (error) {
    console.error('Public content request failed:', error);
    res.setHeader('Cache-Control', 'no-store');
    return json(res, 500, { error: 'Не вдалося завантажити контент.' });
  }
}
