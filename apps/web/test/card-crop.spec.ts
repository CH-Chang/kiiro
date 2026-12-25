import { expect, it } from 'vitest';
import { findCrop } from '../src/features/cards/card-crop.js';

const image = (width: number, height: number, card: number[], margin: number[], inside = [20, 60, 120, 255]) => {
  const [left, top, cardWidth, cardHeight] = card;
  return Array.from({ length: width * height }, (_, index) => {
    const [x, y] = [index % width, Math.floor(index / width)];
    return x >= left && x < left + cardWidth && y >= top && y < top + cardHeight ? inside : margin;
  }).flat();
};
const white = [255, 255, 255, 255];
const faded = [90, 90, 90, 120];

it('trims white, transparent and faded margins around a card', () => {
  expect(findCrop(image(120, 90, [10, 12, 95, 60], white), 120, 90)).toEqual([10, 12, 95, 60]);
  expect(findCrop(image(120, 90, [10, 12, 95, 60], faded), 120, 90)).toEqual([10, 12, 95, 60]);
  expect(findCrop(image(90, 110, [15, 5, 60, 95], white), 90, 110)).toEqual([15, 5, 60, 95]);
});

it('leaves an image alone when the rest would not be shaped like a card', () => {
  expect(findCrop(image(95, 60, [0, 0, 95, 60], white), 95, 60)).toBeNull();
  expect(findCrop(image(120, 90, [40, 30, 30, 30], white), 120, 90)).toBeNull();
  expect(findCrop(image(95, 60, [0, 0, 95, 60], white, white), 95, 60)).toBeNull();
});
