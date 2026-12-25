import { z } from 'zod';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export type FindNearbyPlaces = (position: Coordinates) => Promise<string[]>;

export const coordinatesSchema = z
  .object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) })
  .strict();

const responseSchema = z.object({
  places: z.array(z.object({ displayName: z.object({ text: z.string() }).optional() })).default([]),
});

const endpoint = 'https://places.googleapis.com/v1/places:searchNearby';
const radius = 120;
const timeout = 5000;
const round = (degrees: number) => Math.round(degrees * 1000) / 1000;

export function createPlacesFinder(apiKey: string, fetcher: typeof fetch = fetch): FindNearbyPlaces {
  return async ({ latitude, longitude }) => {
    const response = await fetcher(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'places.displayName,places.primaryType',
      },
      body: JSON.stringify({
        languageCode: 'zh-TW',
        rankPreference: 'DISTANCE',
        maxResultCount: 20,
        locationRestriction: {
          circle: { center: { latitude: round(latitude), longitude: round(longitude) }, radius },
        },
      }),
      signal: AbortSignal.timeout(timeout),
    });
    if (!response.ok) throw new Error(`Places API responded ${response.status}`);
    const { places } = responseSchema.parse(await response.json());
    return places.flatMap(({ displayName }) => displayName?.text ?? []);
  };
}
