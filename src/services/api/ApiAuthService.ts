import type { IAuthService } from '../interfaces/IAuthService';
import type { AuthResponse, LoginCredentials } from '../../types/Auth';

// TODO: Implémenter quand l'API back-end sera disponible
export class ApiAuthService implements IAuthService {
  constructor(private readonly baseUrl: string) {}

  async login(_credentials: LoginCredentials): Promise<AuthResponse> {
    throw new Error('ApiAuthService.login() non implémenté');
  }

  async logout(): Promise<void> {
    throw new Error('ApiAuthService.logout() non implémenté');
  }

  async refreshToken(_token: string): Promise<AuthResponse> {
    throw new Error('ApiAuthService.refreshToken() non implémenté');
  }
}
