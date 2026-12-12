// Errors that adapters raise and use cases understand. Each has a stable code,
// so the code can cross IPC (and later MCP) without the message text.

export type MailErrorCode =
  | 'NOT_CONNECTED'
  | 'AUTH_FAILED'
  | 'PROVIDER_UNAVAILABLE'
  | 'MESSAGE_NOT_FOUND';

export class MailError extends Error {
  readonly code: MailErrorCode;

  constructor(code: MailErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'MailError';
    this.code = code;
  }
}

export const isMailError = (error: unknown): error is MailError => error instanceof MailError;
