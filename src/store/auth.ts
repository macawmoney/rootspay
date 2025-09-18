import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { apiClient } from '@/lib/api';
import { Keypair } from 'stellar-sdk';

interface User {
  id: string;
  email: string;
  stellarPubKey: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  keypair: Keypair | null;
  login: (publicKey: string) => Promise<void>;
  logout: () => void;
  setKeypair: (keypair: Keypair) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      keypair: null,

      login: async (publicKey: string) => {
        set({ isLoading: true });
        try {
          // For MVP, we'll skip actual signature verification
          // In production, you'd generate and sign a challenge
          const result = await apiClient.finishSep10Challenge(publicKey, 'mock-signature');
          
          apiClient.setToken(result.token);
          set({
            user: result.user,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          console.error('Login failed:', error);
          set({ isLoading: false });
          throw error;
        }
      },

      logout: () => {
        apiClient.clearToken();
        set({
          user: null,
          isAuthenticated: false,
          keypair: null,
        });
      },

      setKeypair: (keypair: Keypair) => {
        set({ keypair });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
