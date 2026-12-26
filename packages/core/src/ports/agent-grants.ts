export interface AgentGrant {
  id: string;
  userId: string;
  name: string;
  createdAt: number;
}

export interface AgentGrants {
  approve(grant: AgentGrant, code: string): Promise<void>;
  claim(code: string, approvedAfter: number): Promise<AgentGrant | null>;
  rotate(id: string, current: string | null, next: string, at: number): Promise<AgentGrant | null>;
  findRotated(id: string, refreshId: string, rotatedAfter: number): Promise<AgentGrant | null>;
  isActive(id: string): Promise<boolean>;
  list(userId: string): Promise<AgentGrant[]>;
  revoke(userId: string, id: string): Promise<void>;
  revokeAll(userId: string): Promise<void>;
  purge(createdBefore: number): Promise<void>;
}
