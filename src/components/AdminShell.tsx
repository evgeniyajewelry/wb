import { useEffect, useState } from 'react';
import { BarChart3, BookOpen, History, Images, Settings, Sparkles } from 'lucide-react';
import Cms from './Cms';
import { cmsGet, cmsPut, defaultPractices, storeContent, getHistory, uploadMedia, deleteMedia, restoreOther, isChapterList, DEFAULT_SETTINGS } from '../data/cms';
import type { HistoryItem, MediaItem, Practice, SiteSettings, HistoryKind } from '../data/cms';
import type { Chapter } from '../types/workbook';
import './cms.css';

type Tab = 'overview' | 'content' | 'practices' | 'media' | 'history' | 'settings';
const tabs = [
  { id: 'overview', title: 'Обзор', icon: BarChart3 },
  { id: 'content', title: 'Контент', icon: BookOpen },
  { id: 'practices', title: 'Практики', icon: Sparkles },
  { id: 'media', title: 'Медиатека', icon: Images },
  { id: 'history', title: 'История', icon: History },
  { id: 'settings', title: 'Настройки', icon: Settings },
] as const;

export default function AdminShell({ initial }: { initial: Chapter[] }) {
  const [tab, setTab] = useState<Tab>('overview');
  const [chapters, setChapters] = useState(initial);
  const [revision, setRevision] = useState(0);
  const [practices, setPractices] = useState<Practice[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [contentDirty, setContentDirty] = useState(false);
  const [practiceDirty, setPracticeDirty] = useState(false);
  const [settingsDirty, setSettingsDirty] = useState(false);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (contentDirty || practiceDirty || settingsDirty) e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [contentDirty, practiceDirty, settingsDirty]);
  useEffect(() => {
    let live = true;
    Promise.all([
      cmsGet<Practice[] | null>('practices'), cmsGet<MediaItem[]>('media'),
      cmsGet<SiteSettings>('settings'), cmsGet<HistoryItem[]>('history')
    ]).then(([p, m, s, h]) => {
      if (!live) return;
      setPractices(p ?? defaultPractices(initial)); setMedia(m); setSettings(s); setHistory(h);
    }).catch(() => { if (live) setError('Не удалось загрузить данные панели.'); });
    return () => { live = false; };
  }, [initial, attempt]);
  useEffect(() => {
    if (tab === 'history' || tab === 'overview') {
      void cmsGet<HistoryItem[]>('history').then(setHistory).catch(() => setError('Не удалось загрузить историю.'));
    }
  }, [tab]);
  async function restore(id: string) {
    if (!window.confirm('Восстановить выбранную версию? Несохранённые изменения могут быть потеряны.')) return;
    try {
      const entry = await getHistory(id);
      if (entry.kind === 'content') {
        if (!isChapterList(entry.payload)) throw new Error();
        await storeContent('draft', entry.payload);
        setChapters(entry.payload); setContentDirty(false); setTab('content');
      } else {
        await restoreOther(entry.kind, entry.payload, entry.itemId);
        if (entry.kind === 'practices') { setPractices((entry.payload as Practice[] | null) ?? defaultPractices(chapters)); setTab('practices'); }
        if (entry.kind === 'settings') { setSettings((entry.payload as SiteSettings | null) ?? DEFAULT_SETTINGS); setTab('settings'); }
        if (entry.kind === 'media') { setMedia(await cmsGet<MediaItem[]>('media')); setTab('media'); }
      }
      setRevision(n => n + 1);
    } catch { setError('Не удалось восстановить версию.'); }
  }
  return <div className="cms admin-shell">
    <header className="cms-header"><div><div className="cms-brand">SENSUM <span>CMS</span></div><p>Панель управления</p></div><a href="/">← На сайт</a></header>
    <div className="admin-layout"><aside className="admin-nav"><nav aria-label="Разделы панели">
      {tabs.map(({ id, title, icon: Icon }) => <button key={id} className={tab === id ? 'selected' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}><Icon size={18} />{title}</button>)}
    </nav></aside>
    <div className="admin-body">
      {error && <div className="admin-alert" role="alert">{error} <button onClick={() => { setError(''); setAttempt(n => n + 1); }}>Повторить</button></div>}
      <section hidden={tab !== 'overview'}><h1>Обзор</h1><p className="admin-lead">Состояние материалов Sensum</p>
        <div className="admin-stats">
          {[['Разделы в черновике', chapters.length, 'content'], ['Готовые разделы', chapters.filter(c => c.status === 'ready').length, 'content'], ['Практики', practices.length, 'practices'], ['Файлы', media.length, 'media'], ['Версии', history.length, 'history']].map(([label, value, target]) =>
            <button key={String(label)} onClick={() => setTab(target as Tab)}><small>{label}</small><strong>{value}</strong><span>Открыть →</span></button>)}
        </div>
        <div className="admin-card"><h2>Последняя сохранённая версия</h2><p>{history[0] ? new Date(history[0].date).toLocaleString('ru-RU') : 'История появится после первой публикации.'}</p></div>
      </section>
      <section hidden={tab !== 'content'}><h1>Контент</h1><Cms key={revision} initial={chapters} embedded media={media} onSaved={setChapters} onDirty={setContentDirty} /></section>
      <section hidden={tab !== 'practices'}>{settings && <PracticeEditor key={revision} initial={practices} chapters={chapters} onSaved={setPractices} onDirty={setPracticeDirty} />}</section>
      <section hidden={tab !== 'media'}><MediaEditor items={media} onChange={setMedia} /></section>
      <section hidden={tab !== 'history'}><h1>История изменений</h1><p className="admin-lead">Предыдущие версии контента, практик, файлов и настроек.</p>
        <div className="admin-card">{history.length ? history.map(h => <div className="admin-row" key={h.id}><div><strong>{new Date(h.date).toLocaleString('ru-RU')}</strong><small>{historyLabels[h.kind]}{h.kind === 'content' ? ' · ' + h.count : ''}</small></div><button onClick={() => void restore(h.id)}>Восстановить</button></div>) : <p>Пока нет сохранённых версий.</p>}</div>
      </section>
      <section hidden={tab !== 'settings'}>{settings && <SettingsEditor key={revision} initial={settings} onSaved={setSettings} onDirty={setSettingsDirty} />}</section>
    </div></div>
  </div>;
}

