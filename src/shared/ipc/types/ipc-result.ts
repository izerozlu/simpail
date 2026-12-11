import type { IpcErrorCode } from '@shared/ipc/types/ipc-error-code';

// Every IPC call returns this, so errors cross IPC with a stable code instead
// of a thrown message.
export type IpcResult<T> =
  | Readonly<{ ok: true; value: T }>
  | Readonly<{ ok: false; error: Readonly<{ code: IpcErrorCode; message: string }> }>;
