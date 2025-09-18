'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { apiClient } from '@/lib/api';
import { Calculator, Clock } from 'lucide-react';

interface Quote {
  id: string;
  sellAmount: string;
  buyAmount: string;
  feeTotal: string;
  expiresAt: string;
  sellAsset: string;
  buyAsset: string;
}

interface QuoteFormProps {
  onQuoteCreated?: (quote: Quote) => void;
}

export function QuoteForm({ onQuoteCreated }: QuoteFormProps) {
  const [corridor, setCorridor] = useState<'US_PH' | 'PH_US'>('US_PH');
  const [buyAmount, setBuyAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  const handleGetQuote = async () => {
    if (!buyAmount) return;

    setIsLoading(true);
    try {
      const buyAsset = corridor === 'US_PH' ? 'iso4217:PHP' : 'iso4217:USD';
      
      const result = await apiClient.createQuote({
        corridor,
        buyAmount,
        buyAsset,
      }) as Quote;

      setQuote(result);
      onQuoteCreated?.(result);

      // Start countdown timer
      const expiresAt = new Date(result.expiresAt).getTime();
      const updateTimer = () => {
        const now = Date.now();
        const remaining = Math.max(0, Math.floor((expiresAt - now) / 1000));
        setTimeLeft(remaining);
        
        if (remaining > 0) {
          setTimeout(updateTimer, 1000);
        }
      };
      updateTimer();

    } catch (error) {
      console.error('Failed to get quote:', error);
      alert('Failed to get quote. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getCurrencySymbol = (asset: string) => {
    if (asset.includes('PHP')) return '₱';
    if (asset.includes('USD')) return '$';
    return '';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator className="h-5 w-5" />
          Get Quote
        </CardTitle>
        <CardDescription>
          Get a firm quote for your remittance transfer
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Corridor</Label>
            <Select value={corridor} onValueChange={(value: 'US_PH' | 'PH_US') => setCorridor(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="US_PH">US → Philippines</SelectItem>
                <SelectItem value="PH_US">Philippines → US</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label>
              Amount to Receive ({corridor === 'US_PH' ? 'PHP' : 'USD'})
            </Label>
            <Input
              type="number"
              placeholder="0.00"
              value={buyAmount}
              onChange={(e) => setBuyAmount(e.target.value)}
            />
          </div>
        </div>

        <Button 
          onClick={handleGetQuote} 
          disabled={!buyAmount || isLoading}
          className="w-full"
        >
          {isLoading ? 'Getting Quote...' : 'Get Quote'}
        </Button>

        {quote && (
          <div className="mt-6 p-4 border rounded-lg bg-muted/50">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold">Quote Details</h3>
              {timeLeft !== null && timeLeft > 0 && (
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  Expires in {formatTime(timeLeft)}
                </div>
              )}
            </div>
            
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>You send (USDC):</span>
                <span className="font-mono">{quote.sellAmount}</span>
              </div>
              <div className="flex justify-between">
                <span>Recipient receives:</span>
                <span className="font-mono">
                  {getCurrencySymbol(quote.buyAsset)}{quote.buyAmount}
                </span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Fees:</span>
                <span className="font-mono">{quote.feeTotal} USDC</span>
              </div>
              <hr className="my-2" />
              <div className="flex justify-between font-semibold">
                <span>Total to send:</span>
                <span className="font-mono">{quote.sellAmount} USDC</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
