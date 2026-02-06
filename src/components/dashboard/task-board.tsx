'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useGatewayStore } from '@/stores/gateway-store';
import { Task } from '@/types';
import { Plus, Clock, AlertCircle, CheckCircle2, Circle, DollarSign } from 'lucide-react';

const STATUS_CONFIG = {
  not_started: { label: 'Not Started', icon: Circle, color: 'bg-gray-500' },
  in_progress: { label: 'In Progress', icon: Clock, color: 'bg-blue-500' },
  human_review: { label: 'Human Review', icon: AlertCircle, color: 'bg-yellow-500' },
  completed: { label: 'Completed', icon: CheckCircle2, color: 'bg-green-500' },
};

function TaskCard({ task, onClick }: { task: Task; onClick: () => void }) {
  const config = STATUS_CONFIG[task.status];
  const Icon = config.icon;

  return (
    <Card
      className="cursor-pointer hover:border-primary/50 transition-colors"
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h4 className="font-medium truncate">{task.title}</h4>
            {task.description && (
              <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                {task.description}
              </p>
            )}
          </div>
          <Icon className={`h-4 w-4 shrink-0 ${config.color.replace('bg-', 'text-')}`} />
        </div>

        <div className="flex items-center gap-2 mt-3 flex-wrap">
          {task.model && (
            <Badge variant="secondary" className="text-xs">
              {task.model}
            </Badge>
          )}
          {task.estimatedCost !== undefined && (
            <Badge variant="outline" className="text-xs">
              <DollarSign className="h-3 w-3 mr-1" />
              {task.estimatedCost.toFixed(4)}
            </Badge>
          )}
          {task.tokens && (
            <Badge variant="outline" className="text-xs">
              {(task.tokens.input + task.tokens.output).toLocaleString()} tokens
            </Badge>
          )}
        </div>

        <div className="text-xs text-muted-foreground mt-2">
          {new Date(task.updatedAt).toLocaleString()}
        </div>
      </CardContent>
    </Card>
  );
}

function TaskColumn({
  status,
  tasks,
  onTaskClick,
}: {
  status: Task['status'];
  tasks: Task[];
  onTaskClick: (task: Task) => void;
}) {
  const config = STATUS_CONFIG[status];

  return (
    <div className="flex-1 min-w-[280px]">
      <div className="flex items-center gap-2 mb-4">
        <div className={`w-3 h-3 rounded-full ${config.color}`} />
        <h3 className="font-semibold">{config.label}</h3>
        <Badge variant="secondary">{tasks.length}</Badge>
      </div>

      <div className="space-y-3">
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} onClick={() => onTaskClick(task)} />
        ))}
      </div>
    </div>
  );
}

export function TaskBoard() {
  const { tasks, addTask, updateTask, deleteTask } = useGatewayStore();
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const tasksByStatus = {
    not_started: tasks.filter((t) => t.status === 'not_started'),
    in_progress: tasks.filter((t) => t.status === 'in_progress'),
    human_review: tasks.filter((t) => t.status === 'human_review'),
    completed: tasks.filter((t) => t.status === 'completed'),
  };

  const handleCreateTask = () => {
    if (!newTaskTitle.trim()) return;
    addTask({ title: newTaskTitle.trim() });
    setNewTaskTitle('');
    setIsCreating(false);
  };

  const handleUpdateTask = (updates: Partial<Task>) => {
    if (selectedTask) {
      updateTask(selectedTask.id, updates);
      setSelectedTask({ ...selectedTask, ...updates });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Tasks</h2>
        <Button onClick={() => setIsCreating(true)} size="sm">
          <Plus className="h-4 w-4 mr-2" />
          New Task
        </Button>
      </div>

      {/* Create task form */}
      {isCreating && (
        <Card>
          <CardContent className="p-4">
            <div className="flex gap-2">
              <Input
                placeholder="Task title..."
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreateTask()}
                autoFocus
              />
              <Button onClick={handleCreateTask}>Add</Button>
              <Button variant="outline" onClick={() => setIsCreating(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Kanban board */}
      <div className="flex gap-6 overflow-x-auto pb-4">
        {(Object.keys(STATUS_CONFIG) as Task['status'][]).map((status) => (
          <TaskColumn
            key={status}
            status={status}
            tasks={tasksByStatus[status]}
            onTaskClick={setSelectedTask}
          />
        ))}
      </div>

      {/* Task detail sheet */}
      <Sheet open={!!selectedTask} onOpenChange={(open) => !open && setSelectedTask(null)}>
        <SheetContent className="w-[400px] sm:w-[540px]">
          <SheetHeader>
            <SheetTitle>{selectedTask?.title}</SheetTitle>
            <SheetDescription>
              Created {selectedTask && new Date(selectedTask.createdAt).toLocaleString()}
            </SheetDescription>
          </SheetHeader>

          {selectedTask && (
            <div className="space-y-4 mt-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Status</label>
                <Select
                  value={selectedTask.status}
                  onValueChange={(value) =>
                    handleUpdateTask({ status: value as Task['status'] })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(STATUS_CONFIG) as Task['status'][]).map((status) => (
                      <SelectItem key={status} value={status}>
                        {STATUS_CONFIG[status].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Description</label>
                <Textarea
                  value={selectedTask.description || ''}
                  onChange={(e) => handleUpdateTask({ description: e.target.value })}
                  placeholder="Task description..."
                  rows={4}
                />
              </div>

              {selectedTask.status === 'human_review' && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Review Reason</label>
                  <Textarea
                    value={selectedTask.humanNeededReason || ''}
                    onChange={(e) => handleUpdateTask({ humanNeededReason: e.target.value })}
                    placeholder="Why is human review needed?"
                    rows={2}
                  />
                </div>
              )}

              {/* Stats */}
              {(selectedTask.model || selectedTask.tokens || selectedTask.estimatedCost) && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Usage Stats</label>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    {selectedTask.model && (
                      <div className="p-2 bg-muted rounded">
                        <div className="text-muted-foreground">Model</div>
                        <div className="font-medium">{selectedTask.model}</div>
                      </div>
                    )}
                    {selectedTask.tokens && (
                      <div className="p-2 bg-muted rounded">
                        <div className="text-muted-foreground">Tokens</div>
                        <div className="font-medium">
                          {selectedTask.tokens.input.toLocaleString()} in / {selectedTask.tokens.output.toLocaleString()} out
                        </div>
                      </div>
                    )}
                    {selectedTask.estimatedCost !== undefined && (
                      <div className="p-2 bg-muted rounded">
                        <div className="text-muted-foreground">Est. Cost</div>
                        <div className="font-medium">${selectedTask.estimatedCost.toFixed(4)}</div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <Button
                  variant="destructive"
                  onClick={() => {
                    deleteTask(selectedTask.id);
                    setSelectedTask(null);
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
