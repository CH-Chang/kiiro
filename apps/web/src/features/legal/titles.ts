import type { LegalDocumentId } from './documents.js';

export const legalTitles: Record<LegalDocumentId, string> = { terms: '使用者條款', privacy: '隱私權聲明' };

export const findLegalDocument = (path: string) => /\/(terms|privacy)\/?$/.exec(path)?.[1] as LegalDocumentId | undefined;
