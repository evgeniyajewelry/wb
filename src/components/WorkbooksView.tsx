import { ArrowRight, BookOpen } from 'lucide-react';

interface WorkbooksViewProps {
  onOpenFirstWorkbook: () => void;
}

const WORKBOOKS = [
  {
    title: 'Підсвідомість може все',
    subtitle: 'Пізнай силу власного мислення',
    available: true,
    cover: 'from-[#e8dfd2] via-[#eee8df] to-[#d7d0c4]',
    accent: '#8b806d',
    motif: 'mind',
  },
  {
    title: 'Сила маленьких кроків',
    subtitle: 'Звички та особиста ефективність',
    available: false,
    cover: 'from-[#e8e2d6] via-[#f1ece3] to-[#d8d0c1]',
    accent: '#9b896e',
    motif: 'steps',
  },
  {
    title: 'Нехай собі',
    subtitle: 'Особисті кордони та внутрішня свобода',
    available: false,
    cover: 'from-[#e6e1eb] via-[#f0edf3] to-[#d5cfdf]',
    accent: '#887b9b',
    motif: 'freedom',
  },
  {
    title: 'Мова мого тіла',
    subtitle: 'Тіло, емоції та самопізнання',
    available: false,
    cover: 'from-[#e3e8df] via-[#edf0e9] to-[#cfd8c9]',
    accent: '#788b70',
    motif: 'body',
  },
  {
    title: 'Мистецтво не перейматися',
    subtitle: 'Пріоритети, прийняття та свобода',
    available: false,
    cover: 'from-[#efe2dc] via-[#f5ece7] to-[#dfcfc7]',
    accent: '#a17c6d',
    motif: 'focus',
  },
];

function CoverArtwork({ workbook, number }: { workbook: (typeof WORKBOOKS)[number]; number: number }) {
  return (
    <div className={`relative isolate overflow-hidden rounded-lg aspect-[4/3] bg-gradient-to-br ${workbook.cover} p-5 sm:p-6 flex flex-col justify-between shadow-inner`}>
      <div className="absolute -right-9 -top-12 w-44 h-44 rounded-full border opacity-25" style={{ borderColor: workbook.accent, borderWidth: 1 }} />
      <div className="absolute right-5 top-5 w-24 h-24 rounded-full border opacity-30" style={{ borderColor: workbook.accent }} />
      <div className="absolute right-12 top-12 w-10 h-10 rounded-full opacity-20" style={{ backgroundColor: workbook.accent }} />
      <div className="absolute -left-10 -bottom-16 w-40 h-40 rounded-full border opacity-20" style={{ borderColor: workbook.accent, borderWidth: 1 }} />
      <div className="relative flex items-center justify-between text-[10px] tracking-[0.2em] uppercase" style={{ color: workbook.accent }}>
        <span>Мій воркбук</span>
        <span>№ {String(number).padStart(2, '0')}</span>
      </div>
      <div className="relative max-w-[85%]">
        <div className="mb-3 h-px w-10" style={{ backgroundColor: workbook.accent }} />
        <h3 className="font-serif text-[clamp(1.35rem,2.4vw,2rem)] leading-[1.08] font-semibold text-[#38362f]">
          {workbook.title}
        </h3>
        <p className="mt-2 text-[11px] sm:text-xs leading-relaxed text-[#5e5a50]">{workbook.subtitle}</p>
      </div>
      <div className="relative flex items-end justify-between">
        <span className="text-[9px] tracking-[0.18em] uppercase" style={{ color: workbook.accent }}>Практика усвідомлених змін</span>
        <span className="font-serif text-2xl opacity-50" style={{ color: workbook.accent }}>✳</span>
      </div>
    </div>
  );
}

export function WorkbooksView({ onOpenFirstWorkbook }: WorkbooksViewProps) {
  return (
    <section className="space-y-7">
      <div className="pb-6 border-b border-line">
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-ink-muted">Бібліотека</p>
        <h1 className="mt-1.5 font-serif text-4xl sm:text-[42px] font-semibold text-ink leading-tight">Усі воркбуки</h1>
        <p className="mt-2 text-sm sm:text-base text-ink-muted max-w-[60ch]">Обирай воркбук і рухайся до нових відкриттів у власному темпі.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {WORKBOOKS.map((workbook, index) => (
          <article key={workbook.title} className="bg-paper border border-line hover:border-sage/60 rounded-xl p-4 sm:p-5 flex flex-col gap-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
            <CoverArtwork workbook={workbook} number={index + 1} />
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] tracking-[0.14em] uppercase text-ink-muted">Воркбук {String(index + 1).padStart(2, '0')}</p>
                <h2 className="mt-1 font-serif text-xl font-semibold text-ink leading-snug">{workbook.title}</h2>
              </div>
              <BookOpen className="w-5 h-5 text-sage shrink-0" strokeWidth={1.7} />
            </div>
            <div className="mt-auto pt-1">
              {workbook.available ? (
                <button type="button" onClick={onOpenFirstWorkbook} className="inline-flex items-center gap-2 min-h-11 text-sm font-medium text-sage hover:text-sage-hover transition-colors cursor-pointer">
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
