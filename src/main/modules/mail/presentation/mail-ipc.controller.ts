import type { IpcMain } from 'electron';
import { toMessagePageView } from '@main/modules/mail/application/mappers/message-page-view.mapper';
import type { ConnectAccountUseCase } from '@main/modules/mail/application/use-cases/connect-account.use-case';
import type { GetAccountStatusUseCase } from '@main/modules/mail/application/use-cases/get-account-status.use-case';
import type { ListInboxPageUseCase } from '@main/modules/mail/application/use-cases/list-inbox-page.use-case';
import { toPageCursor } from '@main/modules/mail/domain/types/page-cursor';
import { toIpcResult } from '@main/modules/mail/presentation/ipc-result.helper';
import { listInboxPageRequestSchema } from '@main/modules/mail/presentation/list-inbox-page-request.schema';
import type { ErrorLogger } from '@main/shared/logging/types/error-logger';
import { MAIL_CHANNELS } from '@shared/ipc/mail/constants/mail-channels.constants';

// Driving adapter: turns IPC calls from the renderer into use case calls.
// Input from the renderer is parsed with a schema, because the renderer is less trusted.

export type MailIpcControllerDependencies = Readonly<{
  ipcMain: IpcMain;
  getAccountStatusUseCase: GetAccountStatusUseCase;
  connectAccountUseCase: ConnectAccountUseCase;
  listInboxPageUseCase: ListInboxPageUseCase;
  errorLogger: ErrorLogger;
}>;

export const registerMailIpcController = (dependencies: MailIpcControllerDependencies): void => {
  const { ipcMain, errorLogger } = dependencies;

  ipcMain.handle(MAIL_CHANNELS.getAccountStatus, () =>
    toIpcResult(() => dependencies.getAccountStatusUseCase.execute(), errorLogger),
  );

  ipcMain.handle(MAIL_CHANNELS.connectAccount, () =>
    toIpcResult(() => dependencies.connectAccountUseCase.execute(), errorLogger),
  );

  ipcMain.handle(MAIL_CHANNELS.listInboxPage, (_event, rawRequest: unknown) =>
    toIpcResult(async () => {
      const listInboxPageRequest = listInboxPageRequestSchema.parse(rawRequest);
      const messagePage = await dependencies.listInboxPageUseCase.execute({
        cursor:
          listInboxPageRequest.cursor === null ? null : toPageCursor(listInboxPageRequest.cursor),
        pageSize: listInboxPageRequest.pageSize,
      });
      return toMessagePageView(messagePage);
    }, errorLogger),
  );
};
