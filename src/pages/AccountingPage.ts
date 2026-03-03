import accountingTemplate from '../templates/accounting.html?raw';
import { services } from '../services/index';
import { qs } from '../utils/dom';
import type { UrssafPeriod, MonthlyRevenue } from '../types/Accounting';

const MONTHS_FR = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
const QUARTER_LABELS = ['', 'T1 (Jan–Mar)', 'T2 (Avr–Juin)', 'T3 (Juil–Sep)', 'T4 (Oct–Déc)'];

function formatEuros(cents: number): string {
  return `${(cents / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €`;
}

export class AccountingPage {
  private outlet: HTMLElement;
  private selectedYear: number = new Date().getFullYear();

  constructor(outletSelector: string) {
    this.outlet = qs<HTMLElement>(outletSelector);
  }

  mount(): void {
    this.outlet.innerHTML = accountingTemplate;
    this.initYearSelect();
    this.bindEvents();
    void this.loadYear(this.selectedYear);
  }

  private initYearSelect(): void {
    const select = qs<HTMLSelectElement>('#year-select', this.outlet);
    const currentYear = new Date().getFullYear();
    for (let y = currentYear; y >= currentYear - 3; y--) {
      const opt = document.createElement('option');
      opt.value = String(y);
      opt.textContent = String(y);
      if (y === this.selectedYear) opt.selected = true;
      select.appendChild(opt);
    }
  }

  private bindEvents(): void {
    qs<HTMLSelectElement>('#year-select', this.outlet).addEventListener('change', (e) => {
      this.selectedYear = parseInt((e.target as HTMLSelectElement).value, 10);
      void this.loadYear(this.selectedYear);
    });

    qs<HTMLButtonElement>('#export-csv-btn', this.outlet).addEventListener('click', () => {
      this.handleExportCsv();
    });
  }

  private async loadYear(year: number): Promise<void> {
    qs<HTMLElement>('#urssaf-loading', this.outlet).classList.remove('hidden');

    const [revenues, periods] = await Promise.all([
      services.accounting.getMonthlyRevenues(year),
      services.accounting.getUrssafPeriods(year),
    ]);

    qs<HTMLElement>('#urssaf-loading', this.outlet).classList.add('hidden');

    this.renderKpis(revenues, periods);
    this.renderChart(revenues);
    this.renderUrssaf(periods);
  }

  private renderKpis(revenues: MonthlyRevenue[], periods: UrssafPeriod[]): void {
    const totalRevenue = revenues.reduce((s, r) => s + r.revenue, 0);
    const totalSessions = revenues.reduce((s, r) => s + r.sessionCount, 0);
    const totalCotisations = periods.reduce((s, p) => s + p.estimatedCotisations, 0);

    qs<HTMLElement>('#kpi-revenue', this.outlet).textContent = formatEuros(totalRevenue);
    qs<HTMLElement>('#kpi-cotisations', this.outlet).textContent = formatEuros(totalCotisations);
    qs<HTMLElement>('#kpi-sessions', this.outlet).textContent = `${totalSessions} séances`;
  }

  private renderChart(revenues: MonthlyRevenue[]): void {
    const svg = qs<SVGElement>('#revenue-chart', this.outlet);
    const monthsEl = qs<HTMLElement>('#chart-months', this.outlet);

    const maxRevenue = Math.max(...revenues.map(r => r.revenue), 1);
    const width = 600;
    const height = 160;
    const barWidth = 36;
    const gap = (width - barWidth * 12) / 13;

    const bars = revenues.map((r, i) => {
      const barHeight = Math.max((r.revenue / maxRevenue) * (height - 20), r.revenue > 0 ? 4 : 0);
      const x = gap + i * (barWidth + gap);
      const y = height - barHeight;
      const color = r.revenue > 0 ? 'oklch(0.62 0.30 330)' : '#e5e7eb';
      const amountLabel = r.revenue > 0
        ? `<text x="${x + barWidth / 2}" y="${y - 4}" text-anchor="middle" font-size="8" fill="oklch(0.62 0.30 330)" font-weight="600">${(r.revenue / 100).toFixed(0)}€</text>`
        : '';
      return `<rect x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" rx="4" fill="${color}" opacity="0.85"/>` + amountLabel;
    }).join('');

    svg.innerHTML = bars;
    monthsEl.innerHTML = MONTHS_FR.map(m => `<span>${m}</span>`).join('');
  }

  private renderUrssaf(periods: UrssafPeriod[]): void {
    const tbody = qs<HTMLElement>('#urssaf-table-body', this.outlet);

    const statusBadge: Record<string, string> = {
      pending:  '<span class="badge badge-warning badge-sm">À déclarer</span>',
      declared: '<span class="badge badge-info badge-sm">Déclaré</span>',
      paid:     '<span class="badge badge-success badge-sm">Payé</span>',
    };

    tbody.innerHTML = periods.map(p => {
      const actions = p.status === 'pending'
        ? `<button data-action="declare" data-period-id="${p.id}" class="btn btn-xs btn-outline">Marquer déclaré</button>`
        : p.status === 'declared'
        ? `<button data-action="pay" data-period-id="${p.id}" class="btn btn-xs btn-success">Marquer payé</button>`
        : '';

      return `
        <tr>
          <td class="font-semibold text-sm">T${p.period}</td>
          <td class="text-sm text-base-content/60">${QUARTER_LABELS[p.period] ?? ''}</td>
          <td class="text-sm font-semibold">${formatEuros(p.revenue)}</td>
          <td class="text-sm text-warning font-semibold">${formatEuros(p.estimatedCotisations)}</td>
          <td>${statusBadge[p.status] ?? ''}</td>
          <td class="text-right">${actions}</td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => void this.handleUrssafAction(btn));
    });
  }

  private async handleUrssafAction(btn: HTMLButtonElement): Promise<void> {
    const action = btn.dataset['action'];
    const periodId = btn.dataset['periodId'] ?? '';
    btn.classList.add('loading');
    btn.disabled = true;

    try {
      if (action === 'declare') await services.accounting.markDeclared(periodId);
      else if (action === 'pay') await services.accounting.markPaid(periodId);
      void this.loadYear(this.selectedYear);
    } catch {
      btn.classList.remove('loading');
      btn.disabled = false;
    }
  }

  private handleExportCsv(): void {
    const csv = services.accounting.exportCsv(this.selectedYear);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neurocare-${this.selectedYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
