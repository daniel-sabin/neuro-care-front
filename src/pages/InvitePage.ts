import inviteTemplate from '../templates/invite.html?raw';
import { services } from '../services/index';
import { authStore } from '../store/authStore';
import { router } from '../router/router';
import { qs } from '../utils/dom';

export class InvitePage {
  private outlet: HTMLElement;

  constructor(outletSelector: string) {
    this.outlet = qs<HTMLElement>(outletSelector);
  }

  mount(): void {
    if (authStore.isAuthenticated()) {
      const role = authStore.getRole();
      router.navigate(role === 'therapist' ? '/clients' : '/dashboard');
      return;
    }

    this.outlet.innerHTML = inviteTemplate;

    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');

    if (!token) {
      this.showInvalidState("Aucun jeton d'invitation trouvé dans l'URL.");
      return;
    }

    void this.validateAndPrepare(token);
  }

  private async validateAndPrepare(token: string): Promise<void> {
    const loading = qs<HTMLElement>('#invite-loading', this.outlet);

    try {
      const inv = await services.invitation.validateToken(token);

      qs<HTMLInputElement>('#invite-reg-email', this.outlet).value = inv.email;
      if (inv.firstName) qs<HTMLInputElement>('#invite-reg-firstname', this.outlet).value = inv.firstName;
      if (inv.lastName) qs<HTMLInputElement>('#invite-reg-lastname', this.outlet).value = inv.lastName;

      loading.classList.add('hidden');
      qs<HTMLElement>('#invite-form-section', this.outlet).classList.remove('hidden');

      this.bindFormEvents(token);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Lien d'invitation invalide.";
      loading.classList.add('hidden');
      this.showInvalidState(message);
    }
  }

  private bindFormEvents(token: string): void {
    qs<HTMLFormElement>('#invite-register-form', this.outlet).addEventListener('submit', (e) => {
      e.preventDefault();
      void this.handleSubmit(token);
    });
  }

  private async handleSubmit(token: string): Promise<void> {
    const firstName = qs<HTMLInputElement>('#invite-reg-firstname', this.outlet).value.trim();
    const lastName = qs<HTMLInputElement>('#invite-reg-lastname', this.outlet).value.trim();
    const password = qs<HTMLInputElement>('#invite-reg-password', this.outlet).value;
    const passwordConfirm = qs<HTMLInputElement>('#invite-reg-password-confirm', this.outlet).value;
    const submitBtn = qs<HTMLButtonElement>('#invite-reg-submit', this.outlet);
    const errorBox = qs<HTMLElement>('#invite-reg-error', this.outlet);
    const errorMsg = qs<HTMLElement>('#invite-reg-error-msg', this.outlet);

    errorBox.classList.add('hidden');

    if (password !== passwordConfirm) {
      errorMsg.textContent = 'Les mots de passe ne correspondent pas.';
      errorBox.classList.remove('hidden');
      return;
    }

    submitBtn.classList.add('loading');
    submitBtn.disabled = true;

    try {
      const result = await services.invitation.acceptInvitation({ token, firstName, lastName, password });
      authStore.setSession(result.token, result.user);
      router.navigate('/dashboard');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Erreur lors de la création du compte.";
      errorMsg.textContent = message;
      errorBox.classList.remove('hidden');
      submitBtn.classList.remove('loading');
      submitBtn.disabled = false;
    }
  }

  private showInvalidState(message: string): void {
    const loading = this.outlet.querySelector<HTMLElement>('#invite-loading');
    if (loading) loading.classList.add('hidden');
    const formSection = this.outlet.querySelector<HTMLElement>('#invite-form-section');
    if (formSection) formSection.classList.add('hidden');
    const invalid = this.outlet.querySelector<HTMLElement>('#invite-invalid');
    if (invalid) {
      invalid.classList.remove('hidden');
      const msgEl = invalid.querySelector<HTMLElement>('#invite-invalid-msg');
      if (msgEl) msgEl.textContent = message;
    }
  }
}
