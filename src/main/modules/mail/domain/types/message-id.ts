// A provider's message ID. Opaque to the domain.
export type MessageId = string & { readonly __brand: 'MessageId' };

export const toMessageId = (value: string): MessageId => value as MessageId;
