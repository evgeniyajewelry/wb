import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { ContentEditor } from './ContentEditor';
import { ReviewsModeration } from './ReviewsModeration';

type Step = 'credentials' | 'code' | 'dashboard';
type Section = 'content' | 'reviews';

export default function AdminApp() {
  const [step, setStep] = useState<Step>('credentials');
  const [section, setSection] = useState<Section>('content');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    api('/api/admin/session').then((data) => {
      if (active && data.authenticated) { setEmail(data.email); setStep('dashboard'); }
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  async function submitCredentials(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      await api('/api/admin/request-code', { email, password });
      setPassword(''); setStep('code'); setNotice('Код підтвердження надіслано на пошту адміністратора.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Не вдалося увійти.'); }
    finally { setBusy(false); }
  }

  async function submitCode(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try { await api('/api/admin/verify-code', { code }); setCode(''); setStep('dashboard'); setNotice(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Не вдалося підтвердити код.'); }
    finally { setBusy(false); }
  }

  const handleSessionExpired = useCallback(() => {
    setStep('credentials'); setNotice(''); setError('Сесія завершилася. Увійдіть ще раз.');
  }, []);

  async function logout() {
    setBusy(true); setError(''); setNotice('');
    try { await api('/api/admin/logout', {}); setStep('credentials'); setEmail(''); setNotice('Ви вийшли з адміністративної панелі.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Не вдалося вийти.'); }
    finally { setBusy(false); }
  }

  const inputClass = 'mt-2 w-full rounded-xl border border-line bg-canvas px-4 py-3 text-base text-ink outline-none focus:border-sage';
  return (
    <main className="min-h-screen bg-canvas px-4 py-10 text-ink">
      <div className={`mx-auto w-full ${step === 'dashboard' ? 'max-w-6xl' : 'max-w-xl'}`}>
        <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <a href="/" className="text-2xl font-semibold tracking-tight">Sensum <span className="text-sm font-normal opacity-60">Admin</span></a>
          <span className="rounded-full border px-3 py-1 text-xs opacity-70">Захищений доступ</span>
        </header>
        <section className="rounded-3xl border border-line bg-paper p-6 shadow-sm sm:p-9">
          {step === 'credentials' && <>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[.18em] opacity-50">Крок 1 із 2</p>
            <h1 className="mb-2 text-3xl font-semibold">Авторизація</h1>
            <p className="mb-7 text-sm opacity-65">Увійдіть, використовуючи облікові дані адміністратора.</p>
            <form onSubmit={submitCredentials} className="space-y-4">
              <label className="block space-y-2 text-sm font-medium">Email<input className={inputClass} type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} /></label>
              <label className="block space-y-2 text-sm font-medium">Пароль<input className={inputClass} type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} /></label>
              <button disabled={busy} className="w-full rounded-xl bg-sage px-5 py-3.5 font-semibold text-paper disabled:opacity-50">{busy ? 'Перевіряємо…' : 'Увійти'}</button>
            </form>
          </>}
          {step === 'code' && <>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[.18em] opacity-50">Крок 2 із 2</p>
            <h1 className="mb-2 text-3xl font-semibold">Підтвердження входу</h1>
            <p className="mb-7 text-sm opacity-65">Введіть шестизначний код із листа. Він дійсний 5 хвилин.</p>
            <form onSubmit={submitCode} className="space-y-4">
              <label className="block space-y-2 text-sm font-medium">Одноразовий код<input className={inputClass+' text-center text-2xl tracking-[.35em]'} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))} /></label>
              <button disabled={busy || code.length !== 6} className="w-full rounded-xl bg-sage px-5 py-3.5 font-semibold text-paper disabled:opacity-50">{busy ? 'Перевіряємо…' : 'Підтвердити та увійти'}</button>
            </form>
            <button onClick={()=>{setStep('credentials');setCode('');setError('');}} className="mt-4 text-sm underline opacity-70">Повернутися до входу</button>
          </>}
          {step === 'dashboard' && <>
            <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="text-3xl font-semibold">Керування сайтом</h1>
                <p className="mt-1 break-words text-sm text-ink-muted">Ви увійшли як {email}</p>
              </div>
              <button onClick={logout} disabled={busy} className="min-h-11 rounded-xl border border-line px-5 text-sm font-semibold disabled:opacity-50">{busy ? 'Завершуємо…' : 'Вийти'}</button>
            </div>
            <nav aria-label="Розділи адмінки" className="mb-7 flex gap-6 border-b border-line">
              {([['content', 'Контент'], ['reviews', 'Відгуки']] as [Section, string][]).map(([id, label]) => (
                <button key={id} type="button" aria-current={section === id ? 'page' : undefined} onClick={() => setSection(id)} className={`-mb-px min-h-11 border-b-2 font-semibold ${section === id ? 'border-sage text-ink' : 'border-transparent text-ink-muted hover:text-ink'}`}>{label}</button>
              ))}
            </nav>
            <div hidden={section !== 'content'}><ContentEditor onSessionExpired={handleSessionExpired} /></div>
            <div hidden={section !== 'reviews'}><ReviewsModeration onSessionExpired={handleSessionExpired} /></div>
          </>}
          {error && <p role="alert" className="mt-5 rounded-xl bg-danger-surface p-3 text-sm text-danger">{error}</p>}
          {notice && <p role="status" className="mt-5 rounded-xl bg-sage-tint p-3 text-sm text-sage-ink">{notice}</p>}
        </section>
        <p className="mt-6 text-center text-xs opacity-50">Sensum · Адміністративний доступ</p>
      </div>
    </main>
  );
}
