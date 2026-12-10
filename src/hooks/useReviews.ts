import { useEffect, useState } from 'react';
import {
  subscribeToOwnReview,
  subscribeToPublicReviews,
  submitReview,
  type WorkbookReview,
} from '../lib/reviews';

export function usePublicReviews() {
  const [reviews, setReviews] = useState<WorkbookReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribeToPublicReviews(
    (nextReviews) => {
      setReviews(nextReviews);
      setLoading(false);
      setError(null);
    },
    () => {
      setLoading(false);
      setError('Не вдалося завантажити відгуки.');
    },
  ), []);

  return { reviews, loading, error };
}

export function useOwnReview(uid: string | null, workbookId: string) {
  const [review, setReview] = useState<Omit<WorkbookReview, 'id'> | null>(null);
  const [loading, setLoading] = useState(Boolean(uid));

  useEffect(() => {
    if (!uid) {
      setReview(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    return subscribeToOwnReview(uid, workbookId, (nextReview) => {
      setReview(nextReview);
      setLoading(false);
    }, () => setLoading(false));
  }, [uid, workbookId]);

  return { review, loading };
}

export { submitReview };
