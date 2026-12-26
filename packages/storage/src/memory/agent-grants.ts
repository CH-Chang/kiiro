import type { AgentGrant, AgentGrants } from '@kiiro/core';

export function createMemoryAgentGrants(): AgentGrants {
  const grants = new Map<string, AgentGrant>();
  const waiting = new Map<string, string>();
  const refreshIds = new Map<string, string>();
  return {
    async approve(grant, code) {
      if (waiting.has(code)) return;
      grants.set(grant.id, grant);
      waiting.set(code, grant.id);
    },
    async claim(code, approvedAfter) {
      const grant = grants.get(waiting.get(code) ?? '');
      if (!grant || grant.createdAt <= approvedAfter) return null;
      waiting.delete(code);
      return grant;
    },
    async rotate(id, current, next, at) {
      const grant = grants.get(id);
      if (!grant || (refreshIds.get(id) ?? null) !== current) return null;
      const rotated = { ...grant, createdAt: at };
      refreshIds.set(id, next);
      grants.set(id, rotated);
      return rotated;
    },
    async findRotated(id, refreshId, rotatedAfter) {
      const grant = grants.get(id);
      return grant && refreshIds.get(id) === refreshId && grant.createdAt > rotatedAfter ? grant : null;
    },
    isActive: async (id) => grants.has(id),
    async list(userId) {
      const unclaimed = new Set(waiting.values());
      return [...grants.values()].filter((grant) => grant.userId === userId && !unclaimed.has(grant.id)).reverse();
    },
    async revoke(userId, id) {
      if (grants.get(id)?.userId === userId) grants.delete(id);
    },
    async revokeAll(userId) {
      for (const grant of grants.values()) if (grant.userId === userId) grants.delete(grant.id);
    },
    async purge(createdBefore) {
      for (const grant of grants.values()) if (grant.createdAt < createdBefore) grants.delete(grant.id);
      for (const [code, id] of waiting) if (!grants.has(id)) waiting.delete(code);
    },
  };
}
