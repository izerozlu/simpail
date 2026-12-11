// The `fetch` signature the Gmail adapters use. Tests pass a fake.
export type FetchFn = (input: string, init?: RequestInit) => Promise<Response>;
