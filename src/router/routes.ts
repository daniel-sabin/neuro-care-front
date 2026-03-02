import { router } from './router';
import { authStore } from '../store/authStore';

export function registerRoutes(): void {
  router
    .register({
      path: '/login',
      handler: async () => {
        const { LoginPage } = await import('../pages/LoginPage');
        new LoginPage('#app').mount();
      },
    })
    .register({
      path: '/profile',
      handler: async () => {
        const { ProfilePage } = await import('../pages/ProfilePage');
        new ProfilePage('#app').mount();
      },
      guard: () => authStore.isAuthenticated(),
      redirectOnFail: '/login',
    })
    .register({
      path: '/calendar',
      handler: async () => {
        const { CalendarPage } = await import('../pages/CalendarPage');
        new CalendarPage('#app').mount();
      },
      guard: () => authStore.isAuthenticated(),
      redirectOnFail: '/login',
    })
    .register({
      path: '*',
      handler: () => {
        router.navigate(authStore.isAuthenticated() ? '/profile' : '/login');
      },
    });
}
