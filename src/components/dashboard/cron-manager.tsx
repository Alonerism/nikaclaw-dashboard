'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useGatewayStore } from '@/stores/gateway-store';
import { CronJob } from '@/types';
import { Plus, Play, Pause, Trash2, Clock, Calendar } from 'lucide-react';

function formatSchedule(job: CronJob): string {
  if (job.schedule.kind === 'at') {
    const date = job.schedule.atMs
      ? new Date(job.schedule.atMs)
      : job.schedule.at
      ? new Date(job.schedule.at)
      : null;
    return date ? `Once at ${date.toLocaleString()}` : 'Once';
  }

  if (job.schedule.kind === 'every') {
    const ms = job.schedule.everyMs || 0;
    if (ms >= 3600000) return `Every ${ms / 3600000}h`;
    if (ms >= 60000) return `Every ${ms / 60000}m`;
    return `Every ${ms / 1000}s`;
  }

  if (job.schedule.kind === 'cron') {
    return `${job.schedule.expr}${job.schedule.tz ? ` (${job.schedule.tz})` : ''}`;
  }

  return 'Unknown';
}

function formatNextRun(job: CronJob): string {
  if (!job.state?.nextRunAtMs) return '-';
  const next = new Date(job.state.nextRunAtMs);
  const now = Date.now();
  const diff = job.state.nextRunAtMs - now;

  if (diff < 0) return 'Overdue';
  if (diff < 60000) return 'in <1m';
  if (diff < 3600000) return `in ${Math.round(diff / 60000)}m`;
  if (diff < 86400000) return `in ${Math.round(diff / 3600000)}h`;
  return next.toLocaleDateString();
}

export function CronManager() {
  const { cronJobs, addCronJob, updateCronJob, deleteCronJob, runCronJob, fetchCronJobs, status } =
    useGatewayStore();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newJob, setNewJob] = useState({
    name: '',
    scheduleKind: 'every' as 'at' | 'every' | 'cron',
    scheduleValue: '30m',
    message: '',
    deliver: false,
    channel: 'telegram',
    to: '',
  });

  const handleCreate = async () => {
    try {
      let schedule: CronJob['schedule'];

      if (newJob.scheduleKind === 'every') {
        // Parse duration string like "30m", "1h", etc.
        const match = newJob.scheduleValue.match(/^(\d+)(m|h|s)$/);
        if (!match) return;
        const value = parseInt(match[1]);
        const unit = match[2];
        const ms = unit === 'h' ? value * 3600000 : unit === 'm' ? value * 60000 : value * 1000;
        schedule = { kind: 'every', everyMs: ms };
      } else if (newJob.scheduleKind === 'cron') {
        schedule = { kind: 'cron', expr: newJob.scheduleValue, tz: 'Asia/Jerusalem' };
      } else {
        schedule = { kind: 'at', at: newJob.scheduleValue };
      }

      await addCronJob({
        name: newJob.name,
        enabled: true,
        schedule,
        sessionTarget: 'isolated',
        wakeMode: 'next-heartbeat',
        payload: {
          kind: 'agentTurn',
          message: newJob.message,
          deliver: newJob.deliver,
          channel: newJob.deliver ? newJob.channel : undefined,
          to: newJob.deliver ? newJob.to : undefined,
        },
      });

      setShowCreateDialog(false);
      setNewJob({
        name: '',
        scheduleKind: 'every',
        scheduleValue: '30m',
        message: '',
        deliver: false,
        channel: 'telegram',
        to: '',
      });
    } catch (error) {
      console.error('Failed to create cron job:', error);
    }
  };

  const handleToggle = async (job: CronJob) => {
    await updateCronJob(job.id, { enabled: !job.enabled });
  };

  const handleDelete = async (job: CronJob) => {
    if (confirm(`Delete cron job "${job.name}"?`)) {
      await deleteCronJob(job.id);
    }
  };

  const handleRun = async (job: CronJob) => {
    await runCronJob(job.id);
    setTimeout(fetchCronJobs, 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Cron Jobs</h2>
        <Button
          onClick={() => setShowCreateDialog(true)}
          size="sm"
          disabled={!status.connected}
        >
          <Plus className="h-4 w-4 mr-2" />
          New Job
        </Button>
      </div>

      {!status.connected ? (
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            Connect to gateway to manage cron jobs
          </CardContent>
        </Card>
      ) : cronJobs.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            No cron jobs configured
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Schedule</TableHead>
                <TableHead>Next Run</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cronJobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="font-medium">{job.name}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {job.schedule.kind === 'cron' ? (
                        <Calendar className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      <span className="text-sm">{formatSchedule(job)}</span>
                    </div>
                  </TableCell>
                  <TableCell>{formatNextRun(job)}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{job.sessionTarget}</Badge>
                    {job.payload.deliver && job.payload.channel && (
                      <Badge variant="outline" className="ml-1">
                        {job.payload.channel}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={job.enabled ? 'default' : 'secondary'}>
                      {job.enabled ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRun(job)}
                        title="Run now"
                      >
                        <Play className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleToggle(job)}
                        title={job.enabled ? 'Disable' : 'Enable'}
                      >
                        <Pause className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(job)}
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Create Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Cron Job</DialogTitle>
            <DialogDescription>
              Schedule a recurring task for your agent.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Name</label>
              <Input
                placeholder="Job name"
                value={newJob.name}
                onChange={(e) => setNewJob({ ...newJob, name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Schedule Type</label>
                <Select
                  value={newJob.scheduleKind}
                  onValueChange={(v) =>
                    setNewJob({ ...newJob, scheduleKind: v as 'at' | 'every' | 'cron' })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="every">Every (interval)</SelectItem>
                    <SelectItem value="cron">Cron expression</SelectItem>
                    <SelectItem value="at">Once at time</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {newJob.scheduleKind === 'every'
                    ? 'Interval (e.g. 30m, 1h)'
                    : newJob.scheduleKind === 'cron'
                    ? 'Cron (e.g. 0 9 * * *)'
                    : 'Duration (e.g. 5m)'}
                </label>
                <Input
                  placeholder={
                    newJob.scheduleKind === 'every'
                      ? '30m'
                      : newJob.scheduleKind === 'cron'
                      ? '0 9 * * *'
                      : '5m'
                  }
                  value={newJob.scheduleValue}
                  onChange={(e) => setNewJob({ ...newJob, scheduleValue: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Agent Message/Prompt</label>
              <Textarea
                placeholder="What should the agent do?"
                value={newJob.message}
                onChange={(e) => setNewJob({ ...newJob, message: e.target.value })}
                rows={3}
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="deliver"
                checked={newJob.deliver}
                onChange={(e) => setNewJob({ ...newJob, deliver: e.target.checked })}
              />
              <label htmlFor="deliver" className="text-sm">
                Deliver output to channel
              </label>
            </div>

            {newJob.deliver && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Channel</label>
                  <Select
                    value={newJob.channel}
                    onValueChange={(v) => setNewJob({ ...newJob, channel: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="telegram">Telegram</SelectItem>
                      <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">To (ID)</label>
                  <Input
                    placeholder="1355775802"
                    value={newJob.to}
                    onChange={(e) => setNewJob({ ...newJob, to: e.target.value })}
                  />
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={!newJob.name || !newJob.message}>
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
