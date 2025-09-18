'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ChevronDown, Clock, Receipt, User, ArrowUpDown, Info } from 'lucide-react';
import { isConnected, getPublicKey, setAllowed } from '@stellar/freighter-api';

interface ExchangeRates {
  USD_INR: number;
  INR_USD: number;
  lastUpdated: string;
}

interface WalletState {
  connected: boolean;
  address: string;
}

interface TransferState {
  step: 'idle' | 'bank_transfer' | 'onramp_done' | 'offramp' | 'completed';
  message: string;
}

export default function HomePage() {
  const [sendAmount, setSendAmount] = useState('');
  const [receiveAmount, setReceiveAmount] = useState('');
  const [sendCurrency, setSendCurrency] = useState<'USD' | 'INR'>('USD');
  const [receiveCurrency, setReceiveCurrency] = useState<'USD' | 'INR'>('INR');
  const [exchangeRates, setExchangeRates] = useState<ExchangeRates>({ 
    USD_INR: 83.12, 
    INR_USD: 0.012, 
    lastUpdated: new Date().toISOString() 
  });
  const [ratesLoading, setRatesLoading] = useState(false);
  const [showReceiverForm, setShowReceiverForm] = useState(false);
  const [senderPaymentMethod, setSenderPaymentMethod] = useState<'card' | 'paypal' | 'upi' | 'bank'>('card');
  const [receiverPaymentMethod, setReceiverPaymentMethod] = useState<'upi' | 'paypal' | 'bank'>('upi');
  
  // Wallet and Demo states
  const [wallet, setWallet] = useState<WalletState>({ connected: false, address: '' });
  const [transferState, setTransferState] = useState<TransferState>({ step: 'idle', message: '' });
  const [showTransferModal, setShowTransferModal] = useState(false);
  
  const isDemoMode = process.env.NEXT_PUBLIC_STATE === 'DEMO';
  
  const [receiverForm, setReceiverForm] = useState({
    name: '',
    email: '',
    upiId: '',
    paypalEmail: '',
    bankAccount: '',
    routingCode: '',
  });

  const [senderForm, setSenderForm] = useState({
    // Card information
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardholderName: '',
    // PayPal information
    paypalEmail: '',
    // Bank transfer information
    bankAccount: '',
    routingNumber: '',
    accountHolderName: '',
    // Common information
    billingAddress: '',
    city: '',
    zipCode: '',
  });

  const [showSenderForm, setShowSenderForm] = useState(false);

  // Fetch real-time exchange rates
  const fetchExchangeRates = async () => {
    setRatesLoading(true);
    try {
      // Using exchangerate-api.com (free tier)
      const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
      const data = await response.json();
      
      if (data.rates && data.rates.INR) {
        const usdToInr = data.rates.INR;
        const inrToUsd = 1 / usdToInr;
        
        setExchangeRates({
          USD_INR: usdToInr,
          INR_USD: inrToUsd,
          lastUpdated: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('Failed to fetch exchange rates:', error);
      // Keep existing rates as fallback
    } finally {
      setRatesLoading(false);
    }
  };

  // Fetch rates on component mount and check for Freighter
  useEffect(() => {
    fetchExchangeRates();
    
    // Check for Freighter after a delay to allow extension injection
    const checkFreighter = setTimeout(async () => {
      try {
        console.log('Checking Freighter on page load...');
        const connected = await isConnected();
        console.log('Freighter connection status:', connected);
        
        if (connected) {
          console.log('Freighter already connected - auto-connecting...');
          // Auto-connect if already permitted
          const publicKey = await getPublicKey();
          setWallet({
            connected: true,
            address: publicKey
          });
          console.log('Auto-connected to Freighter:', publicKey);
        }
      } catch (error) {
        console.log('Freighter check failed (likely not installed):', error);
      }
    }, 1000);
    
    return () => clearTimeout(checkFreighter);
  }, []);

  // Calculate fees
  const calculateFees = (amount: number) => {
    const baseFee = amount * 0.015; // 1.5%
    const minFee = sendCurrency === 'USD' ? 0 : 0;
    return Math.max(baseFee, minFee);
  };

  // Update receive amount when send amount changes
  useEffect(() => {
    if (sendAmount && !isNaN(parseFloat(sendAmount))) {
      const amount = parseFloat(sendAmount);
      const rate = sendCurrency === 'USD' ? exchangeRates.USD_INR : exchangeRates.INR_USD;
      const convertedAmount = amount * rate;
      setReceiveAmount(convertedAmount.toFixed(2));
    } else {
      setReceiveAmount('');
    }
  }, [sendAmount, sendCurrency, exchangeRates]);

  // Freighter wallet connection using official npm library
  const connectWallet = async () => {
    try {
      console.log('Attempting Freighter connection using @stellar/freighter-api...');
      
      // Check if already connected
      const connected = await isConnected();
      console.log('Freighter isConnected:', connected);
      
      if (connected) {
        console.log('Freighter already connected, getting address...');
        const publicKey = await getPublicKey();
        
        setWallet({
          connected: true,
          address: publicKey
        });
        
        alert(`✅ Freighter wallet connected!\nAddress: ${publicKey.slice(0, 8)}...${publicKey.slice(-8)}`);
        return;
      }

      // Request connection permission
      console.log('Requesting Freighter connection permission...');
      const isAllowed = await setAllowed();
      
      if (!isAllowed) {
        alert('❌ Connection denied. Please approve the connection request in Freighter to continue.');
        return;
      }

      // Get the public key after permission granted
      const publicKey = await getPublicKey();
      console.log('Freighter connected successfully with address:', publicKey);
      
      setWallet({
        connected: true,
        address: publicKey
      });
      
      alert(`✅ Freighter wallet connected successfully!\nAddress: ${publicKey.slice(0, 8)}...${publicKey.slice(-8)}`);
      
    } catch (error: any) {
      console.error('Freighter connection failed:', error);
      
      if (error.message?.includes('Freighter is not installed')) {
        const installFreighter = confirm(
          'Freighter wallet is not installed.\n\n' +
          'Freighter is required to connect your Stellar wallet.\n\n' +
          'Click OK to install Freighter, or Cancel to use demo wallet for testing.'
        );
        
        if (installFreighter) {
          window.open('https://freighter.app/', '_blank');
          return;
        } else {
          // Use demo wallet as fallback
          setWallet({
            connected: true,
            address: 'GDEMO123FREIGHTER456FALLBACK789TESTING0PURPOSES'
          });
          alert('✅ Demo wallet connected for testing purposes!');
          return;
        }
      } else if (error.message?.includes('User declined access') || error.message?.includes('denied')) {
        alert('❌ Connection cancelled. Please approve the connection request in Freighter to continue.');
      } else if (error.message?.includes('Network not supported')) {
        alert('❌ Please switch to Stellar network in Freighter wallet settings.');
      } else {
        // Offer demo fallback on any error
        const useDemo = confirm(
          `❌ Freighter connection failed: ${error.message || 'Unknown error'}\n\n` +
          'Would you like to use a demo wallet for testing instead?'
        );
        
        if (useDemo) {
          setWallet({
            connected: true,
            address: 'GDEMO123FREIGHTER456FALLBACK789TESTING0PURPOSES'
          });
          alert('✅ Demo wallet connected for testing purposes!');
        }
      }
    }
  };

  const disconnectWallet = () => {
    setWallet({ connected: false, address: '' });
  };

  // Demo transfer flow
  const startDemoTransfer = async () => {
    if (!isDemoMode) return;
    
    setShowTransferModal(true);
    
    // Step 1: Bank Transfer
    setTransferState({ step: 'bank_transfer', message: 'Processing bank transfer...' });
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Step 2: On-ramp completed
    setTransferState({ step: 'onramp_done', message: 'Funds received on Stellar network' });
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Step 3: Off-ramp
    setTransferState({ step: 'offramp', message: 'Converting to INR and sending to recipient...' });
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Step 4: Completed
    setTransferState({ step: 'completed', message: 'Transfer completed successfully!' });
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Close modal after completion
    setShowTransferModal(false);
    setTransferState({ step: 'idle', message: '' });
  };

  const swapCurrencies = () => {
    setSendCurrency(prev => prev === 'USD' ? 'INR' : 'USD');
    setReceiveCurrency(prev => prev === 'USD' ? 'INR' : 'USD');
    setSendAmount(receiveAmount);
    setReceiveAmount(sendAmount);
  };

  const handleSendMoney = () => {
    if (!showSenderForm) {
      setShowSenderForm(true);
    } else if (!showReceiverForm) {
      setShowReceiverForm(true);
    } else {
      if (isDemoMode && wallet.connected) {
        // Show payment method specific flow
        if (senderPaymentMethod === 'card') {
          const otp = prompt('Enter OTP sent to your registered mobile number:');
          if (otp) {
            startDemoTransfer();
          }
        } else if (senderPaymentMethod === 'paypal') {
          const confirmed = confirm('You will be redirected to PayPal to approve this transaction. Continue?');
          if (confirmed) {
            // Simulate PayPal redirect
            alert('Redirecting to PayPal... (Demo)');
            setTimeout(() => startDemoTransfer(), 1000);
          }
        } else if (senderPaymentMethod === 'upi') {
          const confirmed = confirm('Please approve the UPI transaction on your mobile device. Continue?');
          if (confirmed) {
            startDemoTransfer();
          }
        } else {
          startDemoTransfer();
        }
      } else {
        alert('🚀 Coming Soon! This feature will be available shortly.');
      }
    }
  };

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'upi': return '📱';
      case 'paypal': return '💙';
      case 'card': return '💳';
      case 'bank': return '🏦';
      default: return '💰';
    }
  };

  const isSenderFormValid = () => {
    if (!showSenderForm) return true;
    
    if (senderPaymentMethod === 'card') {
      return senderForm.cardNumber && senderForm.expiryDate && senderForm.cvv && senderForm.cardholderName;
    } else if (senderPaymentMethod === 'paypal') {
      return senderForm.paypalEmail;
    } else if (senderPaymentMethod === 'bank') {
      return senderForm.bankAccount && senderForm.routingNumber && senderForm.accountHolderName;
    }
    return true;
  };

  const isReceiverFormValid = () => {
    if (!showReceiverForm) return true;
    
    return receiverForm.name && receiverForm.email && 
    ((receiverPaymentMethod === 'upi' && receiverForm.upiId) ||
     (receiverPaymentMethod === 'paypal' && receiverForm.paypalEmail) ||
     (receiverPaymentMethod === 'bank' && receiverForm.bankAccount && receiverForm.routingCode));
  };

  const isFormValid = sendAmount && parseFloat(sendAmount) > 0 && isSenderFormValid() && isReceiverFormValid();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
      {/* Navbar */}
      <nav className="bg-gray-900/90 backdrop-blur-sm border-b border-gray-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <span className="text-xl font-bold text-white">RootsPay</span>
            </div>
            <div className="flex items-center space-x-4">
              <button className="text-gray-300 hover:text-white text-sm font-medium transition-colors">
                About
              </button>
              <button className="text-gray-300 hover:text-white text-sm font-medium transition-colors">
                Support
              </button>
              {wallet.connected ? (
                <button 
                  onClick={disconnectWallet}
                  className="bg-gray-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-600 transition-colors"
                >
                  {wallet.address.slice(0, 6)}...{wallet.address.slice(-4)}
                </button>
              ) : (
                <button 
                  onClick={connectWallet}
                  className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-6 py-2 rounded-full text-sm font-medium hover:from-blue-600 hover:to-purple-700 transition-all"
                >
                  Connect Freighter
                </button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Centered Widget Section */}
      <div className="max-w-md mx-auto px-4 pt-16 pb-8">
        <div className="flex justify-center">
          {/* Transfer Widget */}
          <div className="w-full">
            <Card className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 shadow-2xl rounded-3xl overflow-hidden">
              <CardContent className="p-6">
                {/* Exchange Rate Banner */}
                <div className="bg-gray-700/50 rounded-2xl p-3 mb-6 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                    <span className="text-sm font-medium text-white">
                      1 USD = {exchangeRates.USD_INR.toFixed(2)} INR
                      {ratesLoading && <span className="ml-1 text-xs text-gray-400">(updating...)</span>}
                    </span>
                  </div>
                  <button 
                    onClick={fetchExchangeRates}
                    disabled={ratesLoading}
                    className="text-blue-400 text-sm font-medium hover:text-blue-300 disabled:opacity-50 transition-colors"
                  >
                    {ratesLoading ? '🔄' : '🔄'} Refresh
                  </button>
                </div>

                {/* You Send Section */}
                <div className="mb-4">
                  <label className="text-sm font-medium text-gray-300 mb-2 block">
                    You send exactly
                  </label>
                  <div className="relative">
                    <div className="flex items-center">
                      <button 
                        className="flex items-center space-x-2 bg-gray-700 rounded-l-2xl px-4 py-3 min-w-[100px] text-white hover:bg-gray-600 transition-colors"
                        onClick={swapCurrencies}
                      >
                        <span className="text-lg">
                          {sendCurrency === 'USD' ? '🇺🇸' : '🇮🇳'}
                        </span>
                        <span className="font-medium">{sendCurrency}</span>
                        <ChevronDown className="w-4 h-4" />
                      </button>
                      <Input
                        type="number"
                        value={sendAmount}
                        onChange={(e) => setSendAmount(e.target.value)}
                        placeholder="0.00"
                        className="flex-1 border-0 rounded-l-none rounded-r-2xl text-right text-xl font-bold px-4 py-3 bg-gray-700 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
              
                  {/* Fee Notice */}
                  {sendAmount && parseFloat(sendAmount) >= 25000 && (
                    <div className="mt-2 p-3 bg-blue-500/20 rounded-xl flex items-start space-x-2">
                      <Info className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                      <p className="text-sm text-blue-300">
                        Sending over $25,000 USD equivalent? <span className="font-medium">We'll discount our fee</span>
                      </p>
                    </div>
                  )}
                </div>

                {/* Swap Button */}
                <div className="flex justify-center my-4">
                  <button
                    onClick={swapCurrencies}
                    className="p-2 bg-gray-700 border-2 border-gray-600 rounded-full hover:bg-gray-600 transition-colors"
                  >
                    <ArrowUpDown className="w-4 h-4 text-gray-300" />
                  </button>
                </div>

                {/* Recipient Gets Section */}
                <div className="mb-6">
                  <label className="text-sm font-medium text-gray-300 mb-2 block">
                    Recipient gets
                  </label>
                  <div className="flex items-center">
                    <button className="flex items-center space-x-2 bg-gray-700 rounded-l-2xl px-4 py-3 min-w-[100px] text-white hover:bg-gray-600 transition-colors">
                      <span className="text-lg">
                        {receiveCurrency === 'USD' ? '🇺🇸' : '🇮🇳'}
                      </span>
                      <span className="font-medium">{receiveCurrency}</span>
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <div className="flex-1 bg-gray-700 rounded-r-2xl px-4 py-3 text-right">
                      <span className="text-xl font-bold text-green-400">
                        {receiveAmount || '0.00'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Transfer Details */}
                {sendAmount && parseFloat(sendAmount) > 0 && (
                  <div className="space-y-3 mb-6">
                    <div className="flex items-center justify-between py-2">
                      <div className="flex items-center space-x-2">
                        <Clock className="w-4 h-4 text-gray-400" />
                        <span className="text-sm text-gray-300">Arrives</span>
                      </div>
                      <span className="text-sm font-medium text-white">by Friday</span>
                    </div>
                    
                    <div className="flex items-center justify-between py-2">
                      <div className="flex items-center space-x-2">
                        <Receipt className="w-4 h-4 text-gray-400" />
                        <span className="text-sm text-gray-300">Total fees</span>
                      </div>
                      <span className="text-sm font-medium text-blue-400">
                        {calculateFees(parseFloat(sendAmount)).toFixed(2)} {sendCurrency}
                      </span>
                    </div>
                  </div>
                )}

                {/* Payment Method Selection */}
                {sendAmount && parseFloat(sendAmount) > 0 && (
                  <div className="mb-6">
                    <label className="text-sm font-medium text-gray-300 mb-3 block">
                      How would you like to pay?
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(sendCurrency === 'USD' ? ['card', 'paypal', 'bank'] : ['upi', 'card', 'bank']).map((method) => (
                        <button
                          key={method}
                          onClick={() => setSenderPaymentMethod(method as any)}
                          className={`p-3 rounded-xl border-2 transition-colors ${
                            senderPaymentMethod === method
                              ? 'border-blue-500 bg-blue-500/20'
                              : 'border-gray-600 hover:border-gray-500 bg-gray-700/50'
                          }`}
                        >
                          <div className="text-center">
                            <div className="text-2xl mb-1">{getPaymentMethodIcon(method)}</div>
                            <div className="text-xs font-medium capitalize text-white">{method}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sender Form */}
                {showSenderForm && (
                  <div className="mb-6 p-4 bg-gray-700/50 rounded-2xl">
                    <div className="flex items-center space-x-2 mb-4">
                      <User className="w-4 h-4 text-gray-300" />
                      <span className="font-medium text-white">Your Payment Details</span>
                    </div>
                    
                    <div className="space-y-4">
                      {/* Card Payment Form */}
                      {senderPaymentMethod === 'card' && (
                        <>
                          <Input
                            placeholder="Cardholder Name"
                            value={senderForm.cardholderName}
                            onChange={(e) => setSenderForm(prev => ({ ...prev, cardholderName: e.target.value }))}
                            className="rounded-xl bg-gray-600 border-gray-500 text-white placeholder-gray-400"
                          />
                          <Input
                            placeholder="Card Number (1234 5678 9012 3456)"
                            value={senderForm.cardNumber}
                            onChange={(e) => setSenderForm(prev => ({ ...prev, cardNumber: e.target.value }))}
                            className="rounded-xl bg-gray-600 border-gray-500 text-white placeholder-gray-400"
                            maxLength={19}
                          />
                          <div className="grid grid-cols-2 gap-3">
                            <Input
                              placeholder="MM/YY"
                              value={senderForm.expiryDate}
                              onChange={(e) => setSenderForm(prev => ({ ...prev, expiryDate: e.target.value }))}
                              className="rounded-xl bg-gray-600 border-gray-500 text-white placeholder-gray-400"
                              maxLength={5}
                            />
                            <Input
                              placeholder="CVV"
                              value={senderForm.cvv}
                              onChange={(e) => setSenderForm(prev => ({ ...prev, cvv: e.target.value }))}
                              className="rounded-xl bg-gray-600 border-gray-500 text-white placeholder-gray-400"
                              maxLength={4}
                              type="password"
                            />
                          </div>
                          <Input
                            placeholder="Billing Address"
                            value={senderForm.billingAddress}
                            onChange={(e) => setSenderForm(prev => ({ ...prev, billingAddress: e.target.value }))}
                            className="rounded-xl bg-gray-600 border-gray-500 text-white placeholder-gray-400"
                          />
                          <div className="grid grid-cols-2 gap-3">
                            <Input
                              placeholder="City"
                              value={senderForm.city}
                              onChange={(e) => setSenderForm(prev => ({ ...prev, city: e.target.value }))}
                              className="rounded-xl bg-gray-600 border-gray-500 text-white placeholder-gray-400"
                            />
                            <Input
                              placeholder="ZIP Code"
                              value={senderForm.zipCode}
                              onChange={(e) => setSenderForm(prev => ({ ...prev, zipCode: e.target.value }))}
                              className="rounded-xl bg-gray-600 border-gray-500 text-white placeholder-gray-400"
                            />
                          </div>
                        </>
                      )}

                      {/* PayPal Payment Form */}
                      {senderPaymentMethod === 'paypal' && (
                        <Input
                          type="email"
                          placeholder="Your PayPal Email"
                          value={senderForm.paypalEmail}
                          onChange={(e) => setSenderForm(prev => ({ ...prev, paypalEmail: e.target.value }))}
                          className="rounded-xl bg-gray-600 border-gray-500 text-white placeholder-gray-400"
                        />
                      )}

                      {/* Bank Transfer Form */}
                      {senderPaymentMethod === 'bank' && (
                        <>
                          <Input
                            placeholder="Account Holder Name"
                            value={senderForm.accountHolderName}
                            onChange={(e) => setSenderForm(prev => ({ ...prev, accountHolderName: e.target.value }))}
                            className="rounded-xl bg-gray-600 border-gray-500 text-white placeholder-gray-400"
                          />
                          <Input
                            placeholder="Bank Account Number"
                            value={senderForm.bankAccount}
                            onChange={(e) => setSenderForm(prev => ({ ...prev, bankAccount: e.target.value }))}
                            className="rounded-xl bg-gray-600 border-gray-500 text-white placeholder-gray-400"
                          />
                          <Input
                            placeholder="Routing Number"
                            value={senderForm.routingNumber}
                            onChange={(e) => setSenderForm(prev => ({ ...prev, routingNumber: e.target.value }))}
                            className="rounded-xl bg-gray-600 border-gray-500 text-white placeholder-gray-400"
                          />
                        </>
                      )}

                      {/* UPI Form */}
                      {senderPaymentMethod === 'upi' && (
                        <div className="p-4 bg-blue-500/10 rounded-xl border border-blue-500/30">
                          <p className="text-blue-300 text-sm">
                            You will be redirected to your UPI app to complete the payment.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Receiver Form */}
                {showReceiverForm && (
                  <div className="mb-6 p-4 bg-gray-700/50 rounded-2xl">
                    <div className="flex items-center space-x-2 mb-4">
                      <User className="w-4 h-4 text-gray-300" />
                      <span className="font-medium text-white">Recipient Details</span>
                    </div>
                
                    <div className="space-y-4">
                      <Input
                        placeholder="Recipient Name"
                        value={receiverForm.name}
                        onChange={(e) => setReceiverForm(prev => ({ ...prev, name: e.target.value }))}
                        className="rounded-xl bg-gray-600 border-gray-500 text-white placeholder-gray-400"
                      />
                      
                      <Input
                        type="email"
                        placeholder="Recipient Email"
                        value={receiverForm.email}
                        onChange={(e) => setReceiverForm(prev => ({ ...prev, email: e.target.value }))}
                        className="rounded-xl bg-gray-600 border-gray-500 text-white placeholder-gray-400"
                      />

                      {/* Receiver Payment Method */}
                      <div>
                        <label className="text-sm font-medium text-gray-300 mb-2 block">
                          How should they receive money?
                        </label>
                        <div className="grid grid-cols-3 gap-2 mb-3">
                          {(receiveCurrency === 'INR' ? ['upi', 'paypal', 'bank'] : ['paypal', 'bank']).map((method) => (
                            <button
                              key={method}
                              onClick={() => setReceiverPaymentMethod(method as any)}
                              className={`p-2 rounded-lg border-2 transition-colors ${
                                receiverPaymentMethod === method
                                  ? 'border-blue-500 bg-blue-500/20'
                                  : 'border-gray-600 hover:border-gray-500 bg-gray-600/50'
                              }`}
                            >
                              <div className="text-center">
                                <div className="text-lg mb-1">{getPaymentMethodIcon(method)}</div>
                                <div className="text-xs font-medium capitalize text-white">{method}</div>
                              </div>
                            </button>
                          ))}
                        </div>

                        {/* Payment Method Specific Fields */}
                        {receiverPaymentMethod === 'upi' && (
                          <Input
                            placeholder="UPI ID (e.g., user@paytm)"
                            value={receiverForm.upiId}
                            onChange={(e) => setReceiverForm(prev => ({ ...prev, upiId: e.target.value }))}
                            className="rounded-xl bg-gray-600 border-gray-500 text-white placeholder-gray-400"
                          />
                        )}

                        {receiverPaymentMethod === 'paypal' && (
                          <Input
                            type="email"
                            placeholder="PayPal Email"
                            value={receiverForm.paypalEmail}
                            onChange={(e) => setReceiverForm(prev => ({ ...prev, paypalEmail: e.target.value }))}
                            className="rounded-xl bg-gray-600 border-gray-500 text-white placeholder-gray-400"
                          />
                        )}

                        {receiverPaymentMethod === 'bank' && (
                          <div className="space-y-2">
                            <Input
                              placeholder="Bank Account Number"
                              value={receiverForm.bankAccount}
                              onChange={(e) => setReceiverForm(prev => ({ ...prev, bankAccount: e.target.value }))}
                              className="rounded-xl bg-gray-600 border-gray-500 text-white placeholder-gray-400"
                            />
                            <Input
                              placeholder={receiveCurrency === 'INR' ? 'IFSC Code' : 'Routing Number'}
                              value={receiverForm.routingCode}
                              onChange={(e) => setReceiverForm(prev => ({ ...prev, routingCode: e.target.value }))}
                              className="rounded-xl bg-gray-600 border-gray-500 text-white placeholder-gray-400"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Send Money Button */}
                <Button
                  onClick={handleSendMoney}
                  disabled={!isFormValid || !wallet.connected}
                  className={`w-full py-4 rounded-2xl text-lg font-semibold transition-all ${
                    !wallet.connected && isDemoMode
                      ? 'bg-gray-600 hover:bg-gray-600 cursor-not-allowed text-gray-300'
                      : isFormValid && showReceiverForm && isDemoMode && wallet.connected
                      ? 'bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700 text-white'
                      : 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white'
                  }`}
                >
                  {!wallet.connected 
                    ? 'Connect Freighter First' 
                    : !showSenderForm
                    ? 'Continue'
                    : !showReceiverForm
                    ? 'Add Recipient'
                    : isFormValid && isDemoMode && wallet.connected
                    ? 'Transfer'
                    : isFormValid && !isDemoMode
                    ? '🚀 Coming Soon'
                    : 'Complete Details'}
                </Button>

                {/* Footer */}
                <div className="mt-4 text-center">
                  <p className="text-xs text-gray-400">
                    Powered by Stellar Network • Secure & Fast
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Transfer Modal */}
      {showTransferModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-gray-800 rounded-3xl p-6 max-w-md w-full mx-4 border border-gray-700 my-8 max-h-[90vh] overflow-y-auto">
            <div className="text-center">
              <h3 className="text-xl font-bold text-white mb-4">Transfer in Progress</h3>
              
              {/* Progress Steps */}
              <div className="space-y-3">
                {/* Step 1: Bank Transfer */}
                <div className={`flex items-center space-x-4 p-3 rounded-xl ${
                  transferState.step === 'bank_transfer' ? 'bg-blue-500/20 border border-blue-500' : 
                  ['onramp_done', 'offramp', 'completed'].includes(transferState.step) ? 'bg-green-500/20 border border-green-500' : 
                  'bg-gray-700 border border-gray-600'
                }`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    transferState.step === 'bank_transfer' ? 'bg-blue-500 animate-pulse' :
                    ['onramp_done', 'offramp', 'completed'].includes(transferState.step) ? 'bg-green-500' :
                    'bg-gray-600'
                  }`}>
                    {['onramp_done', 'offramp', 'completed'].includes(transferState.step) ? '✓' : '1'}
                  </div>
                  <div className="text-left">
                    <div className="font-medium text-white">Bank Transfer</div>
                    <div className="text-sm text-gray-300">Processing your USD payment</div>
                  </div>
                </div>

                {/* Step 2: On-ramp Done */}
                <div className={`flex items-center space-x-4 p-3 rounded-xl ${
                  transferState.step === 'onramp_done' ? 'bg-blue-500/20 border border-blue-500' : 
                  ['offramp', 'completed'].includes(transferState.step) ? 'bg-green-500/20 border border-green-500' : 
                  'bg-gray-700 border border-gray-600'
                }`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    transferState.step === 'onramp_done' ? 'bg-blue-500 animate-pulse' :
                    ['offramp', 'completed'].includes(transferState.step) ? 'bg-green-500' :
                    'bg-gray-600'
                  }`}>
                    {['offramp', 'completed'].includes(transferState.step) ? '✓' : '2'}
                  </div>
                  <div className="text-left">
                    <div className="font-medium text-white">Funds on Stellar</div>
                    <div className="text-sm text-gray-300">USDC received on blockchain</div>
                  </div>
                </div>

                {/* Step 3: Off-ramp */}
                <div className={`flex items-center space-x-4 p-3 rounded-xl ${
                  transferState.step === 'offramp' ? 'bg-blue-500/20 border border-blue-500' : 
                  transferState.step === 'completed' ? 'bg-green-500/20 border border-green-500' : 
                  'bg-gray-700 border border-gray-600'
                }`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    transferState.step === 'offramp' ? 'bg-blue-500 animate-pulse' :
                    transferState.step === 'completed' ? 'bg-green-500' :
                    'bg-gray-600'
                  }`}>
                    {transferState.step === 'completed' ? '✓' : '3'}
                  </div>
                  <div className="text-left">
                    <div className="font-medium text-white">Off-ramp Processing</div>
                    <div className="text-sm text-gray-300">Converting to INR</div>
                  </div>
                </div>

                {/* Step 4: Completed */}
                <div className={`flex items-center space-x-4 p-3 rounded-xl ${
                  transferState.step === 'completed' ? 'bg-green-500/20 border border-green-500' : 
                  'bg-gray-700 border border-gray-600'
                }`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    transferState.step === 'completed' ? 'bg-green-500' : 'bg-gray-600'
                  }`}>
                    {transferState.step === 'completed' ? '🎉' : '4'}
                  </div>
                  <div className="text-left">
                    <div className="font-medium text-white">Transfer Complete</div>
                    <div className="text-sm text-gray-300">Funds delivered to recipient</div>
                  </div>
                </div>
              </div>

              {/* Current Status Message */}
              <div className="mt-4 p-3 bg-gray-700/50 rounded-xl">
                <p className="text-white font-medium">{transferState.message}</p>
              </div>

              {/* Amount Summary */}
              <div className="mt-4 p-3 bg-blue-500/10 rounded-xl border border-blue-500/30">
                <div className="flex justify-between items-center">
                  <span className="text-gray-300">Sending:</span>
                  <span className="text-white font-bold">${sendAmount} USD</span>
                </div>
                <div className="flex justify-between items-center mt-2">
                  <span className="text-gray-300">Recipient gets:</span>
                  <span className="text-green-400 font-bold">₹{receiveAmount} INR</span>
                </div>
              </div>

              {transferState.step === 'completed' && (
                <div className="mt-6">
                  <div className="text-6xl mb-4">🎉</div>
                  <p className="text-green-400 font-bold text-lg">Transfer Successful!</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
