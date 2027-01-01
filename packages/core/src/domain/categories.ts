import type { Category } from './entities.js';
import type { RewardCard } from './rewards.js';

export interface CategoryGroup {
  category: Category;
  subcategories: Category[];
}

export function groupCategories(categories: readonly Category[]): CategoryGroup[] {
  const ids = new Set(categories.map(({ id }) => id));
  const isNested = ({ parentId }: Category) => parentId !== null && ids.has(parentId);
  return categories
    .filter((category) => !isNested(category))
    .map((category) => ({ category, subcategories: categories.filter(({ parentId }) => parentId === category.id) }));
}

export function includeSubcategories<T extends RewardCard>(card: T, categories: readonly Category[]): T {
  const expand = (ids?: string[]) =>
    ids && [...new Set([...ids, ...categories.filter(({ parentId }) => parentId && ids.includes(parentId)).map(({ id }) => id)])];
  return {
    ...card,
    rules: card.rules.map((rule) => ({
      ...rule,
      match: {
        ...rule.match,
        categoryIds: expand(rule.match.categoryIds),
        excludedCategoryIds: expand(rule.match.excludedCategoryIds),
      },
    })),
  };
}
