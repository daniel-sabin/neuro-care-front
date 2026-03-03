import type { UrssafPeriod, MonthlyRevenue } from '../../types/Accounting';

export interface IAccountingService {
  getMonthlyRevenues(year: number): Promise<MonthlyRevenue[]>;
  getUrssafPeriods(year: number): Promise<UrssafPeriod[]>;
  markDeclared(periodId: string): Promise<UrssafPeriod>;
  markPaid(periodId: string): Promise<UrssafPeriod>;
  exportCsv(year: number): string; // retourne le contenu CSV en string
}
