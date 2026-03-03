import type { IAuthService } from './interfaces/IAuthService';
import type { IUserService } from './interfaces/IUserService';
import type { ICalendarService } from './interfaces/ICalendarService';
import type { IInvitationService } from './interfaces/IInvitationService';
import type { IPatientService } from './interfaces/IPatientService';
import type { IInvoiceService } from './interfaces/IInvoiceService';
import type { IAccountingService } from './interfaces/IAccountingService';
import { MockAuthService } from './mock/MockAuthService';
import { MockUserService } from './mock/MockUserService';
import { MockCalendarService } from './mock/MockCalendarService';
import { MockInvitationService } from './mock/MockInvitationService';
import { MockPatientService } from './mock/MockPatientService';
import { MockInvoiceService } from './mock/MockInvoiceService';
import { MockAccountingService } from './mock/MockAccountingService';
// import { ApiAuthService } from './api/ApiAuthService';
// import { ApiUserService } from './api/ApiUserService';
// import { ApiCalendarService } from './api/ApiCalendarService';
// import { ApiInvitationService } from './api/ApiInvitationService';
// import { ApiPatientService } from './api/ApiPatientService';
// import { ApiInvoiceService } from './api/ApiInvoiceService';
// import { ApiAccountingService } from './api/ApiAccountingService';

interface Services {
  auth: IAuthService;
  user: IUserService;
  calendar: ICalendarService;
  invitation: IInvitationService;
  patient: IPatientService;
  invoice: IInvoiceService;
  accounting: IAccountingService;
}

function createServices(): Services {
  const useMock =
    import.meta.env['VITE_USE_MOCK'] === 'true' || import.meta.env.DEV;

  if (useMock) {
    return {
      auth: new MockAuthService(),
      user: new MockUserService(),
      calendar: new MockCalendarService(),
      invitation: new MockInvitationService(),
      patient: new MockPatientService(),
      invoice: new MockInvoiceService(),
      accounting: new MockAccountingService(),
    };
  }

  // Décommenter et implémenter quand l'API réelle est disponible :
  // const apiUrl = import.meta.env['VITE_API_URL'] as string;
  // return {
  //   auth: new ApiAuthService(apiUrl),
  //   user: new ApiUserService(apiUrl),
  //   calendar: new ApiCalendarService(apiUrl),
  //   invitation: new ApiInvitationService(apiUrl),
  //   patient: new ApiPatientService(apiUrl),
  //   invoice: new ApiInvoiceService(apiUrl),
  //   accounting: new ApiAccountingService(apiUrl),
  // };

  throw new Error(
    'Services API réels non implémentés. Définir VITE_USE_MOCK=true dans .env'
  );
}

export const services: Services = createServices();
