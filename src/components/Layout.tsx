import React, { useEffect, useState } from 'react';
import { ArrowUp, BookOpen, ChevronRight, CircleHelp, Clock, Compass, Home, LogOut, Mail, Menu, Moon, PenLine, Sun, UserRound, X } from 'lucide-react';
import type { ViewRoute } from '../types/workbook';
import { siteSettings } from '../data/cms';

interface LayoutProps {
  currentView: ViewRoute;
  onNavigate: (view: ViewRoute) => void;
  onQuickRead: () => void;
  quickReadLabel: string;
  toastMessage: string | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  userEmail: string | null;
  onSignOut?: () => void;
  children: React.ReactNode;
}

const MAIN_ITEMS: Array<{
  id: Exclude<ViewRoute, 'reader' | 'workbook-1' | 'how-to' | 'account' | 'faq' | 'contacts'>;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: 'home', label: 'Огляд', mobileLabel: 'Огляд', icon: Home },
  { id: 'workbooks', label: 'Воркбуки', mobileLabel: 'Воркбуки', icon: BookOpen },
  { id: 'practices', label: 'Практики', mobileLabel: 'Практики', icon: Compass },
  { id: 'progress', label: 'Прогрес', mobileLabel: 'Прогрес', icon: Clock },
  { id: 'reflections', label: 'Рефлексії', mobileLabel: 'Нотатки', icon: PenLine },
];

const HELP_ITEMS: Array<{
  id: Extract<ViewRoute, 'how-to' | 'account' | 'faq' | 'contacts'>;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: 'how-to', label: 'Як користуватися воркбуком', icon: BookOpen },
  { id: 'account', label: 'Особистий кабінет', icon: UserRound },
  { id: 'faq', label: 'FAQ', icon: CircleHelp },
  { id: 'contacts', label: 'Контакти', icon: Mail },
];

const LINK_CLASS = 'relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer';

