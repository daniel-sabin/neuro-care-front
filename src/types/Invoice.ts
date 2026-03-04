export interface Invoice {
  id: string;
  number: string; // INV-2026-001
  patientId: string;
  patientName: string;
  sessionDate: string; // YYYY-MM-DD
  amount: number; // en centimes
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  paymentMethod?: 'cash' | 'card' | 'transfer' | 'cheque';
  createdAt: string;
  paidAt?: string;
}

export interface InvoiceSummary {
  totalPaid: number;
  totalPending: number;
  totalOverdue: number;
  totalMonth: number;
}
