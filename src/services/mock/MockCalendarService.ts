import type { ICalendarService } from '../interfaces/ICalendarService';
import type { AvailabilitySlot, Appointment, MonthData } from '../../types/Calendar';

let slotIdCounter = 100;

export class MockCalendarService implements ICalendarService {
  private slots: AvailabilitySlot[] = [
    { id: 'slot-1', date: '2026-03-07', startHour: 10, endHour: 11 },
    { id: 'slot-2', date: '2026-03-12', startHour: 9,  endHour: 10 },
    { id: 'slot-3', date: '2026-03-20', startHour: 15, endHour: 16 },
  ];

  private appointments: Appointment[] = [
    { id: 'appt-1', date: '2026-03-05', startHour: 9,  endHour: 10, patientName: 'Sophie Martin',   status: 'confirmed' },
    { id: 'appt-2', date: '2026-03-10', startHour: 14, endHour: 15, patientName: 'Lucas Bernard',   status: 'confirmed' },
    { id: 'appt-3', date: '2026-03-18', startHour: 11, endHour: 12, patientName: 'Camille Leroy',   status: 'confirmed' },
    { id: 'appt-4', date: '2026-03-25', startHour: 16, endHour: 17, patientName: 'Antoine Dubois',  status: 'confirmed' },
  ];

  async getMonthData(year: number, month: number): Promise<MonthData> {
    await this.delay(250);
    const prefix = this.isoPrefix(year, month);
    return {
      year,
      month,
      slots: this.slots
        .filter(s => s.date.startsWith(prefix))
        .map(s => ({ ...s })),
      appointments: this.appointments
        .filter(a => a.date.startsWith(prefix))
        .map(a => ({ ...a })),
    };
  }

  async addAvailabilitySlot(slot: Omit<AvailabilitySlot, 'id'>): Promise<AvailabilitySlot> {
    await this.delay(300);
    const newSlot: AvailabilitySlot = { ...slot, id: `slot-${++slotIdCounter}` };
    this.slots.push(newSlot);
    return { ...newSlot };
  }

  async deleteAvailabilitySlot(id: string): Promise<void> {
    await this.delay(200);
    this.slots = this.slots.filter(s => s.id !== id);
  }

  async cancelAppointment(id: string): Promise<void> {
    await this.delay(200);
    const appt = this.appointments.find(a => a.id === id);
    if (appt) appt.status = 'cancelled';
  }

  private isoPrefix(year: number, month: number): string {
    const m = String(month + 1).padStart(2, '0');
    return `${year}-${m}`;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
