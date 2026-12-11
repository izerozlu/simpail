import type { AccountConnectionPort } from '@main/modules/mail/application/ports/account-connection.port';
import type { AccountStatus } from '@main/modules/mail/application/types/account-status';

// Use case: tell if the mail account is connected.
export class GetAccountStatusUseCase {
  readonly #accountConnectionPort: AccountConnectionPort;

  constructor(accountConnectionPort: AccountConnectionPort) {
    this.#accountConnectionPort = accountConnectionPort;
  }

  execute(): Promise<AccountStatus> {
    return this.#accountConnectionPort.getStatus();
  }
}
