export interface AvailabilitySlot {
  id: string;
  date: string;       // "YYYY-MM-DD"
  startHour: number;
  endHour: number;    // startHour + 1
}

export interface Appointment {
  id: string;
  date: string;
  startHour: number;
  endHour: number;
  patientName: string;
  status: 'confirmed' | 'cancelled';
}

export interface MonthData {
  year: number;
  month: number; // 0-based (JS Date convention)
  slots: AvailabilitySlot[];
  appointments: Appointment[];
}
