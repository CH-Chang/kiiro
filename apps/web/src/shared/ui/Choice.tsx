import type { ReactNode } from 'react';

export const optionClass =
  'press inline-flex min-h-11 cursor-pointer items-center rounded px-3.5 text-sm shadow-[inset_0_0_0_1px_rgb(var(--line))] hover:shadow-[inset_0_-3px_0_rgb(var(--marker)),inset_0_0_0_1px_rgb(var(--line))]';

interface Option {
  id: string;
  name: ReactNode;
}

interface ChoiceProps {
  legend: string;
  hideLegend?: boolean;
  options: readonly Option[];
  value: readonly string[];
  onChange: (value: string[]) => void;
  multiple?: boolean;
  empty?: string;
}

export function Choice({ legend, hideLegend, options, value, onChange, multiple, empty }: ChoiceProps) {
  const toggle = (id: string) => {
    if (!multiple) return onChange([id]);
    onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
  };
  return (
    <fieldset className="min-w-0">
      <legend className={hideLegend ? 'sr-only' : 'mb-2 text-sm font-medium'}>{legend}</legend>
      {options.length === 0 && <p className="text-sm text-muted">{empty}</p>}
      <div className="flex flex-wrap gap-2">
        {options.map(({ id, name }) => (
          <label
            key={id}
            className={`${optionClass} has-checked:bg-ink has-checked:font-medium has-checked:text-paper has-focus-visible:outline-solid has-focus-visible:outline-2 has-focus-visible:outline-offset-2`}
          >
            <input
              type={multiple ? 'checkbox' : 'radio'}
              name={legend}
              className="sr-only"
              checked={value.includes(id)}
              onChange={() => toggle(id)}
            />
            {name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
