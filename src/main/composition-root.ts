import { app, ipcMain, shell } from 'electron';
import { join } from 'node:path';
import { registerMailModule, type GmailOAuthConfig } from '@main/modules/mail';
import { stderrErrorLogger } from '@main/shared/logging/helpers/stderr-error-logger.helper';

// Starts the main-process modules and gives them their Electron dependencies.
// Modules are reached only through their index.ts.

const readGmailOAuthConfig = (): GmailOAuthConfig | null => {
  const clientId = import.meta.env.MAIN_VITE_GMAIL_CLIENT_ID;
  const clientSecret = import.meta.env.MAIN_VITE_GMAIL_CLIENT_SECRET;
  return clientId && clientSecret ? { clientId, clientSecret } : null;
};

export const registerModules = (): void => {
  registerMailModule({
    ipcMain,
    secretsDirectory: join(app.getPath('userData'), 'secrets'),
    gmailOAuthConfig: readGmailOAuthConfig(),
    openInBrowser: (url) => shell.openExternal(url),
    errorLogger: stderrErrorLogger,
  });
};
