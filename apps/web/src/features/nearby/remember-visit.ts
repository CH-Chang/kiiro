import { usePreferences } from '../../stores/preferences.js';
import { readPosition } from './position.js';

const worstAccuracy = 200;

export async function rememberVisit(channelId: string) {
  if (!usePreferences.getState().locationEnabled) return;
  const position = await readPosition().catch(() => null);
  if (!position || position.accuracy > worstAccuracy) return;
  const { latitude, longitude } = position;
  usePreferences.getState().addVisit({ channelId, latitude, longitude, at: Date.now() });
}
