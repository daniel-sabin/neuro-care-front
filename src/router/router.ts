export type RouteHandler = () => void | Promise<void>;

export interface Route {
  path: string;
  handler: RouteHandler;
  guard?: () => boolean;
  redirectOnFail?: string;
}

export class Router {
  private routes: Route[] = [];

  constructor() {
    window.addEventListener('popstate', () => void this.resolve());
    document.addEventListener('click', (e) => this.handleLinkClick(e));
  }

  register(route: Route): this {
    this.routes.push(route);
    return this;
  }

  navigate(path: string): void {
    window.history.pushState({}, '', path);
    void this.resolve();
  }

  resolve(): void | Promise<void> {
    const path = window.location.pathname;
    const route =
      this.routes.find(r => r.path === path) ??
      this.routes.find(r => r.path === '*');

    if (!route) return;

    if (route.guard && !route.guard()) {
      this.navigate(route.redirectOnFail ?? '/login');
      return;
    }

    return route.handler();
  }

  private handleLinkClick(e: Event): void {
    const target = (e.target as Element).closest('a');
    if (!target) return;

    const href = target.getAttribute('href');
    if (!href || href.startsWith('http') || href.startsWith('//') || href.startsWith('mailto:')) return;

    e.preventDefault();
    this.navigate(href);
  }
}

export const router = new Router();
