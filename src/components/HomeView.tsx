import { useState } from 'react';
import { ArrowRight, BookOpen, Compass, PenLine, TrendingUp } from 'lucide-react';
import heroDeskImg from '../assets/Image_i72suji72suji72s.jpg';
import { CHAPTERS, getChapterExcerpt } from '../data/chapters';
import { ReviewsPreview } from './ReviewsPreview';
import type { ViewRoute, WorkbookState } from '../types/workbook';

interface HomeViewProps {
  state: WorkbookState;
  donePagesCount: number;
  readyChaptersCount: number;
  completedReadyChaptersCount: number;
  onNavigate: (view: ViewRoute) => void;
  onOpenChapter: (chapterNumber: number) => void;
}

export function HomeView({
  state,
  donePagesCount,
  readyChaptersCount,
  completedReadyChaptersCount,
  onNavigate,
  onOpenChapter,
}: HomeViewProps) {
  const [imgError, setImgError] = useState(false);

  const lastChapter =
    (state.lastChapterNumber
      ? CHAPTERS.find((c) => c.number === state.lastChapterNumber)
      : undefined) || CHAPTERS[0];

  const lastChapterState = state.pages[`ch${lastChapter.number}`];
  const hasStartedReading =
    Boolean(state.lastChapterNumber) ||
    donePagesCount > 0 ||
    state.reflections.length > 0;

  return (
    <div className="space-y-8">
      {/* Hero Split — Balanced height with items-stretch */}
      <section className="grid grid-cols-1 lg:grid-cols-12 items-stretch rounded-2xl border border-[#E5DDD0] bg-parchment overflow-hidden">
        <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-center">
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-ink-muted mb-3">
            Вітаю у твоєму просторі
          </p>
          <h1 className="font-serif text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] font-semibold text-ink">
            Твій шлях починається тут.
          </h1>
          <p className="mt-4 text-base text-ink-muted leading-relaxed max-w-[48ch]">
            Місце для нових думок, внутрішніх відкриттів і маленьких кроків до змін.
            Читай, досліджуй, виконуй практики та зберігай власні висновки.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('workbooks')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-sage hover:bg-sage-hover text-white text-sm font-medium transition-colors whitespace-nowrap min-h-[44px] cursor-pointer"
            >
              <span>Переглянути воркбуки</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
            </button>
            <button
              type="button"
              onClick={() => onOpenChapter(lastChapter.number)}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-paper hover:bg-canvas border border-line text-ink text-sm font-medium transition-colors whitespace-nowrap min-h-[44px] cursor-pointer"
            >
              <span>
                {hasStartedReading
                  ? `Продовжити: Розділ ${lastChapter.number}`
                  : 'Почати з Розділу 1'}
              </span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 min-h-[240px] lg:min-h-[380px] relative bg-[#E8E0D1] order-first lg:order-last overflow-hidden">
          {!imgError ? (
            <img
              src={heroDeskImg}
              alt="Натхнений банер воркбука із закликом почати свій шлях до усвідомленого життя"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full max-h-[340px] lg:max-h-none lg:h-full object-cover object-center block"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-ink-muted">
              <BookOpen className="w-10 h-10 mb-3 text-sage" strokeWidth={1.4} />
              <p className="font-serif text-xl text-ink">Особистий простір навчання</p>
            </div>
          )}
        </div>
      </section>

      {/* 4-Column Tabular KPI Strip directly below hero */}
      <section
        aria-label="Коротка статистика"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="bg-paper border border-line rounded-xl p-5">
          <p className="font-serif text-3xl sm:text-4xl font-semibold text-ink tabular-nums">
            {donePagesCount}
          </p>
          <p className="mt-1 text-xs sm:text-sm text-ink-muted">
            завершених цифрових сторінок
          </p>
        </div>

        <div className="bg-paper border border-line rounded-xl p-5">
          <p className="font-serif text-3xl sm:text-4xl font-semibold text-ink tabular-nums">
            {state.reflections.length}
          </p>
          <p className="mt-1 text-xs sm:text-sm text-ink-muted">
            збережених рефлексій
          </p>
        </div>

        <div className="bg-paper border border-line rounded-xl p-5">
          <p className="font-serif text-3xl sm:text-4xl font-semibold text-ink tabular-nums">
            {state.xp}
          </p>
          <p className="mt-1 text-xs sm:text-sm text-ink-muted">
            XP накопичено
          </p>
        </div>

        <div className="bg-paper border border-line rounded-xl p-5">
          <p className="font-serif text-3xl sm:text-4xl font-semibold text-ink tabular-nums">
            {completedReadyChaptersCount}
            <span className="text-xl text-ink-muted font-normal">/{readyChaptersCount}</span>
          </p>
          <p className="mt-1 text-xs sm:text-sm text-ink-muted">
            завершених розділів
          </p>
        </div>
      </section>

      {/* Two-Column Editorial Continuation + Quick Tools */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-paper border border-line rounded-xl p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <p className="text-xs text-ink-muted flex items-center gap-2">
              <span>{hasStartedReading ? 'Поточний фокус' : 'Рекомендований старт'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Розділ {String(lastChapter.number).padStart(2, '0')}</span>
            </p>
            <h2 className="mt-2 font-serif text-2xl sm:text-[28px] font-semibold text-ink leading-snug">
              {lastChapter.title}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-ink-muted leading-relaxed">
              {getChapterExcerpt(lastChapter)}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-line flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs text-ink-muted tabular-nums">
              {lastChapterState?.chapterDone
                ? 'Позначено завершеним'
                : `Сторінка ${(lastChapterState?.page ?? 0) + 1}`}
            </span>
            <button
              type="button"
              onClick={() => onOpenChapter(lastChapter.number)}
              className="inline-flex items-center gap-2 min-h-11 text-sm font-medium text-sage hover:text-sage-hover transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Відкрити розділ</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-paper border border-line rounded-xl p-6 sm:p-7">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Твої інструменти
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Швидкий перехід до щоденної роботи з матеріалом.
          </p>

          <div className="mt-5 divide-y divide-line border-t border-line">
            <button
              type="button"
              onClick={() => onNavigate('practices')}
              className="w-full py-3.5 flex items-center justify-between text-left hover:text-sage transition-colors cursor-pointer group"
            >
              <span className="flex items-center gap-3 text-sm font-medium text-ink group-hover:text-sage">
                <Compass className="w-4 h-4 text-sage shrink-0" strokeWidth={1.8} />
                <span>Мої практики та таймер</span>
              </span>
              <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-sage" strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('reflections')}
              className="w-full py-3.5 flex items-center justify-between text-left hover:text-sage transition-colors cursor-pointer group"
            >
              <span className="flex items-center gap-3 text-sm font-medium text-ink group-hover:text-sage">
                <PenLine className="w-4 h-4 text-sage shrink-0" strokeWidth={1.8} />
                <span>Особисті рефлексії</span>
              </span>
              <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-sage" strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="w-full py-3.5 flex items-center justify-between text-left hover:text-sage transition-colors cursor-pointer group"
            >
              <span className="flex items-center gap-3 text-sm font-medium text-ink group-hover:text-sage">
                <TrendingUp className="w-4 h-4 text-sage shrink-0" strokeWidth={1.8} />
                <span>Переглянути прогрес</span>
              </span>
              <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-sage" strokeWidth={1.8} />
            </button>
          </div>
        </div>
      </section>

      {/* Gentle Editorial Notice (no thick left border) */}
      <aside className="rounded-xl bg-amber-surface border border-[#E6DAC4] px-5 py-4 text-sm text-amber-warm leading-relaxed">
        Зверни увагу: розділи 10 і 15, а також цифрове опрацювання 12–14 позначені як такі, що
        потребують доопрацювання. Вони не блокують доступ до інших матеріалів.
      </aside>
      <div className="pt-8 border-t border-line"><ReviewsPreview /></div>
    </div>
  );
}
