import type { PageCursor } from '@main/modules/mail/domain/types/page-cursor';
import type { PageSize } from '@main/modules/mail/domain/value-objects/page-size';

export type InboxPageQuery = Readonly<{
  cursor: PageCursor | null;
  pageSize: PageSize;
}>;
