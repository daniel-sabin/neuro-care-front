import patientTemplate from '../templates/patient.html?raw';
import { services } from '../services/index';
import { router } from '../router/router';
import { qs } from '../utils/dom';
import type { PatientProfile, SessionNote } from '../types/Patient';
import type { User } from '../types/User';

export class PatientPage {
  private outlet: HTMLElement;
  private patientId: string;
  private user: User | null = null;
  private profile: PatientProfile | null = null;

  constructor(outletSelector: string, patientId: string) {
    this.outlet = qs<HTMLElement>(outletSelector);
    this.patientId = patientId;
  }

  mount(): void {
    this.outlet.innerHTML = patientTemplate;
    this.bindEvents();
    void this.load();
  }

  private bindEvents(): void {
    qs<HTMLButtonElement>('#back-btn', this.outlet).addEventListener('click', () => {
      router.navigate('/clients');
    });

    qs<HTMLButtonElement>('#edit-info-btn', this.outlet).addEventListener('click', () => {
      this.toggleEditMode(true);
    });

    qs<HTMLButtonElement>('#cancel-edit-btn', this.outlet).addEventListener('click', () => {
      this.toggleEditMode(false);
    });

    qs<HTMLFormElement>('#info-form', this.outlet).addEventListener('submit', (e) => {
      e.preventDefault();
      void this.handleSaveInfo();
    });

    qs<HTMLSelectElement>('#status-select', this.outlet).addEventListener('change', (e) => {
      void this.handleStatusChange((e.target as HTMLSelectElement).value as PatientProfile['status']);
    });

    qs<HTMLFormElement>('#note-form', this.outlet).addEventListener('submit', (e) => {
      e.preventDefault();
      void this.handleAddNote();
    });
  }

  private async load(): Promise<void> {
    try {
      const { user, profile } = await services.patient.getPatient(this.patientId);
      this.user = user;
      this.profile = profile;
      this.renderHeader();
      this.renderInfo();
      await this.loadNotes();
    } catch {
      this.outlet.innerHTML = `<div class="p-8"><p class="text-error">Patient introuvable.</p></div>`;
    }
  }

