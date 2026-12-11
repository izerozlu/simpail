// Maps items with an async mapper, with at most `limit` calls running at once.
// Results keep the order of the input. The first rejection rejects the result.
export const mapWithConcurrency = async <T, R>(
  items: ReadonlyArray<T>,
  limit: number,
  mapper: (item: T) => Promise<R>,
): Promise<Array<R>> => {
  const results = Array.from<R>({ length: items.length });
  let nextIndex = 0;
  const worker = async (): Promise<void> => {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await mapper(items[index] as T);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
};
