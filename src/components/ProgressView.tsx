import { ArrowRight, Check } from 'lucide-react';
import { CHAPTERS, getChapterPageCount } from '../data/chapters';
import type { WorkbookState } from '../types/workbook';

interface ProgressViewProps {
  state: WorkbookState;
  donePagesCount: number;
  readyChaptersCount: number;
  completedReadyChaptersCount: number;
  onOpenChapter: (chapterNumber: number) => void;
}

export function ProgressView({
  state,
  donePagesCount,
  readyChaptersCount,
  completedReadyChaptersCount,
  onOpenChapter,
}: ProgressViewProps) {
  const completionPct =
    readyChaptersCount > 0
      ? Math.round((completedReadyChaptersCount / readyChaptersCount) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-line">
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-ink-muted">
          Твоя активність
        </p>
        <h1 className="mt-1.5 font-serif text-4xl sm:text-[42px] font-semibold text-ink leading-tight">
          Мій прогрес
        </h1>
      </div>

      {/* Tabular KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-paper border border-line rounded-xl p-5">
          <p className="font-serif text-3xl sm:text-4xl font-semibold text-ink tabular-nums">
            {donePagesCount}
          </p>
          <p className="mt-1 text-xs sm:text-sm text-ink-muted">
            завершених сторінок
          </p>
        </div>

        <div className="bg-paper border border-line rounded-xl p-5">
          <p className="font-serif text-3xl sm:text-4xl font-semibold text-ink tabular-nums">
            {completedReadyChaptersCount}
          </p>
          <p className="mt-1 text-xs sm:text-sm text-ink-muted">
            завершених розділів
          </p>
        </div>

        <div className="bg-paper border border-line rounded-xl p-5">
          <p className="font-serif text-3xl sm:text-4xl font-semibold text-ink tabular-nums">
            {state.reflections.length}
          </p>
          <p className="mt-1 text-xs sm:text-sm text-ink-muted">
            рефлексій
          </p>
        </div>

        <div className="bg-paper border border-line rounded-xl p-5">
          <p className="font-serif text-3xl sm:text-4xl font-semibold text-ink tabular-nums">
            {state.xp}
          </p>
          <p className="mt-1 text-xs sm:text-sm text-ink-muted">
            XP
          </p>
        </div>
      </section>

      {/* Overall Chapters Readiness */}
      <section className="bg-paper border border-line rounded-xl p-6 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Розділи
          </h2>
          <span className="font-mono text-sm font-medium text-sage-ink tabular-nums">
            {completionPct}%
          </span>
        </div>

        <p className="text-sm text-ink-muted">
          Доступні для повного проходження в цій версії: {readyChaptersCount}. Розділи на
          доопрацюванні не враховуються у відсотку завершеності.
        </p>

        <div
          className="h-2.5 w-full rounded-full bg-parchment overflow-hidden"
          role="progressbar"
          aria-valuenow={completionPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Загальний прогрес по доступним розділам"
        >
          <div
            className="h-full bg-sage transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>

        <p className="text-xs text-ink-muted tabular-nums">
          {completedReadyChaptersCount} із {readyChaptersCount} доступних розділів
          позначено завершеними.
        </p>
      </section>

      {/* Per-Chapter Table */}
      <section className="bg-paper border border-line rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-5 border-b border-line">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Деталізація за розділами
          </h2>
        </div>

        {/* Mobile: compact list instead of a wide table */}
        <ul className="sm:hidden divide-y divide-line">
          {CHAPTERS.map((chapter) => {
            const saved = state.pages[`ch${chapter.number}`];
            const totalPages = getChapterPageCount(chapter);
            const donePages = Array.isArray(saved?.completedPages) ? saved.completedPages.length : 0;
            const reflCount = state.reflections.filter((r) => r.chapter === chapter.number).length;
            const isDone = Boolean(saved?.chapterDone);
            return (
              <li key={chapter.number}>
                <button
                  type="button"
                  onClick={() => onOpenChapter(chapter.number)}
                  className="w-full flex items-center gap-3 px-5 py-3.5 text-left active:bg-canvas/70 transition-colors cursor-pointer"
                >
                  <span className="font-mono text-xs text-ink-muted tabular-nums shrink-0 w-5">
                    {String(chapter.number).padStart(2, '0')}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-medium text-sm text-ink leading-snug">{chapter.title}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      {isDone ? (
                        <span className="inline-flex items-center gap-1 font-medium text-sage-ink">
                          <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                          Завершено
                        </span>
                      ) : chapter.status === 'development' ? (
                        <span className="text-amber-warm">На доопрацюванні</span>
                      ) : (
                        <span className="text-ink-muted">Доступний</span>
                      )}
                      <span className="text-ink-muted" aria-hidden="true">·</span>
                      <span className="font-mono text-ink-muted tabular-nums">{donePages}/{totalPages} стор.</span>
                      {reflCount > 0 && (
                        <>
                          <span className="text-ink-muted" aria-hidden="true">·</span>
                          <span className="text-ink-muted tabular-nums">рефлексій: {reflCount}</span>
                        </>
                      )}
                    </span>
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0 text-sage" strokeWidth={1.8} />
                </button>
              </li>
            );
          })}
        </ul>

        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-xs text-ink-muted bg-canvas/50">
                <th className="py-3 px-6 font-medium">Розділ</th>
                <th className="py-3 px-4 font-medium">Статус</th>
                <th className="py-3 px-4 font-medium">Сторінки</th>
                <th className="py-3 px-4 font-medium">Рефлексії</th>
                <th className="py-3 px-6 font-medium text-right">Дія</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-sm">
              {CHAPTERS.map((chapter) => {
                const saved = state.pages[`ch${chapter.number}`];
                const totalPages = getChapterPageCount(chapter);
                const donePages = Array.isArray(saved?.completedPages)
                  ? saved.completedPages.length
                  : 0;
                const reflCount = state.reflections.filter(
                  (r) => r.chapter === chapter.number
                ).length;
                const isDone = Boolean(saved?.chapterDone);

                return (
                  <tr
                    key={chapter.number}
                    className="hover:bg-canvas/50 transition-colors"
                  >
                    <td className="py-3.5 px-6">
                      <span className="font-mono text-xs text-ink-muted mr-2.5 tabular-nums">
                        {String(chapter.number).padStart(2, '0')}
                      </span>
                      <span className="font-medium text-ink">{chapter.title}</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {isDone ? (
                        <span className="inline-flex items-center gap-1 font-medium text-sage-ink">
                          <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                          <span>Завершено</span>
                        </span>
                      ) : chapter.status === 'development' ? (
                        <span className="text-amber-warm">На доопрацюванні</span>
                      ) : (
                        <span className="text-ink-muted">Доступний</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-ink-muted tabular-nums">
                      {donePages}/{totalPages}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-ink-muted tabular-nums">
                      {reflCount}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenChapter(chapter.number)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-sage hover:text-sage-hover transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <span>Відкрити</span>
                        <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.8} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Reflections */}
      <section className="bg-paper border border-line rounded-xl p-6 sm:p-7">
        <h2 className="font-serif text-2xl font-semibold text-ink">
          Останні рефлексії
        </h2>

        {state.reflections.length === 0 ? (
          <p className="mt-3 text-sm text-ink-muted">Поки немає записів.</p>
        ) : (
          <div className="mt-4 divide-y divide-line">
            {state.reflections.slice(0, 6).map((entry) => (
              <div key={entry.id} className="py-3.5 first:pt-0 last:pb-0">
                <p className="text-xs text-ink-muted tabular-nums">
                  {new Date(entry.date).toLocaleString('uk-UA')} · Розділ{' '}
                  {entry.chapter}
                </p>
                <p className="mt-1 text-sm text-ink leading-relaxed">
                  {entry.text.length > 140
                    ? `${entry.text.slice(0, 140)}…`
                    : entry.text}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
