import type { IPatientService, PatientWithProfile } from '../interfaces/IPatientService';
import type { PatientProfile, SessionNote } from '../../types/Patient';
import type { User } from '../../types/User';
import { storage } from '../../utils/storage';

const STORAGE_KEY_PROFILES = 'mock_patient_profiles';
const STORAGE_KEY_NOTES = 'mock_session_notes';
const STORAGE_KEY_USERS = 'mock_users';

type StoredUser = User & { _password: string };

// Patients mock pré-existants liés aux RDV du calendrier
const SEED_USERS: User[] = [
  { id: 'patient-1', email: 'sophie.martin@mail.fr', firstName: 'Sophie', lastName: 'Martin', role: 'client', createdAt: '2025-10-01T10:00:00Z' },
  { id: 'patient-2', email: 'lucas.bernard@mail.fr', firstName: 'Lucas', lastName: 'Bernard', role: 'client', createdAt: '2025-11-15T10:00:00Z' },
  { id: 'patient-3', email: 'camille.leroy@mail.fr', firstName: 'Camille', lastName: 'Leroy', role: 'client', createdAt: '2025-12-05T10:00:00Z' },
  { id: 'patient-4', email: 'antoine.dubois@mail.fr', firstName: 'Antoine', lastName: 'Dubois', role: 'client', createdAt: '2026-01-20T10:00:00Z' },
];

const SEED_PROFILES: PatientProfile[] = [
  { userId: 'patient-1', phone: '06 12 34 56 78', status: 'actif', therapistId: 'therapist-1', startDate: '2025-10-01', consultationReason: 'Anxiété généralisée, troubles du sommeil' },
  { userId: 'patient-2', phone: '07 23 45 67 89', status: 'actif', therapistId: 'therapist-1', startDate: '2025-11-15', consultationReason: 'Dépression légère, burn-out professionnel' },
  { userId: 'patient-3', phone: '06 87 65 43 21', status: 'en_pause', therapistId: 'therapist-1', startDate: '2025-12-05', consultationReason: 'TCC phobies sociales' },
  { userId: 'patient-4', phone: '07 98 76 54 32', status: 'actif', therapistId: 'therapist-1', startDate: '2026-01-20', consultationReason: 'Gestion du stress, séparation conjugale' },
];

export class MockPatientService implements IPatientService {
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private loadProfiles(): PatientProfile[] {
    const stored = storage.getJSON<PatientProfile[]>(STORAGE_KEY_PROFILES);
    if (!stored) {
      storage.setJSON(STORAGE_KEY_PROFILES, SEED_PROFILES);
      return [...SEED_PROFILES];
    }
    // Merge: ensure seed patients always present
    const ids = stored.map(p => p.userId);
    const missing = SEED_PROFILES.filter(p => !ids.includes(p.userId));
    if (missing.length > 0) {
      const merged = [...stored, ...missing];
      storage.setJSON(STORAGE_KEY_PROFILES, merged);
      return merged;
    }
    return stored;
  }

  private saveProfiles(profiles: PatientProfile[]): void {
    storage.setJSON(STORAGE_KEY_PROFILES, profiles);
  }

  private loadUsers(): User[] {
    const stored = storage.getJSON<StoredUser[]>(STORAGE_KEY_USERS) ?? [];
    const storedUsers: User[] = stored.map(({ _password: _, ...u }) => u);
    // Merge seed users
    const ids = storedUsers.map(u => u.id);
    const missing = SEED_USERS.filter(u => !ids.includes(u.id));
    return [...SEED_USERS.filter(u => ids.includes(u.id) ? storedUsers.find(s => s.id === u.id) : true), ...storedUsers.filter(u => !SEED_USERS.find(s => s.id === u.id)), ...missing];
  }

  private loadNotes(): SessionNote[] {
    return storage.getJSON<SessionNote[]>(STORAGE_KEY_NOTES) ?? [];
  }

  private saveNotes(notes: SessionNote[]): void {
    storage.setJSON(STORAGE_KEY_NOTES, notes);
  }

  async listPatients(therapistId: string): Promise<PatientWithProfile[]> {
    await this.delay(300);
    const profiles = this.loadProfiles().filter(p => p.therapistId === therapistId);
    const users = this.loadUsers();
    return profiles.map(profile => {
      const user = users.find(u => u.id === profile.userId) ?? {
        id: profile.userId, email: '', firstName: '?', lastName: '?', role: 'client' as const, createdAt: profile.startDate,
      };
      return { user, profile };
    });
  }

  async getPatient(userId: string): Promise<PatientWithProfile> {
    await this.delay(200);
    const profiles = this.loadProfiles();
    const profile = profiles.find(p => p.userId === userId);
    if (!profile) throw new Error('Patient introuvable');
    const users = this.loadUsers();
    const user = users.find(u => u.id === userId);
    if (!user) throw new Error('Utilisateur introuvable');
    return { user, profile };
  }

  async updateProfile(userId: string, data: Partial<PatientProfile>): Promise<PatientProfile> {
    await this.delay(300);
    const profiles = this.loadProfiles();
    const idx = profiles.findIndex(p => p.userId === userId);
    if (idx === -1) throw new Error('Patient introuvable');
    const updated = { ...profiles[idx]!, ...data, userId };
    profiles[idx] = updated;
    this.saveProfiles(profiles);
    return { ...updated };
  }

  async listNotes(patientId: string): Promise<SessionNote[]> {
    await this.delay(200);
    return this.loadNotes().filter(n => n.patientId === patientId);
  }

  async saveNote(note: Omit<SessionNote, 'id' | 'createdAt' | 'updatedAt'>): Promise<SessionNote> {
    await this.delay(250);
    const now = new Date().toISOString();
    const newNote: SessionNote = { ...note, id: crypto.randomUUID(), createdAt: now, updatedAt: now };
    const notes = this.loadNotes();
    notes.push(newNote);
    this.saveNotes(notes);
    return { ...newNote };
  }

  async updateNote(id: string, content: string): Promise<SessionNote> {
    await this.delay(250);
    const notes = this.loadNotes();
    const idx = notes.findIndex(n => n.id === id);
    if (idx === -1) throw new Error('Note introuvable');
    const updated = { ...notes[idx]!, content, updatedAt: new Date().toISOString() };
    notes[idx] = updated;
    this.saveNotes(notes);
    return { ...updated };
  }

  async deleteNote(id: string): Promise<void> {
    await this.delay(200);
    const notes = this.loadNotes().filter(n => n.id !== id);
    this.saveNotes(notes);
  }
}
