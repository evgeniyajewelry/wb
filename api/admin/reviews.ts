import { adminDb, json, parseBody, requireAdmin, methodNotAllowed } from '../_lib/admin.js';

type Status = 'pending' | 'approved' | 'rejected';
type Tree = Record<string, any>;

const ANONYMOUS_NAME = 'Анонімний читач';

/** Ключ Realtime Database: без символів, які змінюють шлях. */
function isKey(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 200 && !/[.#$\[\]\/\x00-\x1f\x7f]/.test(value);
}

function asStatus(value: unknown): Status {
  return value === 'approved' || value === 'rejected' ? value : 'pending';
}

function publicFields(item: any) {
  return {
    authorName: item.anonymous ? ANONYMOUS_NAME : String(item.authorName || 'Читач Sensum'),
    anonymous: Boolean(item.anonymous),
    text: String(item.text || ''),
    createdAt: Number(item.createdAt) || Date.now(),
  };
}

function asRating(value: unknown) {
  return Math.min(5, Math.max(1, Math.round(Number(value) || 1)));
}

/** Відгуки, схвалені раніше вручну через Firebase Console, не мають publicId — шукаємо їхню копію. */
function findManualCopy(item: any, workbookId: string, published: Tree): string | null {
  const match = Object.entries(published).find(([, copy]) => (
    copy?.workbookId === workbookId && copy?.text === item.text && copy?.createdAt === item.createdAt
  ));
  return match ? match[0] : null;
}

async function list(res: any) {
  const [reviewsSnap, commentsSnap, publicSnap] = await Promise.all([
    adminDb.ref('reviewSubmissions').get(),
    adminDb.ref('commentSubmissions').get(),
    adminDb.ref('publicReviews').get(),
  ]);
  const published: Tree = publicSnap.val() || {};

  const reviews = Object.entries((reviewsSnap.val() || {}) as Tree).flatMap(([uid, byWorkbook]) => (
    Object.entries((byWorkbook || {}) as Tree).map(([workbookId, item]) => ({
      uid,
      parentId: workbookId,
      context: String(item.workbookTitle || workbookId),
      rating: asRating(item.rating),
      status: asStatus(item.status),
      ...publicFields(item),
    }))
  ));

  const comments = Object.entries((commentsSnap.val() || {}) as Tree).flatMap(([uid, byReview]) => (
    Object.entries((byReview || {}) as Tree).flatMap(([reviewId, byId]) => (
      Object.entries((byId || {}) as Tree).map(([commentId, item]) => ({
        uid,
        parentId: reviewId,
        commentId,
        context: published[reviewId]?.text ? String(published[reviewId].text) : '',
        status: asStatus(item.status),
        ...publicFields(item),
      }))
    ))
  ));

  return json(res, 200, { reviews, comments });
}

async function moderateReview(uid: string, workbookId: string, status: Status) {
  const ref = adminDb.ref(`reviewSubmissions/${uid}/${workbookId}`);
  const item = (await ref.get()).val();
  if (!item) return false;

  let publicId: string | null = isKey(item.publicId) ? item.publicId : null;
  if (!publicId) {
    const published = (await adminDb.ref('publicReviews').get()).val() || {};
    const candidate = findManualCopy(item, workbookId, published)
      ?? (status === 'approved' ? adminDb.ref('publicReviews').push().key : null);
    if (candidate) {
      // Транзакція гарантує один publicId, навіть якщо кнопку натиснули двічі.
      const result = await ref.child('publicId').transaction((current: string | null) => current ?? candidate);
      publicId = result.snapshot.val();
    }
  }

  const updates: Tree = {
    [`reviewSubmissions/${uid}/${workbookId}/status`]: status,
    [`reviewSubmissions/${uid}/${workbookId}/moderatedAt`]: Date.now(),
  };
  if (publicId) {
    updates[`publicReviews/${publicId}`] = status === 'approved'
      ? {
          ...publicFields(item),
          workbookId,
          workbookTitle: String(item.workbookTitle || ''),
          rating: asRating(item.rating),
          status: 'approved',
        }
      : null;
  }
  await adminDb.ref().update(updates);
  return true;
}

async function moderateComment(uid: string, reviewId: string, commentId: string, status: Status) {
  const path = `commentSubmissions/${uid}/${reviewId}/${commentId}`;
  const item = (await adminDb.ref(path).get()).val();
  if (!item) return false;
  await adminDb.ref().update({
    [`${path}/status`]: status,
    [`${path}/moderatedAt`]: Date.now(),
    [`publicComments/${reviewId}/${commentId}`]: status === 'approved' ? { ...publicFields(item), status: 'approved' } : null,
  });
  return true;
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET' && req.method !== 'POST') return methodNotAllowed(res, 'GET, POST');
  res.setHeader('Cache-Control', 'no-store');
  const admin = await requireAdmin(req);
  if (!admin) return json(res, 401, { error: 'Сесія завершилася. Увійдіть ще раз.' });

  try {
    if (req.method === 'GET') return await list(res);

    const { type, uid, parentId, commentId, status } = parseBody(req);
    const validTarget = isKey(uid) && isKey(parentId) && (type === 'review' || (type === 'comment' && isKey(commentId)));
    if (!validTarget || (status !== 'approved' && status !== 'rejected')) {
      return json(res, 400, { error: 'Некоректний запит.' });
    }
    const found = type === 'review'
      ? await moderateReview(uid, parentId, status)
      : await moderateComment(uid, parentId, commentId, status);
    if (!found) return json(res, 404, { error: 'Запис не знайдено. Оновіть список.' });
    return json(res, 200, { ok: true });
  } catch (error) {
    console.error('Admin reviews request failed:', error);
    return json(res, 500, { error: 'Не вдалося виконати дію. Спробуйте ще раз.' });
  }
}