  private renderHeader(): void {
    if (!this.user || !this.profile) return;

    const initials = `${this.user.firstName[0] ?? ''}${this.user.lastName[0] ?? ''}`.toUpperCase();
    qs<HTMLElement>('#patient-initials', this.outlet).textContent = initials;
    qs<HTMLElement>('#patient-name', this.outlet).textContent = `${this.user.firstName} ${this.user.lastName}`;
    qs<HTMLElement>('#patient-email', this.outlet).textContent = this.user.email;

    const statusLabels: Record<string, string> = {
      actif: '<span class="badge badge-success">Actif</span>',
      en_pause: '<span class="badge badge-warning">En pause</span>',
      archivé: '<span class="badge badge-ghost">Archivé</span>',
    };
    qs<HTMLElement>('#patient-status-badge', this.outlet).innerHTML = statusLabels[this.profile.status] ?? '';

    const select = qs<HTMLSelectElement>('#status-select', this.outlet);
    select.value = this.profile.status;

    const since = new Date(this.profile.startDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    qs<HTMLElement>('#recap-since', this.outlet).textContent = since;
    qs<HTMLElement>('#recap-phone', this.outlet).textContent = this.profile.phone ?? '—';
  }

  private renderInfo(): void {
    if (!this.profile) return;

    const empty = (v?: string) => v ? v : '<span class="text-base-content/30 italic">Non renseigné</span>';

    qs<HTMLElement>('#view-phone', this.outlet).innerHTML = empty(this.profile.phone);
    qs<HTMLElement>('#view-address', this.outlet).innerHTML = empty(this.profile.address);
    qs<HTMLElement>('#view-reason', this.outlet).innerHTML = empty(this.profile.consultationReason);

    const birthDate = this.profile.birthDate
      ? new Date(this.profile.birthDate).toLocaleDateString('fr-FR')
      : undefined;
    qs<HTMLElement>('#view-birthdate', this.outlet).innerHTML = empty(birthDate);

    const emergency = this.profile.emergencyContact
      ? `${this.profile.emergencyContact.name} — ${this.profile.emergencyContact.phone}`
      : undefined;
    qs<HTMLElement>('#view-emergency', this.outlet).innerHTML = empty(emergency);

    // Pré-remplir le formulaire d'édition
    qs<HTMLInputElement>('#edit-phone', this.outlet).value = this.profile.phone ?? '';
    qs<HTMLInputElement>('#edit-address', this.outlet).value = this.profile.address ?? '';
    qs<HTMLTextAreaElement>('#edit-reason', this.outlet).value = this.profile.consultationReason ?? '';
    qs<HTMLInputElement>('#edit-birthdate', this.outlet).value = this.profile.birthDate ?? '';
    qs<HTMLInputElement>('#edit-emergency-name', this.outlet).value = this.profile.emergencyContact?.name ?? '';
    qs<HTMLInputElement>('#edit-emergency-phone', this.outlet).value = this.profile.emergencyContact?.phone ?? '';
  }

  private toggleEditMode(editing: boolean): void {
    qs<HTMLElement>('#info-view', this.outlet).classList.toggle('hidden', editing);
    qs<HTMLFormElement>('#info-form', this.outlet).classList.toggle('hidden', !editing);
  }

  private async handleSaveInfo(): Promise<void> {
    const saveBtn = qs<HTMLButtonElement>('#save-info-btn', this.outlet);
    saveBtn.classList.add('loading');
    saveBtn.disabled = true;

    const phone = qs<HTMLInputElement>('#edit-phone', this.outlet).value.trim();
    const address = qs<HTMLInputElement>('#edit-address', this.outlet).value.trim();
    const consultationReason = qs<HTMLTextAreaElement>('#edit-reason', this.outlet).value.trim();
    const birthDate = qs<HTMLInputElement>('#edit-birthdate', this.outlet).value;
    const emergencyName = qs<HTMLInputElement>('#edit-emergency-name', this.outlet).value.trim();
    const emergencyPhone = qs<HTMLInputElement>('#edit-emergency-phone', this.outlet).value.trim();

    const data: Partial<PatientProfile> = {};
    if (phone) data.phone = phone;
    if (address) data.address = address;
    if (consultationReason) data.consultationReason = consultationReason;
    if (birthDate) data.birthDate = birthDate;
    if (emergencyName && emergencyPhone) data.emergencyContact = { name: emergencyName, phone: emergencyPhone };

    try {
      this.profile = await services.patient.updateProfile(this.patientId, data);
      this.renderInfo();
      this.renderHeader();
      this.toggleEditMode(false);
    } catch {
      // ignore
    } finally {
      saveBtn.classList.remove('loading');
      saveBtn.disabled = false;
    }
  }

  private async handleStatusChange(status: PatientProfile['status']): Promise<void> {
    try {
      this.profile = await services.patient.updateProfile(this.patientId, { status });
      this.renderHeader();
    } catch {
      // ignore
    }
  }

  private async loadNotes(): Promise<void> {
    const loading = qs<HTMLElement>('#notes-loading', this.outlet);
    const empty = qs<HTMLElement>('#notes-empty', this.outlet);
    const list = qs<HTMLElement>('#notes-list', this.outlet);

    loading.classList.remove('hidden');

    try {
      const notes = await services.patient.listNotes(this.patientId);
      loading.classList.add('hidden');

      if (notes.length === 0) {
        empty.classList.remove('hidden');
        return;
      }

      empty.classList.add('hidden');
      list.innerHTML = notes
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(n => this.renderNote(n))
        .join('');

      list.querySelectorAll<HTMLButtonElement>('[data-delete-note]').forEach(btn => {
        btn.addEventListener('click', () => void this.handleDeleteNote(btn.dataset['deleteNote'] ?? ''));
      });
    } catch {
      loading.classList.add('hidden');
    }
  }

  private renderNote(note: SessionNote): string {
    const date = new Date(note.createdAt).toLocaleDateString('fr-FR', {
      day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
    const content = note.content.replace(/\n/g, '<br>');

    return `
      <div class="border border-base-200 rounded-lg p-4 bg-base-50" data-note-id="${note.id}">
        <div class="flex items-start justify-between gap-2 mb-2">
          <p class="text-xs text-base-content/40">${date}</p>
          <button data-delete-note="${note.id}" class="btn btn-ghost btn-xs text-error hover:bg-error/10" title="Supprimer">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
        <p class="text-sm text-base-content leading-relaxed">${content}</p>
      </div>
    `;
  }

  private async handleAddNote(): Promise<void> {
    const input = qs<HTMLTextAreaElement>('#note-input', this.outlet);
    const content = input.value.trim();
    if (!content) return;

    const btn = qs<HTMLButtonElement>('#note-submit', this.outlet);
    btn.classList.add('loading');
    btn.disabled = true;

    try {
      await services.patient.saveNote({
        patientId: this.patientId,
        appointmentId: '',
        content,
      });
      input.value = '';
      await this.loadNotes();
    } catch {
      // ignore
    } finally {
      btn.classList.remove('loading');
      btn.disabled = false;
    }
  }

  private async handleDeleteNote(noteId: string): Promise<void> {
    try {
      await services.patient.deleteNote(noteId);
      await this.loadNotes();
    } catch {
      // ignore
    }
  }
}
