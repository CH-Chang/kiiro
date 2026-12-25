import { queryOptions, useQuery } from '@tanstack/react-query';
import { callServer } from '../../app/server-gateway.js';
import { usePreferences } from '../../stores/preferences.js';
import type { Coordinates } from './nearby-channel.js';
import { readPosition } from './position.js';

const positionLifetime = 60_000;
const placesLifetime = 15 * 60_000;
const round = (degrees: number) => Math.round(degrees * 1000) / 1000;

export function usePosition() {
  const enabled = usePreferences((state) => state.locationEnabled);
  const { data } = useQuery({
    queryKey: ['position'],
    queryFn: readPosition,
    enabled,
    staleTime: positionLifetime,
    refetchOnWindowFocus: true,
    retry: false,
  });
  return enabled ? data : undefined;
}

export function placeNames(position?: Coordinates) {
  const area = position && { latitude: round(position.latitude), longitude: round(position.longitude) };
  return queryOptions({
    queryKey: ['nearby-place', area],
    staleTime: placesLifetime,
    gcTime: placesLifetime,
    retry: false,
    queryFn: async () => (await callServer<{ names: string[] }>('places/nearby', JSON.stringify(area))).names,
  });
}
