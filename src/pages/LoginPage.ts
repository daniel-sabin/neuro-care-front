import loginTemplate from '../templates/login.html?raw';
import { authStore } from '../store/authStore';
import { services } from '../services/index';
import { router } from '../router/router';
import { qs } from '../utils/dom';

export class LoginPage {
  private outlet: HTMLElement;

  constructor(outletSelector: string) {
    this.outlet = qs<HTMLElement>(outletSelector);
  }

  mount(): void {
    // Redirect if already authenticated
    if (authStore.isAuthenticated()) {
      const role = authStore.getRole();
      router.navigate(role === 'therapist' ? '/clients' : '/dashboard');
      return;
    }

    this.outlet.innerHTML = loginTemplate;
    this.bindEvents();
  }

  private bindEvents(): void {
    const form = qs<HTMLFormElement>('#login-form', this.outlet);
    const errorBox = qs<HTMLElement>('#login-error', this.outlet);
    const errorMsg = qs<HTMLElement>('#login-error-msg', this.outlet);
    const submitBtn = qs<HTMLButtonElement>('#login-submit', this.outlet);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      void this.handleSubmit(submitBtn, errorBox, errorMsg);
    });
  }

  private async handleSubmit(
    submitBtn: HTMLButtonElement,
    errorBox: HTMLElement,
    errorMsg: HTMLElement
  ): Promise<void> {
    submitBtn.classList.add('loading');
    submitBtn.disabled = true;
    errorBox.classList.add('hidden');

    const email = qs<HTMLInputElement>('#email', this.outlet).value.trim();
    const password = qs<HTMLInputElement>('#password', this.outlet).value;

    try {
      const result = await services.auth.login({ email, password });
      authStore.setSession(result.token, result.user);
      router.navigate(result.user.role === 'therapist' ? '/clients' : '/dashboard');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Erreur de connexion';
      errorMsg.textContent = message;
      errorBox.classList.remove('hidden');
      submitBtn.classList.remove('loading');
      submitBtn.disabled = false;
    }
  }
}
