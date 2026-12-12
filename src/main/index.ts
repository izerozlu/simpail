import { app, shell, BrowserWindow, type BrowserWindowConstructorOptions } from 'electron';
import { join } from 'node:path';
import { electronApp, optimizer, is } from '@electron-toolkit/utils';
import icon from '@resources/icon.png?asset';
import { registerModules } from '@main/composition-root';

// Only web links may open in the system browser. Other schemes (file:, custom
// app protocols) can run local programs, and email content is untrusted.
const isWebUrl = (url: string): boolean => {
  const { protocol } = new URL(url);
  return protocol === 'https:' || protocol === 'http:';
};

// The email iframe loads its HTML with `srcdoc`.
const ALLOWED_FRAME_URLS = new Set(['about:srcdoc', 'about:blank']);

// Same page if only the hash differs. A reload (dev hot reload) stays allowed.
const isSamePage = (url: string, currentUrl: string): boolean =>
  url.split('#')[0] === currentUrl.split('#')[0];

function createWindow(): void {
  const options: BrowserWindowConstructorOptions = {
    width: 900,
    height: 670,
    show: false,
    // Light theme by default. Matches the page, so there is no dark flash on start.
    backgroundColor: '#ffffff',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
    },
  };
  if (process.platform === 'linux') {
    options.icon = icon;
  }
  const mainWindow = new BrowserWindow(options);

  mainWindow.on('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.webContents.setWindowOpenHandler((details) => {
    if (isWebUrl(details.url)) {
      void shell.openExternal(details.url);
    }
    return { action: 'deny' };
  });

  // The app is one page. Email content must not move the window, or the email
  // iframe, to another page. Links in emails open as popups (see above).
  mainWindow.webContents.on('will-frame-navigate', (details) => {
    const isAllowed = details.isMainFrame
      ? isSamePage(details.url, mainWindow.webContents.getURL())
      : ALLOWED_FRAME_URLS.has(details.url);
    if (!isAllowed) {
      details.preventDefault();
    }
  });

  // In development, load the Vite dev server URL (hot reload).
  // In production, load the built HTML file.
  const devServerUrl = process.env['ELECTRON_RENDERER_URL'];
  if (is.dev && devServerUrl) {
    void mainWindow.loadURL(devServerUrl);
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }
}

app.on('ready', () => {
  electronApp.setAppUserModelId('com.izerozlu.simpail');

  // F12 toggles DevTools in development. CommandOrControl + R is ignored in production.
  // See https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window);
  });

  registerModules();
  createWindow();

  // On macOS, clicking the dock icon with no open windows opens a new window.
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed, except on macOS. There, apps stay active
// until the user quits with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