const historyLabels: Record<HistoryKind, string> = { content: 'Контент', practices: 'Практики', settings: 'Настройки', media: 'Медиатека' };

function PracticeEditor({ initial, chapters, onSaved, onDirty }: { initial: Practice[]; chapters: Chapter[]; onSaved: (p: Practice[]) => void; onDirty: (d: boolean) => void }) {
  const [items, setItems] = useState(initial);
  const [selected, setSelected] = useState<string | null>(initial[0]?.id ?? null);
  const [message, setMessage] = useState('');
  const current = items.find(p => p.id === selected);
  useEffect(() => { onDirty(JSON.stringify(items) !== JSON.stringify(initial)); }, [items, initial, onDirty]);
  function update(patch: Partial<Practice>) {
    setItems(list => list.map(p => p.id === selected ? { ...p, ...patch } : p)); setMessage('Есть несохранённые изменения.');
  }
  function add() {
    if (!chapters.length) { setMessage('Сначала создайте раздел контента.'); return; }
    const p: Practice = { id: crypto.randomUUID(), chapter: chapters[0].number, title: 'Новая практика', goal: '', instructions: '', minutes: 5, enabled: false };
    setItems(list => [...list, p]); setSelected(p.id); setMessage('Есть несохранённые изменения.');
  }
  function remove() {
    if (!current || !window.confirm('Удалить практику?')) return;
    const next = items.filter(p => p.id !== selected); setItems(next); setSelected(next[0]?.id ?? null); setMessage('Есть несохранённые изменения.');
  }
  async function save() {
    if (items.some(p => !p.title.trim() || !Number.isInteger(p.minutes) || p.minutes < 1 || p.minutes > 120)) { setMessage('Укажите название и длительность от 1 до 120 минут.'); return; }
    try { await cmsPut('practices', items); onSaved(items); setMessage('Практики сохранены на сайте.'); }
    catch { setMessage('Не удалось сохранить практики.'); }
  }
  return <><h1>Практики</h1><p className="admin-lead">Упражнения, цели и длительность для сайта.</p>
    <div className="admin-card"><div className="cms-actions"><select aria-label="Выбрать практику" value={selected ?? ''} onChange={e => setSelected(e.target.value)}>
      {!items.length && <option value="">Нет практик</option>}{items.map(p => <option value={p.id} key={p.id}>{p.title}</option>)}</select><button onClick={add}>+ Добавить</button></div>
      {current && <><label>Название<input value={current.title} onChange={e => update({ title: e.target.value })} /></label>
        <label>Раздел<select value={current.chapter} onChange={e => update({ chapter: Number(e.target.value) })}>{chapters.map(c => <option key={c.number} value={c.number}>{c.number}. {c.title}</option>)}</select></label>
        <label>Цель<input value={current.goal} onChange={e => update({ goal: e.target.value })} /></label>
        <label>Инструкция<textarea rows={5} value={current.instructions} onChange={e => update({ instructions: e.target.value })} /></label>
        <label>Длительность, минут<input type="number" min={1} max={120} value={current.minutes} onChange={e => update({ minutes: Number(e.target.value) })} /></label>
        <label className="admin-check"><input type="checkbox" checked={current.enabled} onChange={e => update({ enabled: e.target.checked })} /> Показывать на сайте</label>
        <button onClick={remove}>Удалить практику</button></>}
      <div className="admin-save"><button className="cms-primary" onClick={() => void save()}>Сохранить практики</button><p role="status">{message}</p></div>
    </div></>;
}

