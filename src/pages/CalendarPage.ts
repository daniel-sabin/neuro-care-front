import calendarTemplate from '../templates/calendar.html?raw';
import { services } from '../services/index';
import { qs } from '../utils/dom';
import type { MonthData } from '../types/Calendar';

export class CalendarPage {
  private outlet: HTMLElement;
  private currentYear: number;
  private currentMonth: number; // 0-based
  private monthData: MonthData | null = null;
  private selectedDate: string | null = null;
  private selectedItemId: string | null = null;
  private selectedItemType: 'slot' | 'appointment' | null = null;

  constructor(outletSelector: string) {
    this.outlet = qs<HTMLElement>(outletSelector);
    const now = new Date();
    this.currentYear = now.getFullYear();
    this.currentMonth = now.getMonth();
  }

  mount(): void {
    this.outlet.innerHTML = calendarTemplate;
    this.bindStaticEvents();
    this.populateHourSelect();
    void this.loadMonth();
  }

  // ─── Data loading ───────────────────────────────────────────────────────────

  private async loadMonth(): Promise<void> {
    this.showLoading();
    try {
      this.monthData = await services.calendar.getMonthData(
        this.currentYear,
        this.currentMonth,
      );
      this.renderHeader();
      this.renderGrid();
      this.showContent();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erreur de chargement';
      qs<HTMLElement>('#cal-error-msg', this.outlet).textContent = msg;
      this.showError();
    }
  }

  // ─── Render ─────────────────────────────────────────────────────────────────

  private renderHeader(): void {
    const label = new Date(this.currentYear, this.currentMonth, 1)
      .toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    qs<HTMLElement>('#cal-month-title', this.outlet).textContent =
      label.charAt(0).toUpperCase() + label.slice(1);
  }

  private renderGrid(): void {
    const grid = qs<HTMLElement>('#cal-grid', this.outlet);
    grid.innerHTML = '';

    const data = this.monthData;
    if (!data) return;

    const today = new Date();
    const todayISO = this.toISO(
      today.getFullYear(),
      today.getMonth() + 1,
      today.getDate(),
    );

    const firstDay = new Date(this.currentYear, this.currentMonth, 1);
    const leadingBlanks = (firstDay.getDay() + 6) % 7; // lundi = 0
    const daysInMonth = new Date(this.currentYear, this.currentMonth + 1, 0).getDate();

    // Cellules vides au début
    for (let i = 0; i < leadingBlanks; i++) {
      const blank = document.createElement('div');
      blank.setAttribute('aria-hidden', 'true');
      grid.appendChild(blank);
    }

    // Cellules de jours
    for (let day = 1; day <= daysInMonth; day++) {
      const isoDate = this.toISO(this.currentYear, this.currentMonth + 1, day);
      const daySlots = data.slots.filter(s => s.date === isoDate);
      const dayAppts = data.appointments.filter(
        a => a.date === isoDate && a.status === 'confirmed',
      );

      const cell = document.createElement('div');
      cell.className = [
        'cal-day rounded-xl p-1.5 min-h-[72px] sm:min-h-[88px]',
        'border border-base-200 transition-colors',
      ].join(' ');
      cell.dataset['date'] = isoDate;

      const isPast = isoDate < todayISO;
      const isToday = isoDate === todayISO;

      if (isToday) {
        cell.classList.add('ring-2', 'ring-primary', 'ring-offset-1', 'bg-primary/5');
      } else if (isPast) {
        cell.classList.add('opacity-40', 'cursor-not-allowed', 'pointer-events-none', 'bg-base-100');
      } else {
        cell.classList.add('bg-base-100', 'hover:bg-base-200', 'cursor-pointer');
      }

      // Numéro du jour
      const dayNum = document.createElement('span');
      dayNum.className = 'text-xs font-semibold text-base-content/60 block mb-1 text-right pr-0.5';
      dayNum.textContent = String(day);
      cell.appendChild(dayNum);

      // Chips disponibilités
      for (const slot of daySlots) {
        const chip = document.createElement('span');
        chip.className = 'badge badge-accent badge-sm w-full justify-start truncate block mb-0.5 text-left';
        chip.dataset['slotId'] = slot.id;
        chip.textContent = `${String(slot.startHour).padStart(2, '0')}:00`;
        chip.style.cursor = 'pointer';
        cell.appendChild(chip);
      }

      // Chips rendez-vous
      for (const appt of dayAppts) {
        const chip = document.createElement('span');
        chip.className = 'badge badge-primary badge-sm w-full justify-start truncate block mb-0.5 text-left';
        chip.dataset['apptId'] = appt.id;
        const name = appt.patientName.split(' ')[0] ?? appt.patientName;
        chip.textContent = `${String(appt.startHour).padStart(2, '0')}:00 ${name}`;
        chip.style.cursor = 'pointer';
        cell.appendChild(chip);
      }

      grid.appendChild(cell);
    }

    // Délégation d'événements sur la grille
    grid.addEventListener('click', (e) => this.handleGridClick(e));
  }

