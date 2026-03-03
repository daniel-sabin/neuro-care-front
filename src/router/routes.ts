import { router } from './router';
import { authStore } from '../store/authStore';

export function registerRoutes(): void {
  router
    // ── Pages publiques ───────────────────────────────────────────────────
    .register({
      path: '/login',
      handler: async () => {
        const { LoginPage } = await import('../pages/LoginPage');
        new LoginPage('#app').mount();
      },
    })
    .register({
      path: '/invite',
      handler: async () => {
        const { InvitePage } = await import('../pages/InvitePage');
        new InvitePage('#app').mount();
      },
    })

    // ── Pages communes (tous les utilisateurs connectés) ──────────────────
    .register({
      path: '/profile',
      handler: async () => {
        const { ProfilePage } = await import('../pages/ProfilePage');
        new ProfilePage('#app').mount();
      },
      guard: () => authStore.isAuthenticated(),
      redirectOnFail: '/login',
    })

    // ── Pages thérapeute uniquement ───────────────────────────────────────
    .register({
      path: '/clients',
      handler: async () => {
        const { ClientsPage } = await import('../pages/ClientsPage');
        new ClientsPage('#app').mount();
      },
      guard: () => authStore.getRole() === 'therapist',
      redirectOnFail: '/login',
    })
    .register({
      path: '/calendar',
      handler: async () => {
        const { CalendarPage } = await import('../pages/CalendarPage');
        new CalendarPage('#app').mount();
      },
      guard: () => authStore.getRole() === 'therapist',
      redirectOnFail: '/login',
    })

    // ── Pages client uniquement ───────────────────────────────────────────
    .register({
      path: '/dashboard',
      handler: async () => {
        const { DashboardPage } = await import('../pages/DashboardPage');
        new DashboardPage('#app').mount();
      },
      guard: () => authStore.getRole() === 'client',
      redirectOnFail: '/login',
    })

    // ── Catch-all : redirection selon le rôle ────────────────────────────
    .register({
      path: '*',
      handler: () => {
        if (!authStore.isAuthenticated()) {
          router.navigate('/login');
          return;
        }
        const role = authStore.getRole();
        router.navigate(role === 'therapist' ? '/clients' : '/dashboard');
      },
    });
}
