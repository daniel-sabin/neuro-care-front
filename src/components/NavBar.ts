import navTemplate from '../templates/nav.html?raw';
import { authStore } from '../store/authStore';
import { services } from '../services/index';
import { router } from '../router/router';
import { qs } from '../utils/dom';

export class NavBar {
  private container: HTMLElement;
  private unsubscribe?: () => void;

  constructor(containerSelector: string) {
    this.container = qs<HTMLElement>(containerSelector);
  }

  mount(): void {
    this.container.innerHTML = navTemplate;
    this.render();

    this.unsubscribe = authStore.subscribe(() => this.render());

    qs<HTMLElement>('#nav-logout', this.container).addEventListener(
      'click',
      () => void this.handleLogout()
    );
  }

  private render(): void {
    const user = authStore.getUser();

    if (user) {
      this.container.classList.remove('hidden');

      qs<HTMLElement>('#nav-user-name', this.container).textContent =
        `${user.firstName} ${user.lastName}`;

      qs<HTMLElement>('#nav-user-email', this.container).textContent =
        user.email;

      qs<HTMLElement>('#nav-initials', this.container).textContent =
        `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase();

      this.updateActiveLink();
    } else {
      this.container.classList.add('hidden');
    }
  }

  private updateActiveLink(): void {
    const path = window.location.pathname;

    const profileLink = this.container.querySelector<HTMLElement>('#nav-link-profile');
    if (profileLink) {
      if (path === '/profile') {
        profileLink.classList.add('bg-primary/10', 'text-primary', 'font-semibold');
        profileLink.classList.remove('text-base-content/70');
      } else {
        profileLink.classList.remove('bg-primary/10', 'text-primary', 'font-semibold');
        profileLink.classList.add('text-base-content/70');
      }
    }

    const calendarLink = this.container.querySelector<HTMLElement>('#nav-link-calendar');
    if (calendarLink) {
      if (path === '/calendar') {
        calendarLink.classList.add('bg-primary/10', 'text-primary', 'font-semibold');
        calendarLink.classList.remove('text-base-content/70');
      } else {
        calendarLink.classList.remove('bg-primary/10', 'text-primary', 'font-semibold');
        calendarLink.classList.add('text-base-content/70');
      }
    }
  }

  private async handleLogout(): Promise<void> {
    await services.auth.logout();
    authStore.clearSession();
    router.navigate('/login');
  }

  unmount(): void {
    this.unsubscribe?.();
  }
}
