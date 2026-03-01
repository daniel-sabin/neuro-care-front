import type { User } from '../../types/User';

export interface IUserService {
  getCurrentUser(): Promise<User>;
  updateProfile(userId: string, data: Partial<User>): Promise<User>;
}
