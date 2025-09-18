const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api';

class ApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
    // Load token from localStorage if available
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('auth_token');
    }
  }

  setToken(token: string) {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', token);
    }
  }

  clearToken() {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
    }
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  // Auth endpoints
  async startSep10Challenge(account: string) {
    return this.request('/auth/sep10/start', {
      method: 'POST',
      body: JSON.stringify({ account }),
    });
  }

  async finishSep10Challenge(account: string, signature: string) {
    return this.request<{ token: string; user: any }>('/auth/sep10/finish', {
      method: 'POST',
      body: JSON.stringify({ account, signature }),
    });
  }

  // Quotes endpoints
  async createQuote(data: any) {
    return this.request('/quotes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getQuotes() {
    return this.request('/quotes');
  }

  async getQuote(id: string) {
    return this.request(`/quotes/${id}`);
  }

  // Ramps endpoints
  async startRamp(data: any) {
    return this.request('/ramps/start', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getRampSessions() {
    return this.request('/ramps');
  }

  async getRampSession(id: string) {
    return this.request(`/ramps/${id}`);
  }

  // Transfers endpoints
  async createTransfer(data: any) {
    return this.request('/transfers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getTransfers() {
    return this.request('/transfers');
  }

  async getTransfer(id: string) {
    return this.request(`/transfers/${id}`);
  }

  // KYC endpoints
  async createKycCustomer(data: any) {
    return this.request('/kyc/customers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getKycCustomers() {
    return this.request('/kyc/customers');
  }

  async getKycCustomer(anchorName: string) {
    return this.request(`/kyc/customers/${anchorName}`);
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
