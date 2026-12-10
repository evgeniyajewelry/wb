import { useEffect, useState } from 'react';
import { LockKeyhole, MessageCircle, Send, Star } from 'lucide-react';
import { useOwnReview, usePublicReviews, submitReview } from '../hooks/useReviews';
import { subscribeToPublicComments, submitReviewComment, type ReviewComment, type WorkbookReview } from '../lib/reviews';
import { DEMO_REVIEW_NOTICE, DEMO_REVIEWS } from '../data/demoReviews';

interface ReviewsSectionProps {
  workbookId: string;
  workbookTitle: string;
  user: { uid: string; displayName: string | null } | null;
  hasCompletedExercise: boolean;
  onGoToAccount: () => void;
}

function ReviewCard({
  review,
  user,
  displayName,
}: {
  review: WorkbookReview;
  user: ReviewsSectionProps['user'];
  displayName: string;
}) {
  const [comments, setComments] = useState<ReviewComment[]>([]);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentAnonymous, setCommentAnonymous] = useState(false);
  const [commentAuthorName, setCommentAuthorName] = useState(displayName === 'Читач Sensum' ? '' : displayName);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => subscribeToPublicComments(review.id, setComments), [review.id]);

  const sendComment = async () => {
    if (!user || commentText.trim().length < 3 || (!commentAnonymous && commentAuthorName.trim().length < 2) || sending) return;
    setSending(true);
    setNotice('');
    try {
      await submitReviewComment({
        uid: user.uid,
        reviewId: review.id,
        authorName: commentAnonymous ? 'Анонімний читач' : commentAuthorName.trim(),
        anonymous: commentAnonymous,
        text: commentText,
      });
      setCommentText('');
      setNotice('Коментар надіслано на модерацію.');
    } catch {
      setNotice('Не вдалося надіслати коментар. Спробуй ще раз.');
    } finally {
      setSending(false);
    }
  };

  return (
    <article className="rounded-xl border border-line bg-paper p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink">{review.anonymous ? 'Анонімний читач' : review.authorName}</p>
        <div className="flex items-center gap-1 text-amber-warm" aria-label={`Оцінка: ${review.rating} з 5`}>
          {Array.from({ length: 5 }, (_, index) => (
            <Star key={index} className="w-3.5 h-3.5" fill={index < review.rating ? 'currentColor' : 'none'} />
          ))}
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-ink whitespace-pre-wrap">{review.text}</p>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="text-xs text-ink-muted">{new Date(review.createdAt).toLocaleDateString('uk-UA')}</span>
        <button type="button" onClick={() => setCommentsOpen((value) => !value)} className="inline-flex items-center gap-1.5 text-xs font-medium text-sage hover:text-sage-hover">
          <MessageCircle className="w-3.5 h-3.5" />
          Коментарі ({comments.length})
        </button>
      </div>

      {commentsOpen && (
        <div className="mt-4 space-y-3 border-t border-line pt-4">
          {comments.length === 0 ? (
            <p className="text-xs text-ink-muted">Поки немає опублікованих коментарів.</p>
          ) : comments.map((comment) => (
            <div key={comment.id} className="rounded-lg bg-canvas p-3">
              <p className="text-xs font-semibold text-ink">{comment.anonymous ? 'Анонімний читач' : comment.authorName}</p>
              <p className="mt-1 text-sm text-ink whitespace-pre-wrap">{comment.text}</p>
            </div>
          ))}
          {user ? (
            <div className="space-y-2">
              <textarea value={commentText} onChange={(event) => setCommentText(event.target.value)} rows={2} maxLength={500} placeholder="Напиши коментар…" className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-sage" />
              {!commentAnonymous && <input value={commentAuthorName} onChange={(event) => setCommentAuthorName(event.target.value)} maxLength={40} placeholder="Твоє ім’я для відображення" className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-sage" />}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs text-ink-muted">
                  <input type="checkbox" checked={commentAnonymous} onChange={(event) => setCommentAnonymous(event.target.checked)} />
                  Анонімно
                </label>
                <button type="button" onClick={() => void sendComment()} disabled={commentText.trim().length < 3 || (!commentAnonymous && commentAuthorName.trim().length < 2) || sending} className="inline-flex items-center gap-2 rounded-lg bg-sage px-3 py-2 text-xs font-medium text-white disabled:opacity-50">
                  <Send className="w-3.5 h-3.5" /> Надіслати
                </button>
              </div>
              {notice && <p role="status" className="text-xs text-ink-muted">{notice}</p>}
              <p className="text-[11px] text-ink-muted">Коментар стане видимим після перевірки модератором.</p>
            </div>
          ) : (
            <p className="text-xs text-ink-muted">Увійди до особистого кабінету, щоб залишити коментар.</p>
          )}
        </div>
      )}
    </article>
  );
}

