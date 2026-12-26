import LegalContent from './LegalContent.js';
import type { LegalDocumentId } from './documents.js';
import { legalTitles } from './titles.js';

export default function LegalPage({ id }: { id: LegalDocumentId }) {
  const title = legalTitles[id];
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-6 py-10">
      <title>{`${title} · KIIRO`}</title>
      <a href={import.meta.env.BASE_URL} className="font-figure text-lg font-bold">
        KIIRO
      </a>
      <h1 className="text-3xl font-bold">{title}</h1>
      <LegalContent id={id} />
    </main>
  );
}