function MediaEditor({ items, onChange }: { items: MediaItem[]; onChange: (m: MediaItem[]) => void }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function upload(file?: File) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setMessage('Размер файла не должен превышать 2 МБ.'); return; }
    setBusy(true);
    try {
      await uploadMedia(file);
      onChange(await cmsGet<MediaItem[]>('media')); setMessage('Файл загружен.');
    } catch { setMessage('Не удалось загрузить файл. Поддерживаются JPG, PNG, WebP, PDF, MP3 и WAV.'); }
    finally { setBusy(false); }
  }
  async function remove(item: MediaItem) {
    if (!window.confirm('Удалить файл? Ссылки на него перестанут работать.')) return;
    try {
      await deleteMedia(item.id);
      onChange(items.filter(m => m.id !== item.id)); setMessage('Файл удалён.');
    } catch { setMessage('Не удалось удалить файл.'); }
  }
  async function copy(item: MediaItem) {
    try { await navigator.clipboard.writeText(item.url); setMessage('Ссылка скопирована.'); }
    catch { setMessage('Ссылка: ' + item.url); }
  }
  return <><h1>Медиатека</h1><p className="admin-lead">Изображения, документы и аудио для материалов.</p>
    <div className="admin-card"><label>Загрузить файл до 2 МБ<input type="file" disabled={busy} accept="image/jpeg,image/png,image/webp,application/pdf,audio/mpeg,audio/wav" onChange={e => { void upload(e.target.files?.[0]); e.target.value = ''; }} /></label>
      <p role="status">{message}</p></div>
    <div className="media-grid">{items.map(m => <article className="admin-card" key={m.id}>
      {m.type.startsWith('image/') ? <img src={m.data} alt={m.name} /> : <div className="media-placeholder">{m.type === 'application/pdf' ? 'PDF' : 'Audio'}</div>}
      <strong>{m.name}</strong><small>{Math.ceil(m.size / 1024)} КБ</small>
      <div className="cms-actions"><button onClick={() => void copy(m)}>Ссылка</button><button onClick={() => void remove(m)}>Удалить</button></div>
    </article>)}</div></>;
}

function SettingsEditor({ initial, onSaved, onDirty }: { initial: SiteSettings; onSaved: (s: SiteSettings) => void; onDirty: (d: boolean) => void }) {
  const [value, setValue] = useState(initial);
  const [message, setMessage] = useState('');
  useEffect(() => { onDirty(JSON.stringify(value) !== JSON.stringify(initial)); }, [value, initial, onDirty]);
  async function save() {
    if (!value.title.trim()) { setMessage('Укажите название сайта.'); return; }
    try { await cmsPut('settings', value); onSaved(value); setMessage('Настройки сохранены.'); }
    catch { setMessage('Не удалось сохранить настройки.'); }
  }
  return <><h1>Настройки сайта</h1><p className="admin-lead">Основная информация о Sensum.</p>
    <div className="admin-card">
      <label>Название сайта<input value={value.title} onChange={e => setValue({ ...value, title: e.target.value })} /></label>
      <label>Описание<textarea rows={3} value={value.description} onChange={e => setValue({ ...value, description: e.target.value })} /></label>
      <label>Контактный email<input type="email" value={value.contact} onChange={e => setValue({ ...value, contact: e.target.value })} /></label>
      <div className="admin-save"><button className="cms-primary" onClick={() => void save()}>Сохранить настройки</button><p role="status">{message}</p></div>
    </div></>;
}
