/** Run `fn`, retrying on failure with a growing delay. Throws the last error. */
export async function withRetry<T>(
  fn: () => Promise<T>,
  opts: { retries: number; baseDelayMs: number; sleep?: (ms: number) => Promise<void>; shouldStop?: () => boolean },
): Promise<T> {
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  let lastError: unknown;
  for (let attempt = 0; attempt <= opts.retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt === opts.retries || opts.shouldStop?.()) break;
      await sleep(opts.baseDelayMs * 2 ** attempt);
    }
  }
  throw lastError;
}
