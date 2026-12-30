import { publishedPractices } from '../data/cms';
import { ManagedPracticesView } from './ManagedPracticesView';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Pause, Play, RotateCcw } from 'lucide-react';
import { CHAPTERS, extractPracticeMetadata } from '../data/chapters';
import type { WorkbookState } from '../types/workbook';

interface PracticesViewProps {
  state: WorkbookState;
  onOpenChapter: (chapterNumber: number) => void;
  onLogSession: (chapterNumber: number, title: string, durationMinutes: number) => void;
}

export function PracticesView(props: PracticesViewProps) {
  return publishedPractices === null ? <LegacyPracticesView {...props} /> : <ManagedPracticesView {...props} practices={publishedPractices} />;
}

function LegacyPracticesView({
  state,
  onOpenChapter,
  onLogSession,
}: PracticesViewProps) {
  const practices = useMemo(
    () =>
      CHAPTERS.map(extractPracticeMetadata).filter(
        (item): item is NonNullable<typeof item> => item !== null
      ),
    []
  );

  const [selectedChapter, setSelectedChapter] = useState<number>(
    practices[0]?.chapter.number ?? 2
  );
  const activePractice =
    practices.find((p) => p.chapter.number === selectedChapter) || practices[0];

  const [secondsLeft, setSecondsLeft] = useState(
    (activePractice?.suggestedMinutes ?? 5) * 60
  );
  const [running, setRunning] = useState(false);

  useEffect(() => {
    setRunning(false);
    setSecondsLeft((activePractice?.suggestedMinutes ?? 5) * 60);
  }, [activePractice?.chapter.number, activePractice?.suggestedMinutes]);

  useEffect(() => {
    if (!running || !activePractice) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          onLogSession(
            activePractice.chapter.number,
            activePractice.exerciseTitle,
            activePractice.suggestedMinutes
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, activePractice, onLogSession]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-line">
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-ink-muted">
          Практична робота
        </p>
        <h1 className="mt-1.5 font-serif text-4xl sm:text-[42px] font-semibold text-ink leading-tight">
          Практики
        </h1>
        <p className="mt-2 text-sm sm:text-base text-ink-muted max-w-[65ch]">
          Вправи, які можна проходити у власному темпі. Повторна сесія не стирає
          попередніх записів, а кожне збереження формує окремий запис із датою.
        </p>
      </div>

      {/* Interactive Guided Timer Workbench */}
      {activePractice && (
        <section className="bg-paper border border-line rounded-2xl p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <span>Таймер фокусу</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Розділ {String(activePractice.chapter.number).padStart(2, '0')}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activePractice.durationLabel}</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
              {activePractice.exerciseTitle}
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              {activePractice.goal}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenChapter(activePractice.chapter.number)}
                className="inline-flex items-center gap-1.5 min-h-11 text-sm font-medium text-sage hover:text-sage-hover transition-colors cursor-pointer"
              >
                <span>Читати кроки вправи</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-line lg:pl-6 flex flex-col items-start lg:items-end justify-center gap-4">
            <div className="font-mono text-4xl sm:text-5xl font-medium text-ink tabular-nums tracking-tight">
              {formatTimer(secondsLeft)}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (secondsLeft === 0) {
                    setSecondsLeft(activePractice.suggestedMinutes * 60);
                  }
                  setRunning((r) => !r);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sage hover:bg-sage-hover text-white text-sm font-medium transition-colors min-h-[44px] cursor-pointer"
              >
                {running ? (
                  <>
                    <Pause className="w-4 h-4" strokeWidth={1.8} />
                    <span>Пауза</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" strokeWidth={1.8} />
                    <span>Почати практику</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(activePractice.suggestedMinutes * 60);
                }}
                aria-label="Скинути таймер"
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-parchment hover:bg-line text-ink text-sm transition-colors min-h-[44px] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={1.8} />
                <span>Скинути</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  onLogSession(
                    activePractice.chapter.number,
                    activePractice.exerciseTitle,
                    activePractice.suggestedMinutes
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-line hover:border-sage text-ink text-sm font-medium transition-colors min-h-[44px] cursor-pointer"
              >
                <Check className="w-4 h-4 text-sage" strokeWidth={2} />
                <span>Зарахувати</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Directory of All Chapters with Exercises */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Усі доступні вправи
          </h2>
          <span className="text-xs text-ink-muted tabular-nums">
            Розділів із вправами: {practices.length}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {practices.map((item) => {
            const isSelected = item.chapter.number === activePractice?.chapter.number;
            const sessionCount = state.sessions.filter(
              (s) => s.chapter === item.chapter.number
            ).length;

            return (
              <div
                key={item.chapter.number}
                className={`bg-paper border rounded-xl p-5 sm:p-6 flex flex-col justify-between transition-colors ${
                  isSelected ? 'border-sage/70' : 'border-line'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-ink-muted">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono tabular-nums font-medium text-ink whitespace-nowrap">
                        Розділ {String(item.chapter.number).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{item.chapter.title}</span>
                    </div>
                    <span className="tabular-nums">{item.durationLabel}</span>
                  </div>

                  <h3 className="mt-2.5 font-serif text-[22px] font-semibold text-ink leading-snug">
                    {item.exerciseTitle}
                  </h3>
                  <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                    {item.goal}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedChapter(item.chapter.number);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors min-h-[44px] sm:min-h-[38px] cursor-pointer ${
                      isSelected
                        ? 'bg-sage-tint text-sage-ink'
                        : 'bg-parchment hover:bg-line text-ink'
                    }`}
                  >
                    {isSelected ? 'Обрано в таймері' : 'Обрати для таймера'}
                  </button>

                  <div className="flex items-center gap-4">
                    {sessionCount > 0 && (
                      <span className="text-xs text-ink-muted tabular-nums">
                        Сесій: {sessionCount}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenChapter(item.chapter.number)}
                      className="inline-flex items-center gap-1.5 min-h-11 text-sm font-medium text-sage hover:text-sage-hover transition-colors cursor-pointer"
                    >
                      <span>Відкрити</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Logged Sessions History */}
      {state.sessions.length > 0 && (
        <section className="bg-paper border border-line rounded-xl p-6 sm:p-7">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Історія виконаних практик
          </h2>
          <div className="mt-4 divide-y divide-line">
            {state.sessions.slice(0, 8).map((session) => (
              <div
                key={session.id}
                className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <div>
                  <span className="font-medium text-ink">{session.title}</span>
                  <span className="text-ink-muted">
                    {' '}
                    · Розділ {session.chapter}
                  </span>
                </div>
                <div className="text-xs text-ink-muted tabular-nums">
                  {session.durationMinutes} хв ·{' '}
                  {new Date(session.date).toLocaleString('uk-UA')}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
