import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { DateInput, type DateInputProps } from './DateInput.js';
import { ImagePlus } from './icons.js';
import { Select, type SelectProps } from './Select.js';

interface FieldProps {
  label: string;
  hint?: string;
}

const Wrapper = ({ id, label, hint, children }: FieldProps & { id: string; children: ReactNode }) => (
  <div className="min-w-0 space-y-1.5">
    <label htmlFor={id} className="block text-sm font-medium">
      {label}
    </label>
    {children}
    {hint && (
      <p id={`${id}-hint`} className="text-xs text-muted">
        {hint}
      </p>
    )}
  </div>
);

export function TextField({ label, hint, ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} hint={hint}>
      <input id={id} aria-describedby={hint && `${id}-hint`} className="control" {...props} />
    </Wrapper>
  );
}

export function SelectField<Value extends string>({ label, hint, ...props }: FieldProps & SelectProps<Value>) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} hint={hint}>
      <Select id={id} {...props} />
    </Wrapper>
  );
}

export function DateField({ label, hint, ...props }: FieldProps & DateInputProps) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} hint={hint}>
      <DateInput id={id} {...props} />
    </Wrapper>
  );
}

interface ImageFieldProps extends FieldProps, InputHTMLAttributes<HTMLInputElement> {
  preview: string | null;
}

export function ImageField({ label, hint, preview, ...props }: ImageFieldProps) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} hint={hint}>
      <div className="dropzone relative flex items-center gap-3 rounded-lg border border-dashed border-line p-3">
        {preview ? (
          <img src={preview} alt="" className="aspect-[1.586] w-20 rounded-md object-cover" />
        ) : (
          <span className="grid aspect-[1.586] w-20 place-items-center rounded-md bg-sunken text-muted">
            <ImagePlus size={18} aria-hidden />
          </span>
        )}
        <span className="text-sm">
          <span className="block font-medium">{preview ? '更換圖片' : '選擇圖片'}</span>
          <span className="block text-xs text-muted">點一下,或把圖片拖到這裡</span>
        </span>
        <input id={id} type="file" accept="image/*" className="absolute inset-0 cursor-pointer opacity-0" {...props} />
      </div>
    </Wrapper>
  );
}

export function SwitchField({ label, hint, ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div>
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-sm font-medium">
        {label}
        <input type="checkbox" role="switch" aria-describedby={hint && `${id}-hint`} className="switch" {...props} />
      </label>
      {hint && (
        <p id={`${id}-hint`} className="pr-14 text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export const CheckField = ({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) => (
  <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm has-disabled:cursor-not-allowed has-disabled:opacity-50">
    <input type="checkbox" className="checkbox" {...props} />
    {label}
  </label>
);
