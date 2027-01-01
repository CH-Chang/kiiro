import type { Category, Channel } from '../domain/entities.js';
import { DomainError } from '../domain/errors.js';
import { fallbackCategoryId, presetCategories } from '../domain/presets.js';
import type { Region } from '../domain/rewards.js';
import { requireText } from '../domain/validation.js';
import { remove, save } from '../ports/store.js';
import { requireOwned, type Dependencies } from './context.js';
import { detachFromCards } from './detach.js';

export interface ChannelInput {
  id?: string;
  name: string;
  categoryId: string;
  region?: Region | null;
}

export type CategoryInput = Pick<Category, 'name' | 'icon' | 'color'> & { id?: string; parentId?: string | null };

const isPreset = (categoryId: string) => presetCategories.some((category) => category.id === categoryId);

export function createChannelUsecases({ store, createId }: Dependencies) {
  const requireCategoryId = async (userId: string, categoryId: string) => {
    if (!isPreset(categoryId)) requireOwned(await store.categories.get(categoryId), userId, '類別');
    return categoryId;
  };

  const requireParentId = async (userId: string, parentId: string, categoryId?: string) => {
    if (parentId === categoryId) throw new DomainError('invalid', '類別不能放在自己底下');
    const parent = isPreset(parentId) ? null : requireOwned(await store.categories.get(parentId), userId, '類別');
    if (parent?.parentId) throw new DomainError('invalid', '類別最多兩層');
    if (categoryId && (await store.categories.find({ where: { userId, parentId: categoryId }, limit: 1 })).length) {
      throw new DomainError('invalid', '這個類別底下還有子類別,不能再放到其他類別底下');
    }
    return parentId;
  };

  return {
    list: (userId: string): Promise<Channel[]> =>
      store.channels.find({ where: { userId }, orderBy: { field: 'name', direction: 'asc' } }),

    async save(userId: string, input: ChannelInput): Promise<Channel> {
      const current = input.id ? requireOwned(await store.channels.get(input.id), userId, '通路') : null;
      const channel: Channel = {
        id: input.id ?? createId(),
        userId,
        name: requireText(input.name, '通路名稱', 50),
        categoryId: await requireCategoryId(userId, input.categoryId),
        region: input.region === undefined ? (current?.region ?? null) : input.region,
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
      return [...presetCategories.map((category) => ({ ...category, userId: '', parentId: null })), ...custom];
    },

    async saveCategory(userId: string, input: CategoryInput): Promise<Category> {
      const current = input.id ? requireOwned(await store.categories.get(input.id), userId, '類別') : null;
      const parentId = input.parentId === undefined ? (current?.parentId ?? null) : input.parentId;
      const category: Category = {
        id: input.id ?? createId(),
        userId,
        name: requireText(input.name, '類別名稱', 50),
        icon: requireText(input.icon, '圖示', 50),
        color: requireText(input.color, '顏色', 50),
        parentId: parentId && (await requireParentId(userId, parentId, input.id)),
      };
      await store.commit([save('categories', category)]);
      return category;
    },

    async deleteCategory(userId: string, categoryId: string): Promise<void> {
      if (isPreset(categoryId)) throw new DomainError('invalid', '預設類別無法刪除');
      const { parentId } = requireOwned(await store.categories.get(categoryId), userId, '類別');
      const [channels, subcategories] = await Promise.all([
        store.channels.find({ where: { userId, categoryId } }),
        store.categories.find({ where: { userId, parentId: categoryId } }),
      ]);
      await store.commit([
        ...channels.map((channel) => save('channels', { ...channel, categoryId: parentId ?? fallbackCategoryId })),
        ...subcategories.map((category) => save('categories', { ...category, parentId: null })),
        ...(await detachFromCards(store, userId, 'categoryIds', categoryId)),
        remove('categories', categoryId),
      ]);
    },
  };
}
