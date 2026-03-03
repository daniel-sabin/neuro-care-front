import type { IInvitationService } from '../interfaces/IInvitationService';
import type { Invitation, CreateInvitationPayload, AcceptInvitationPayload } from '../../types/Invitation';
import type { AuthResponse } from '../../types/Auth';
import type { User } from '../../types/User';
import { storage } from '../../utils/storage';

const STORAGE_KEY_INVITATIONS = 'mock_invitations';
const STORAGE_KEY_USERS = 'mock_users';

type StoredUser = User & { _password: string };

export class MockInvitationService implements IInvitationService {
  private loadInvitations(): Invitation[] {
    return storage.getJSON<Invitation[]>(STORAGE_KEY_INVITATIONS) ?? [];
  }

  private saveInvitations(invitations: Invitation[]): void {
    storage.setJSON(STORAGE_KEY_INVITATIONS, invitations);
  }

  private loadStoredUsers(): StoredUser[] {
    return storage.getJSON<StoredUser[]>(STORAGE_KEY_USERS) ?? [];
  }

  private saveStoredUsers(users: StoredUser[]): void {
    storage.setJSON(STORAGE_KEY_USERS, users);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async createInvitation(payload: CreateInvitationPayload): Promise<Invitation> {
    await this.delay(350);

    const now = new Date();
    const expiry = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const invitation: Invitation = {
      id: crypto.randomUUID(),
      token: crypto.randomUUID(),
      email: payload.email,
      ...(payload.firstName !== undefined && { firstName: payload.firstName }),
      ...(payload.lastName !== undefined && { lastName: payload.lastName }),
      createdAt: now.toISOString(),
      expiresAt: expiry.toISOString(),
      usedAt: null,
      therapistId: 'therapist-1',
    };

    const all = this.loadInvitations();
    all.push(invitation);
    this.saveInvitations(all);

    return { ...invitation };
  }

  async validateToken(token: string): Promise<Invitation> {
    await this.delay(200);

    const all = this.loadInvitations();
    const inv = all.find(i => i.token === token);

    if (!inv) throw new Error("Ce lien d'invitation est invalide.");
    if (inv.usedAt !== null) throw new Error("Ce lien d'invitation a déjà été utilisé.");
    if (new Date(inv.expiresAt) < new Date()) throw new Error("Ce lien d'invitation a expiré.");

    return { ...inv };
  }

  async acceptInvitation(payload: AcceptInvitationPayload): Promise<AuthResponse> {
    await this.delay(400);

    const inv = await this.validateToken(payload.token);

    const newUser: User = {
      id: crypto.randomUUID(),
      email: inv.email,
      firstName: payload.firstName,
      lastName: payload.lastName,
      role: 'client',
      createdAt: new Date().toISOString(),
    };

    const users = this.loadStoredUsers();
    users.push({ ...newUser, _password: payload.password });
    this.saveStoredUsers(users);

    const all = this.loadInvitations();
    const target = all.find(i => i.token === payload.token);
    if (target) target.usedAt = new Date().toISOString();
    this.saveInvitations(all);

    return { token: `mock-client-token-${newUser.id}`, user: newUser };
  }

  async listInvitations(therapistId: string): Promise<Invitation[]> {
    await this.delay(250);
    const all = this.loadInvitations();
    return all.filter(i => i.therapistId === therapistId).map(i => ({ ...i }));
  }
}
