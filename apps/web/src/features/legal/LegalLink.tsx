import { lazy, Suspense, useState } from 'react';
import { Dialog } from '../../shared/ui/Dialog.js';
import { Loading } from '../../shared/ui/Feedback.js';
import type { LegalDocumentId } from './documents.js';
import { legalTitles } from './titles.js';

const LegalContent = lazy(() => import('./LegalContent.js'));

export function LegalLink({ id }: { id: LegalDocumentId }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="min-h-11 underline">
        {legalTitles[id]}
      </button>
      {open && (
        <Dialog title={legalTitles[id]} onClose={() => setOpen(false)}>
          <Suspense fallback={<Loading />}>
            <LegalContent id={id} />
          </Suspense>
        </Dialog>
      )}
    </>
  );
}
