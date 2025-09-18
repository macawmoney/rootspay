'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { apiClient } from '@/lib/api';
import { Send, ExternalLink } from 'lucide-react';

interface Quote {
  id: string;
  sellAmount: string;
  buyAmount: string;
  feeTotal: string;
  expiresAt: string;
  sellAsset: string;
  buyAsset: string;
}

interface Transfer {
  id: string;
  sep31TxId: string;
  stellarTxHash: string;
  status: string;
  amountUSDC: string;
  receiverName: string;
  payoutMethod: string;
  createdAt: string;
}

interface TransferFormProps {
  quote: Quote | null;
  onTransferCreated?: (transfer: Transfer) => void;
}

export function TransferForm({ quote, onTransferCreated }: TransferFormProps) {
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [payoutMethod, setPayoutMethod] = useState<'BANK' | 'EWALLET' | 'CASH_PICKUP'>('BANK');
  const [isLoading, setIsLoading] = useState(false);
  const [transfer, setTransfer] = useState<Transfer | null>(null);

  const handleCreateTransfer = async () => {
    if (!quote || !receiverName) return;

    setIsLoading(true);
    try {
      const result = await apiClient.createTransfer({
        quoteId: quote.id,
        amountUSDC: quote.sellAmount,
        payoutMethod: payoutMethod.toLowerCase(),
        receiver: {
          name: receiverName,
          phone: receiverPhone || undefined,
        },
      }) as Transfer;

      setTransfer(result);
      onTransferCreated?.(result);
    } catch (error) {
      console.error('Failed to create transfer:', error);
      alert('Failed to create transfer. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'created': return 'text-blue-600';
      case 'funding': return 'text-yellow-600';
      case 'in_flight': return 'text-orange-600';
      case 'paid': return 'text-green-600';
      case 'failed': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusText = (status: string) => {
    switch (status.toLowerCase()) {
      case 'created': return 'Created';
      case 'funding': return 'Funding';
      case 'in_flight': return 'In Transit';
      case 'paid': return 'Completed';
      case 'failed': return 'Failed';
      default: return status;
    }
  };

  if (!quote) {
    return (
      <Card className="opacity-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            Create Transfer
          </CardTitle>
          <CardDescription>
            Get a quote first to create a transfer
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Please get a quote before creating a transfer.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Send className="h-5 w-5" />
          Create Transfer
        </CardTitle>
        <CardDescription>
          Send {quote.sellAmount} USDC to deliver {quote.buyAsset.includes('PHP') ? '₱' : '$'}{quote.buyAmount}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!transfer ? (
          <>
            <div className="space-y-2">
              <Label htmlFor="receiver-name">Receiver Name *</Label>
              <Input
                id="receiver-name"
                placeholder="John Doe"
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="receiver-phone">Receiver Phone (Optional)</Label>
              <Input
                id="receiver-phone"
                placeholder="+63 9XX XXX XXXX"
                value={receiverPhone}
                onChange={(e) => setReceiverPhone(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Payout Method</Label>
              <Select value={payoutMethod} onValueChange={(value: 'BANK' | 'EWALLET' | 'CASH_PICKUP') => setPayoutMethod(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BANK">Bank Transfer</SelectItem>
                  <SelectItem value="EWALLET">E-Wallet (GCash, PayMaya)</SelectItem>
                  <SelectItem value="CASH_PICKUP">Cash Pickup</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="pt-4 border-t">
              <div className="text-sm space-y-1 mb-4">
                <div className="flex justify-between">
                  <span>Amount to send:</span>
                  <span className="font-mono">{quote.sellAmount} USDC</span>
                </div>
                <div className="flex justify-between">
                  <span>Recipient receives:</span>
                  <span className="font-mono">
                    {quote.buyAsset.includes('PHP') ? '₱' : '$'}{quote.buyAmount}
                  </span>
                </div>
              </div>

              <Button 
                onClick={handleCreateTransfer} 
                disabled={!receiverName || isLoading}
                className="w-full"
              >
                {isLoading ? 'Creating Transfer...' : 'Send Money'}
              </Button>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <div className="p-4 border rounded-lg bg-green-50 dark:bg-green-950/20">
              <h3 className="font-semibold text-green-800 dark:text-green-200 mb-2">
                Transfer Created Successfully!
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Transfer ID:</span>
                  <span className="font-mono">{transfer.id}</span>
                </div>
                <div className="flex justify-between">
                  <span>Status:</span>
                  <span className={`font-semibold ${getStatusColor(transfer.status)}`}>
                    {getStatusText(transfer.status)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Receiver:</span>
                  <span>{transfer.receiverName}</span>
                </div>
                <div className="flex justify-between">
                  <span>Payout Method:</span>
                  <span className="capitalize">{transfer.payoutMethod.replace('_', ' ')}</span>
                </div>
                {transfer.stellarTxHash && (
                  <div className="flex justify-between items-center">
                    <span>Stellar TX:</span>
                    <a
                      href={`https://stellar.expert/explorer/testnet/tx/${transfer.stellarTxHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-blue-600 hover:underline"
                    >
                      <span className="font-mono text-xs">
                        {transfer.stellarTxHash.slice(0, 8)}...
                      </span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
              </div>
            </div>

            <Button 
              onClick={() => {
                setTransfer(null);
                setReceiverName('');
                setReceiverPhone('');
              }}
              variant="outline"
              className="w-full"
            >
              Send Another Transfer
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
