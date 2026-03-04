import type { IInvoiceService, CreateInvoicePayload } from '../interfaces/IInvoiceService';
import type { Invoice, InvoiceSummary } from '../../types/Invoice';
import { storage } from '../../utils/storage';

const STORAGE_KEY = 'mock_invoices';

const now = new Date();
const y = now.getFullYear();

const SEED_INVOICES: Invoice[] = [
  { id: 'inv-1', number: `INV-${y}-001`, patientId: 'patient-1', patientName: 'Sophie Martin', sessionDate: `${y}-01-15`, amount: 6000, status: 'paid', paymentMethod: 'card', createdAt: `${y}-01-15T10:00:00Z`, paidAt: `${y}-01-15T10:30:00Z` },
  { id: 'inv-2', number: `INV-${y}-002`, patientId: 'patient-2', patientName: 'Lucas Bernard', sessionDate: `${y}-01-22`, amount: 6000, status: 'paid', paymentMethod: 'cash', createdAt: `${y}-01-22T14:00:00Z`, paidAt: `${y}-01-22T14:30:00Z` },
  { id: 'inv-3', number: `INV-${y}-003`, patientId: 'patient-1', patientName: 'Sophie Martin', sessionDate: `${y}-02-05`, amount: 6000, status: 'paid', paymentMethod: 'transfer', createdAt: `${y}-02-05T10:00:00Z`, paidAt: `${y}-02-10T09:00:00Z` },
  { id: 'inv-4', number: `INV-${y}-004`, patientId: 'patient-3', patientName: 'Camille Leroy', sessionDate: `${y}-02-12`, amount: 6000, status: 'overdue', createdAt: `${y}-02-12T11:00:00Z` },
  { id: 'inv-5', number: `INV-${y}-005`, patientId: 'patient-4', patientName: 'Antoine Dubois', sessionDate: `${y}-02-19`, amount: 6000, status: 'paid', paymentMethod: 'cheque', createdAt: `${y}-02-19T15:00:00Z`, paidAt: `${y}-02-22T08:00:00Z` },
  { id: 'inv-6', number: `INV-${y}-006`, patientId: 'patient-2', patientName: 'Lucas Bernard', sessionDate: `${y}-03-05`, amount: 6000, status: 'sent', createdAt: `${y}-03-05T14:00:00Z` },
  { id: 'inv-7', number: `INV-${y}-007`, patientId: 'patient-1', patientName: 'Sophie Martin', sessionDate: `${y}-03-10`, amount: 6000, status: 'draft', createdAt: `${y}-03-10T10:00:00Z` },
];

export class MockInvoiceService implements IInvoiceService {
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private load(): Invoice[] {
    const stored = storage.getJSON<Invoice[]>(STORAGE_KEY);
    if (!stored) {
      storage.setJSON(STORAGE_KEY, SEED_INVOICES);
      return [...SEED_INVOICES];
    }
    return stored;
  }

  private save(invoices: Invoice[]): void {
    storage.setJSON(STORAGE_KEY, invoices);
  }

  private nextNumber(invoices: Invoice[]): string {
    const year = new Date().getFullYear();
    const yearInvoices = invoices.filter(i => i.number.startsWith(`INV-${year}-`));
    const max = yearInvoices.reduce((acc, i) => {
      const n = parseInt(i.number.split('-')[2] ?? '0', 10);
      return n > acc ? n : acc;
    }, 0);
    return `INV-${year}-${String(max + 1).padStart(3, '0')}`;
  }

  async listInvoices(): Promise<Invoice[]> {
    await this.delay(300);
    return this.load().map(i => ({ ...i }));
  }

  async getInvoice(id: string): Promise<Invoice> {
    await this.delay(200);
    const inv = this.load().find(i => i.id === id);
    if (!inv) throw new Error('Facture introuvable');
    return { ...inv };
  }

  async createInvoice(payload: CreateInvoicePayload): Promise<Invoice> {
    await this.delay(350);
    const invoices = this.load();
    const invoice: Invoice = {
      id: crypto.randomUUID(),
      number: this.nextNumber(invoices),
      patientId: payload.patientId,
      patientName: payload.patientName,
      sessionDate: payload.sessionDate,
      amount: payload.amount,
      status: 'draft',
      createdAt: new Date().toISOString(),
    };
    invoices.push(invoice);
    this.save(invoices);
    return { ...invoice };
  }

  async markAsPaid(id: string, paymentMethod: Invoice['paymentMethod']): Promise<Invoice> {
    await this.delay(300);
    const invoices = this.load();
    const idx = invoices.findIndex(i => i.id === id);
    if (idx === -1) throw new Error('Facture introuvable');
    const base = { ...invoices[idx]!, status: 'paid' as const, paidAt: new Date().toISOString() };
    const updated: Invoice = paymentMethod ? { ...base, paymentMethod } : base;
    invoices[idx] = updated;
    this.save(invoices);
    return { ...updated };
  }

  async markAsOverdue(id: string): Promise<Invoice> {
    await this.delay(300);
    const invoices = this.load();
    const idx = invoices.findIndex(i => i.id === id);
    if (idx === -1) throw new Error('Facture introuvable');
    const updated = { ...invoices[idx]!, status: 'overdue' as const };
    invoices[idx] = updated;
    this.save(invoices);
    return { ...updated };
  }

  async getSummary(): Promise<InvoiceSummary> {
    await this.delay(200);
    const invoices = this.load();
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    return {
      totalPaid: invoices.filter(i => i.status === 'paid').reduce((s, i) => s + i.amount, 0),
      totalPending: invoices.filter(i => i.status === 'sent' || i.status === 'draft').reduce((s, i) => s + i.amount, 0),
      totalOverdue: invoices.filter(i => i.status === 'overdue').reduce((s, i) => s + i.amount, 0),
      totalMonth: invoices
        .filter(i => {
          const d = new Date(i.sessionDate);
          return i.status === 'paid' && d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        })
        .reduce((s, i) => s + i.amount, 0),
    };
  }
}
