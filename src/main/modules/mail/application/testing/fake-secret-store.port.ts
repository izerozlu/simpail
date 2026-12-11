import type { SecretStorePort } from '@main/modules/mail/application/ports/secret-store.port';

// In-memory SecretStorePort for tests. Not encrypted: never use it in the app.
export class FakeSecretStorePort implements SecretStorePort {
  readonly #values: Map<string, string>;

  constructor(initialValues: Record<string, string> = {}) {
    this.#values = new Map(Object.entries(initialValues));
  }

  read(key: string): Promise<string | null> {
    return Promise.resolve(this.#values.get(key) ?? null);
  }

  write(key: string, value: string): Promise<void> {
    this.#values.set(key, value);
    return Promise.resolve();
  }

  remove(key: string): Promise<void> {
    this.#values.delete(key);
    return Promise.resolve();
  }
}
