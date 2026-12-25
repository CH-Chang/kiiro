import type { DetectedPayment, PaymentMatch } from '../../platform/native-plugins.js';
import { formatAmount } from '../../shared/format.js';
import { useOwnedCards, useChannels } from '../../shared/queries.js';
import { useCardSecrets } from '../cards/use-card-secrets.js';
import { lastFourOf, toRecordSearch } from './to-record.js';

const reasons = {
  'not-included': '沒有符合條件正則',
  excluded: '符合排除正則',
  'no-amount': '找不到金額',
};

interface MatchResultProps {
  match: PaymentMatch;
  text: string;
  paymentToolId: string;
}

export function MatchResult({ match, text, paymentToolId }: MatchResultProps) {
  const { data: channels = [] } = useChannels();
  const { data: cards = [] } = useOwnedCards();
  const { data: secrets } = useCardSecrets(cards);
  if (match.status !== 'matched') {
    return (
      <p role="status" className="border-l-4 border-line py-1 pl-3 text-sm">
        不會詢問:{reasons[match.status]}
      </p>
    );
  }
  const payment: DetectedPayment = { amount: match.amount, item: match.item, text, paymentToolId, postedAt: Date.now() };
  const record = toRecordSearch(payment, { channels, lastFourByCard: lastFourOf(secrets) });
  const rows = [
    ['金額', `$${formatAmount(match.amount)}`],
    ['項目', match.item],
    ['通路', channels.find((channel) => channel.id === record.channelId)?.name],
    ['卡片', cards.find((card) => card.id === record.cardId)?.name],
  ];
  return (
    <div role="status" className="border-l-4 border-marker py-1 pl-3 text-sm">
      <p className="font-medium">會詢問要不要記錄</p>
      <dl className="mt-1 grid grid-cols-[3rem_minmax(0,1fr)] gap-y-1">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted">{label}</dt>
            <dd className="wrap-break-word">{value || <span className="text-muted">沒有抓到</span>}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
