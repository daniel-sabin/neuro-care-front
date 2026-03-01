import type { IAuthService } from './interfaces/IAuthService';
import type { IUserService } from './interfaces/IUserService';
import type { ICalendarService } from './interfaces/ICalendarService';
import { MockAuthService } from './mock/MockAuthService';
import { MockUserService } from './mock/MockUserService';
import { MockCalendarService } from './mock/MockCalendarService';
// import { ApiAuthService } from './api/ApiAuthService';
// import { ApiUserService } from './api/ApiUserService';
// import { ApiCalendarService } from './api/ApiCalendarService';

interface Services {
  auth: IAuthService;
  user: IUserService;
  calendar: ICalendarService;
}

function createServices(): Services {
  const useMock =
    import.meta.env['VITE_USE_MOCK'] === 'true' || import.meta.env.DEV;

  if (useMock) {
    return {
      auth: new MockAuthService(),
      user: new MockUserService(),
      calendar: new MockCalendarService(),
    };
  }

  // Décommenter et implémenter quand l'API réelle est disponible :
  // const apiUrl = import.meta.env['VITE_API_URL'] as string;
  // return {
  //   auth: new ApiAuthService(apiUrl),
  //   user: new ApiUserService(apiUrl),
  //   calendar: new ApiCalendarService(apiUrl),
  // };

  throw new Error(
    'Services API réels non implémentés. Définir VITE_USE_MOCK=true dans .env'
  );
}

export const services: Services = createServices();
