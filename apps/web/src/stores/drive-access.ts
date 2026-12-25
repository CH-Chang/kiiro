import { create } from 'zustand';

type Authorize = (email?: string) => Promise<void>;

export class DriveConsentError extends Error {
  constructor() {
    super('需要重新連接 Google Drive');
  }
}

export const useDriveAccess = create<{ reconnect: Authorize | null }>()(() => ({ reconnect: null }));

export const requireReconnect = (reconnect: Authorize) => useDriveAccess.setState({ reconnect });
export const clearReconnect = () => useDriveAccess.setState({ reconnect: null });
