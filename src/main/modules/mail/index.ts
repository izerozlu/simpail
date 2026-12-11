// Public API of the mail module. Other code imports the module only from here.
export { registerMailModule, type MailModuleDependencies } from '@main/modules/mail/mail.module';
export type { GmailOAuthConfig } from '@main/modules/mail/infrastructure/gmail/types/gmail-oauth-config';
