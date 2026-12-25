import { X } from './icons.js';
import { useEffect, useId, useRef, type FormEvent, type ReactNode } from 'react';
import { Button, IconButton } from './Button.js';
import { DriveReconnect } from './DriveReconnect.js';
import { ErrorNote } from './Feedback.js';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}

export function Dialog({ title, onClose, children, wide }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      data-print={wide || undefined}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      className={`m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl bg-surface p-0 text-ink sm:m-auto sm:rounded-2xl ${wide ? 'sm:max-w-4xl' : 'sm:max-w-lg'}`}
    >
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface py-2 pl-5 pr-2">
        <h2 id={titleId} className="text-lg font-bold">
          {title}
        </h2>
        <IconButton label="關閉" onClick={onClose}>
          <X size={20} />
        </IconButton>
      </header>
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
    </dialog>
  );
}

interface FormDialogProps extends DialogProps {
  submitLabel: string;
  busy: boolean;
  error: Error | null;
  onSubmit: () => void;
  danger?: boolean;
}

export function FormDialog({ submitLabel, busy, error, onSubmit, danger, children, ...dialog }: FormDialogProps) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    event.stopPropagation();
    onSubmit();
  };
  return (
    <Dialog {...dialog}>
      <DriveReconnect />
      <form onSubmit={submit} className="space-y-5">
        {children}
        <ErrorNote error={error} />
        <div className="flex justify-end gap-2">
          <Button onClick={dialog.onClose}>取消</Button>
          <Button type="submit" variant={danger ? 'danger' : 'primary'} busy={busy}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
