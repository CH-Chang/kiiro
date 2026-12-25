import type { Category, Channel } from '../domain/entities.js';
import { DomainError } from '../domain/errors.js';
import { fallbackCategoryId, presetCategories } from '../domain/presets.js';
import { requireText } from '../domain/validation.js';
import { remove, save } from '../ports/store.js';
import { requireOwned, type Dependencies } from './context.js';
import { detachFromCards } from './detach.js';

export function createChannelUsecases({ store, createId }: Dependencies) {
  const requireCategoryId = async (userId: string, categoryId: string) => {
    if (!presetCategories.some((category) => category.id === categoryId)) {
      requireOwned(await store.categories.get(categoryId), userId, '類別');
    }
    return categoryId;
  };

  return {
    list: (userId: string): Promise<Channel[]> =>
      store.channels.find({ where: { userId }, orderBy: { field: 'name', direction: 'asc' } }),

    async save(userId: string, input: { id?: string; name: string; categoryId: string }): Promise<Channel> {
      if (input.id) requireOwned(await store.channels.get(input.id), userId, '通路');
      const channel: Channel = {
        id: input.id ?? createId(),
        userId,
        name: requireText(input.name, '通路名稱', 50),
        categoryId: await requireCategoryId(userId, input.categoryId),
      };
      await store.commit([save('channels', channel)]);
      return channel;
    },

    async delete(userId: string, channelId: string): Promise<void> {
      requireOwned(await store.channels.get(channelId), userId, '通路');
      await store.commit([...(await detachFromCards(store, userId, 'channelIds', channelId)), remove('channels', channelId)]);
    },

    async listCategories(userId: string): Promise<Category[]> {
      const custom = await store.categories.find({ where: { userId }, orderBy: { field: 'name', direction: 'asc' } });
      return [...presetCategories.map((category) => ({ ...category, userId: '' })), ...custom];
    },

    async saveCategory(userId: string, input: Omit<Category, 'id' | 'userId'> & { id?: string }): Promise<Category> {
      if (input.id) requireOwned(await store.categories.get(input.id), userId, '類別');
      const category: Category = {
        id: input.id ?? createId(),
        userId,
        name: requireText(input.name, '類別名稱', 50),
        icon: requireText(input.icon, '圖示', 50),
        color: requireText(input.color, '顏色', 50),
      };
      await store.commit([save('categories', category)]);
      return category;
    },

    async deleteCategory(userId: string, categoryId: string): Promise<void> {
      if (presetCategories.some((category) => category.id === categoryId)) {
        throw new DomainError('invalid', '預設類別無法刪除');
      }
      requireOwned(await store.categories.get(categoryId), userId, '類別');
      const channels = await store.channels.find({ where: { userId, categoryId } });
      await store.commit([
        ...channels.map((channel) => save('channels', { ...channel, categoryId: fallbackCategoryId })),
        ...(await detachFromCards(store, userId, 'categoryIds', categoryId)),
        remove('categories', categoryId),
      ]);
    },
  };
}