export function Layout({
  currentView,
  onNavigate,
  onQuickRead,
  quickReadLabel,
  toastMessage,
  theme,
  onToggleTheme,
  userEmail,
  onSignOut,
  children,
}: LayoutProps) {
  const activeNavId = currentView === 'reader' || currentView === 'workbook-1' ? 'workbooks' : currentView;
  const allLinks = [...MAIN_ITEMS.map(({ id, label }) => ({ id, label })), ...HELP_ITEMS];
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [currentView]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false); };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (currentView !== 'home') {
      setShowBackToTop(false);
      return;
    }

    const updateVisibility = () => setShowBackToTop(window.scrollY > 360);
    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
    return () => window.removeEventListener('scroll', updateVisibility);
  }, [currentView]);

  const renderLink = (item: { id: ViewRoute; label: string }) => {
    const isActive = activeNavId === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onNavigate(item.id)}
        aria-current={isActive ? 'page' : undefined}
        className={`${LINK_CLASS} ${isActive ? 'text-ink' : 'text-ink-muted hover:text-ink'}`}
      >
        {item.label}
        {isActive && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-sage" />}
      </button>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-sm pt-[env(safe-area-inset-top)]">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-5 xl:px-8 min-h-14 md:min-h-16 flex flex-nowrap items-center justify-between gap-x-3 sm:gap-x-5">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            aria-label="Sensum — на головну"
            className="font-serif text-2xl font-semibold tracking-tight text-ink hover:text-sage transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-11"
          >
            {siteSettings.title}
          </button>

          <nav aria-label="Основна навігація" className="hidden xl:flex flex-1 items-center justify-center gap-3 2xl:gap-4 min-w-0">
            {allLinks.map(renderLink)}
          </nav>

          <div className="shrink-0 flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'Увімкнути темну тему' : 'Увімкнути світлу тему'}
              title={theme === 'light' ? 'Темна тема' : 'Світла тема'}
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-line bg-paper text-ink-muted hover:text-ink hover:bg-parchment transition-colors cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-[18px] h-[18px]" strokeWidth={1.8} /> : <Sun className="w-[18px] h-[18px]" strokeWidth={1.8} />}
            </button>
            {userEmail && onSignOut && (
              <>
                <span className="hidden 2xl:block max-w-36 truncate text-xs text-ink-muted" title={userEmail}>{userEmail}</span>
                <button
                  type="button"
                  onClick={onSignOut}
                  aria-label="Вийти з акаунта"
                  title="Вийти з акаунта"
                  className="hidden md:inline-flex items-center justify-center w-10 h-10 rounded-lg border border-line bg-paper text-ink-muted hover:text-ink hover:bg-parchment transition-colors cursor-pointer"
                >
                  <LogOut className="w-[18px] h-[18px]" strokeWidth={1.8} />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onQuickRead}
              className="px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-sage hover:bg-sage-hover rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
            >
              {quickReadLabel}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Відкрити меню"
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-line bg-paper text-ink-muted hover:text-ink hover:bg-parchment transition-colors cursor-pointer"
            >
              <Menu className="w-[18px] h-[18px]" strokeWidth={1.8} />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('account')}
              aria-label="Особистий кабінет"
              title="Особистий кабінет"
              aria-current={currentView === 'account' ? 'page' : undefined}
              className={`inline-flex items-center justify-center w-10 h-10 rounded-full border transition-colors cursor-pointer ${
                currentView === 'account'
                  ? 'border-sage bg-sage-tint text-sage-ink'
                  : 'border-line bg-paper text-ink-muted hover:text-ink hover:bg-parchment'
              }`}
            >
              <UserRound className="w-[18px] h-[18px]" strokeWidth={1.8} />
            </button>
          </div>
        </div>

        <nav aria-label="Навігація сайту" className="hidden md:flex xl:hidden items-center gap-5 overflow-x-auto no-scrollbar px-8 py-0 border-t border-line/60">
          {allLinks.map(renderLink)}
        </nav>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-5 md:px-8 pt-6 md:pt-10 pb-safe-nav">
        {children}
      </main>

      <footer className="border-t border-line bg-paper/60 hidden md:block">
        <div className="max-w-[1200px] mx-auto px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-ink-muted">
          <p>
            {siteSettings.title} · {siteSettings.description}
          </p>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => onNavigate('workbook-1')} className="hover:text-ink transition-colors whitespace-nowrap cursor-pointer">
              Усі розділи
            </button>
            <button type="button" onClick={() => onNavigate('reflections')} className="hover:text-ink transition-colors whitespace-nowrap cursor-pointer">
              Мої рефлексії
            </button>
          </div>
        </div>
      </footer>

      <nav
        aria-label="Мобільна навігація"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-paper/95 backdrop-blur-sm border-t border-line px-1 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] grid grid-cols-5 gap-1"
      >
        {MAIN_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeNavId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center min-h-[50px] rounded-lg px-1 transition-colors cursor-pointer ${
                isActive ? 'bg-sage-tint text-sage-ink font-semibold' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5 shrink-0" strokeWidth={1.8} />
              <span className="text-[11px] leading-tight whitespace-nowrap">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {currentView === 'home' && showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Повернутися на початок сторінки"
          title="На початок сторінки"
          className="fixed right-4 md:right-5 bottom-safe-nav z-40 flex h-12 w-12 items-center justify-center rounded-full bg-sage text-white shadow-lg ring-1 ring-white/30 transition-all duration-300 hover:-translate-y-1 hover:bg-sage-hover hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage motion-safe:animate-[scrollTopFloat_2.4s_ease-in-out_infinite]"
        >
          <ArrowUp className="h-5 w-5" strokeWidth={2.2} />
        </button>
      )}

      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Меню">
          <button
            type="button"
            aria-label="Закрити меню"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-black/40 motion-safe:animate-[fadeIn_180ms_ease-out] cursor-default"
          />
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-line bg-paper px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-xl motion-safe:animate-[sheetUp_220ms_ease-out] max-h-[85vh] overflow-y-auto">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" aria-hidden="true" />
            <div className="flex items-center justify-between mb-2">
              <p className="font-serif text-xl font-semibold text-ink">Меню</p>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Закрити меню"
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-ink-muted hover:text-ink hover:bg-parchment transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.8} />
              </button>
            </div>

            <ul className="divide-y divide-line">
              {HELP_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeNavId === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => { setMenuOpen(false); onNavigate(item.id); }}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center gap-3 min-h-[52px] px-1 text-left text-[15px] transition-colors cursor-pointer ${isActive ? 'text-sage-ink font-semibold' : 'text-ink'}`}
                    >
                      <Icon className="w-5 h-5 shrink-0 text-ink-muted" strokeWidth={1.8} />
                      <span className="flex-1">{item.label}</span>
                      <ChevronRight className="w-4 h-4 shrink-0 text-ink-muted" strokeWidth={1.8} />
                    </button>
                  </li>
                );
              })}
            </ul>

            {userEmail && onSignOut && (
              <div className="mt-3 pt-3 border-t border-line">
                <p className="px-1 text-xs text-ink-muted truncate" title={userEmail}>{userEmail}</p>
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); onSignOut(); }}
                  className="mt-2 w-full flex items-center gap-3 min-h-[48px] px-1 text-left text-[15px] text-danger cursor-pointer"
                >
                  <LogOut className="w-5 h-5 shrink-0" strokeWidth={1.8} />
                  <span>Вийти з акаунта</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {toastMessage && (
        <div role="status" aria-live="polite" className="fixed bottom-safe-nav left-1/2 -translate-x-1/2 z-40 px-4 py-2.5 rounded-lg bg-ink text-canvas text-sm font-medium shadow-md max-w-[90vw] text-center">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
