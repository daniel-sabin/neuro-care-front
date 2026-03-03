import navTemplate from '../templates/nav.html?raw';
import { authStore } from '../store/authStore';
import { services } from '../services/index';
import { router } from '../router/router';
import { qs } from '../utils/dom';

export class NavBar {
  private container: HTMLElement;
  private unsubscribe?: () => void;
  private unsubscribeRoute?: () => void;

  constructor(containerSelector: string) {
    this.container = qs<HTMLElement>(containerSelector);
  }

  mount(): void {
    this.container.innerHTML = navTemplate;
    this.render();

    this.unsubscribe = authStore.subscribe(() => this.render());
    this.unsubscribeRoute = router.onNavigate(() => this.updateActiveLink());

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

      const therapistLinks = this.container.querySelector<HTMLElement>('#nav-links-therapist');
      const clientLinks = this.container.querySelector<HTMLElement>('#nav-links-client');
      if (therapistLinks) therapistLinks.classList.toggle('hidden', user.role !== 'therapist');
      if (clientLinks) clientLinks.classList.toggle('hidden', user.role !== 'client');

      this.updateActiveLink();
    } else {
      this.container.classList.add('hidden');
    }
  }

  private updateActiveLink(): void {
    const path = window.location.pathname;
    const links = this.container.querySelectorAll<HTMLAnchorElement>('a[id^="nav-link-"]');

    links.forEach(link => {
      const href = link.getAttribute('href');
      if (href && path === href) {
        link.classList.add('bg-primary/10', 'text-primary', 'font-semibold');
        link.classList.remove('text-base-content/70');
      } else {
        link.classList.remove('bg-primary/10', 'text-primary', 'font-semibold');
        link.classList.add('text-base-content/70');
      }
    });
  }

  private async handleLogout(): Promise<void> {
    await services.auth.logout();
    authStore.clearSession();
    router.navigate('/login');
  }

  unmount(): void {
    this.unsubscribe?.();
    this.unsubscribeRoute?.();
  }
}
