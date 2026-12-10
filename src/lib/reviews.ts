import { onValue, push, ref, set, type Unsubscribe } from 'firebase/database';
import { database } from './firebase';

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface WorkbookReview {
  id: string;
  userId: string;
  workbookId: string;
  workbookTitle: string;
  authorName: string;
  anonymous: boolean;
  rating: number;
  text: string;
  status: ReviewStatus;
  createdAt: number;
}

export interface ReviewComment {
  id: string;
  userId: string;
  authorName: string;
  anonymous: boolean;
  text: string;
  status: ReviewStatus;
  createdAt: number;
}

function asReviews(value: Record<string, unknown> | null): WorkbookReview[] {
  if (!value) return [];
  return Object.entries(value)
    .map(([id, item]) => ({ ...(item as Omit<WorkbookReview, 'id'>), id }))
    .filter((item) => item.status === 'approved' && typeof item.text === 'string')
    .sort((a, b) => b.createdAt - a.createdAt);
}

function asComments(value: Record<string, unknown> | null): ReviewComment[] {
  if (!value) return [];
  return Object.entries(value)
    .map(([id, item]) => ({ ...(item as Omit<ReviewComment, 'id'>), id }))
    .filter((item) => item.status === 'approved' && typeof item.text === 'string')
    .sort((a, b) => a.createdAt - b.createdAt);
}

export function subscribeToPublicReviews(
  callback: (reviews: WorkbookReview[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(database, 'publicReviews'),
    (snapshot) => callback(asReviews(snapshot.val())),
    (error) => onError?.(error),
  );
}

export function subscribeToPublicComments(
  reviewId: string,
  callback: (comments: ReviewComment[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(database, `publicComments/${reviewId}`),
    (snapshot) => callback(asComments(snapshot.val())),
    (error) => onError?.(error),
  );
}

export function subscribeToOwnReview(
  uid: string,
  workbookId: string,
  callback: (review: Omit<WorkbookReview, 'id'> | null) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(database, `reviewSubmissions/${uid}/${workbookId}`),
    (snapshot) => callback(snapshot.exists() ? snapshot.val() : null),
    (error) => onError?.(error),
  );
}

export async function submitReview(input: {
  uid: string;
  workbookId: string;
  workbookTitle: string;
  authorName: string;
  anonymous: boolean;
  rating: number;
  text: string;
}): Promise<void> {
  const reviewRef = ref(database, `reviewSubmissions/${input.uid}/${input.workbookId}`);
  await set(reviewRef, {
    userId: input.uid,
    workbookId: input.workbookId,
    workbookTitle: input.workbookTitle,
    authorName: input.anonymous ? 'Анонімний читач' : input.authorName,
    anonymous: input.anonymous,
    rating: input.rating,
    text: input.text.trim(),
    status: 'pending',
    createdAt: Date.now(),
  });
}

export async function submitReviewComment(input: {
  uid: string;
  reviewId: string;
  authorName: string;
  anonymous: boolean;
  text: string;
}): Promise<void> {
  const commentRef = push(ref(database, `commentSubmissions/${input.uid}/${input.reviewId}`));
  await set(commentRef, {
    userId: input.uid,
    reviewId: input.reviewId,
    authorName: input.anonymous ? 'Анонімний читач' : input.authorName,
    anonymous: input.anonymous,
    text: input.text.trim(),
    status: 'pending',
    createdAt: Date.now(),
  });
}
