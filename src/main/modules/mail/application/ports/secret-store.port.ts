// Outbound port for small secrets, such as an OAuth refresh token.
// Implementations must encrypt at rest. The renderer must never get these values.
export interface SecretStorePort {
  read(key: string): Promise<string | null>;
  write(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}
