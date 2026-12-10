import { ArrowRight, MessageCircle, Star } from 'lucide-react';
import { usePublicReviews } from '../hooks/useReviews';

export function ReviewsPreview() {
  const { reviews, loading, error } = usePublicReviews();
  const latest = reviews.slice(0, 3);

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
      ) : error ? (
        <p className="text-sm text-ink-muted">{error}</p>
      ) : latest.length === 0 ? (
        <div className="rounded-xl border border-line bg-paper p-6 sm:p-8 text-center">
          <MessageCircle className="w-7 h-7 text-sage mx-auto mb-3" strokeWidth={1.6} />
          <h3 className="font-serif text-xl font-semibold text-ink">Тут з’являться історії читачів</h3>
          <p className="mt-1 text-sm text-ink-muted">Стань одним із перших, хто поділиться своїми враженнями від Sensum.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {latest.map((review) => (
            <article key={review.id} className="rounded-xl border border-line bg-paper p-5 flex flex-col">
              <div className="flex items-center gap-1 text-amber-warm" aria-label={`Оцінка: ${review.rating} з 5`}>
                {Array.from({ length: 5 }, (_, index) => (
                  <Star key={index} className="w-3.5 h-3.5" fill={index < review.rating ? 'currentColor' : 'none'} strokeWidth={1.7} />
                ))}
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink line-clamp-4">«{review.text}»</p>
              <div className="mt-auto pt-5">
                <p className="text-sm font-semibold text-ink">{review.anonymous ? 'Анонімний читач' : review.authorName}</p>
                <p className="mt-0.5 text-xs text-ink-muted">{review.workbookTitle}</p>
              </div>
            </article>
          ))}
        </div>
      )}
      <p className="text-xs text-ink-muted flex items-center gap-2">
        <ArrowRight className="w-3.5 h-3.5" />
        Відгуки публікуються після перевірки модератором.
      </p>
    </section>
  );
}
