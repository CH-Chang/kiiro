import { useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { PaymentNotifications, type DetectedPayment } from '../../platform/native-plugins.js';
import { useOwnedCards, useChannels } from '../../shared/queries.js';
import { useCardSecrets } from '../cards/use-card-secrets.js';
import { lastFourOf, toRecordSearch } from './to-record.js';

export default function PaymentPrompt() {
  const navigate = useNavigate();
  const { data: channels } = useChannels();
  const { data: cards } = useOwnedCards();
  const { data: secrets } = useCardSecrets(cards);
  const [payment, setPayment] = useState<DetectedPayment>();

  useEffect(() => {
    const listener = PaymentNotifications.addListener('payment', setPayment);
    PaymentNotifications.takePending().then((pending) => pending.payment && setPayment(pending.payment));
    return () => void listener.then((handle) => handle.remove());
  }, []);

  useEffect(() => {
    if (!payment || !channels || !secrets) return;
    setPayment(undefined);
    navigate({ to: '/record', search: toRecordSearch(payment, { channels, lastFourByCard: lastFourOf(secrets) }) });
  }, [payment, channels, secrets, navigate]);

  return null;
}
