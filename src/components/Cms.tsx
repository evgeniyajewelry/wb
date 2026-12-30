import { useEffect, useRef, useState } from 'react';
import { isChapterList, storeContent } from '../data/cms';
import type { Chapter } from '../types/workbook';
import type { MediaItem } from '../data/cms';
import { ChapterContent } from './ChapterContent';
import './cms.css';

export default function Cms({ initial, embedded = false, media = [], onSaved, onDirty }: {
  initial: Chapter[]; embedded?: boolean; media?: MediaItem[];
  onSaved?: (chapters: Chapter[]) => void; onDirty?: (dirty: boolean) => void;
}) {
  const [chapters, setChapters] = useState<Chapter[]>(initial);
  const [selected, setSelected] = useState<number | null>(initial[0]?.number ?? null);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [message, setMessage] = useState('');
  const [dirty, setDirty] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const current = chapters.find(c => c.number === selected);
  useEffect(() => { onDirty?.(dirty); }, [dirty, onDirty]);
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);
  function update(patch: Partial<Chapter>) {
    setChapters(list => list.map(c => c.number === selected ? { ...c, ...patch } : c));
    setDirty(true);
    setMessage('');
  }
  async function save(publish: boolean) {
    if (!isChapterList(chapters) || chapters.some(c => !c.title.trim() || (publish && c.status === 'ready' && !c.body.trim()))) {
      setMessage('Заполните названия и текст готовых разделов.');
      return;
    }
    setSaving(true);
    try {
      await storeContent('draft', chapters);
      if (publish) await storeContent('published', chapters);
      onSaved?.(chapters);
      setDirty(false);
      setMessage(publish ? 'Опубликовано на сервере.' : 'Черновик сохранён.');
    } catch { setMessage('Не удалось сохранить. Проверьте доступность сервера.'); }
    finally { setSaving(false); }
  }
  function add() {
    const number = Math.max(0, ...chapters.map(c => c.number)) + 1;
    setChapters(list => [...list, { number, title: 'Новый раздел', body: '', status: 'development' }]);
    setSelected(number); setQuery(''); setDirty(true); setMessage('');
  }
  function remove() {
    if (!current || !window.confirm('Удалить этот раздел из черновика?')) return;
    const remaining = chapters.filter(c => c.number !== selected);
    setChapters(remaining); setSelected(remaining[0]?.number ?? null); setDirty(true); setMessage('');
  }
  function exportJson() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(chapters, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = 'sensum-content.json'; a.click();
    URL.revokeObjectURL(url);
  }
  async function importJson(file?: File) {
    if (!file) return;
    try {
      const data: unknown = JSON.parse(await file.text());
      if (!isChapterList(data)) throw new Error();
      if (!window.confirm('Заменить текущий черновик содержимым файла?')) return;
      setChapters(data); setSelected(data[0]?.number ?? null); setDirty(true); setQuery('');
      setMessage('Импортировано в черновик.');
    } catch { setMessage('Неверный JSON или структура разделов.'); }
    finally { if (input.current) input.current.value = ''; }
  }
  const visible = chapters.filter(c => (c.title + ' ' + c.number).toLowerCase().includes(query.toLowerCase()));
  return <div className="cms">
    {!embedded && <header className="cms-header"><div><div className="cms-brand">SENSUM <span>CMS</span></div><p>Управление контентом</p></div>
      <a href="/" onClick={e => { if (dirty && !window.confirm('Уйти без сохранения?')) e.preventDefault(); }}>← На сайт</a></header>
    }
    <div className="cms-toolbar"><div><strong>Разделы</strong><small>{chapters.length} всего · {chapters.filter(c => c.status === 'ready').length} готовы</small></div>
      <div className="cms-actions"><button onClick={() => input.current?.click()}>Импорт</button><button onClick={exportJson}>Экспорт</button>
      <input ref={input} type="file" accept=".json,application/json" hidden onChange={e => void importJson(e.target.files?.[0])} /></div></div>
    <div className="cms-grid"><aside><input aria-label="Поиск разделов" placeholder="Поиск разделов…" value={query} onChange={e => setQuery(e.target.value)} />
      <button className="cms-primary" onClick={add}>+ Новый раздел</button>
      <nav>{visible.map(c => <button key={c.number} className={selected === c.number ? 'selected' : ''} onClick={() => setSelected(c.number)}>
        <span>{String(c.number).padStart(2, '0')} · {c.title}</span><small>{c.status === 'ready' ? 'Готов' : 'В работе'}</small></button>)}
        {!visible.length && <p>Разделы не найдены.</p>}</nav></aside>
      <main>{current ? <>
        <div className="cms-editor-head"><h1>Раздел {current.number}</h1><button onClick={remove}>Удалить</button></div>
        <label>Название<input value={current.title} onChange={e => update({ title: e.target.value })} /></label>
        <label>Статус<select value={current.status} onChange={e => update({ status: e.target.value as Chapter['status'] })}>
          <option value="development">В работе</option><option value="ready">Готов</option></select></label>
        <label>Текст раздела<textarea value={current.body} onChange={e => update({ body: e.target.value })} rows={16} /></label>
        {media.length > 0 && <label>Добавить материал из медиатеки<select value="" onChange={e => {
          const item = media.find(m => m.id === e.target.value);
          if (item) {
            const name = item.name.replace(/[\[\]]/g, '');
            const mark = item.type.startsWith('image/') ? '!' : '';
            update({ body: current.body + '\n\n' + mark + '[' + name + '](' + item.url + ')' });
          }
        }}><option value="">Выберите файл</option>{media.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>}
        <details><summary>Предпросмотр текста</summary><div className="cms-preview"><h2>{current.title}</h2><ChapterContent paragraphs={current.body.split(/\n\s*\n/)} /></div></details>
      </> : <p>Создайте раздел для редактирования.</p>}
      <footer className="cms-footer"><div className="cms-actions"><button disabled={saving} onClick={() => void save(false)}>Сохранить черновик</button>
        <button disabled={saving} className="cms-primary" onClick={() => void save(true)}>Опубликовать</button></div>
        <p role="status">{message || (dirty ? 'Есть несохранённые изменения' : 'Черновик загружен с сервера')}</p>
        <small>Публикация обновляет контент сайта.</small></footer>
      </main></div>
  </div>;
}
