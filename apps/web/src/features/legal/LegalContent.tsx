import { effectiveDate, legalDocuments, type LegalDocumentId } from './documents.js';

export default function LegalContent({ id }: { id: LegalDocumentId }) {
  return (
    <div className="space-y-6 text-sm">
      <p className="text-muted">生效日期:{effectiveDate}</p>
      {legalDocuments[id].sections.map(({ title, paragraphs }) => (
        <section key={title} className="space-y-2">
          <h3 className="text-base font-bold">{title}</h3>
          {paragraphs.map((paragraph) => (
            <p key={paragraph} className="leading-relaxed wrap-anywhere">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}