  private handleGridClick(e: Event): void {
    const target = e.target as Element;

    const slotChip = target.closest<HTMLElement>('[data-slot-id]');
    if (slotChip) {
      const id = slotChip.dataset['slotId'];
      if (id) { this.openDetailModal('slot', id); }
      return;
    }

    const apptChip = target.closest<HTMLElement>('[data-appt-id]');
    if (apptChip) {
      const id = apptChip.dataset['apptId'];
      if (id) { this.openDetailModal('appointment', id); }
      return;
    }

    const dayCell = target.closest<HTMLElement>('[data-date]');
    if (dayCell) {
      const date = dayCell.dataset['date'];
      if (date) { this.openAddSlotModal(date); }
    }
  }

  // ─── Modal : ajouter une disponibilité ──────────────────────────────────────

  private openAddSlotModal(date: string): void {
    this.selectedDate = date;
    const parts = date.split('-');
    const y = Number(parts[0]);
    const m = Number(parts[1]) - 1;
    const d = Number(parts[2]);
    const label = new Date(y, m, d).toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    qs<HTMLElement>('#modal-add-date-label', this.outlet).textContent = label;
    // Reset select to first option
    qs<HTMLSelectElement>('#modal-add-hour', this.outlet).selectedIndex = 0;
    qs<HTMLElement>('#modal-add-slot', this.outlet).classList.add('modal-open');
  }

  private closeAddSlotModal(): void {
    qs<HTMLElement>('#modal-add-slot', this.outlet).classList.remove('modal-open');
    this.selectedDate = null;
  }

  private async handleConfirmAddSlot(): Promise<void> {
    if (!this.selectedDate) return;
    const select = qs<HTMLSelectElement>('#modal-add-hour', this.outlet);
    const startHour = parseInt(select.value, 10);
    if (isNaN(startHour)) return;

    const btn = qs<HTMLButtonElement>('#modal-add-confirm', this.outlet);
    btn.classList.add('loading');
    btn.disabled = true;

    try {
      await services.calendar.addAvailabilitySlot({
        date: this.selectedDate,
        startHour,
        endHour: startHour + 1,
      });
      this.closeAddSlotModal();
      await this.loadMonth();
    } finally {
      btn.classList.remove('loading');
      btn.disabled = false;
    }
  }

  // ─── Modal : détail ─────────────────────────────────────────────────────────

  private openDetailModal(type: 'slot' | 'appointment', id: string): void {
    this.selectedItemType = type;
    this.selectedItemId = id;

    const titleEl = qs<HTMLElement>('#modal-detail-title', this.outlet);
    const timeEl = qs<HTMLElement>('#modal-detail-time', this.outlet);
    const patientEl = qs<HTMLElement>('#modal-detail-patient', this.outlet);
    const cancelledBadge = qs<HTMLElement>('#modal-detail-cancelled-badge', this.outlet);
    const deleteBtn = qs<HTMLButtonElement>('#modal-detail-delete', this.outlet);

    if (type === 'slot') {
      const slot = this.monthData?.slots.find(s => s.id === id);
      if (!slot) return;
      titleEl.textContent = 'Disponibilité';
      timeEl.textContent = `${pad(slot.startHour)}:00 – ${pad(slot.endHour)}:00`;
      patientEl.classList.add('hidden');
      cancelledBadge.classList.add('hidden');
      deleteBtn.textContent = 'Supprimer';
      deleteBtn.disabled = false;
    } else {
      const appt = this.monthData?.appointments.find(a => a.id === id);
      if (!appt) return;
      titleEl.textContent = 'Rendez-vous';
      timeEl.textContent = `${pad(appt.startHour)}:00 – ${pad(appt.endHour)}:00`;
      patientEl.textContent = appt.patientName;
      patientEl.classList.remove('hidden');
      deleteBtn.textContent = 'Annuler le RDV';
      if (appt.status === 'cancelled') {
        cancelledBadge.classList.remove('hidden');
        deleteBtn.disabled = true;
      } else {
        cancelledBadge.classList.add('hidden');
        deleteBtn.disabled = false;
      }
    }

    qs<HTMLElement>('#modal-detail', this.outlet).classList.add('modal-open');
  }

