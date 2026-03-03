import clientsTemplate from '../templates/clients.html?raw';
import { services } from '../services/index';
import { authStore } from '../store/authStore';
import { qs } from '../utils/dom';
import type { Invitation } from '../types/Invitation';

export class ClientsPage {
  private outlet: HTMLElement;

  constructor(outletSelector: string) {
    this.outlet = qs<HTMLElement>(outletSelector);
  }

  mount(): void {
    this.outlet.innerHTML = clientsTemplate;
    this.bindEvents();
    void this.loadInvitations();
  }

  private bindEvents(): void {
    qs<HTMLFormElement>('#invite-form', this.outlet).addEventListener('submit', (e) => {
      e.preventDefault();
      void this.handleInviteSubmit();
    });

    qs<HTMLButtonElement>('#invite-copy-btn', this.outlet).addEventListener('click', () => {
      void this.handleCopy();
    });
  }

  private async loadInvitations(): Promise<void> {
    const user = authStore.getUser();
    if (!user) return;

    const loading = qs<HTMLElement>('#clients-loading', this.outlet);
    const tableBody = qs<HTMLElement>('#clients-table-body', this.outlet);
    const empty = qs<HTMLElement>('#clients-empty', this.outlet);

    loading.classList.remove('hidden');
    tableBody.innerHTML = '';
    empty.classList.add('hidden');

    try {
      const invitations = await services.invitation.listInvitations(user.id);
      loading.classList.add('hidden');

      if (invitations.length === 0) {
        empty.classList.remove('hidden');
        return;
      }

      tableBody.innerHTML = invitations
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(inv => this.renderRow(inv))
        .join('');
    } catch {
      loading.classList.add('hidden');
    }
  }

  private renderRow(inv: Invitation): string {
    let statusBadge: string;
    if (inv.usedAt !== null) {
      statusBadge = `<span class="badge badge-success badge-sm">Acceptée</span>`;
    } else if (new Date(inv.expiresAt) < new Date()) {
      statusBadge = `<span class="badge badge-ghost badge-sm">Expirée</span>`;
    } else {
      statusBadge = `<span class="badge badge-warning badge-sm">En attente</span>`;
    }

    const name = [inv.firstName, inv.lastName].filter(Boolean).join(' ') || '—';
    const date = new Date(inv.createdAt).toLocaleDateString('fr-FR');

    return `
      <tr>
        <td class="text-sm">${name}</td>
        <td class="text-sm">${inv.email}</td>
        <td>${statusBadge}</td>
        <td class="text-sm text-base-content/50">${date}</td>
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

      void this.loadInvitations();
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
      setTimeout(() => {
        copyBtn.textContent = 'Copier';
      }, 2000);
    } catch {
      // Fallback: select the input text
      linkInput.select();
    }
  }
}
