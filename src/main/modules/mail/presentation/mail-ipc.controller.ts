import type { IpcMain } from 'electron';
import { toMessageDetailView } from '@main/modules/mail/application/mappers/message-detail-view.mapper';
import { toMessagePageView } from '@main/modules/mail/application/mappers/message-page-view.mapper';
import { toRemoteImageView } from '@main/modules/mail/application/mappers/remote-image-view.mapper';
import type { ConnectAccountUseCase } from '@main/modules/mail/application/use-cases/connect-account.use-case';
import type { GetMessageUseCase } from '@main/modules/mail/application/use-cases/get-message.use-case';
import type { GetAccountStatusUseCase } from '@main/modules/mail/application/use-cases/get-account-status.use-case';
import type { ListInboxPageUseCase } from '@main/modules/mail/application/use-cases/list-inbox-page.use-case';
import type { LoadRemoteImagesUseCase } from '@main/modules/mail/application/use-cases/load-remote-images.use-case';
import { toMessageId } from '@main/modules/mail/domain/types/message-id';
import { toPageCursor } from '@main/modules/mail/domain/types/page-cursor';
import { toIpcResult } from '@main/modules/mail/presentation/ipc-result.helper';
import { getMessageRequestSchema } from '@main/modules/mail/presentation/get-message-request.schema';
import { listInboxPageRequestSchema } from '@main/modules/mail/presentation/list-inbox-page-request.schema';
import { loadRemoteImagesRequestSchema } from '@main/modules/mail/presentation/load-remote-images-request.schema';
import type { ErrorLogger } from '@main/shared/logging/types/error-logger';
import { MAIL_CHANNELS } from '@shared/ipc/mail/constants/mail-channels.constants';

// Driving adapter: turns IPC calls from the renderer into use case calls.
// Input from the renderer is parsed with a schema, because the renderer is less trusted.

export type MailIpcControllerDependencies = Readonly<{
  ipcMain: IpcMain;
  getAccountStatusUseCase: GetAccountStatusUseCase;
  connectAccountUseCase: ConnectAccountUseCase;
  listInboxPageUseCase: ListInboxPageUseCase;
  getMessageUseCase: GetMessageUseCase;
  loadRemoteImagesUseCase: LoadRemoteImagesUseCase;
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

  ipcMain.handle(MAIL_CHANNELS.getMessage, (_event, rawRequest: unknown) =>
    toIpcResult(async () => {
      const getMessageRequest = getMessageRequestSchema.parse(rawRequest);
      const messageDetail = await dependencies.getMessageUseCase.execute({
        messageId: toMessageId(getMessageRequest.messageId),
      });
      return toMessageDetailView(messageDetail);
    }, errorLogger),
  );

  ipcMain.handle(MAIL_CHANNELS.loadRemoteImages, (_event, rawRequest: unknown) =>
    toIpcResult(async () => {
      const loadRemoteImagesRequest = loadRemoteImagesRequestSchema.parse(rawRequest);
      const remoteImages = await dependencies.loadRemoteImagesUseCase.execute({
        urls: loadRemoteImagesRequest.urls,
      });
      return remoteImages.map(toRemoteImageView);
    }, errorLogger),
  );
};
