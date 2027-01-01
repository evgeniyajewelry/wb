import { adminDb, json, methodNotAllowed } from './_lib/admin.js';

/** Публічний контент сайту. null означає, що з адмінки ще нічого не публікували. */
export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  try {
    const data = (await adminDb.ref('cms/published/data').get()).val();
    const chapters = typeof data === 'string' ? JSON.parse(data) : null;
    // Кешує лише CDN Vercel: браузер щоразу запитує актуальну версію.
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=10, stale-while-revalidate=86400');
    return json(res, 200, { chapters });
  } catch (error) {
    console.error('Public content request failed:', error);
    res.setHeader('Cache-Control', 'no-store');
    return json(res, 500, { error: 'Не вдалося завантажити контент.' });
  }
}
