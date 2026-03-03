import type { IUserService } from '../interfaces/IUserService';
import type { User } from '../../types/User';

const MOCK_USER: User = {
  id: 'therapist-1',
  email: 'emilie@exemple.fr',
  firstName: 'Emilie',
  lastName: 'Dupont',
  role: 'therapist',
  createdAt: '2025-01-15T08:00:00Z',
};

export class MockUserService implements IUserService {
  async getCurrentUser(): Promise<User> {
    await this.delay(300);
    return { ...MOCK_USER };
  }

  async updateProfile(userId: string, data: Partial<User>): Promise<User> {
    await this.delay(400);
    return { ...MOCK_USER, ...data, id: userId };
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
