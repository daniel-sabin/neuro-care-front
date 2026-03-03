import type { User } from '../types/User';
import { storage } from '../utils/storage';

interface AuthState {
  token: string | null;
  user: User | null;
}

type AuthListener = (state: AuthState) => void;

class AuthStore {
  private state: AuthState = {
    token: storage.get('auth_token'),
    user: storage.getJSON<User>('auth_user'),
  };

  private listeners: Set<AuthListener> = new Set();

  subscribe(listener: AuthListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    const snapshot = { ...this.state };
    this.listeners.forEach(fn => fn(snapshot));
  }

  setSession(token: string, user: User): void {
    this.state = { token, user };
    storage.set('auth_token', token);
    storage.setJSON('auth_user', user);
    this.notify();
  }

  clearSession(): void {
    this.state = { token: null, user: null };
    storage.remove('auth_token');
    storage.remove('auth_user');
    this.notify();
  }

  isAuthenticated(): boolean {
    return this.state.token !== null;
  }

  getUser(): User | null {
    return this.state.user;
  }

  getToken(): string | null {
    return this.state.token;
  }

  getRole(): 'therapist' | 'client' | null {
    return this.state.user?.role ?? null;
  }
}

export const authStore = new AuthStore();
