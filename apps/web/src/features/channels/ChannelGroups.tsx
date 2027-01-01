import { groupCategories, type Category, type Channel } from '@kiiro/core';
import { Fragment, useDeferredValue, useId, useMemo, useState, type ReactNode } from 'react';
import { CategoryIcon } from '../../shared/ui/CategoryIcon.js';
import { EmptyState } from '../../shared/ui/Feedback.js';
import { ChevronDown } from '../../shared/ui/icons.js';

const openLimit = 20;

interface ChannelGroupsProps {
  channels: Channel[];
  categories: Category[];
  search: string;
  selected?: readonly string[];
  children: (items: Channel[], category: Category) => ReactNode;
}

export function ChannelGroups({ channels, categories, search, selected = [], children }: ChannelGroupsProps) {
  const id = useId();
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const keyword = useDeferredValue(search.trim().toLowerCase());
  const groups = useMemo(
    () =>
      groupCategories(categories)
        .map(({ category, subcategories }) => {
          const sections = [category, ...subcategories]
            .map((item) => ({
              category: item,
              items: channels.filter((channel) => channel.categoryId === item.id && channel.name.toLowerCase().includes(keyword)),
            }))
            .filter(({ items }) => items.length);
          return { category, sections, items: sections.flatMap(({ items }) => items) };
        })
        .filter(({ items }) => items.length),
    [channels, categories, keyword],
  );

  if (!groups.length) return <EmptyState title="找不到符合的通路。" />;
  return (
    <div className="grid items-start gap-x-8 md:grid-cols-2">
      {groups.map(({ category, sections, items }) => {
        const open = Boolean(keyword) || (toggled[category.id] ?? channels.length <= openLimit);
        const chosen = items.filter((item) => selected.includes(item.id)).length;
        return (
          <section key={category.id} className="min-w-0 border-b border-line">
            <h2>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`${id}-${category.id}`}
                disabled={Boolean(keyword)}
                onClick={() => setToggled({ ...toggled, [category.id]: !open })}
                className="flex min-h-13 w-full items-center gap-3 text-left font-bold"
              >
                <CategoryIcon name={category.icon} />
                <span className="min-w-0 flex-1 truncate">{category.name}</span>
                {chosen > 0 && <span className="bg-marker px-1.5 text-xs font-medium text-[#191a1c]">已選 {chosen}</span>}
                <span className="font-figure text-sm font-normal text-muted">{items.length}</span>
                <ChevronDown size={18} aria-hidden className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
              </button>
            </h2>
            <div id={`${id}-${category.id}`} hidden={!open}>
              {open && (
                <div className="rise pb-3">
                  {sections.map((section) => (
                    <Fragment key={section.category.id}>
                      {section.category !== category && (
                        <h3 className="mb-2 mt-3 flex items-center gap-2 text-sm font-medium text-muted">
                          <CategoryIcon name={section.category.icon} />
                          {section.category.name}
                        </h3>
                      )}
                      {children(section.items, section.category)}
                    </Fragment>
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
