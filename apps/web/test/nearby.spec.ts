import type { Channel } from '@kiiro/core';
import { expect, it } from 'vitest';
import { distanceBetween, findChannelsByPlace, findVisitedChannels, type Visit } from '../src/features/nearby/nearby-channel.js';

const here = { latitude: 25.034, longitude: 121.5645 };
const north = (meters: number) => ({ ...here, latitude: here.latitude + meters / 111_195 });
const channels = [
  { id: 'store', name: '街角 超商' },
  { id: 'cafe', name: '街角' },
  { id: 'x', name: 'A' },
] as Channel[];
const visit = (channelId: string, meters: number): Visit => ({ ...north(meters), channelId, at: 0 });
const find = (visits: Visit[], accuracy = 10, known = channels) => findVisitedChannels({ ...here, accuracy }, visits, known)[0]?.id;

it('measures distance on the globe', () => {
  expect(distanceBetween(here, here)).toBe(0);
  expect(distanceBetween(here, north(250))).toBeCloseTo(250, 0);
  expect(distanceBetween({ latitude: 25.0478, longitude: 121.517 }, { latitude: 22.6394, longitude: 120.3025 })).toBeCloseTo(294_900, -4);
});

it('needs two visits within reach', () => {
  expect(find([visit('store', 20)])).toBeUndefined();
  expect(find([visit('store', 20), visit('store', 90)])).toBe('store');
  expect(find([visit('store', 20), visit('store', 150)])).toBeUndefined();
});

it('allows for poor accuracy up to a limit', () => {
  const visits = [visit('store', 150), visit('store', 160)];
  expect(find(visits, 80)).toBe('store');
  expect(find([visit('store', 230), visit('store', 230)], 5000)).toBeUndefined();
});

it('prefers the most visited, then the closest, and only considers the given channels', () => {
  const visits = [visit('store', 60), visit('store', 70), visit('cafe', 10), visit('cafe', 20)];
  expect(find(visits)).toBe('cafe');
  expect(find([...visits, visit('store', 80)])).toBe('store');
  expect(find(visits, 10, channels.slice(0, 1))).toBe('store');
});

it('matches places only to known channel names, most specific first', () => {
  expect(findChannelsByPlace(['陌生小店', '街角超商 信義門市', '街角咖啡', '街角超商'], channels).map(({ id }) => id)).toEqual(['store', 'cafe']);
  expect(findChannelsByPlace(['A 棟大樓'], channels)).toEqual([]);
});
