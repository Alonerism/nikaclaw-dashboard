'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { gateway } from '@/lib/gateway';
import { GatewayStatus, CronJob, Task, Session } from '@/types';

interface GatewayState {
  // Connection
  url: string;
  token: string;
  status: GatewayStatus;

  // Data
  cronJobs: CronJob[];
  tasks: Task[];
  sessions: Session[];

  // Actions
  setCredentials: (url: string, token: string) => void;
  connect: () => Promise<void>;
  disconnect: () => void;

  // Data fetching
  fetchCronJobs: () => Promise<void>;
  fetchSessions: () => Promise<void>;

  // Cron actions
  addCronJob: (job: Partial<CronJob>) => Promise<void>;
  updateCronJob: (id: string, patch: Partial<CronJob>) => Promise<void>;
  deleteCronJob: (id: string) => Promise<void>;
  runCronJob: (id: string) => Promise<void>;

  // Task actions
  addTask: (task: Partial<Task>) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
}

export const useGatewayStore = create<GatewayState>()(
  persist(
    (set, get) => ({
      // Initial state
      url: '',
      token: '',
      status: { connected: false },
      cronJobs: [],
      tasks: [],
      sessions: [],

      setCredentials: (url: string, token: string) => {
        set({ url, token });
        gateway.configure(url, token);
      },

      connect: async () => {
        const { url, token } = get();
        if (!url || !token) {
          throw new Error('Gateway credentials not set');
        }

        gateway.configure(url, token);

        gateway.onConnectionChange((status) => {
          set({ status });
        });

        await gateway.connect();

        // Fetch initial data
        await Promise.all([
          get().fetchCronJobs(),
          get().fetchSessions(),
        ]);
      },

      disconnect: () => {
        gateway.disconnect();
        set({ status: { connected: false } });
      },

      fetchCronJobs: async () => {
        try {
          const jobs = await gateway.getCronJobs();
          set({ cronJobs: jobs });
        } catch (error) {
          console.error('Failed to fetch cron jobs:', error);
        }
      },

      fetchSessions: async () => {
        try {
          const sessions = await gateway.getSessions();
          set({ sessions });
        } catch (error) {
          console.error('Failed to fetch sessions:', error);
        }
      },

      addCronJob: async (job) => {
        const newJob = await gateway.addCronJob(job);
        set((state) => ({ cronJobs: [...state.cronJobs, newJob] }));
      },

      updateCronJob: async (id, patch) => {
        const updated = await gateway.updateCronJob(id, patch);
        set((state) => ({
          cronJobs: state.cronJobs.map((j) => (j.id === id ? updated : j)),
        }));
      },

      deleteCronJob: async (id) => {
        await gateway.deleteCronJob(id);
        set((state) => ({
          cronJobs: state.cronJobs.filter((j) => j.id !== id),
        }));
      },

      runCronJob: async (id) => {
        await gateway.runCronJob(id);
      },

      addTask: (task) => {
        const newTask: Task = {
          id: `task-${Date.now()}`,
          title: task.title || 'New Task',
          status: task.status || 'not_started',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          ...task,
        };
        set((state) => ({ tasks: [...state.tasks, newTask] }));
      },

      updateTask: (id, updates) => {
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, ...updates, updatedAt: new Date().toISOString() } : t
          ),
        }));
      },

      deleteTask: (id) => {
        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== id),
        }));
      },
    }),
    {
      name: 'nikaclaw-gateway',
      partialize: (state) => ({
        url: state.url,
        token: state.token,
        tasks: state.tasks,
      }),
    }
  )
);
