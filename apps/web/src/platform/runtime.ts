import { isNative } from './native-plugins.js';

export const isStandalone = isNative || import.meta.env.VITE_STANDALONE === 'true';
