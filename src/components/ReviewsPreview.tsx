import { ArrowRight, MessageCircle, Star } from 'lucide-react';
import { usePublicReviews } from '../hooks/useReviews';
import { DEMO_REVIEW_NOTICE, DEMO_REVIEWS } from '../data/demoReviews';

export function ReviewsPreview() {
  const { reviews, loading, error } = usePublicReviews();
  const latest = reviews.slice(0, 3);
  const showingDemo = !loading && latest.length === 0;
  const displayed = showingDemo ? DEMO_REVIEWS.slice(0, 3) : latest;

  return (
    <section className="space-y-5" aria-labelledby="reviews-preview-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-ink-muted">Спільнота Sensum</p>
          <h2 id="reviews-preview-title" className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-ink">Враження читачів</h2>
          <p className="mt-2 text-sm text-ink-muted max-w-[58ch]">Досвід, думки та маленькі відкриття людей, які працюють із воркбуками Sensum.</p>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-ink-muted">Завантажуємо відгуки…</p>
      ) : (
        <div className="space-y-3">
          {error && (
            <p className="text-xs text-ink-muted">
              Не вдалося завантажити реальні відгуки. Нижче показані демонстраційні приклади.
            </p>
          )}
          {showingDemo && (
            <p className="rounded-lg border border-dashed border-line bg-canvas px-4 py-3 text-xs text-ink-muted">
              Приклади оформлення відгуків · {DEMO_REVIEW_NOTICE}
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {displayed.map((review) => (
              <article key={review.id} className="rounded-xl border border-line bg-paper p-5 flex flex-col">
                <div className="flex items-center gap-1 text-amber-warm" aria-label={`Оцінка: ${review.rating} з 5`}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star key={index} className="w-3.5 h-3.5" fill={index < review.rating ? 'currentColor' : 'none'} strokeWidth={1.7} />
                  ))}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-ink line-clamp-4">«{review.text}»</p>
                <div className="mt-auto pt-5">
                  <p className="text-sm font-semibold text-ink">{'anonymous' in review && review.anonymous ? 'Анонімний читач' : review.authorName}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">{review.workbookTitle}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
      <p className="text-xs text-ink-muted flex items-center gap-2">
        <ArrowRight className="w-3.5 h-3.5" />
        <MessageCircle className="w-3.5 h-3.5" />
        Реальні відгуки з’являються після перевірки модератором.
      </p>
    </section>
  );
}
