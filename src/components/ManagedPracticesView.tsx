import { useEffect, useState } from 'react';
import { CHAPTERS } from '../data/chapters';
import type { Practice } from '../data/cms';
import type { WorkbookState } from '../types/workbook';
interface PracticesViewProps {
  state: WorkbookState;
  onOpenChapter: (chapterNumber: number) => void;
  onLogSession: (chapterNumber: number, title: string, durationMinutes: number) => void;
}
export function ManagedPracticesView({ state, onOpenChapter, onLogSession, practices }: PracticesViewProps & { practices: Practice[] }) {
  const visible = practices.filter(p => p.enabled && CHAPTERS.some(c => c.number === p.chapter));
  const [selected, setSelected] = useState(visible[0]?.id);
  const current = visible.find(p => p.id === selected) ?? visible[0];
  const [seconds, setSeconds] = useState((current?.minutes ?? 5) * 60);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    setRunning(false);
    setSeconds((current?.minutes ?? 5) * 60);
  }, [current?.id, current?.minutes]);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setSeconds(s => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [running]);
  useEffect(() => {
    if (seconds === 0 && running && current) {
      setRunning(false);
      onLogSession(current.chapter, current.title, current.minutes);
    }
  }, [seconds, running, current, onLogSession]);
  return <div className="space-y-6">
    <header><h1 className="font-serif text-4xl font-semibold">Практики</h1><p className="text-ink-muted mt-2">Вправи у власному темпі.</p></header>
    {current ? <section className="bg-paper border border-line rounded-2xl p-6 space-y-4">
      <h2 className="font-serif text-3xl font-semibold">{current.title}</h2><p>{current.goal}</p>
      {current.instructions && <p className="whitespace-pre-wrap">{current.instructions}</p>}
      <p className="font-mono text-4xl">{String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</p>
      <div className="flex flex-wrap gap-3">
        <button className="px-4 py-2 bg-sage text-white rounded-lg" onClick={() => { if (!seconds) setSeconds(current.minutes * 60); setRunning(r => !r); }}>{running ? 'Пауза' : 'Почати'}</button>
        <button className="px-4 py-2 border border-line rounded-lg" onClick={() => { setRunning(false); setSeconds(current.minutes * 60); }}>Скинути</button>
        <button className="px-4 py-2 border border-line rounded-lg" onClick={() => { setRunning(false); onLogSession(current.chapter, current.title, current.minutes); }}>Зарахувати</button>
        <button className="px-4 py-2 text-sage" onClick={() => onOpenChapter(current.chapter)}>До розділу</button>
      </div>
    </section> : <p>Доступних практик поки немає.</p>}
    <div className="grid md:grid-cols-2 gap-4">{visible.map(p => <button key={p.id} onClick={() => { setSelected(p.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
      className="text-left bg-paper border border-line rounded-xl p-5"><span className="text-xs text-ink-muted">{p.minutes} хв</span>
      <h3 className="font-serif text-2xl">{p.title}</h3><p className="text-ink-muted">{p.goal}</p></button>)}</div>
    {state.sessions.length > 0 && <section className="bg-paper border border-line rounded-xl p-5"><h2 className="font-serif text-2xl">Історія практик</h2>
      {state.sessions.slice(0, 8).map(s => <p key={s.id}>{s.title} · {new Date(s.date).toLocaleString('uk-UA')}</p>)}</section>}
  </div>;
}

