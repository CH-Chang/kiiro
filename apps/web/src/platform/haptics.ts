import { Haptics } from '@capacitor/haptics';
import { isNative } from './native-plugins.js';

const tickDuration = 10;

export function tick() {
  if (isNative) void Haptics.vibrate({ duration: tickDuration });
}
