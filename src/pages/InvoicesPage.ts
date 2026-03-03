import invoicesTemplate from '../templates/invoices.html?raw';
import { services } from '../services/index';
import { authStore } from '../store/authStore';
import { qs, qsAll } from '../utils/dom';
import type { Invoice } from '../types/Invoice';

type StatusFilter = 'all' | Invoice['status'];

const STATUS_LABELS: Record<Invoice['status'], string> = {
  draft:   '<span class="badge badge-ghost badge-sm">Brouillon</span>',
  sent:    '<span class="badge badge-warning badge-sm">Envoyée</span>',
  paid:    '<span class="badge badge-success badge-sm">Payée</span>',
  overdue: '<span class="badge badge-error badge-sm">En retard</span>',
};

const PAYMENT_LABELS: Record<string, string> = {
  cash: 'Espèces', card: 'Carte', transfer: 'Virement', cheque: 'Chèque',
};

function formatEuros(cents: number): string {
  return `${(cents / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €`;
}

export class InvoicesPage {
  private outlet: HTMLElement;
  private currentFilter: StatusFilter = 'all';
  private allInvoices: Invoice[] = [];

  constructor(outletSelector: string) {
    this.outlet = qs<HTMLElement>(outletSelector);
  }

  mount(): void {
    this.outlet.innerHTML = invoicesTemplate;
    void this.loadPatientOptions();
    this.bindEvents();
    void this.loadAll();
  }

