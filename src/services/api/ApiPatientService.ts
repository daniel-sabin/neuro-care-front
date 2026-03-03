import type { IPatientService, PatientWithProfile } from '../interfaces/IPatientService';
import type { PatientProfile, SessionNote } from '../../types/Patient';

// TODO: Implémenter quand l'API back-end sera disponible
export class ApiPatientService implements IPatientService {
  constructor(private readonly baseUrl: string) {}

  async listPatients(_therapistId: string): Promise<PatientWithProfile[]> {
    throw new Error('ApiPatientService.listPatients() non implémenté');
  }

  async getPatient(_userId: string): Promise<PatientWithProfile> {
    throw new Error('ApiPatientService.getPatient() non implémenté');
  }

  async updateProfile(_userId: string, _data: Partial<PatientProfile>): Promise<PatientProfile> {
    throw new Error('ApiPatientService.updateProfile() non implémenté');
  }

  async listNotes(_patientId: string): Promise<SessionNote[]> {
    throw new Error('ApiPatientService.listNotes() non implémenté');
  }

  async saveNote(_note: Omit<SessionNote, 'id' | 'createdAt' | 'updatedAt'>): Promise<SessionNote> {
    throw new Error('ApiPatientService.saveNote() non implémenté');
  }

  async updateNote(_id: string, _content: string): Promise<SessionNote> {
    throw new Error('ApiPatientService.updateNote() non implémenté');
  }

  async deleteNote(_id: string): Promise<void> {
    throw new Error('ApiPatientService.deleteNote() non implémenté');
  }
}
