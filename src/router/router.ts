export type RouteHandler = (params: Record<string, string>) => void | Promise<void>;

export interface Route {
  path: string;
  handler: RouteHandler;
  guard?: () => boolean;
  redirectOnFail?: string;
}

function matchRoute(routePath: string, urlPath: string): Record<string, string> | null {
  const routeSegments = routePath.split('/');
  const urlSegments = urlPath.split('/');
  if (routeSegments.length !== urlSegments.length) return null;

  const params: Record<string, string> = {};
  for (let i = 0; i < routeSegments.length; i++) {
    const r = routeSegments[i] ?? '';
    const u = urlSegments[i] ?? '';
    if (r.startsWith(':')) {
      params[r.slice(1)] = u;
    } else if (r !== u) {
      return null;
    }
  }
  return params;
}

export class Router {
  private routes: Route[] = [];
  private listeners: (() => void)[] = [];

  constructor() {
    window.addEventListener('popstate', () => void this.resolve());
    document.addEventListener('click', (e) => this.handleLinkClick(e));
  }

  onNavigate(cb: () => void): () => void {
    this.listeners.push(cb);
    return () => { this.listeners = this.listeners.filter(l => l !== cb); };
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

    let matched: { route: Route; params: Record<string, string> } | null = null;
    for (const route of this.routes) {
      if (route.path === '*') continue;
      const params = matchRoute(route.path, path);
      if (params !== null) {
        matched = { route, params };
        break;
      }
    }

    const route = matched?.route ?? this.routes.find(r => r.path === '*');
    const params = matched?.params ?? {};

    if (!route) return;

    if (route.guard && !route.guard()) {
      this.navigate(route.redirectOnFail ?? '/login');
      return;
    }

    this.listeners.forEach(l => l());
    return route.handler(params);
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
