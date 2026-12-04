import { ArrowRight, BookOpen } from 'lucide-react';

interface WorkbooksViewProps {
  onOpenFirstWorkbook: () => void;
}

const WORKBOOKS = [
  { title: 'Воркбук «Підсвідомість може все»', available: true },
  { title: 'Воркбук 2', available: false },
  { title: 'Воркбук 3', available: false },
  { title: 'Воркбук 4', available: false },
  { title: 'Воркбук 5', available: false },
];

export function WorkbooksView({ onOpenFirstWorkbook }: WorkbooksViewProps) {
  return (
    <section className="space-y-7">
      <div className="pb-6 border-b border-line">
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-ink-muted">Бібліотека</p>
        <h1 className="mt-1.5 font-serif text-4xl sm:text-[42px] font-semibold text-ink leading-tight">Усі воркбуки</h1>
        <p className="mt-2 text-sm sm:text-base text-ink-muted max-w-[60ch]">Обирай воркбук і рухайся до нових відкриттів у власному темпі.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {WORKBOOKS.map((workbook, index) => (
          <article key={workbook.title} className="bg-paper border border-line hover:border-sage/60 rounded-xl p-6 flex flex-col min-h-[210px] transition-colors">
            <div className="flex items-center justify-between text-xs text-ink-muted">
              <span className="font-mono tabular-nums">{String(index + 1).padStart(2, '0')}</span>
              <BookOpen className="w-5 h-5 text-sage" strokeWidth={1.7} />
            </div>
            <h2 className="mt-5 font-serif text-[23px] font-semibold text-ink leading-snug">{workbook.title}</h2>
            <div className="mt-auto pt-5">
              {workbook.available ? (
                <button type="button" onClick={onOpenFirstWorkbook} className="inline-flex items-center gap-2 text-sm font-medium text-sage hover:text-sage-hover transition-colors cursor-pointer">
                  Відкрити воркбук <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
                </button>
              ) : (
                <span className="text-xs text-ink-muted">Незабаром</span>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
