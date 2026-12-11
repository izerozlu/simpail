// A provider's thread (conversation) ID. Opaque to the domain.
export type ThreadId = string & { readonly __brand: 'ThreadId' };

export const toThreadId = (value: string): ThreadId => value as ThreadId;
