import type { AccountStatusView } from '@shared/ipc/mail/types/account-status-view';
import type { ListInboxPageRequest } from '@shared/ipc/mail/types/list-inbox-page-request';
import type { MessagePageView } from '@shared/ipc/mail/types/message-page-view';
import type { IpcResult } from '@shared/ipc/types/ipc-result';

// The API the preload script exposes to the renderer as `window.mail`.
// Only plain data crosses IPC. Never put tokens here.
export type MailApi = Readonly<{
  getAccountStatus(): Promise<IpcResult<AccountStatusView>>;
  connectAccount(): Promise<IpcResult<AccountStatusView>>;
  listInboxPage(request: ListInboxPageRequest): Promise<IpcResult<MessagePageView>>;
}>;
