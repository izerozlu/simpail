// Stable error codes that cross IPC. `UNKNOWN` hides unexpected errors.
export type IpcErrorCode =
  | 'NOT_CONNECTED'
  | 'AUTH_FAILED'
  | 'PROVIDER_UNAVAILABLE'
  | 'MESSAGE_NOT_FOUND'
  | 'UNKNOWN';
