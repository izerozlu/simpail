// IPC channel names for the mail module.
export const MAIL_CHANNELS = {
  getAccountStatus: 'mail:get-account-status',
  connectAccount: 'mail:connect-account',
  listInboxPage: 'mail:list-inbox-page',
  getMessage: 'mail:get-message',
} as const;
