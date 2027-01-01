import { useCallback, useEffect, useState } from 'react';
import { Check, EyeOff, RefreshCw, Star, X } from 'lucide-react';
import { api, ApiError } from './api';

type Status = 'pending' | 'approved' | 'rejected';
type Kind = 'review' | 'comment';

interface Item {
  uid: string;
  parentId: string;
  commentId?: string;
  context: string;
  authorName: string;
  rating?: number;
  text: string;
  status: Status;
  createdAt: number;
}

const FILTERS: { id: Status; label: string }[] = [
  { id: 'pending', label: 'Очікують' },
  { id: 'approved', label: 'Опубліковані' },
  { id: 'rejected', label: 'Відхилені' },
];

const EMPTY: Record<Status, string> = {
  pending: 'Усе перевірено — нових записів немає.',
  approved: 'Опублікованих записів поки немає.',
  rejected: 'Відхилених записів немає.',
};

const itemKey = (item: Item) => [item.uid, item.parentId, item.commentId ?? ''].join('/');

export function ReviewsModeration({ onSessionExpired }: { onSessionExpired: () => void }) {
  const [data, setData] = useState<Record<Kind, Item[]> | null>(null);
  const [kind, setKind] = useState<Kind>('review');
  const [filter, setFilter] = useState<Status>('pending');
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleError = useCallback((e: unknown) => {
    if (e instanceof ApiError && e.status === 401) onSessionExpired();
    else setError(e instanceof Error ? e.message : 'Сталася помилка.');
  }, [onSessionExpired]);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const result = await api('/api/admin/reviews');
      setData({ review: result.reviews, comment: result.comments });
    } catch (e) { handleError(e); }
    finally { setLoading(false); }
  }, [handleError]);

  useEffect(() => { void load(); }, [load]);

  async function moderate(item: Item, status: 'approved' | 'rejected') {
    const key = itemKey(item);
    setBusyKey(key); setError(''); setNotice('');
    try {
      await api('/api/admin/reviews', { type: kind, uid: item.uid, parentId: item.parentId, commentId: item.commentId, status });
      setData((current) => current && {
        ...current,
        [kind]: current[kind].map((entry) => (itemKey(entry) === key ? { ...entry, status } : entry)),
      });
      const subject = kind === 'review' ? 'Відгук' : 'Коментар';
      setNotice(status === 'approved' ? `${subject} опубліковано на сайті.` : item.status === 'approved' ? `${subject} знято з публікації.` : `${subject} відхилено.`);
    } catch (e) { handleError(e); }
    finally { setBusyKey(null); }
  }

  const count = (k: Kind, status: Status) => data?.[k].filter((item) => item.status === status).length ?? 0;
  const items = (data?.[kind] ?? [])
    .filter((item) => item.status === filter)
    .sort((a, b) => (filter === 'pending' ? a.createdAt - b.createdAt : b.createdAt - a.createdAt));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2" role="group" aria-label="Тип записів">
          {(['review', 'comment'] as Kind[]).map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setNotice(''); }} className={`min-h-11 rounded-lg border px-4 text-sm font-semibold ${kind === k ? 'border-sage bg-sage-tint text-sage-ink' : 'border-line text-ink-muted hover:text-ink'}`}>
              {k === 'review' ? 'Відгуки' : 'Коментарі'}
              {count(k, 'pending') > 0 && <span className="ml-2 rounded-full bg-amber-warm px-2 py-0.5 text-xs text-paper" aria-label={`очікують: ${count(k, 'pending')}`}>{count(k, 'pending')}</span>}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-ink-muted hover:text-ink disabled:opacity-50">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Оновити
        </button>
      </div>

      <div className="flex gap-5 overflow-x-auto border-b border-line no-scrollbar" role="group" aria-label="Статус">
        {FILTERS.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={filter === id} onClick={() => { setFilter(id); setNotice(''); }} className={`-mb-px min-h-11 whitespace-nowrap border-b-2 text-sm ${filter === id ? 'border-sage font-semibold text-ink' : 'border-transparent text-ink-muted hover:text-ink'}`}>
            {label} <span className="tabular-nums">({count(kind, id)})</span>
          </button>
        ))}
      </div>

      {error && <p role="alert" className="rounded-xl bg-danger-surface p-3 text-sm text-danger">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-sage-tint p-3 text-sm text-sage-ink">{notice}</p>}

      {!data ? (loading && <p className="py-8 text-center text-sm text-ink-muted">Завантажуємо записи…</p>) : items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-ink-muted">{EMPTY[filter]}</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => {
            const key = itemKey(item);
            return (
              <li key={key} className="rounded-xl border border-line bg-paper p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold break-words min-w-0">{item.authorName}</p>
                  {item.rating !== undefined && (
                    <div className="flex gap-1 text-amber-warm" role="img" aria-label={`Оцінка: ${item.rating} з 5`}>
                      {Array.from({ length: 5 }, (_, i) => <Star key={i} className="h-4 w-4" fill={i < item.rating! ? 'currentColor' : 'none'} />)}
                    </div>
                  )}
                </div>
                <p className="mt-1 text-xs text-ink-muted">
                  {new Date(item.createdAt).toLocaleString('uk-UA', { dateStyle: 'medium', timeStyle: 'short' })}
                  {kind === 'review' && ` · ${item.context}`}
                </p>
                {kind === 'comment' && (
                  <p className="mt-3 line-clamp-2 border-l-2 border-line pl-3 text-xs text-ink-muted">
                    {item.context ? `До відгуку: «${item.context}»` : 'Відгук, до якого залишено коментар, зараз не опубліковано.'}
                  </p>
                )}
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed">{item.text}</p>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                  {item.status !== 'approved' && (
                    <button type="button" disabled={busyKey !== null} onClick={() => void moderate(item, 'approved')} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-sage px-4 text-sm font-semibold text-paper hover:bg-sage-hover disabled:opacity-50">
                      <Check className="h-4 w-4" /> {busyKey === key ? 'Зберігаємо…' : 'Опублікувати'}
                    </button>
                  )}
                  {item.status !== 'rejected' && (
                    <button type="button" disabled={busyKey !== null} onClick={() => void moderate(item, 'rejected')} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-semibold text-danger hover:bg-danger-surface disabled:opacity-50">
                      {item.status === 'approved' ? <><EyeOff className="h-4 w-4" /> Зняти з публікації</> : <><X className="h-4 w-4" /> Відхилити</>}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
