export interface Invitation {
  id: string;
  token: string;
  email: string;
  firstName?: string;
  lastName?: string;
  createdAt: string; // ISO 8601
  expiresAt: string; // ISO 8601, createdAt + 24h
  usedAt: string | null;
  therapistId: string;
}

export interface CreateInvitationPayload {
  email: string;
  firstName?: string;
  lastName?: string;
}

export interface AcceptInvitationPayload {
  token: string;
  firstName: string;
  lastName: string;
  password: string;
}
