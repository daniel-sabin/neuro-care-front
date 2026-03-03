import dashboardTemplate from '../templates/dashboard.html?raw';
import { services } from '../services/index';
import { authStore } from '../store/authStore';
import { qs } from '../utils/dom';

export class DashboardPage {
  private outlet: HTMLElement;

  constructor(outletSelector: string) {
    this.outlet = qs<HTMLElement>(outletSelector);
  }

  mount(): void {
    this.outlet.innerHTML = dashboardTemplate;

    const user = authStore.getUser();
    if (user) {
      qs<HTMLElement>('#dashboard-name', this.outlet).textContent =
        `${user.firstName} ${user.lastName}`;
    }

    void this.loadAppointments();
  }

  private async loadAppointments(): Promise<void> {
    const appointmentsList = qs<HTMLElement>('#dashboard-appointments', this.outlet);
    const now = new Date();
    const today = now.toISOString().slice(0, 10);

    try {
      const data = await services.calendar.getMonthData(now.getFullYear(), now.getMonth());
      const upcoming = data.appointments
        .filter(a => a.status === 'confirmed' && a.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date));

      if (upcoming.length === 0) {
        appointmentsList.innerHTML = `<p class="text-base-content/50 text-sm">Aucun rendez-vous à venir.</p>`;
        return;
      }

      appointmentsList.innerHTML = upcoming.map(appt => `
        <div class="card bg-base-200 p-4">
          <p class="font-semibold text-sm">
            ${new Date(appt.date + 'T00:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <p class="text-sm text-base-content/60 mt-0.5">
            ${String(appt.startHour).padStart(2, '0')}:00 – ${String(appt.endHour).padStart(2, '0')}:00
          </p>
        </div>
      `).join('');
    } catch {
      appointmentsList.innerHTML = `<p class="text-base-content/50 text-sm">Impossible de charger les rendez-vous.</p>`;
    }
  }
}
