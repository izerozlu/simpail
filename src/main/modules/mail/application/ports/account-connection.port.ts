import type { AccountStatus } from '@main/modules/mail/application/types/account-status';

// Outbound port for signing in to a mail account. Throws MailError on failure.
export interface AccountConnectionPort {
  getStatus(): Promise<AccountStatus>;
  connect(): Promise<AccountStatus>;
}
