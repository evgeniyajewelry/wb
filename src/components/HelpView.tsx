import { BookOpen, CircleHelp, Contact, UserRound } from 'lucide-react';
import type { ComponentType } from 'react';
import type { ViewRoute } from '../types/workbook';

type HelpCategory = Extract<ViewRoute, 'how-to' | 'account' | 'faq' | 'contacts'>;

const CATEGORY_CONTENT: Record<HelpCategory, { title: string; description: string; icon: React.ComponentType<{ className?: string }> }> = {
  'how-to': {
    title: 'Як користуватися воркбуком',
    description: 'Тут з’являться інструкції та підказки для роботи з воркбуком.',
    icon: BookOpen,
  },
  account: {
    title: 'Особистий кабінет',
    description: 'Тут буде зібрана інформація про ваш профіль і персональні налаштування.',
    icon: UserRound,
  },
  faq: {
    title: 'FAQ',
    description: 'Тут з’являться відповіді на поширені запитання.',
    icon: CircleHelp,
  },
  contacts: {
    title: 'Контакти',
    description: 'Тут будуть вказані способи зв’язку та підтримки.',
    icon: Contact,
  },
};

export function HelpView({ category }: { category: HelpCategory }) {
  const content = CATEGORY_CONTENT[category];
  const Icon = content.icon;

  return (
    <section className="max-w-3xl mx-auto">
      <div className="rounded-2xl border border-line bg-paper p-7 sm:p-10">
        <div className="w-12 h-12 rounded-xl bg-sage-tint text-sage-ink flex items-center justify-center mb-6">
          <Icon className="w-6 h-6" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage mb-3">
          Мій воркбук
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink mb-4">
          {content.title}
        </h1>
        <p className="text-sm sm:text-base leading-7 text-ink-muted">
          {content.description}
        </p>
      </div>
    </section>
  );
}
