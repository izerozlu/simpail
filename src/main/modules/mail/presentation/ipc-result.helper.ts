import { isMailError } from '@main/modules/mail/domain/errors/mail-errors';
import type { ErrorLogger } from '@main/shared/logging/types/error-logger';
import type { IpcResult } from '@shared/ipc/types/ipc-result';

// Runs a use case and wraps the outcome in an IpcResult. Mail errors keep
// their code and message. Other errors become UNKNOWN, so internal details do
// not reach the renderer.
export const toIpcResult = async <T>(
  run: () => Promise<T>,
  errorLogger: ErrorLogger,
): Promise<IpcResult<T>> => {
  let ipcResult: IpcResult<T>;
  try {
    ipcResult = { ok: true, value: await run() };
  } catch (error) {
    errorLogger('Mail IPC call failed.', error);
    ipcResult = {
      ok: false,
      error: isMailError(error)
        ? { code: error.code, message: error.message }
        : { code: 'UNKNOWN', message: 'Something went wrong.' },
    };
  }
  return ipcResult;
};
