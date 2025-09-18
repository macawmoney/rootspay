// Freighter wallet type definitions
interface FreighterAPI {
  isConnected(): Promise<boolean>;
  getPublicKey(): Promise<string>;
  setAllowed(): Promise<boolean>;
  signTransaction(xdr: string, network?: string): Promise<string>;
  signAuthEntry(entryXdr: string, network?: string): Promise<string>;
  getNetwork(): Promise<string>;
  getNetworkDetails(): Promise<{
    network: string;
    networkPassphrase: string;
    networkUrl: string;
  }>;
}

declare global {
  interface Window {
    freighter?: FreighterAPI;
  }
}

export {};
