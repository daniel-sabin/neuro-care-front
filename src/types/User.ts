export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string;
  role: 'therapist' | 'client';
  createdAt: string; // ISO 8601
}
