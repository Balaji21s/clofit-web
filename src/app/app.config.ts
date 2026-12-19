import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { MIRROR_BACKEND } from './mirror/mirror-backend';
import { SnapBackend } from './mirror/snap-backend';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    { provide: MIRROR_BACKEND, useClass: SnapBackend },
  ],
};