  private closeDetailModal(): void {
    qs<HTMLElement>('#modal-detail', this.outlet).classList.remove('modal-open');
    this.selectedItemId = null;
    this.selectedItemType = null;
  }

  private async handleDetailDelete(): Promise<void> {
    if (!this.selectedItemId || !this.selectedItemType) return;
    const btn = qs<HTMLButtonElement>('#modal-detail-delete', this.outlet);
    btn.classList.add('loading');
    btn.disabled = true;

    try {
      if (this.selectedItemType === 'slot') {
        await services.calendar.deleteAvailabilitySlot(this.selectedItemId);
      } else {
        await services.calendar.cancelAppointment(this.selectedItemId);
      }
      this.closeDetailModal();
      await this.loadMonth();
    } finally {
      btn.classList.remove('loading');
      btn.disabled = false;
    }
  }

  // ─── Navigation mois ────────────────────────────────────────────────────────

  private async changeMonth(delta: -1 | 1): Promise<void> {
    this.currentMonth += delta;
    if (this.currentMonth < 0) {
      this.currentMonth = 11;
      this.currentYear -= 1;
    } else if (this.currentMonth > 11) {
      this.currentMonth = 0;
      this.currentYear += 1;
    }
    await this.loadMonth();
  }

  // ─── Helpers ────────────────────────────────────────────────────────────────

  private bindStaticEvents(): void {
    qs<HTMLButtonElement>('#cal-prev', this.outlet)
      .addEventListener('click', () => void this.changeMonth(-1));
    qs<HTMLButtonElement>('#cal-next', this.outlet)
      .addEventListener('click', () => void this.changeMonth(1));

    qs<HTMLButtonElement>('#modal-add-cancel', this.outlet)
      .addEventListener('click', () => this.closeAddSlotModal());
    qs<HTMLButtonElement>('#modal-add-backdrop', this.outlet)
      .addEventListener('click', () => this.closeAddSlotModal());
    qs<HTMLButtonElement>('#modal-add-confirm', this.outlet)
      .addEventListener('click', () => void this.handleConfirmAddSlot());

    qs<HTMLButtonElement>('#modal-detail-close', this.outlet)
      .addEventListener('click', () => this.closeDetailModal());
    qs<HTMLButtonElement>('#modal-detail-backdrop', this.outlet)
      .addEventListener('click', () => this.closeDetailModal());
    qs<HTMLButtonElement>('#modal-detail-delete', this.outlet)
      .addEventListener('click', () => void this.handleDetailDelete());
  }

  private populateHourSelect(): void {
    const select = qs<HTMLSelectElement>('#modal-add-hour', this.outlet);
    for (let h = 8; h <= 19; h++) {
      const opt = document.createElement('option');
      opt.value = String(h);
      opt.textContent = `${pad(h)}:00 – ${pad(h + 1)}:00`;
      select.appendChild(opt);
    }
  }

  private toISO(year: number, month: number, day: number): string {
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  private showLoading(): void {
    qs<HTMLElement>('#cal-loading', this.outlet).classList.remove('hidden');
    qs<HTMLElement>('#cal-content', this.outlet).classList.add('hidden');
    qs<HTMLElement>('#cal-error', this.outlet).classList.add('hidden');
  }

  private showContent(): void {
    qs<HTMLElement>('#cal-loading', this.outlet).classList.add('hidden');
    qs<HTMLElement>('#cal-content', this.outlet).classList.remove('hidden');
    qs<HTMLElement>('#cal-error', this.outlet).classList.add('hidden');
  }

  private showError(): void {
    qs<HTMLElement>('#cal-loading', this.outlet).classList.add('hidden');
    qs<HTMLElement>('#cal-content', this.outlet).classList.add('hidden');
    qs<HTMLElement>('#cal-error', this.outlet).classList.remove('hidden');
  }
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}
