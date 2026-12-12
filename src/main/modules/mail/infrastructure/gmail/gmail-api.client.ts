import type { MessageSummary } from '@main/modules/mail/domain/entities/message-summary';
import { MailError } from '@main/modules/mail/domain/errors/mail-errors';
import {
  parseAttachmentBytes,
  parseGmailMessage,
  parseMessageList,
  parseMessageSummary,
} from '@main/modules/mail/infrastructure/gmail/gmail-message.mapper';
import type { GmailMessage } from '@main/modules/mail/infrastructure/gmail/schemas/gmail-message.schema';
import { googleApiErrorSchema } from '@main/modules/mail/infrastructure/gmail/schemas/google-api-error.schema';
import type { FetchFn } from '@main/modules/mail/infrastructure/gmail/types/fetch-fn';
import type { GmailMessageList } from '@main/modules/mail/infrastructure/gmail/types/gmail-message-list';

// Thin HTTP client for the Gmail REST API. It adds the access token, maps HTTP
// failures to MailError, and parses each response at this boundary.

const GMAIL_BASE_URL = 'https://gmail.googleapis.com/gmail/v1/users/me';

const METADATA_HEADERS = ['From', 'Subject', 'Date'] as const;

export type AccessTokenProvider = () => Promise<string>;

export type ListMessagesParams = Readonly<{
  labelId: string;
  maxResults: number;
  pageToken: string | null;
}>;

// 403 reasons that mean the token lacks the Gmail scope. Other 403 reasons
// (API not enabled, rate limits) are not sign-in problems.
const SCOPE_REASONS = new Set(['insufficientPermissions', 'ACCESS_TOKEN_SCOPE_INSUFFICIENT']);

type GoogleApiFailure = Readonly<{ reasons: ReadonlyArray<string>; description: string }>;

// Reads Google's error body, so the error message says why the call failed.
const readGoogleApiFailure = async (response: Response): Promise<GoogleApiFailure> => {
  const parsed = googleApiErrorSchema.safeParse(await response.json().catch(() => null));
  const reasons = parsed.success
    ? [parsed.data.error.status, ...parsed.data.error.errors.map((item) => item.reason)].filter(
        (reason) => reason.length > 0,
      )
    : [];
  const detail = parsed.success
    ? ` ${reasons.join(', ')}: ${parsed.data.error.message}`.trimEnd()
    : '';
  return { reasons, description: `Gmail API failed (HTTP ${response.status}).${detail}` };
};

const parseBody = async <T>(response: Response, parse: (json: unknown) => T): Promise<T> => {
  if (!response.ok) {
    const googleApiFailure = await readGoogleApiFailure(response);
    throw new MailError('PROVIDER_UNAVAILABLE', googleApiFailure.description);
  }
  let parsed: T;
  try {
    parsed = parse(await response.json());
  } catch (error) {
    throw new MailError('PROVIDER_UNAVAILABLE', 'Gmail API sent an unexpected response.', {
      cause: error,
    });
  }
  return parsed;
};

export class GmailApiClient {
  readonly #fetchFn: FetchFn;
  readonly #accessTokenProvider: AccessTokenProvider;

  constructor(accessTokenProvider: AccessTokenProvider, fetchFn: FetchFn = fetch) {
    this.#accessTokenProvider = accessTokenProvider;
    this.#fetchFn = fetchFn;
  }

  async listMessages(listMessagesParams: ListMessagesParams): Promise<GmailMessageList> {
    const query = new URLSearchParams({
      labelIds: listMessagesParams.labelId,
      maxResults: String(listMessagesParams.maxResults),
    });
    if (listMessagesParams.pageToken !== null) {
      query.set('pageToken', listMessagesParams.pageToken);
    }
    const response = await this.#get(`/messages?${query.toString()}`);
    return parseBody(response, parseMessageList);
  }

  // Resolves to null if the message does not exist (HTTP 404).
  async getMessageSummary(messageId: string): Promise<MessageSummary | null> {
    const query = new URLSearchParams({ format: 'metadata' });
    for (const header of METADATA_HEADERS) {
      query.append('metadataHeaders', header);
    }
    const response = await this.#get(
      `/messages/${encodeURIComponent(messageId)}?${query.toString()}`,
    );
    return response.status === 404 ? null : parseBody(response, parseMessageSummary);
  }

  // Gets the message with all MIME parts. Resolves to null if the message does
  // not exist (HTTP 404).
  async getFullMessage(messageId: string): Promise<GmailMessage | null> {
    const response = await this.#get(`/messages/${encodeURIComponent(messageId)}?format=full`);
    return response.status === 404 ? null : parseBody(response, parseGmailMessage);
  }

  // Gets the decoded bytes of one large MIME part.
  async getAttachmentBytes(messageId: string, attachmentId: string): Promise<Uint8Array> {
    const response = await this.#get(
      `/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(attachmentId)}`,
    );
    return parseBody(response, parseAttachmentBytes);
  }

  async #get(path: string): Promise<Response> {
    const accessToken = await this.#accessTokenProvider();
    const response = await this.#fetchFn(`${GMAIL_BASE_URL}${path}`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}` },
    }).catch((error: unknown) => {
      throw new MailError('PROVIDER_UNAVAILABLE', 'Could not reach the Gmail API.', {
        cause: error,
      });
    });
    if (response.status === 401 || response.status === 403) {
      const googleApiFailure = await readGoogleApiFailure(response);
      const isAuthProblem =
        response.status === 401 ||
        googleApiFailure.reasons.some((reason) => SCOPE_REASONS.has(reason));
      throw new MailError(
        isAuthProblem ? 'AUTH_FAILED' : 'PROVIDER_UNAVAILABLE',
        googleApiFailure.description,
      );
    }
    return response;
  }
}
