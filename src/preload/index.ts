import { contextBridge } from 'electron';
import { electronAPI } from '@electron-toolkit/preload';

// Custom APIs for the renderer.
const api = {};

// Context isolation is on (the Electron default), so the renderer gets these
// APIs only through contextBridge. If this throws, the app must not start
// with a broken bridge, so the error is not caught here.
contextBridge.exposeInMainWorld('electron', electronAPI);
contextBridge.exposeInMainWorld('api', api);
