import type { IAuthService } from '../interfaces/IAuthService';
import type { AuthResponse, LoginCredentials } from '../../types/Auth';
import type { User } from '../../types/User';
import { storage } from '../../utils/storage';

type StoredUser = User & { _password: string };

const MOCK_USER: User = {
  id: 'therapist-1',
  email: 'emilie@exemple.fr',
  firstName: 'Emilie',
  lastName: 'Dupont',
  role: 'therapist',
  createdAt: '2025-01-15T08:00:00Z',
};

const MOCK_TOKEN = 'mock-jwt-token-xyz';

export class MockAuthService implements IAuthService {
  async login({ email, password }: LoginCredentials): Promise<AuthResponse> {
    await this.delay(400);

    if (email === 'emilie@exemple.fr' && password === 'password123') {
      return { token: MOCK_TOKEN, user: MOCK_USER };
    }

    const storedUsers = storage.getJSON<StoredUser[]>('mock_users') ?? [];
    const match = storedUsers.find(u => u.email === email && u._password === password);
    if (match) {
      const { _password: _, ...user } = match;
      return { token: `mock-client-token-${user.id}`, user };
    }

    throw new Error('Email ou mot de passe incorrect');
  }

  async logout(): Promise<void> {
    await this.delay(200);
  }

  async refreshToken(_token: string): Promise<AuthResponse> {
    await this.delay(300);
    return { token: 'mock-refreshed-token', user: MOCK_USER };
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
