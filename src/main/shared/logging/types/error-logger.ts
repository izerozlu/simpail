// Logs an error. Callers must never pass tokens or message content.
export type ErrorLogger = (message: string, error: unknown) => void;
