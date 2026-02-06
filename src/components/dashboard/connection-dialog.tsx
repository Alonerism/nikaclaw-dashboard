'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useGatewayStore } from '@/stores/gateway-store';

interface ConnectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ConnectionDialog({ open, onOpenChange }: ConnectionDialogProps) {
  const { url, token, setCredentials, connect, status } = useGatewayStore();
  const [gatewayUrl, setGatewayUrl] = useState(url || 'wss://openclaw.tail449440.ts.net');
  const [gatewayToken, setGatewayToken] = useState(token || '');
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState('');

  const handleConnect = async () => {
    setError('');
    setConnecting(true);

    try {
      setCredentials(gatewayUrl, gatewayToken);
      await connect();
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Connection failed');
    } finally {
      setConnecting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Connect to OpenClaw Gateway</DialogTitle>
          <DialogDescription>
            Enter your gateway URL and authentication token.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Gateway URL</label>
            <Input
              placeholder="wss://openclaw.tail449440.ts.net"
              value={gatewayUrl}
              onChange={(e) => setGatewayUrl(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Gateway Token</label>
            <Input
              type="password"
              placeholder="Your gateway token"
              value={gatewayToken}
              onChange={(e) => setGatewayToken(e.target.value)}
            />
          </div>

          {error && (
            <p className="text-sm text-red-500">{error}</p>
          )}

          {status.connected && (
            <p className="text-sm text-green-500">Connected!</p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleConnect} disabled={connecting || !gatewayUrl || !gatewayToken}>
            {connecting ? 'Connecting...' : 'Connect'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
