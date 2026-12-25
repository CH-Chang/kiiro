import type { ButtonHTMLAttributes } from 'react';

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
  `press inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded px-4 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`;

export const Button = ({ variant, busy, disabled, className, type = 'button', ...props }: ButtonProps) => (
  <button
    type={type}
    disabled={disabled || busy}
    aria-busy={busy || undefined}
    className={buttonClass(variant, className)}
    {...props}
  />
);

export const IconButton = ({ label, className = '', ...props }: ButtonProps & { label: string }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className={`press inline-flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-sunken disabled:opacity-40 ${className}`}
    {...props}
  />
);
