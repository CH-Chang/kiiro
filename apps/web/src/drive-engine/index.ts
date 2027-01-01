import { createDriveEngine } from './drive-engine.js';

interface Bridge {
  postMessage(message: string): void;
  onmessage: ((event: { data: string }) => void) | null;
}

declare const kiiroBridge: Bridge;

const receive = createDriveEngine((event) => kiiroBridge.postMessage(JSON.stringify(event)));
kiiroBridge.onmessage = ({ data }) => void receive(JSON.parse(data));
kiiroBridge.postMessage(JSON.stringify({ type: 'ready' }));
