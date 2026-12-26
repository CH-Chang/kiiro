import { Link, useParams } from '@tanstack/react-router';
import { useMemo } from 'react';
import { ArrowLeft, ChevronRight } from '../../shared/ui/icons.js';
import { Page } from '../../shared/ui/Page.js';
import { useSignedIn } from '../../stores/session.js';
import { listSections } from './sections.js';

export function SettingsPage() {
  const { section } = useParams({ strict: false });
  const { source } = useSignedIn();
  const sections = useMemo(() => listSections(source), [source]);
  const opened = sections.find(({ id }) => id === section);
  const { id: currentId, Content } = opened ?? sections[0];

  return (
    <Page
      title={opened?.label ?? '設定'}
      back={
        opened && (
          <Link to="/settings" aria-label="返回設定" className="-ml-3 grid size-11 place-items-center lg:hidden">
            <ArrowLeft size={20} aria-hidden />
          </Link>
        )
      }
    >
      <div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-14">
        <nav aria-label="設定分類" className={opened && 'hidden lg:block'}>
          <ul className="divide-y divide-line border-y border-line lg:sticky lg:top-20">
            {sections.map(({ id, label, summary, icon: Icon }) => (
              <li key={id}>
                <Link
                  to="/settings/$section"
                  params={{ section: id }}
                  viewTransition={opened && false}
                  className={`flex min-h-16 items-center gap-4 px-2 py-2.5 transition-colors hover:bg-sunken ${id === currentId ? 'lg:bg-sunken' : ''}`}
                >
                  <Icon size={20} aria-hidden className="shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{label}</span>
                    <span className="block text-xs text-muted">{summary}</span>
                  </span>
                  <ChevronRight size={18} aria-hidden className="shrink-0 text-muted lg:hidden" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div key={currentId} className={`max-w-2xl space-y-9 ${opened ? '' : 'hidden lg:block'}`}>
          <Content />
        </div>
      </div>
    </Page>
  );
}
