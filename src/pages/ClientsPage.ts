import clientsTemplate from '../templates/clients.html?raw';
import { services } from '../services/index';
import { authStore } from '../store/authStore';
import { router } from '../router/router';
import { qs, qsAll } from '../utils/dom';
import type { PatientWithProfile } from '../services/interfaces/IPatientService';

type StatusFilter = 'all' | 'actif' | 'en_pause' | 'archivé';

export class ClientsPage {
  private outlet: HTMLElement;
  private currentFilter: StatusFilter = 'all';
  private allPatients: PatientWithProfile[] = [];

  constructor(outletSelector: string) {
    this.outlet = qs<HTMLElement>(outletSelector);
  }

  mount(): void {
    this.outlet.innerHTML = clientsTemplate;
    this.bindEvents();
    void this.loadPatients();
  }

  private bindEvents(): void {
    qs<HTMLButtonElement>('#open-invite-modal', this.outlet).addEventListener('click', () => {
      qs<HTMLDialogElement>('#invite-modal', this.outlet).showModal();
    });

    qs<HTMLButtonElement>('#close-invite-modal', this.outlet).addEventListener('click', () => {
      qs<HTMLDialogElement>('#invite-modal', this.outlet).close();
    });

    qs<HTMLFormElement>('#invite-form', this.outlet).addEventListener('submit', (e) => {
      e.preventDefault();
      void this.handleInviteSubmit();
    });

    qs<HTMLButtonElement>('#invite-copy-btn', this.outlet).addEventListener('click', () => {
      void this.handleCopy();
    });

    qsAll<HTMLButtonElement>('.filter-btn', this.outlet).forEach(btn => {
      btn.addEventListener('click', () => {
        this.currentFilter = (btn.dataset['filter'] ?? 'all') as StatusFilter;
        qsAll<HTMLButtonElement>('.filter-btn', this.outlet).forEach(b => {
          b.classList.toggle('btn-primary', b === btn);
          b.classList.toggle('btn-ghost', b !== btn);
        });
        this.renderPatients();
      });
    });
  }

  private async loadPatients(): Promise<void> {
    const user = authStore.getUser();
    if (!user) return;

    const loading = qs<HTMLElement>('#patients-loading', this.outlet);
    loading.classList.remove('hidden');

    try {
      this.allPatients = await services.patient.listPatients(user.id);
    } catch {
      // ignore
    } finally {
      loading.classList.add('hidden');
    }

    this.renderPatients();
  }

  private renderPatients(): void {
    const filtered = this.currentFilter === 'all'
      ? this.allPatients
      : this.allPatients.filter(p => p.profile.status === this.currentFilter);

    const tableContainer = qs<HTMLElement>('#patients-table-container', this.outlet);
    const empty = qs<HTMLElement>('#patients-empty', this.outlet);
    const tbody = qs<HTMLElement>('#patients-table-body', this.outlet);

    if (filtered.length === 0) {
      tableContainer.classList.add('hidden');
      empty.classList.remove('hidden');
      return;
    }

    tableContainer.classList.remove('hidden');
    empty.classList.add('hidden');
    tbody.innerHTML = filtered.map(p => this.renderRow(p)).join('');

    tbody.querySelectorAll<HTMLButtonElement>('[data-patient-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        router.navigate(`/patients/${btn.dataset['patientId'] ?? ''}`);
      });
    });
  }

  private renderRow(p: PatientWithProfile): string {
    const statusLabels: Record<string, string> = {
      actif: '<span class="badge badge-success badge-sm">Actif</span>',
      en_pause: '<span class="badge badge-warning badge-sm">En pause</span>',
      archivé: '<span class="badge badge-ghost badge-sm">Archivé</span>',
    };

    const name = `${p.user.firstName} ${p.user.lastName}`;
    const motif = p.profile.consultationReason
      ? `<span class="text-base-content/60">${p.profile.consultationReason.slice(0, 50)}${p.profile.consultationReason.length > 50 ? '…' : ''}</span>`
      : '<span class="text-base-content/30 italic">—</span>';
    const since = new Date(p.profile.startDate).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    const status = statusLabels[p.profile.status] ?? '';

    return `
      <tr class="hover">
        <td>
          <div class="flex items-center gap-3">
            <div class="avatar placeholder">
              <div class="bg-primary/10 text-primary rounded-full w-9 h-9 flex items-center justify-center">
                <span class="text-xs font-bold">${p.user.firstName[0] ?? ''}${p.user.lastName[0] ?? ''}</span>
              </div>
            </div>
            <div>
              <p class="font-semibold text-sm">${name}</p>
              <p class="text-xs text-base-content/40">${p.user.email}</p>
            </div>
          </div>
        </td>
        <td class="text-sm max-w-xs">${motif}</td>
        <td>${status}</td>
        <td class="text-sm text-base-content/50">${since}</td>
        <td>
          <button data-patient-id="${p.user.id}" class="btn btn-ghost btn-xs">Voir la fiche →</button>
        </td>
      </tr>
    `;
  }

  private async handleInviteSubmit(): Promise<void> {
    const emailInput = qs<HTMLInputElement>('#invite-email', this.outlet);
    const firstNameInput = qs<HTMLInputElement>('#invite-firstname', this.outlet);
    const lastNameInput = qs<HTMLInputElement>('#invite-lastname', this.outlet);
    const submitBtn = qs<HTMLButtonElement>('#invite-submit', this.outlet);
    const errorBox = qs<HTMLElement>('#invite-error', this.outlet);
    const linkBox = qs<HTMLElement>('#invite-link-box', this.outlet);
    const linkInput = qs<HTMLInputElement>('#invite-link-input', this.outlet);

    submitBtn.classList.add('loading');
    submitBtn.disabled = true;
    errorBox.classList.add('hidden');
    linkBox.classList.add('hidden');

    try {
      const firstName = firstNameInput.value.trim();
      const lastName = lastNameInput.value.trim();
      const inv = await services.invitation.createInvitation({
        email: emailInput.value.trim(),
        ...(firstName && { firstName }),
        ...(lastName && { lastName }),
      });

      const link = `${window.location.origin}/invite?token=${inv.token}`;
      linkInput.value = link;
      linkBox.classList.remove('hidden');

      emailInput.value = '';
      firstNameInput.value = '';
      lastNameInput.value = '';
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Erreur lors de la création de l'invitation";
      qs<HTMLElement>('#invite-error-msg', this.outlet).textContent = message;
      errorBox.classList.remove('hidden');
    } finally {
      submitBtn.classList.remove('loading');
      submitBtn.disabled = false;
    }
  }

  private async handleCopy(): Promise<void> {
    const linkInput = qs<HTMLInputElement>('#invite-link-input', this.outlet);
    const copyBtn = qs<HTMLButtonElement>('#invite-copy-btn', this.outlet);

    try {
      await navigator.clipboard.writeText(linkInput.value);
      copyBtn.textContent = 'Copié !';
      setTimeout(() => { copyBtn.textContent = 'Copier'; }, 2000);
    } catch {
      linkInput.select();
    }
  }
}
