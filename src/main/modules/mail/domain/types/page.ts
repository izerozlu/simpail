import type { PageCursor } from '@main/modules/mail/domain/types/page-cursor';

// One page of a longer list. A null cursor means there is no next page.
export type Page<T> = Readonly<{
  items: ReadonlyArray<T>;
  nextCursor: PageCursor | null;
}>;
