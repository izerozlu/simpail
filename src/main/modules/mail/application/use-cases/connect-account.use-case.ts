import type { AccountConnectionPort } from '@main/modules/mail/application/ports/account-connection.port';
import type { AccountStatus } from '@main/modules/mail/application/types/account-status';

// Use case: sign in to the mail account.
export class ConnectAccountUseCase {
  readonly #accountConnectionPort: AccountConnectionPort;

  constructor(accountConnectionPort: AccountConnectionPort) {
    this.#accountConnectionPort = accountConnectionPort;
  }

  execute(): Promise<AccountStatus> {
    return this.#accountConnectionPort.connect();
  }
}
