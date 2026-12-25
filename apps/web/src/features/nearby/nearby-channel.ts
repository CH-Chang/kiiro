import type { Channel } from '@kiiro/core';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Position extends Coordinates {
  accuracy: number;
}

export interface Visit extends Coordinates {
  channelId: string;
  at: number;
}

const radius = 100;
const maxAllowance = 100;
const minimumVisits = 2;
const earthRadius = 6_371_000;
const radians = (degrees: number) => (degrees * Math.PI) / 180;

export function distanceBetween(a: Coordinates, b: Coordinates) {
  const latitude = Math.sin(radians(b.latitude - a.latitude) / 2) ** 2;
  const longitude = Math.sin(radians(b.longitude - a.longitude) / 2) ** 2;
  const chord = latitude + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * longitude;
  return 2 * earthRadius * Math.asin(Math.sqrt(Math.min(1, chord)));
}

export function findVisitedChannels(position: Position, visits: Visit[], channels: Channel[], leastVisits = minimumVisits): Channel[] {
  const reach = radius + Math.min(position.accuracy, maxAllowance);
  const nearby = visits
    .map((visit) => ({ channelId: visit.channelId, distance: distanceBetween(position, visit) }))
    .filter(({ distance }) => distance <= reach);
  return channels
    .map((channel) => {
      const distances = nearby.filter(({ channelId }) => channelId === channel.id).map(({ distance }) => distance);
      return { channel, count: distances.length, closest: Math.min(...distances) };
    })
    .filter(({ count }) => count >= leastVisits)
    .sort((a, b) => b.count - a.count || a.closest - b.closest)
    .map(({ channel }) => channel);
}

const compact = (text: string) => text.toLowerCase().replace(/\s/g, '');

export function findChannelsByPlace(places: string[], channels: Channel[]): Channel[] {
  const known = channels
    .map((channel) => ({ channel, name: compact(channel.name) }))
    .filter(({ name }) => name.length > 1)
    .sort((a, b) => b.name.length - a.name.length);
  return [...new Set(places.map(compact).flatMap((place) => known.find(({ name }) => place.includes(name))?.channel ?? []))];
}
