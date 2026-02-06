'use client';

import { RpcRequest, RpcResponse, RpcEvent, CronJob, Session, GatewayStatus } from '@/types';

type MessageHandler = (event: RpcEvent) => void;
type ConnectionHandler = (status: GatewayStatus) => void;

class GatewayClient {
  private ws: WebSocket | null = null;
  private url: string = '';
  private token: string = '';
  private requestId: number = 0;
  private pendingRequests: Map<string, {
    resolve: (value: unknown) => void;
    reject: (error: Error) => void;
  }> = new Map();
  private messageHandlers: Set<MessageHandler> = new Set();
  private connectionHandlers: Set<ConnectionHandler> = new Set();
  private reconnectTimer: NodeJS.Timeout | null = null;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;

  configure(url: string, token: string) {
    this.url = url;
    this.token = token;
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.url || !this.token) {
        reject(new Error('Gateway not configured'));
        return;
      }

      try {
        // Convert https to wss, http to ws
        const wsUrl = this.url.replace(/^http/, 'ws');
        this.ws = new WebSocket(wsUrl);

        this.ws.onopen = () => {
          // Send connect message with auth
          const connectMsg = {
            type: 'connect',
            params: {
              auth: {
                token: this.token
              },
              device: {
                id: 'nikaclaw-dashboard-' + Date.now(),
                name: 'NikaClaw Dashboard',
                platform: 'web'
              }
            }
          };
          this.ws?.send(JSON.stringify(connectMsg));
        };

        this.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);

            if (data.type === 'res' && data.payload === 'hello-ok') {
              // Connected successfully
              this.reconnectAttempts = 0;
              this.notifyConnectionHandlers({ connected: true });
              resolve();
              return;
            }

            if (data.type === 'res') {
              const pending = this.pendingRequests.get(data.id);
              if (pending) {
                this.pendingRequests.delete(data.id);
                if (data.ok) {
                  pending.resolve(data.payload);
                } else {
                  pending.reject(new Error(data.error?.message || 'RPC error'));
                }
              }
              return;
            }

            if (data.type === 'event') {
              this.messageHandlers.forEach(handler => handler(data));
            }
          } catch (e) {
            console.error('Failed to parse gateway message:', e);
          }
        };

        this.ws.onclose = () => {
          this.notifyConnectionHandlers({ connected: false });
          this.scheduleReconnect();
        };

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          reject(error);
        };

      } catch (error) {
        reject(error);
      }
    });
  }

  private scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnect attempts reached');
      return;
    }

    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
    this.reconnectAttempts++;

    this.reconnectTimer = setTimeout(() => {
      this.connect().catch(console.error);
    }, delay);
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  private async rpc<T>(method: string, params?: Record<string, unknown>): Promise<T> {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        reject(new Error('Not connected to gateway'));
        return;
      }

      const id = `req-${++this.requestId}`;
      const request: RpcRequest = {
        type: 'req',
        id,
        method,
        params
      };

      this.pendingRequests.set(id, { resolve: resolve as (v: unknown) => void, reject });

      // Timeout after 30 seconds
      setTimeout(() => {
        if (this.pendingRequests.has(id)) {
          this.pendingRequests.delete(id);
          reject(new Error('RPC timeout'));
        }
      }, 30000);

      this.ws.send(JSON.stringify(request));
    });
  }

  onMessage(handler: MessageHandler) {
    this.messageHandlers.add(handler);
    return () => this.messageHandlers.delete(handler);
  }

  onConnectionChange(handler: ConnectionHandler) {
    this.connectionHandlers.add(handler);
    return () => this.connectionHandlers.delete(handler);
  }

  private notifyConnectionHandlers(status: GatewayStatus) {
    this.connectionHandlers.forEach(handler => handler(status));
  }

  // RPC Methods
  async getHealth() {
    return this.rpc<{ ok: boolean }>('health');
  }

  async getStatus() {
    return this.rpc<unknown>('status');
  }

  async getCronJobs(): Promise<CronJob[]> {
    const result = await this.rpc<{ jobs: CronJob[] }>('cron.list');
    return result.jobs || [];
  }

  async addCronJob(job: Partial<CronJob>): Promise<CronJob> {
    return this.rpc<CronJob>('cron.add', job);
  }

  async updateCronJob(jobId: string, patch: Partial<CronJob>): Promise<CronJob> {
    return this.rpc<CronJob>('cron.update', { jobId, patch });
  }

  async deleteCronJob(jobId: string): Promise<void> {
    await this.rpc<void>('cron.remove', { jobId });
  }

  async runCronJob(jobId: string, mode: 'force' | 'due' = 'force'): Promise<void> {
    await this.rpc<void>('cron.run', { jobId, mode });
  }

  async getSessions(): Promise<Session[]> {
    const result = await this.rpc<{ sessions: Session[] }>('sessions.list');
    return result.sessions || [];
  }

  async getConfig(path?: string) {
    return this.rpc<unknown>('config.get', path ? { path } : undefined);
  }

  async setConfig(path: string, value: unknown) {
    return this.rpc<unknown>('config.set', { path, value });
  }

  async sendMessage(channel: string, target: string, message: string) {
    return this.rpc<unknown>('chat.send', {
      channel,
      to: target,
      message,
      idempotencyKey: `msg-${Date.now()}`
    });
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}

// Singleton instance
export const gateway = new GatewayClient();
