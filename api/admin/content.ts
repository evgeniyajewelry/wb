import { adminDb, json, parseBody, requireAdmin, methodNotAllowed } from '../_lib/admin.js';
import { validateChapters } from '../_lib/content.js';

const HISTORY_LIMIT = 20;

interface Stored { data: string; savedAt: number }

async function read(path: string): Promise<Stored | null> {
  const value = (await adminDb.ref(path).get()).val();
  return value && typeof value.data === 'string' ? value : null;
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET' && req.method !== 'POST') return methodNotAllowed(res, 'GET, POST');
  res.setHeader('Cache-Control', 'no-store');
  const admin = await requireAdmin(req);
  if (!admin) return json(res, 401, { error: 'Сесія завершилася. Увійдіть ще раз.' });

  try {
    if (req.method === 'GET') {
      const version = req.query?.version;
      if (version !== undefined) {
        if (typeof version !== 'string' || !/^[\w-]{1,64}$/.test(version)) return json(res, 400, { error: 'Некоректний запит.' });
        const entry = await read(`cms/versions/${version}`);
        if (!entry) return json(res, 404, { error: 'Версію не знайдено.' });
        return json(res, 200, { chapters: JSON.parse(entry.data) });
      }
      const [draft, published, historySnap] = await Promise.all([
        read('cms/draft'), read('cms/published'), adminDb.ref('cms/history').get(),
      ]);
      const history = Object.entries((historySnap.val() || {}) as Record<string, { savedAt: number; count: number }>)
        .map(([id, item]) => ({ id, savedAt: item.savedAt, count: item.count }))
        .sort((a, b) => b.savedAt - a.savedAt);
      return json(res, 200, {
        draft: draft ? JSON.parse(draft.data) : null,
        published: published ? JSON.parse(published.data) : null,
        revision: draft?.savedAt ?? 0,
        history,
      });
    }

    const { action, chapters, revision } = parseBody(req);
    if (action !== 'save' && action !== 'publish') return json(res, 400, { error: 'Некоректний запит.' });
    const result = validateChapters(chapters);
    if ('error' in result) return json(res, 400, { error: result.error });

    const data = JSON.stringify(result.chapters);
    const current = await read('cms/draft');
    // Захист від перезапису: чернетку могли змінити в іншій вкладці.
    if ((current?.savedAt ?? 0) !== revision) {
      return json(res, 409, { error: 'Чернетку вже змінено в іншій вкладці. Скопіюйте свій текст і оновіть сторінку.' });
    }

    const savedAt = Math.max(Date.now(), (current?.savedAt ?? 0) + 1);
    const updates: Record<string, unknown> = { 'cms/draft': { data, savedAt } };
    let history: { id: string; savedAt: number; count: number } | null = null;
    if (action === 'publish') {
      const id = adminDb.ref('cms/history').push().key as string;
      history = { id, savedAt, count: result.chapters.length };
      updates['cms/published'] = { data, savedAt };
      updates[`cms/versions/${id}`] = { data, savedAt };
      updates[`cms/history/${id}`] = { savedAt, count: result.chapters.length };
      const old = Object.entries(((await adminDb.ref('cms/history').get()).val() || {}) as Record<string, { savedAt: number }>)
        .sort(([, a], [, b]) => b.savedAt - a.savedAt)
        .slice(HISTORY_LIMIT - 1);
      for (const [oldId] of old) {
        updates[`cms/versions/${oldId}`] = null;
        updates[`cms/history/${oldId}`] = null;
      }
    }
    await adminDb.ref().update(updates);
    return json(res, 200, { ok: true, revision: savedAt, chapters: result.chapters, history });
  } catch (error) {
    console.error('Admin content request failed:', error);
    return json(res, 500, { error: 'Не вдалося виконати дію. Спробуйте ще раз.' });
  }
}
