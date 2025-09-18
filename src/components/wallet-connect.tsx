'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthStore } from '@/store/auth';
import { Keypair } from 'stellar-sdk';
import { Wallet, Key, LogOut } from 'lucide-react';

export function WalletConnect() {
  const [secretKey, setSecretKey] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const { user, isAuthenticated, login, logout, setKeypair } = useAuthStore();

  const handleConnect = async () => {
    if (!secretKey) return;

    setIsConnecting(true);
    try {
      const keypair = Keypair.fromSecret(secretKey);
      setKeypair(keypair);
      await login(keypair.publicKey());
    } catch (error) {
      console.error('Failed to connect wallet:', error);
      alert('Failed to connect wallet. Please check your secret key.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleGenerateKeypair = () => {
    const keypair = Keypair.random();
    setSecretKey(keypair.secret());
    alert(`Generated new keypair!\nPublic Key: ${keypair.publicKey()}\nSecret Key: ${keypair.secret()}\n\nSave these keys securely!`);
  };

  if (isAuthenticated && user) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            Connected Wallet
          </CardTitle>
          <CardDescription>
            Your Stellar wallet is connected
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Email</Label>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
          <div>
            <Label>Stellar Public Key</Label>
            <p className="text-sm text-muted-foreground font-mono break-all">
              {user.stellarPubKey}
            </p>
          </div>
          <Button onClick={logout} variant="outline" className="w-full">
            <LogOut className="h-4 w-4 mr-2" />
            Disconnect
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wallet className="h-5 w-5" />
          Connect Wallet
        </CardTitle>
        <CardDescription>
          Connect your Stellar wallet to start sending remittances
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="secret-key">Stellar Secret Key</Label>
          <Input
            id="secret-key"
            type="password"
            placeholder="S..."
            value={secretKey}
            onChange={(e) => setSecretKey(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Your secret key is used locally and never sent to our servers
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button 
            onClick={handleConnect} 
            disabled={!secretKey || isConnecting}
            className="flex-1"
          >
            {isConnecting ? 'Connecting...' : 'Connect'}
          </Button>
          <Button 
            onClick={handleGenerateKeypair} 
            variant="outline"
            className="flex items-center gap-2"
          >
            <Key className="h-4 w-4" />
            Generate
          </Button>
        </div>
        
        <div className="text-xs text-muted-foreground space-y-1">
          <p>• For testnet, you can generate a new keypair</p>
          <p>• Fund your testnet account at <a href="https://friendbot.stellar.org" target="_blank" className="underline">friendbot.stellar.org</a></p>
        </div>
      </CardContent>
    </Card>
  );
}
