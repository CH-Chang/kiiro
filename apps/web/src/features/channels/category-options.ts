import { groupCategories, type Category, type Region } from '@kiiro/core';

export const regionNames: Record<Region, string> = { domestic: '國內', overseas: '海外' };

export const categoryOptions = (categories: readonly Category[]) =>
  groupCategories(categories).flatMap(({ category, subcategories }) => [
    { id: category.id, name: category.name },
    ...subcategories.map(({ id, name }) => ({ id, name: `${category.name} › ${name}` })),
  ]);
