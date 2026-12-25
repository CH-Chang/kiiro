import type { PaymentTool } from '../domain/entities.js';
import { DomainError } from '../domain/errors.js';
import { paymentTools } from '../domain/presets.js';
import { requireText } from '../domain/validation.js';
import { remove, save } from '../ports/store.js';
import { requireOwned, type Dependencies } from './context.js';
import { detachFromCards } from './detach.js';

export const createPaymentToolUsecases = ({ store, createId }: Dependencies) => ({
  async list(userId: string): Promise<PaymentTool[]> {
    const custom = await store.paymentTools.find({ where: { userId }, orderBy: { field: 'name', direction: 'asc' } });
    return [...paymentTools.map((tool) => ({ ...tool, userId: '' })), ...custom];
  },

  async save(userId: string, input: Pick<PaymentTool, 'name' | 'needsCard'> & { id?: string }): Promise<PaymentTool> {
    if (input.id) requireOwned(await store.paymentTools.get(input.id), userId, '付款方式');
    const tool: PaymentTool = {
      id: input.id ?? createId(),
      userId,
      name: requireText(input.name, '付款方式名稱', 50),
      needsCard: input.needsCard,
    };
    await store.commit([save('paymentTools', tool)]);
    return tool;
  },

  async delete(userId: string, toolId: string): Promise<void> {
    if (paymentTools.some((tool) => tool.id === toolId)) throw new DomainError('invalid', '預設付款方式無法刪除');
    requireOwned(await store.paymentTools.get(toolId), userId, '付款方式');
    await store.commit([
      ...(await detachFromCards(store, userId, 'paymentToolIds', toolId)),
      remove('paymentTools', toolId),
    ]);
  },
});
