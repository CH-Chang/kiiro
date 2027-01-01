import { AppInterface } from '../../platform/native-plugins.js';
import { useAppLock } from '../../stores/app-lock.js';

let sharing: Promise<void> | undefined;

const saveLock = ({ enabled, allowScreenshots } = useAppLock.getState()) => AppInterface.setLock({ enabled, allowScreenshots });

async function share() {
  const { lock } = await AppInterface.getLock();
  if (lock) useAppLock.setState(lock);
  else await saveLock();
  useAppLock.subscribe((state) => void saveLock(state).catch(console.error));
}

export const shareLock = () => (sharing ??= share().catch(console.error));
