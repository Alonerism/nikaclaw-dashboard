'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useGatewayStore } from '@/stores/gateway-store';
import { ConnectionDialog } from './connection-dialog';
import { Settings, Wifi, WifiOff, RefreshCw } from 'lucide-react';

export function Header() {
  const { status, connect, disconnect, fetchCronJobs, fetchSessions } = useGatewayStore();
  const [showConnection, setShowConnection] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (!status.connected) return;
    setRefreshing(true);
    try {
      await Promise.all([fetchCronJobs(), fetchSessions()]);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold">
            🦞 NikaClaw
          </h1>
          <Badge variant={status.connected ? 'default' : 'secondary'}>
            {status.connected ? (
              <><Wifi className="h-3 w-3 mr-1" /> Connected</>
            ) : (
              <><WifiOff className="h-3 w-3 mr-1" /> Disconnected</>
            )}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          {status.connected && (
            <Button
              variant="ghost"
              size="icon"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowConnection(true)}
          >
            <Settings className="h-4 w-4 mr-2" />
            {status.connected ? 'Settings' : 'Connect'}
          </Button>

          {status.connected && (
            <Button
              variant="ghost"
              size="sm"
              onClick={disconnect}
            >
              Disconnect
            </Button>
          )}
        </div>
      </div>

      <ConnectionDialog
        open={showConnection}
        onOpenChange={setShowConnection}
      />
    </header>
  );
}
