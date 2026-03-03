export interface PatientProfile {
  userId: string;
  phone?: string;
  address?: string;
  birthDate?: string; // YYYY-MM-DD
  emergencyContact?: { name: string; phone: string };
  consultationReason?: string;
  status: 'actif' | 'en_pause' | 'archivé';
  therapistId: string;
  startDate: string; // ISO date
}

export interface SessionNote {
  id: string;
  appointmentId: string;
  patientId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}
