import { LogOut, Mail, ShieldCheck, UserRound } from 'lucide-react';

interface AccountViewProps {
  email: string | null;
  displayName: string | null;
  onSignOut: () => void;
}

export function AccountView({ email, displayName, onSignOut }: AccountViewProps) {
  return (
    <section className="max-w-3xl mx-auto">
      <div className="rounded-2xl border border-line bg-paper p-7 sm:p-10">
        <div className="w-12 h-12 rounded-xl bg-sage-tint text-sage-ink flex items-center justify-center mb-6">
          <UserRound className="w-6 h-6" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage mb-3">Мій воркбук</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mb-3">Особистий кабінет</h1>
        <p className="text-sm leading-7 text-ink-muted mb-7">Керуйте обліковим записом і зберігайте свій прогрес на всіх пристроях.</p>
        <div className="rounded-xl border border-line bg-canvas p-5 flex items-start gap-4">
          <div className="w-10 h-10 rounded-lg bg-sage-tint text-sage-ink flex items-center justify-center shrink-0"><Mail className="w-5 h-5" /></div>
          <div className="min-w-0">
            <p className="text-xs text-ink-muted mb-1">Ви увійшли як</p>
            <p className="text-sm font-medium text-ink break-all">{email ?? displayName ?? 'Користувач'}</p>
            {displayName && email && <p className="text-xs text-ink-muted mt-1">{displayName}</p>}
          </div>
        </div>
        <div className="flex items-start gap-3 mt-5 text-sm text-ink-muted">
          <ShieldCheck className="w-5 h-5 text-sage shrink-0 mt-0.5" />
          <p>Ваш прогрес, чернетки, рефлексії та практики синхронізуються з вашим особистим акаунтом Firebase.</p>
        </div>
        <button type="button" onClick={onSignOut} className="mt-7 inline-flex items-center justify-center gap-2 min-h-11 rounded-lg border border-line px-5 text-sm font-medium text-ink hover:bg-parchment transition-colors">
          <LogOut className="w-4 h-4" /> Вийти з акаунта
        </button>
      </div>
    </section>
  );
}
