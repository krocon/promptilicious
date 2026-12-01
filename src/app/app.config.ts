import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';

/**
 * Zoneless is the default of Angular 22 – no zone.js, change detection follows the signals.
 * The facades to the outside (`SyncChannel`, `WindowApi`, `TextMeasurer`) bring their own
 * root default (Tauri in the app, the browser otherwise); tests override them.
 */
export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners()],
};
