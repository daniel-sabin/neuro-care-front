import type { IAuthService } from '../interfaces/IAuthService';
import type { AuthResponse, LoginCredentials } from '../../types/Auth';
import type { User } from '../../types/User';

const MOCK_USER: User = {
  id: '1',
  email: 'emilie@exemple.fr',
  firstName: 'Emilie',
  lastName: 'Dupont',
  role: 'user',
  createdAt: '2025-01-15T08:00:00Z',
};

const MOCK_TOKEN = 'mock-jwt-token-xyz';

export class MockAuthService implements IAuthService {
  async login({ email, password }: LoginCredentials): Promise<AuthResponse> {
    await this.delay(400);

    if (email === 'emilie@exemple.fr' && password === 'password123') {
      return { token: MOCK_TOKEN, user: MOCK_USER };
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
