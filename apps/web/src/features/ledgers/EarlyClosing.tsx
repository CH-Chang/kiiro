import { closingOf, periodRange, todayInTaipei, type LedgerView } from '@kiiro/core';
import { useState } from 'react';
import { formatDay } from '../../shared/format.js';
import { useAction } from '../../shared/queries.js';
import { Button } from '../../shared/ui/Button.js';
import { FormDialog } from '../../shared/ui/Dialog.js';
import { ErrorNote } from '../../shared/ui/Feedback.js';
import { DateField } from '../../shared/ui/Field.js';

export function EarlyClosing({ ledger, period }: { ledger: LedgerView; period: string }) {
  const today = todayInTaipei();
  const { from, to } = periodRange(period, ledger.statementDay);
  const closing = closingOf(period, ledger);
  const [date, setDate] = useState<string | null>(null);
  const closingEarly = useAction((api) => api.ledgers.close(ledger.id, date!), () => setDate(null));
  const reopening = useAction((api) => api.ledgers.reopen(ledger.id, closing!));

  if (ledger.role !== 'owner') return null;
  if (closing) {
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-l-4 border-marker pl-4 text-sm print:hidden">
        <p>{formatDay(closing)} 提早結帳,之後的支出算到下一期。</p>
        <Button busy={reopening.isPending} onClick={() => reopening.mutate()}>
          取消提早結帳
        </Button>
        <ErrorNote error={reopening.error} />
      </div>
    );
  }
  if (today < from || today >= to) return null;
  return (
    <div className="print:hidden">
      <Button onClick={() => setDate(today)}>提早結帳</Button>
      {date !== null && (
        <FormDialog
          title="提早結帳"
          submitLabel="結帳"
          busy={closingEarly.isPending}
          error={closingEarly.error}
          onClose={() => setDate(null)}
          onSubmit={() => closingEarly.mutate()}
        >
          <DateField label="這期算到哪一天" min={from} max={to} value={date} onChange={setDate} />
          <p className="text-sm text-muted">包含當天。隔天起的支出算到下一期,不影響信用卡的結帳日與回饋。</p>
        </FormDialog>
      )}
    </div>
  );
}
