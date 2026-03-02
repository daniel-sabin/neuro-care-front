import type { AvailabilitySlot, MonthData } from '../../types/Calendar';

export interface ICalendarService {
  getMonthData(year: number, month: number): Promise<MonthData>;
  addAvailabilitySlot(slot: Omit<AvailabilitySlot, 'id'>): Promise<AvailabilitySlot>;
  deleteAvailabilitySlot(id: string): Promise<void>;
  cancelAppointment(id: string): Promise<void>;
}
