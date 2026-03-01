import type { ICalendarService } from '../interfaces/ICalendarService';
import type { AvailabilitySlot, MonthData } from '../../types/Calendar';

// TODO: Implémenter quand l'API back-end sera disponible
export class ApiCalendarService implements ICalendarService {
  constructor(private readonly baseUrl: string) {}

  async getMonthData(_year: number, _month: number): Promise<MonthData> {
    throw new Error('ApiCalendarService.getMonthData() non implémenté');
  }

  async addAvailabilitySlot(_slot: Omit<AvailabilitySlot, 'id'>): Promise<AvailabilitySlot> {
    throw new Error('ApiCalendarService.addAvailabilitySlot() non implémenté');
  }

  async deleteAvailabilitySlot(_id: string): Promise<void> {
    throw new Error('ApiCalendarService.deleteAvailabilitySlot() non implémenté');
  }

  async cancelAppointment(_id: string): Promise<void> {
    throw new Error('ApiCalendarService.cancelAppointment() non implémenté');
  }
}
