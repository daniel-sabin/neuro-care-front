import type { Invitation, CreateInvitationPayload, AcceptInvitationPayload } from '../../types/Invitation';
import type { AuthResponse } from '../../types/Auth';

export interface IInvitationService {
  createInvitation(payload: CreateInvitationPayload): Promise<Invitation>;
  validateToken(token: string): Promise<Invitation>;
  acceptInvitation(payload: AcceptInvitationPayload): Promise<AuthResponse>;
  listInvitations(therapistId: string): Promise<Invitation[]>;
}
