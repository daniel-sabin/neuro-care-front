import type { IAccountingService } from '../interfaces/IAccountingService';
import type { UrssafPeriod, MonthlyRevenue } from '../../types/Accounting';
import type { Invoice } from '../../types/Invoice';
import { storage } from '../../utils/storage';

const STORAGE_KEY_PERIODS = 'mock_urssaf_periods';
const STORAGE_KEY_INVOICES = 'mock_invoices';
const URSSAF_RATE = 0.222;

export class MockAccountingService implements IAccountingService {
  private loadInvoices(): Invoice[] {
    return storage.getJSON<Invoice[]>(STORAGE_KEY_INVOICES) ?? [];
  }

  private loadPeriods(): UrssafPeriod[] {
    return storage.getJSON<UrssafPeriod[]>(STORAGE_KEY_PERIODS) ?? [];
  }

  private savePeriods(periods: UrssafPeriod[]): void {
    storage.setJSON(STORAGE_KEY_PERIODS, periods);
  }

  private getOrCreatePeriods(year: number, invoices: Invoice[]): UrssafPeriod[] {
    const stored = this.loadPeriods().filter(p => p.year === year);
    const periods: UrssafPeriod[] = [1, 2, 3, 4].map(q => {
      const existing = stored.find(p => p.period === q);
      if (existing) return existing;

      // Calculer le CA du trimestre depuis les factures payées
      const revenue = invoices
        .filter(i => {
          if (i.status !== 'paid' || !i.paidAt) return false;
          const month = new Date(i.paidAt).getMonth() + 1; // 1-12
          const iYear = new Date(i.paidAt).getFullYear();
          const quarter = Math.ceil(month / 3);
          return iYear === year && quarter === q;
        })
        .reduce((s, i) => s + i.amount, 0);

      return {
        id: `urssaf-${year}-q${q}`,
        year,
        period: q,
        periodType: 'quarterly',
        revenue,
        estimatedCotisations: Math.round(revenue * URSSAF_RATE),
        status: 'pending',
      };
    });

    return periods;
  }

  async getMonthlyRevenues(year: number): Promise<MonthlyRevenue[]> {
    const invoices = this.loadInvoices();
    return Array.from({ length: 12 }, (_, i) => {
      const month = i + 1;
      const monthInvoices = invoices.filter(inv => {
        if (inv.status !== 'paid' || !inv.paidAt) return false;
        const d = new Date(inv.paidAt);
        return d.getFullYear() === year && d.getMonth() + 1 === month;
      });
      return {
        year,
        month,
        revenue: monthInvoices.reduce((s, inv) => s + inv.amount, 0),
        sessionCount: monthInvoices.length,
      };
    });
  }

  async getUrssafPeriods(year: number): Promise<UrssafPeriod[]> {
    const invoices = this.loadInvoices();
    const periods = this.getOrCreatePeriods(year, invoices);
    // Persist so status changes survive
    const all = this.loadPeriods().filter(p => p.year !== year);
    this.savePeriods([...all, ...periods]);
    return periods.map(p => ({ ...p }));
  }

  async markDeclared(periodId: string): Promise<UrssafPeriod> {
    const periods = this.loadPeriods();
    const idx = periods.findIndex(p => p.id === periodId);
    if (idx === -1) throw new Error('Période introuvable');
    const updated = { ...periods[idx]!, status: 'declared' as const, declaredAt: new Date().toISOString() };
    periods[idx] = updated;
    this.savePeriods(periods);
    return { ...updated };
  }

  async markPaid(periodId: string): Promise<UrssafPeriod> {
    const periods = this.loadPeriods();
    const idx = periods.findIndex(p => p.id === periodId);
    if (idx === -1) throw new Error('Période introuvable');
    const updated = { ...periods[idx]!, status: 'paid' as const };
    periods[idx] = updated;
    this.savePeriods(periods);
    return { ...updated };
  }

  exportCsv(year: number): string {
    const invoices = this.loadInvoices().filter(i => {
      if (i.status !== 'paid' || !i.paidAt) return false;
      return new Date(i.paidAt).getFullYear() === year;
    });

    const header = 'Date encaissement;Patient;Montant (€);Mode de paiement;N° facture\n';
    const rows = invoices
      .sort((a, b) => (a.paidAt ?? '') < (b.paidAt ?? '') ? -1 : 1)
      .map(i => {
        const date = new Date(i.paidAt!).toLocaleDateString('fr-FR');
        const amount = (i.amount / 100).toFixed(2).replace('.', ',');
        const mode: Record<string, string> = { cash: 'Espèces', card: 'Carte', transfer: 'Virement', cheque: 'Chèque' };
        return `${date};${i.patientName};${amount};${mode[i.paymentMethod ?? ''] ?? ''};${i.number}`;
      })
      .join('\n');

    return header + rows;
  }
}
