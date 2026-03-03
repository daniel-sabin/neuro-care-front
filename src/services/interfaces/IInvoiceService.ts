import type { Invoice, InvoiceSummary } from '../../types/Invoice';

export interface CreateInvoicePayload {
  patientId: string;
  patientName: string;
  sessionDate: string;
  amount: number; // en centimes
}

export interface IInvoiceService {
  listInvoices(): Promise<Invoice[]>;
  getInvoice(id: string): Promise<Invoice>;
  createInvoice(payload: CreateInvoicePayload): Promise<Invoice>;
  markAsPaid(id: string, paymentMethod: Invoice['paymentMethod']): Promise<Invoice>;
  markAsOverdue(id: string): Promise<Invoice>;
  getSummary(): Promise<InvoiceSummary>;
}
