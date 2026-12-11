// Points to the next page of a list. Opaque: only the adapter that made it can
// read it.
export type PageCursor = string & { readonly __brand: 'PageCursor' };

export const toPageCursor = (value: string): PageCursor => value as PageCursor;
