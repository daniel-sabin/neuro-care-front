import type { IInvitationService } from '../interfaces/IInvitationService';
import type { Invitation, CreateInvitationPayload, AcceptInvitationPayload } from '../../types/Invitation';
import type { AuthResponse } from '../../types/Auth';

export class ApiInvitationService implements IInvitationService {
  constructor(private readonly baseUrl: string) {}

  async createInvitation(_payload: CreateInvitationPayload): Promise<Invitation> {
    throw new Error('ApiInvitationService.createInvitation() non implémenté');
  }

  async validateToken(_token: string): Promise<Invitation> {
    throw new Error('ApiInvitationService.validateToken() non implémenté');
  }

  async acceptInvitation(_payload: AcceptInvitationPayload): Promise<AuthResponse> {
    throw new Error('ApiInvitationService.acceptInvitation() non implémenté');
  }

  async listInvitations(_therapistId: string): Promise<Invitation[]> {
    throw new Error('ApiInvitationService.listInvitations() non implémenté');
  }
}
