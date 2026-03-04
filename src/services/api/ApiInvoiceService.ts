import type { IInvoiceService, CreateInvoicePayload } from '../interfaces/IInvoiceService';
import type { Invoice, InvoiceSummary } from '../../types/Invoice';

// TODO: Implémenter quand l'API back-end sera disponible
export class ApiInvoiceService implements IInvoiceService {
  constructor(private readonly baseUrl: string) {}

  async listInvoices(): Promise<Invoice[]> {
    throw new Error('ApiInvoiceService.listInvoices() non implémenté');
  }

  async getInvoice(_id: string): Promise<Invoice> {
    throw new Error('ApiInvoiceService.getInvoice() non implémenté');
  }

  async createInvoice(_payload: CreateInvoicePayload): Promise<Invoice> {
    throw new Error('ApiInvoiceService.createInvoice() non implémenté');
  }

  async markAsPaid(_id: string, _paymentMethod: Invoice['paymentMethod']): Promise<Invoice> {
    throw new Error('ApiInvoiceService.markAsPaid() non implémenté');
  }

  async markAsOverdue(_id: string): Promise<Invoice> {
    throw new Error('ApiInvoiceService.markAsOverdue() non implémenté');
  }

  async getSummary(): Promise<InvoiceSummary> {
    throw new Error('ApiInvoiceService.getSummary() non implémenté');
  }
}
