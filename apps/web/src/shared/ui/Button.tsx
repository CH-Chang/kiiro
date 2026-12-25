import type { ButtonHTMLAttributes } from 'react';
import { useProgressPhase } from './use-progress-phase.js';

const variants = {
  primary: 'sweep bg-ink text-paper',
  secondary: 'sweep bg-ink/[0.06]',
  quiet: 'hover:bg-sunken',
  danger: 'bg-danger/10 text-danger hover:bg-danger/20',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
  busy?: boolean;
}

export const buttonClass = (variant: keyof typeof variants = 'secondary', className = '') =>
  `press relative inline-flex min-h-11 items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded px-4 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 aria-busy:!cursor-progress aria-busy:!opacity-100 ${variants[variant]} ${className}`;

export function Button({ variant, busy = false, disabled, className, type = 'button', children, ...props }: ButtonProps) {
  const phase = useProgressPhase(busy, 60);
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={buttonClass(variant, className)}
      {...props}
    >
      {children}
      {phase !== 'idle' && <span aria-hidden data-phase={phase} className="progress button-progress" />}
    </button>
  );
}

export const IconButton = ({ label, className = '', ...props }: ButtonProps & { label: string }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className={`press inline-flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-sunken disabled:opacity-40 ${className}`}
    {...props}
  />
);
