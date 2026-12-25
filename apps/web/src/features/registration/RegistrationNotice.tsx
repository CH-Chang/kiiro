import { todayInTaipei } from '@kiiro/core';
import { useId } from 'react';
import { useOwnedCards } from '../../shared/queries.js';
import { Button, buttonClass } from '../../shared/ui/Button.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { ChevronDown } from '../../shared/ui/icons.js';
import { usePreferences } from '../../stores/preferences.js';
import { pendingRegistrations } from './registrations.js';
import { useConfirmRequirement } from './use-confirm-requirement.js';

export function RegistrationNotice() {
  const { data: cards = [] } = useOwnedCards();
  const listId = useId();
  const { registrationsCollapsed: collapsed, toggleRegistrations } = usePreferences();
  const confirming = useConfirmRequirement();
  const pending = pendingRegistrations(cards, todayInTaipei());
  if (!pending.length) return null;
  return (
    <section aria-label="還沒登錄的活動" className="border-l-4 border-marker pl-4">
      <h2>
        <button
          type="button"
          aria-expanded={!collapsed}
          aria-controls={listId}
          onClick={toggleRegistrations}
          className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm font-bold"
        >
          {pending.length} 個活動還沒登錄
          <ChevronDown size={18} aria-hidden className={`transition-transform duration-300 ${collapsed ? '' : 'rotate-180'}`} />
        </button>
      </h2>
      <ErrorNote error={confirming.error} />
      <ul id={listId} hidden={collapsed} className="max-h-64 divide-y divide-line overflow-y-auto">
        {pending.map(({ card, rule, until }) => (
          <li key={`${card.id}:${rule.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2 text-sm">
            <span className="min-w-40 flex-1">
              <span className="block font-medium">{rule.name}</span>
              <span className="block text-muted">
                {card.name}
                {until && ` · 到 ${until}`}
              </span>
            </span>
            <span className="flex gap-2">
              {rule.requirement!.url && (
                <a href={rule.requirement!.url} target="_blank" rel="noreferrer" className={buttonClass()}>
                  前往登錄
                </a>
              )}
              <Button
                busy={confirming.isPending && confirming.variables.rule.id === rule.id}
                disabled={confirming.isPending}
                onClick={() => confirming.mutate({ card, rule, met: true })}
              >
                已登錄
              </Button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
