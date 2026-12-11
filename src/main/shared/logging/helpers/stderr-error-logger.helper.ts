import { inspect } from 'node:util';
import type { ErrorLogger } from '@main/shared/logging/types/error-logger';

// Writes errors to stderr. The lint config blocks `console`.
export const stderrErrorLogger: ErrorLogger = (message, error) => {
  process.stderr.write(`${message} ${inspect(error)}\n`);
};
