import profileTemplate from '../templates/profile.html?raw';
import { services } from '../services/index';
import { qs } from '../utils/dom';

export class ProfilePage {
  private outlet: HTMLElement;

  constructor(outletSelector: string) {
    this.outlet = qs<HTMLElement>(outletSelector);
  }

  mount(): void {
    this.outlet.innerHTML = profileTemplate;
    void this.loadProfile();
  }

  private async loadProfile(): Promise<void> {
    const loading = qs<HTMLElement>('#profile-loading', this.outlet);
    const content = qs<HTMLElement>('#profile-content', this.outlet);
    const errorBox = qs<HTMLElement>('#profile-error', this.outlet);

    try {
      const user = await services.user.getCurrentUser();

      qs<HTMLElement>('#profile-fullname', this.outlet).textContent =
        `${user.firstName} ${user.lastName}`;

      qs<HTMLElement>('#profile-initials', this.outlet).textContent =
        `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase();

      qs<HTMLElement>('#profile-email', this.outlet).textContent = user.email;

      qs<HTMLElement>('#profile-role', this.outlet).textContent =
        user.role === 'admin' ? 'Administrateur' : 'Utilisateur';

      qs<HTMLElement>('#profile-created', this.outlet).textContent =
        new Date(user.createdAt).toLocaleDateString('fr-FR', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });

      loading.classList.add('hidden');
      content.classList.remove('hidden');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Impossible de charger le profil';
      qs<HTMLElement>('#profile-error-msg', this.outlet).textContent = message;
      loading.classList.add('hidden');
      errorBox.classList.remove('hidden');
    }
  }
}
