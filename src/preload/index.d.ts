import type { ElectronAPI } from '@electron-toolkit/preload';
import type { MailApi } from '@shared/ipc/mail/types/mail-api';

declare global {
  interface Window {
    electron: ElectronAPI;
    mail: MailApi;
  }
}
