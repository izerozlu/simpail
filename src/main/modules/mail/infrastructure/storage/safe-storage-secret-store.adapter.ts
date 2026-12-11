import { safeStorage } from 'electron';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { SecretStorePort } from '@main/modules/mail/application/ports/secret-store.port';

// Driven adapter: stores each secret as one file, encrypted with Electron
// safeStorage (on macOS the key is in the Keychain). Files are readable only by
// the current user.

const isNotFound = (error: unknown): boolean =>
  error instanceof Error && 'code' in error && error.code === 'ENOENT';

// Keys become file names, so allow only a safe set of characters.
const SAFE_KEY = /^[\w.-]+$/u;

export class SafeStorageSecretStoreAdapter implements SecretStorePort {
  readonly #directory: string;

  constructor(directory: string) {
    this.#directory = directory;
  }

  async read(key: string): Promise<string | null> {
    const encryptedValue = await readFile(this.#pathFor(key)).catch((error: unknown) => {
      if (!isNotFound(error)) {
        throw error;
      }
      return null;
    });
    return encryptedValue === null ? null : safeStorage.decryptString(encryptedValue);
  }

  async write(key: string, value: string): Promise<void> {
    if (!safeStorage.isEncryptionAvailable()) {
      throw new Error('Secure storage is not available. The secret was not saved.');
    }
    await mkdir(this.#directory, { recursive: true, mode: 0o700 });
    await writeFile(this.#pathFor(key), safeStorage.encryptString(value), { mode: 0o600 });
  }

  async remove(key: string): Promise<void> {
    await rm(this.#pathFor(key), { force: true });
  }

  #pathFor(key: string): string {
    if (!SAFE_KEY.test(key)) {
      throw new Error(`Invalid secret key: ${key}`);
    }
    return join(this.#directory, `${key}.bin`);
  }
}
