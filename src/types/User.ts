export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string;
  role: 'admin' | 'user';
  createdAt: string; // ISO 8601
}
