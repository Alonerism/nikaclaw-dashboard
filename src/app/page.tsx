'use client';

import { useEffect } from 'react';
import { Header } from '@/components/dashboard/header';
import { StatusCards, SessionsCard, ModelsCard } from '@/components/dashboard/status-cards';
import { TaskBoard } from '@/components/dashboard/task-board';
import { CronManager } from '@/components/dashboard/cron-manager';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useGatewayStore } from '@/stores/gateway-store';

export default function Home() {
  const { url, token, connect, status } = useGatewayStore();

  // Auto-connect on mount if credentials exist
  useEffect(() => {
    if (url && token && !status.connected) {
      connect().catch(console.error);
    }
  }, []);

  // Refresh data periodically
  useEffect(() => {
    if (!status.connected) return;

    const { fetchCronJobs, fetchSessions } = useGatewayStore.getState();
    const interval = setInterval(() => {
      fetchCronJobs();
      fetchSessions();
    }, 30000);

    return () => clearInterval(interval);
  }, [status.connected]);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container py-6 space-y-6">
        <StatusCards />

        <Tabs defaultValue="tasks" className="space-y-4">
          <TabsList>
            <TabsTrigger value="tasks">Tasks</TabsTrigger>
            <TabsTrigger value="cron">Cron Jobs</TabsTrigger>
            <TabsTrigger value="sessions">Sessions</TabsTrigger>
          </TabsList>

          <TabsContent value="tasks" className="space-y-4">
            <TaskBoard />
          </TabsContent>

          <TabsContent value="cron" className="space-y-4">
            <CronManager />
          </TabsContent>

          <TabsContent value="sessions" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <SessionsCard />
              <ModelsCard />
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