  private async loadPatientOptions(): Promise<void> {
    const user = authStore.getUser();
    if (!user) return;
    try {
      const patients = await services.patient.listPatients(user.id);
      const select = qs<HTMLSelectElement>('#inv-patient', this.outlet);
      patients.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.user.id;
        opt.textContent = `${p.user.firstName} ${p.user.lastName}`;
        opt.dataset['name'] = `${p.user.firstName} ${p.user.lastName}`;
        select.appendChild(opt);
      });
    } catch { /* ignore */ }
  }

  private bindEvents(): void {
    qs<HTMLButtonElement>('#open-invoice-modal', this.outlet).addEventListener('click', () => {
      qs<HTMLDialogElement>('#invoice-modal', this.outlet).showModal();
    });

    qs<HTMLButtonElement>('#close-invoice-modal', this.outlet).addEventListener('click', () => {
      qs<HTMLDialogElement>('#invoice-modal', this.outlet).close();
    });

    qs<HTMLFormElement>('#invoice-form', this.outlet).addEventListener('submit', (e) => {
      e.preventDefault();
      void this.handleCreate();
    });

    qs<HTMLButtonElement>('#confirm-payment-btn', this.outlet).addEventListener('click', () => {
      void this.handleConfirmPayment();
    });

    qsAll<HTMLButtonElement>('.filter-btn', this.outlet).forEach(btn => {
      btn.addEventListener('click', () => {
        this.currentFilter = (btn.dataset['filter'] ?? 'all') as StatusFilter;
        qsAll<HTMLButtonElement>('.filter-btn', this.outlet).forEach(b => {
          b.classList.toggle('btn-primary', b === btn);
          b.classList.toggle('btn-ghost', b !== btn);
        });
        this.renderInvoices();
      });
    });
  }

  private async loadAll(): Promise<void> {
    const loading = qs<HTMLElement>('#invoices-loading', this.outlet);
    loading.classList.remove('hidden');

    try {
      const [invoices, summary] = await Promise.all([
        services.invoice.listInvoices(),
        services.invoice.getSummary(),
      ]);

      this.allInvoices = invoices;

      qs<HTMLElement>('#stat-paid', this.outlet).textContent = formatEuros(summary.totalPaid);
      qs<HTMLElement>('#stat-pending', this.outlet).textContent = formatEuros(summary.totalPending);
      qs<HTMLElement>('#stat-overdue', this.outlet).textContent = formatEuros(summary.totalOverdue);
      qs<HTMLElement>('#stat-month', this.outlet).textContent = formatEuros(summary.totalMonth);
    } catch { /* ignore */ } finally {
      loading.classList.add('hidden');
    }

    this.renderInvoices();
  }

  private renderInvoices(): void {
    const filtered = this.currentFilter === 'all'
      ? this.allInvoices
      : this.allInvoices.filter(i => i.status === this.currentFilter);

    const container = qs<HTMLElement>('#invoices-table-container', this.outlet);
    const empty = qs<HTMLElement>('#invoices-empty', this.outlet);
    const tbody = qs<HTMLElement>('#invoices-table-body', this.outlet);

    if (filtered.length === 0) {
      container.classList.add('hidden');
      empty.classList.remove('hidden');
      return;
    }

    container.classList.remove('hidden');
    empty.classList.add('hidden');

    tbody.innerHTML = filtered
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(i => this.renderRow(i))
      .join('');

    tbody.querySelectorAll<HTMLButtonElement>('[data-pay-invoice]').forEach(btn => {
      btn.addEventListener('click', () => {
        qs<HTMLInputElement>('#payment-invoice-id', this.outlet).value = btn.dataset['payInvoice'] ?? '';
        // reset radio
        this.outlet.querySelectorAll<HTMLInputElement>('input[name="payment-method"]').forEach(r => { r.checked = false; });
        qs<HTMLDialogElement>('#payment-modal', this.outlet).showModal();
      });
    });
  }

  private renderRow(inv: Invoice): string {
    const date = new Date(inv.sessionDate).toLocaleDateString('fr-FR');
    const payBtn = (inv.status === 'sent' || inv.status === 'draft' || inv.status === 'overdue')
      ? `<button data-pay-invoice="${inv.id}" class="btn btn-success btn-xs">Marquer payée</button>`
      : (inv.paymentMethod ? `<span class="text-xs text-base-content/40">${PAYMENT_LABELS[inv.paymentMethod] ?? ''}</span>` : '');

    return `
      <tr class="hover">
        <td class="font-mono text-sm font-semibold">${inv.number}</td>
        <td class="text-sm">${inv.patientName}</td>
        <td class="text-sm text-base-content/60">${date}</td>
        <td class="text-sm font-semibold">${formatEuros(inv.amount)}</td>
        <td>${STATUS_LABELS[inv.status] ?? ''}</td>
        <td class="text-right">${payBtn}</td>
      </tr>
    `;
  }

  private async handleCreate(): Promise<void> {
    const btn = qs<HTMLButtonElement>('#invoice-submit', this.outlet);
    btn.classList.add('loading');
    btn.disabled = true;

    try {
      const select = qs<HTMLSelectElement>('#inv-patient', this.outlet);
      const patientId = select.value;
      const selectedOpt = select.selectedOptions[0];
      const patientName = selectedOpt?.dataset['name'] ?? '';
      const sessionDate = qs<HTMLInputElement>('#inv-date', this.outlet).value;
      const amountStr = qs<HTMLInputElement>('#inv-amount', this.outlet).value;
      const amount = Math.round(parseFloat(amountStr) * 100);

      if (!patientId || !sessionDate || isNaN(amount)) return;

      await services.invoice.createInvoice({ patientId, patientName, sessionDate, amount });
      qs<HTMLDialogElement>('#invoice-modal', this.outlet).close();
      qs<HTMLFormElement>('#invoice-form', this.outlet).reset();
      await this.loadAll();
    } catch { /* ignore */ } finally {
      btn.classList.remove('loading');
      btn.disabled = false;
    }
  }

  private async handleConfirmPayment(): Promise<void> {
    const invoiceId = qs<HTMLInputElement>('#payment-invoice-id', this.outlet).value;
    const methodInput = this.outlet.querySelector<HTMLInputElement>('input[name="payment-method"]:checked');
    if (!methodInput) return;

    const method = methodInput.value as Invoice['paymentMethod'];
    try {
      await services.invoice.markAsPaid(invoiceId, method);
      qs<HTMLDialogElement>('#payment-modal', this.outlet).close();
      await this.loadAll();
    } catch { /* ignore */ }
  }
}
