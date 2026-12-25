import type { Position } from './nearby-channel.js';

const options: PositionOptions = { enableHighAccuracy: true, maximumAge: 60_000, timeout: 10_000 };

export class LocationDeniedError extends Error {
  constructor() {
    super('沒有位置權限,請在系統或瀏覽器設定中允許');
  }
}

const reasons: Record<number, string> = {
  2: '目前無法取得位置',
  3: '取得位置逾時,請再試一次',
};

export const readPosition = () =>
  new Promise<Position>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude, accuracy } }) => resolve({ latitude, longitude, accuracy }),
      ({ code }) => reject(code === 1 ? new LocationDeniedError() : new Error(reasons[code])),
      options,
    ),
  );
