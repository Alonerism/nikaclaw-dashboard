'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useGatewayStore } from '@/stores/gateway-store';
import {
  Wifi,
  WifiOff,
  Clock,
  ListTodo,
  DollarSign,
  Cpu,
  MessageSquare,
} from 'lucide-react';

export function StatusCards() {
  const { status, cronJobs, tasks, sessions } = useGatewayStore();

  const taskStats = {
    total: tasks.length,
    inProgress: tasks.filter((t) => t.status === 'in_progress').length,
    needsReview: tasks.filter((t) => t.status === 'human_review').length,
    completed: tasks.filter((t) => t.status === 'completed').length,
  };

  const totalTokens = tasks.reduce((acc, t) => {
    if (t.tokens) {
      return acc + t.tokens.input + t.tokens.output;
    }
    return acc;
  }, 0);

  const totalCost = tasks.reduce((acc, t) => acc + (t.estimatedCost || 0), 0);

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {/* Connection Status */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Gateway</CardTitle>
          {status.connected ? (
            <Wifi className="h-4 w-4 text-green-500" />
          ) : (
            <WifiOff className="h-4 w-4 text-red-500" />
          )}
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {status.connected ? 'Connected' : 'Disconnected'}
          </div>
          <p className="text-xs text-muted-foreground">
            {sessions.length} active sessions
          </p>
        </CardContent>
      </Card>

      {/* Cron Jobs */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Cron Jobs</CardTitle>
          <Clock className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{cronJobs.length}</div>
          <p className="text-xs text-muted-foreground">
            {cronJobs.filter((j) => j.enabled).length} enabled
          </p>
        </CardContent>
      </Card>

      {/* Tasks */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Tasks</CardTitle>
          <ListTodo className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{taskStats.total}</div>
          <div className="flex gap-2 mt-1">
            {taskStats.inProgress > 0 && (
              <Badge variant="secondary" className="text-xs">
                {taskStats.inProgress} active
              </Badge>
            )}
            {taskStats.needsReview > 0 && (
              <Badge variant="destructive" className="text-xs">
                {taskStats.needsReview} review
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Usage/Cost */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Usage</CardTitle>
          <DollarSign className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">${totalCost.toFixed(2)}</div>
          <p className="text-xs text-muted-foreground">
            {totalTokens.toLocaleString()} tokens
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export function SessionsCard() {
  const { sessions, status } = useGatewayStore();

  if (!status.connected) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          Active Sessions
        </CardTitle>
      </CardHeader>
      <CardContent>
        {sessions.length === 0 ? (
          <p className="text-muted-foreground">No active sessions</p>
        ) : (
          <div className="space-y-2">
            {sessions.map((session, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-2 bg-muted rounded"
              >
                <div>
                  <div className="font-medium text-sm">{session.key}</div>
                  <div className="text-xs text-muted-foreground">
                    {session.kind} • {session.age}
                  </div>
                </div>
                <div className="text-right">
                  <Badge variant="secondary">{session.model}</Badge>
                  <div className="text-xs text-muted-foreground mt-1">
                    {session.tokens}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function ModelsCard() {
  const { tasks } = useGatewayStore();

  // Aggregate by model
  const modelStats = tasks.reduce((acc, task) => {
    if (task.model) {
      if (!acc[task.model]) {
        acc[task.model] = { tasks: 0, tokens: 0, cost: 0 };
      }
      acc[task.model].tasks++;
      if (task.tokens) {
        acc[task.model].tokens += task.tokens.input + task.tokens.output;
      }
      if (task.estimatedCost) {
        acc[task.model].cost += task.estimatedCost;
      }
    }
    return acc;
  }, {} as Record<string, { tasks: number; tokens: number; cost: number }>);

  const models = Object.entries(modelStats).sort((a, b) => b[1].cost - a[1].cost);

  if (models.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Cpu className="h-5 w-5" />
          Model Usage
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {models.map(([model, stats]) => (
            <div key={model} className="flex items-center justify-between">
              <div>
                <div className="font-medium text-sm">{model}</div>
                <div className="text-xs text-muted-foreground">
                  {stats.tasks} tasks • {stats.tokens.toLocaleString()} tokens
                </div>
              </div>
              <div className="text-right font-medium">${stats.cost.toFixed(4)}</div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
