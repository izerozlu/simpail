import type { IpcMain } from 'electron';
import { ConnectAccountUseCase } from '@main/modules/mail/application/use-cases/connect-account.use-case';
import { GetMessageUseCase } from '@main/modules/mail/application/use-cases/get-message.use-case';
import { GetAccountStatusUseCase } from '@main/modules/mail/application/use-cases/get-account-status.use-case';
import { ListInboxPageUseCase } from '@main/modules/mail/application/use-cases/list-inbox-page.use-case';
import { LoadRemoteImagesUseCase } from '@main/modules/mail/application/use-cases/load-remote-images.use-case';
import { GmailApiClient } from '@main/modules/mail/infrastructure/gmail/gmail-api.client';
import { GmailAuthAdapter } from '@main/modules/mail/infrastructure/gmail/gmail-auth.adapter';
import { GmailInboxAdapter } from '@main/modules/mail/infrastructure/gmail/gmail-inbox.adapter';
import type { GmailOAuthConfig } from '@main/modules/mail/infrastructure/gmail/types/gmail-oauth-config';
import { SafeStorageSecretStoreAdapter } from '@main/modules/mail/infrastructure/storage/safe-storage-secret-store.adapter';
import { HttpsRemoteImageAdapter } from '@main/modules/mail/infrastructure/web/https-remote-image.adapter';
import { registerMailIpcController } from '@main/modules/mail/presentation/mail-ipc.controller';
import type { ErrorLogger } from '@main/shared/logging/types/error-logger';

export type MailModuleDependencies = Readonly<{
  ipcMain: IpcMain;
  // Folder for encrypted secrets, inside the app's userData folder.
  secretsDirectory: string;
  gmailOAuthConfig: GmailOAuthConfig | null;
  openInBrowser: (url: string) => Promise<void>;
  errorLogger: ErrorLogger;
}>;

// Builds the mail module: Gmail adapters behind the ports, the use cases, and
// the IPC controller. The only file that knows the concrete adapters.
export const registerMailModule = (dependencies: MailModuleDependencies): void => {
  const secretStorePort = new SafeStorageSecretStoreAdapter(dependencies.secretsDirectory);
  const gmailAuthAdapter = new GmailAuthAdapter({
    gmailOAuthConfig: dependencies.gmailOAuthConfig,
    secretStorePort,
    openInBrowser: dependencies.openInBrowser,
  });
  const gmailApiClient = new GmailApiClient(() => gmailAuthAdapter.getAccessToken());
  const gmailInboxAdapter = new GmailInboxAdapter(gmailApiClient);

  registerMailIpcController({
    ipcMain: dependencies.ipcMain,
    getAccountStatusUseCase: new GetAccountStatusUseCase(gmailAuthAdapter),
    connectAccountUseCase: new ConnectAccountUseCase(gmailAuthAdapter),
    listInboxPageUseCase: new ListInboxPageUseCase(gmailInboxAdapter),
    getMessageUseCase: new GetMessageUseCase(gmailInboxAdapter),
    loadRemoteImagesUseCase: new LoadRemoteImagesUseCase(new HttpsRemoteImageAdapter()),
    errorLogger: dependencies.errorLogger,
  });
};
