// OpenClaw Gateway Types

export interface GatewayConfig {
  url: string;
  token: string;
}

export interface Task {
  id: string;
  title: string;
  status: 'not_started' | 'in_progress' | 'human_review' | 'completed';
  description?: string;
  model?: string;
  tokens?: {
    input: number;
    output: number;
    cached?: number;
  };
  estimatedCost?: number;
  createdAt: string;
  updatedAt: string;
  parentId?: string;
  humanNeededReason?: string;
}

export interface CronJob {
  id: string;
  name: string;
  enabled: boolean;
  deleteAfterRun: boolean;
  schedule: {
    kind: 'at' | 'every' | 'cron';
    at?: string;
    atMs?: number;
    everyMs?: number;
    expr?: string;
    tz?: string;
  };
  sessionTarget: 'main' | 'isolated';
  wakeMode: 'now' | 'next-heartbeat';
  payload: {
    kind: 'systemEvent' | 'agentTurn';
    message?: string;
    text?: string;
    model?: string;
    thinking?: string;
    deliver?: boolean;
    channel?: string;
    to?: string;
  };
  state?: {
    nextRunAtMs?: number;
    lastRunAtMs?: number;
    lastRunStatus?: string;
  };
  createdAtMs: number;
  updatedAtMs: number;
}

export interface Session {
  key: string;
  kind: string;
  age: string;
  model: string;
  tokens: string;
}

export interface GatewayStatus {
  connected: boolean;
  uptime?: number;
  version?: string;
  health?: {
    telegram?: string;
    whatsapp?: string;
  };
}

export interface UsageStats {
  totalTokens: number;
  totalCost: number;
  byModel: Record<string, {
    inputTokens: number;
    outputTokens: number;
    cost: number;
  }>;
}

export interface HeartbeatConfig {
  every: string;
  model?: string;
  target?: string;
  to?: string;
  prompt?: string;
  activeHours?: {
    start: string;
    end: string;
    timezone?: string;
  };
}

// RPC Types
export interface RpcRequest {
  type: 'req';
  id: string;
  method: string;
  params?: Record<string, unknown>;
}

export interface RpcResponse {
  type: 'res';
  id: string;
  ok: boolean;
  payload?: unknown;
  error?: {
    code: string;
    message: string;
  };
}

export interface RpcEvent {
  type: 'event';
  event: string;
  payload: unknown;
  seq?: number;
}
