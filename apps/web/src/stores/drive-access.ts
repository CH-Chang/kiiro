import { create } from 'zustand';

type Authorize = (email?: string) => Promise<void>;

export const useDriveAccess = create<{ reconnect: Authorize | null }>()(() => ({ reconnect: null }));

export const requireReconnect = (reconnect: Authorize) => useDriveAccess.setState({ reconnect });
export const clearReconnect = () => useDriveAccess.setState({ reconnect: null });
