import { describe, expect, it, vi } from 'vitest';
import { MailError } from '@main/modules/mail/domain/errors/mail-errors';
import { toPageCursor } from '@main/modules/mail/domain/types/page-cursor';
import { PageSize } from '@main/modules/mail/domain/value-objects/page-size';
import { GmailApiClient } from '@main/modules/mail/infrastructure/gmail/gmail-api.client';
import { GmailInboxAdapter } from '@main/modules/mail/infrastructure/gmail/gmail-inbox.adapter';
import type { FetchFn } from '@main/modules/mail/infrastructure/gmail/types/fetch-fn';

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const gmailMessage = (messageId: string) => ({
  id: messageId,
  threadId: `thread-${messageId}`,
  labelIds: ['INBOX'],
  snippet: `Snippet ${messageId}`,
  internalDate: '1765440000000',
  payload: { headers: [{ name: 'Subject', value: `Subject ${messageId}` }] },
});

const MESSAGE_PATH = /\/messages\/(?<messageId>[^/]+)$/u;

// A fake Gmail API with one list of messages and an optional next page token.
const createFakeGmail = (
  messageIds: Array<string>,
  nextPageToken?: string,
  deletedMessageIds: Array<string> = [],
) => {
  const fetchFn = vi.fn<FetchFn>((input) => {
    const messageId = MESSAGE_PATH.exec(new URL(input).pathname)?.groups?.['messageId'];
    return Promise.resolve(
      messageId === undefined
        ? jsonResponse({
            messages: messageIds.map((id) => ({ id, threadId: `thread-${id}` })),
            nextPageToken,
          })
        : deletedMessageIds.includes(messageId)
          ? jsonResponse({ error: 'not found' }, 404)
          : jsonResponse(gmailMessage(messageId)),
    );
  });
  const gmailInboxAdapter = new GmailInboxAdapter(
    new GmailApiClient(() => Promise.resolve('access-token'), fetchFn),
  );
  return { gmailInboxAdapter, fetchFn };
};

describe('GmailInboxAdapter', () => {
  it('returns one page of summaries in list order, with the next cursor', async () => {
    const { gmailInboxAdapter, fetchFn } = createFakeGmail(['a', 'b', 'c'], 'page-2');

    const messagePage = await gmailInboxAdapter.listMessages({
      cursor: null,
      pageSize: PageSize.from(3),
    });

    expect(messagePage.items.map((messageSummary) => messageSummary.id)).toEqual(['a', 'b', 'c']);
    expect(messagePage.items[0]?.subject).toBe('Subject a');
    expect(messagePage.nextCursor).toBe('page-2');
    const listUrl = new URL(fetchFn.mock.calls[0]?.[0] ?? '');
    expect(listUrl.searchParams.get('labelIds')).toBe('INBOX');
    expect(listUrl.searchParams.get('maxResults')).toBe('3');
    expect(listUrl.searchParams.has('pageToken')).toBe(false);
    expect(fetchFn.mock.calls[0]?.[1]?.headers).toMatchObject({
      Authorization: 'Bearer access-token',
    });
  });

  it('sends the cursor as the Gmail page token', async () => {
    const { gmailInboxAdapter, fetchFn } = createFakeGmail(['d']);

    const messagePage = await gmailInboxAdapter.listMessages({
      cursor: toPageCursor('page-2'),
      pageSize: PageSize.from(25),
    });

    expect(new URL(fetchFn.mock.calls[0]?.[0] ?? '').searchParams.get('pageToken')).toBe('page-2');
    expect(messagePage.nextCursor).toBeNull();
  });

  it('skips messages deleted between the list call and the get call', async () => {
    const { gmailInboxAdapter } = createFakeGmail(['a', 'b'], undefined, ['a']);

    const messagePage = await gmailInboxAdapter.listMessages({
      cursor: null,
      pageSize: PageSize.from(25),
    });

    expect(messagePage.items.map((messageSummary) => messageSummary.id)).toEqual(['b']);
  });

  it('maps HTTP 401 to an AUTH_FAILED MailError', async () => {
    const fetchFn = vi.fn<FetchFn>(() => Promise.resolve(jsonResponse({}, 401)));
    const gmailInboxAdapter = new GmailInboxAdapter(
      new GmailApiClient(() => Promise.resolve('expired'), fetchFn),
    );

    await expect(
      gmailInboxAdapter.listMessages({ cursor: null, pageSize: PageSize.from(25) }),
    ).rejects.toMatchObject({ code: 'AUTH_FAILED' });
  });

  it.each([
    [
      'API not enabled',
      { status: 'PERMISSION_DENIED', errors: [{ reason: 'accessNotConfigured' }] },
      'PROVIDER_UNAVAILABLE',
    ],
    [
      'missing scope',
      { status: 'PERMISSION_DENIED', errors: [{ reason: 'insufficientPermissions' }] },
      'AUTH_FAILED',
    ],
  ])('maps HTTP 403 (%s) to %s, with the reason in the message', async (_case, body, code) => {
    const fetchFn = vi.fn<FetchFn>(() =>
      Promise.resolve(jsonResponse({ error: { message: 'Denied.', ...body } }, 403)),
    );
    const gmailInboxAdapter = new GmailInboxAdapter(
      new GmailApiClient(() => Promise.resolve('token'), fetchFn),
    );

    const rejection = await gmailInboxAdapter
      .listMessages({ cursor: null, pageSize: PageSize.from(25) })
      .catch((error: unknown) => error);

    expect(rejection).toMatchObject({ code });
    expect(String((rejection as MailError).message)).toContain(body.errors[0]?.reason ?? '');
  });

  it('maps an unexpected response to a PROVIDER_UNAVAILABLE MailError', async () => {
    const fetchFn = vi.fn<FetchFn>(() => Promise.resolve(jsonResponse(['not', 'an', 'object'])));
    const gmailInboxAdapter = new GmailInboxAdapter(
      new GmailApiClient(() => Promise.resolve('token'), fetchFn),
    );

    const messagePage = gmailInboxAdapter.listMessages({
      cursor: null,
      pageSize: PageSize.from(25),
    });

    await expect(messagePage).rejects.toBeInstanceOf(MailError);
    await expect(messagePage).rejects.toMatchObject({ code: 'PROVIDER_UNAVAILABLE' });
  });
});
