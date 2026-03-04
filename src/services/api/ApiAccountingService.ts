import type { IAccountingService } from '../interfaces/IAccountingService';
import type { UrssafPeriod, MonthlyRevenue } from '../../types/Accounting';

// TODO: Implémenter quand l'API back-end sera disponible
export class ApiAccountingService implements IAccountingService {
  constructor(private readonly baseUrl: string) {}

  async getMonthlyRevenues(_year: number): Promise<MonthlyRevenue[]> {
    throw new Error('ApiAccountingService.getMonthlyRevenues() non implémenté');
  }

  async getUrssafPeriods(_year: number): Promise<UrssafPeriod[]> {
    throw new Error('ApiAccountingService.getUrssafPeriods() non implémenté');
  }

  async markDeclared(_periodId: string): Promise<UrssafPeriod> {
    throw new Error('ApiAccountingService.markDeclared() non implémenté');
  }

  async markPaid(_periodId: string): Promise<UrssafPeriod> {
    throw new Error('ApiAccountingService.markPaid() non implémenté');
  }

  exportCsv(_year: number): string {
    throw new Error('ApiAccountingService.exportCsv() non implémenté');
  }
}
