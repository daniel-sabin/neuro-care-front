import type { PatientProfile, SessionNote } from '../../types/Patient';
import type { User } from '../../types/User';

export interface PatientWithProfile {
  user: User;
  profile: PatientProfile;
}

export interface IPatientService {
  listPatients(therapistId: string): Promise<PatientWithProfile[]>;
  getPatient(userId: string): Promise<PatientWithProfile>;
  updateProfile(userId: string, data: Partial<PatientProfile>): Promise<PatientProfile>;

  listNotes(patientId: string): Promise<SessionNote[]>;
  saveNote(note: Omit<SessionNote, 'id' | 'createdAt' | 'updatedAt'>): Promise<SessionNote>;
  updateNote(id: string, content: string): Promise<SessionNote>;
  deleteNote(id: string): Promise<void>;
}
