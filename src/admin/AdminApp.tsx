import { FormEvent, useEffect, useState } from 'react';

type Step = 'credentials' | 'code' | 'dashboard';

async function api(path: string, body?: unknown) {
  const response = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Произошла ошибка. Попробуйте ещё раз.');
  return data;
}

export default function AdminApp() {
  const [step, setStep] = useState<Step>('credentials');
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
      setPassword(''); setStep('code'); setNotice('Код подтверждения отправлен на почту администратора.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Не удалось войти.'); }
    finally { setBusy(false); }
  }

  async function submitCode(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try { await api('/api/admin/verify-code', { code }); setCode(''); setStep('dashboard'); setNotice('Вход выполнен успешно.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Не удалось подтвердить код.'); }
    finally { setBusy(false); }
  }

  async function resendCode() {
    setBusy(true); setError(''); setNotice('');
    try { await api('/api/admin/request-code', { email, password: '' }); }
    catch { setError('Для повторной отправки вернитесь к форме входа и введите пароль заново.'); setStep('credentials'); }
    finally { setBusy(false); }
  }

  async function logout() {
    setBusy(true);
    try { await api('/api/admin/logout', {}); setStep('credentials'); setEmail(''); setNotice('Вы вышли из административной панели.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Не удалось выйти.'); }
    finally { setBusy(false); }
  }

  const inputClass = 'w-full rounded-xl border border-[var(--line,#d8d8d8)] bg-transparent px-4 py-3 text-base outline-none focus:ring-2 focus:ring-[var(--accent,#234b42)]';
  return (
    <main className="min-h-screen bg-[var(--canvas,#f7f6f2)] px-4 py-10 text-[var(--ink,#1c2421)]">
      <div className="mx-auto w-full max-w-xl">
        <header className="mb-8 flex items-center justify-between">
          <a href="/" className="text-2xl font-semibold tracking-tight">Sensum <span className="text-sm font-normal opacity-60">Admin</span></a>
          <span className="rounded-full border px-3 py-1 text-xs opacity-70">Захищений доступ</span>
        </header>
        <section className="rounded-3xl border border-black/10 bg-white/80 p-6 shadow-sm sm:p-9">
          {step === 'credentials' && <>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[.18em] opacity-50">Крок 1 із 2</p>
            <h1 className="mb-2 text-3xl font-semibold">Авторизація</h1>
            <p className="mb-7 text-sm opacity-65">Увійдіть, використовуючи облікові дані адміністратора.</p>
            <form onSubmit={submitCredentials} className="space-y-4">
              <label className="block space-y-2 text-sm font-medium">Email<input className={inputClass} type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} /></label>
              <label className="block space-y-2 text-sm font-medium">Пароль<input className={inputClass} type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} /></label>
              <button disabled={busy} className="w-full rounded-xl bg-[#173b32] px-5 py-3.5 font-semibold text-white disabled:opacity-50">{busy ? 'Перевіряємо…' : 'Увійти'}</button>
            </form>
          </>}
          {step === 'code' && <>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[.18em] opacity-50">Крок 2 із 2</p>
            <h1 className="mb-2 text-3xl font-semibold">Підтвердження входу</h1>
            <p className="mb-7 text-sm opacity-65">Введіть шестизначний код із листа. Він дійсний 5 хвилин.</p>
            <form onSubmit={submitCode} className="space-y-4">
              <label className="block space-y-2 text-sm font-medium">Одноразовий код<input className={inputClass+' text-center text-2xl tracking-[.35em]'} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))} /></label>
              <button disabled={busy || code.length !== 6} className="w-full rounded-xl bg-[#173b32] px-5 py-3.5 font-semibold text-white disabled:opacity-50">{busy ? 'Перевіряємо…' : 'Підтвердити та увійти'}</button>
            </form>
            <button onClick={()=>{setStep('credentials');setCode('');setError('');}} className="mt-4 text-sm underline opacity-70">Повернутися до входу</button>
          </>}
          {step === 'dashboard' && <>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[.18em] opacity-50">Адміністративна зона</p>
            <h1 className="mb-2 text-3xl font-semibold">Вітаємо в Sensum Admin</h1>
            <p className="mb-6 text-sm opacity-65">Ви увійшли як {email}. Захищена авторизація працює. Розділи CMS будуть підключатися наступними етапами.</p>
            <div className="rounded-2xl bg-[#f1f3ef] p-5 text-sm">Панель керування підготовлена. Наступний етап — модулі воркбуків, відгуків, користувачів і SEO.</div>
            <button onClick={logout} disabled={busy} className="mt-6 rounded-xl border px-5 py-3 font-semibold disabled:opacity-50">{busy ? 'Завершуємо…' : 'Вийти'}</button>
          </>}
          {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {notice && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
        </section>
        <p className="mt-6 text-center text-xs opacity-50">Sensum · Administrative access</p>
      </div>
    </main>
  );
}
