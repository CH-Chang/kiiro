import { callServer } from '../../app/server-gateway.js';
import { useConnection } from '../../stores/connection.js';

export interface Agent {
  id: string;
  name: string;
  createdAt: number;
}

export const listAgents = () => callServer<Agent[]>('agents/list', '[]');
export const revokeAgent = (id: string) => callServer<null>('agents/revoke', JSON.stringify({ id }));
export const approveAgent = (code: string, name: string) =>
  callServer<null>('agents/approve', JSON.stringify({ code, name }));

export const inspectAuthorization = (request: string) =>
  callServer<{ name: string; destination: string }>('oauth/inspect', JSON.stringify({ request }));
export const decideAuthorization = (request: string, approved: boolean) =>
  callServer<{ redirectTo: string }>('oauth/decide', JSON.stringify({ request, approved }));

const serverOrigin = () => useConnection.getState().serverUrl || location.origin;

export const mcpUrl = () => `${serverOrigin()}/mcp`;

export function createPrompt() {
  const server = serverOrigin();
  return `請連線到我的記帳工具 KIIRO,幫我查信用卡最新的回饋活動並設定到卡片,之後也幫我查帳、比較刷哪張卡和記帳。
先閱讀 ${server}/ai/guide.md,依照說明連線到 ${server}。
連線時會產生代碼並打開瀏覽器,請把代碼告訴我,然後等我在網頁按下同意。`;
}
