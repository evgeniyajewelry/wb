import React, { useEffect, useState } from 'react';
import { ArrowUp, BookOpen, Clock, Compass, Home, LogOut, Moon, PenLine, Sun } from 'lucide-react';
import type { ViewRoute } from '../types/workbook';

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
  id: Exclude<ViewRoute, 'reader' | 'workbooks' | 'workbook-1' | 'how-to' | 'account' | 'faq' | 'contacts'>;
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

const HELP_ITEMS: Array<{ id: Extract<ViewRoute, 'how-to' | 'account' | 'faq' | 'contacts'>; label: string }> = [
  { id: 'how-to', label: 'Як користуватися воркбуком' },
  { id: 'account', label: 'Особистий кабінет' },
  { id: 'faq', label: 'FAQ' },
  { id: 'contacts', label: 'Контакти' },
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
      <header className="border-b border-line bg-paper/95 backdrop-blur-sm md:sticky md:top-0 z-30">
        <div className="max-w-[1600px] mx-auto px-5 xl:px-8 min-h-16 flex flex-wrap xl:flex-nowrap items-center justify-between gap-x-5">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            aria-label="Sensum — на головну"
            className="font-serif text-2xl font-semibold tracking-tight text-ink hover:text-sage transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sensum
          </button>

          <nav aria-label="Основна навігація" className="hidden xl:flex flex-1 items-center justify-center gap-3 2xl:gap-4 min-w-0">
            {allLinks.map(renderLink)}
          </nav>

          <div className="shrink-0 flex items-center gap-2">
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
                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-line bg-paper text-ink-muted hover:text-ink hover:bg-parchment transition-colors cursor-pointer"
                >
                  <LogOut className="w-[18px] h-[18px]" strokeWidth={1.8} />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onQuickRead}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-sage hover:bg-sage-hover rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
            >
              {quickReadLabel}
            </button>
          </div>
        </div>

        <nav aria-label="Навігація сайту" className="xl:hidden flex items-center gap-5 overflow-x-auto px-5 py-0 md:px-8 border-t border-line/60">
          {allLinks.map(renderLink)}
        </nav>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-5 md:px-8 pt-7 pb-24 md:py-10">
        {children}
      </main>

      <footer className="border-t border-line bg-paper/60 hidden md:block">
        <div className="max-w-[1200px] mx-auto px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-ink-muted">
          <p>
            Sensum · Простір навчання та відкриттів. Прогрес можна зберігати локально або синхронізувати з особистим акаунтом.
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
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-paper border-t border-line px-1 py-1.5 grid grid-cols-5 gap-1"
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
              className={`flex flex-col items-center justify-center min-h-[46px] rounded-lg px-1 transition-colors cursor-pointer ${
                isActive ? 'bg-sage-tint text-sage-ink font-semibold' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5 shrink-0" strokeWidth={1.8} />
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
          className="fixed right-5 bottom-24 md:bottom-8 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-sage text-white shadow-lg ring-1 ring-white/30 transition-all duration-300 hover:-translate-y-1 hover:bg-sage-hover hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage motion-safe:animate-[scrollTopFloat_2.4s_ease-in-out_infinite]"
        >
          <ArrowUp className="h-5 w-5" strokeWidth={2.2} />
        </button>
      )}

      {toastMessage && (
        <div role="status" aria-live="polite" className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 px-4 py-2.5 rounded-lg bg-ink text-white text-sm font-medium shadow-md max-w-[90vw] text-center">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
