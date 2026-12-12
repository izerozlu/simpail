import type { EmailAddressView } from '@shared/ipc/mail/types/email-address-view';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export const formatSender = (from: EmailAddressView | null): string =>
  from === null ? '(unknown sender)' : (from.name ?? from.address);

export const formatDate = (isoDate: string): string => dateFormat.format(new Date(isoDate));
