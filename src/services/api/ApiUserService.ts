import type { IUserService } from '../interfaces/IUserService';
import type { User } from '../../types/User';

// TODO: Implémenter quand l'API back-end sera disponible
export class ApiUserService implements IUserService {
  constructor(private readonly baseUrl: string) {}

  async getCurrentUser(): Promise<User> {
    throw new Error('ApiUserService.getCurrentUser() non implémenté');
  }

  async updateProfile(_userId: string, _data: Partial<User>): Promise<User> {
    throw new Error('ApiUserService.updateProfile() non implémenté');
  }
}
