import { contextBridge, ipcRenderer } from 'electron';
import { electronAPI } from '@electron-toolkit/preload';
import { MAIL_CHANNELS } from '@shared/ipc/mail/constants/mail-channels.constants';
import type { MailApi } from '@shared/ipc/mail/types/mail-api';

// Narrow, typed mail API. The renderer can only call these channels.
const mailApi: MailApi = {
  getAccountStatus: () => ipcRenderer.invoke(MAIL_CHANNELS.getAccountStatus),
  connectAccount: () => ipcRenderer.invoke(MAIL_CHANNELS.connectAccount),
  listInboxPage: (request) => ipcRenderer.invoke(MAIL_CHANNELS.listInboxPage, request),
  getMessage: (request) => ipcRenderer.invoke(MAIL_CHANNELS.getMessage, request),
  loadRemoteImages: (request) => ipcRenderer.invoke(MAIL_CHANNELS.loadRemoteImages, request),
};

// Context isolation is on (the Electron default), so the renderer gets these
// APIs only through contextBridge. If this throws, the app must not start
// with a broken bridge, so the error is not caught here.
contextBridge.exposeInMainWorld('electron', electronAPI);
contextBridge.exposeInMainWorld('mail', mailApi);