export function ReviewsSection({
  workbookId,
  workbookTitle,
  user,
  hasCompletedExercise,
  onGoToAccount,
}: ReviewsSectionProps) {
  const { reviews, loading, error } = usePublicReviews();
  const { review: ownReview, loading: ownReviewLoading } = useOwnReview(user?.uid ?? null, workbookId);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [authorName, setAuthorName] = useState(user?.displayName?.trim() ?? '');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');

  const workbookReviews = reviews.filter((review) => review.workbookId === workbookId);
  const average = workbookReviews.length
    ? workbookReviews.reduce((sum, review) => sum + review.rating, 0) / workbookReviews.length
    : 0;
  const displayName = user?.displayName?.trim() || 'Читач Sensum';

  useEffect(() => {
    if (user?.displayName?.trim()) setAuthorName(user.displayName.trim());
  }, [user?.displayName]);

  const sendReview = async () => {
    if (!user || !hasCompletedExercise || ownReview || text.trim().length < 20 || (!anonymous && authorName.trim().length < 2) || sending) return;
    setSending(true);
    setNotice('');
    try {
      await submitReview({
        uid: user.uid,
        workbookId,
        workbookTitle,
        authorName: anonymous ? 'Анонімний читач' : authorName.trim(),
        anonymous,
        rating,
        text,
      });
      setNotice('Дякуємо! Відгук надіслано на перевірку модератором.');
      setText('');
    } catch {
      setNotice('Не вдалося надіслати відгук. Перевір з’єднання та спробуй ще раз.');
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="space-y-6" aria-labelledby="workbook-reviews-title">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-ink-muted">Досвід читачів</p>
          <h2 id="workbook-reviews-title" className="mt-1 font-serif text-3xl font-semibold text-ink">Відгуки про воркбук</h2>
          <p className="mt-1 text-sm text-ink-muted">Думки та відкриття тих, хто вже попрацював із матеріалом.</p>
        </div>
        <div className="rounded-xl border border-line bg-paper px-4 py-3">
          <p className="font-serif text-2xl font-semibold text-ink">{workbookReviews.length ? average.toFixed(1) : '—'}</p>
          <p className="text-xs text-ink-muted">{workbookReviews.length ? `На основі ${workbookReviews.length} відгуків` : 'Поки немає оцінок'}</p>
        </div>
      </div>

      {loading ? <p className="text-sm text-ink-muted">Завантажуємо відгуки…</p> : error ? <p className="text-sm text-ink-muted">{error}</p> : workbookReviews.length ? (
        <div className="space-y-3">
          {workbookReviews.map((review) => <ReviewCard key={review.id} review={review} user={user} displayName={displayName} />)}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="rounded-lg border border-dashed border-line bg-canvas px-4 py-3 text-xs text-ink-muted">
            Нижче — приклади того, як виглядатимуть відгуки. {DEMO_REVIEW_NOTICE}
          </p>
          {DEMO_REVIEWS.filter((review) => review.workbookTitle === workbookTitle).slice(0, 3).map((review) => (
            <article key={review.id} className="rounded-xl border border-dashed border-line bg-paper p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink">{review.authorName} <span className="ml-1 text-[10px] font-normal uppercase tracking-wide text-ink-muted">Приклад</span></p>
                <div className="flex items-center gap-1 text-amber-warm" aria-label={`Демонстраційна оцінка: ${review.rating} з 5`}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star key={index} className="h-3.5 w-3.5" fill={index < review.rating ? 'currentColor' : 'none'} />
                  ))}
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink">{review.text}</p>
            </article>
          ))}
          <div className="rounded-xl border border-line bg-paper p-5 text-center">
            <MessageCircle className="mx-auto mb-2 h-6 w-6 text-sage" />
            <p className="font-serif text-lg font-semibold text-ink">Твій відгук може стати першим справжнім</p>
            <p className="mt-1 text-sm text-ink-muted">Реальні відгуки з’являться тут після модерації.</p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-line bg-paper p-5 sm:p-7 space-y-4">
        <div>
          <h3 className="font-serif text-2xl font-semibold text-ink">Поділися своїм досвідом</h3>
          <p className="mt-1 text-sm text-ink-muted">Один відгук на цей воркбук. Після надсилання його не можна редагувати самостійно — для виправлень звернися до адміністратора.</p>
        </div>

        {!user ? (
          <div className="rounded-xl bg-canvas p-4">
            <p className="text-sm text-ink">Щоб залишити відгук, увійди до особистого кабінету.</p>
            <button type="button" onClick={onGoToAccount} className="mt-3 rounded-lg bg-sage px-4 py-2.5 text-sm font-medium text-white">Увійти до кабінету</button>
          </div>
        ) : !hasCompletedExercise ? (
          <div className="rounded-xl bg-canvas p-4 flex items-start gap-3">
            <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-ink-muted" />
            <div>
              <p className="text-sm font-semibold text-ink">Відгук стане доступним після першої вправи</p>
              <p className="mt-1 text-sm text-ink-muted">Попрацюй хоча б з однією практичною вправою та познач її виконаною у воркбуці.</p>
            </div>
          </div>
        ) : ownReviewLoading ? (
          <p className="text-sm text-ink-muted">Перевіряємо твої відгуки…</p>
        ) : ownReview ? (
          <div className="rounded-xl bg-canvas p-4">
            <p className="text-sm font-semibold text-ink">Твій відгук уже надіслано</p>
            <p className="mt-1 text-sm text-ink-muted">{ownReview.status === 'approved' ? 'Відгук опубліковано.' : ownReview.status === 'rejected' ? 'Відгук не пройшов модерацію. Для уточнень звернися до адміністратора.' : 'Відгук очікує перевірки модератором.'}</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-ink mb-2">Твоя оцінка</p>
              <div className="flex items-center gap-1" role="group" aria-label="Оцінка воркбука від 1 до 5">
                {Array.from({ length: 5 }, (_, index) => (
                  <button key={index} type="button" onClick={() => setRating(index + 1)} aria-label={`${index + 1} з 5`} aria-pressed={rating === index + 1} className="rounded p-1">
                    <Star className={`h-7 w-7 ${index < rating ? 'text-amber-warm' : 'text-ink-muted/40'}`} fill={index < rating ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
            </div>
            <label className="block text-sm font-medium text-ink">
              Твій відгук
              <textarea value={text} onChange={(event) => setText(event.target.value)} rows={4} minLength={20} maxLength={1500} placeholder="Що було корисним? Які відкриття ти зробив(-ла)? Що змінилося після роботи з воркбуком?" className="mt-2 w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-sage" />
              <span className="mt-1 block text-xs font-normal text-ink-muted">{text.trim().length}/1500 символів · щонайменше 20</span>
            </label>
            {!anonymous && <label className="block text-sm font-medium text-ink">
              Ім’я для відображення
              <input value={authorName} onChange={(event) => setAuthorName(event.target.value)} maxLength={40} placeholder="Як до тебе звертатися?" className="mt-2 w-full rounded-lg border border-line bg-canvas px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-sage" />
            </label>}
            <label className="inline-flex items-center gap-2 text-sm text-ink-muted">
              <input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} />
              Опублікувати анонімно
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => void sendReview()} disabled={text.trim().length < 20 || (!anonymous && authorName.trim().length < 2) || sending} className="inline-flex items-center gap-2 rounded-lg bg-sage px-5 py-3 text-sm font-medium text-white hover:bg-sage-hover disabled:opacity-50">
                <Send className="h-4 w-4" /> {sending ? 'Надсилаємо…' : 'Надіслати на модерацію'}
              </button>
              <span className="text-xs text-ink-muted">Публікація після ручної перевірки.</span>
            </div>
          </div>
        )}
        {notice && <p role="status" className="text-sm text-sage">{notice}</p>}
      </div>
    </section>
  );
}
