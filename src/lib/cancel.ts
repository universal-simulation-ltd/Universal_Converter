// Stopping a conversion part way. The pipelines report progress from inside
// their own loops, so a progress callback that throws stops them there; the
// race frees the queue at once even where a step reports nothing for a while.
// No imports, so the self-test can load it under Node.

export class CancelledError extends Error {
  constructor() {
    super('cancelled')
    this.name = 'CancelledError'
  }
}

export function cancellable<T>(
  signal: AbortSignal,
  onProgress: (fraction: number) => void,
  work: (onProgress: (fraction: number) => void) => Promise<T>,
): Promise<T> {
  if (signal.aborted) return Promise.reject(new CancelledError())
  const stopped = new Promise<never>((_, reject) => {
    signal.addEventListener('abort', () => reject(new CancelledError()), { once: true })
  })
  const running = work((fraction) => {
    if (signal.aborted) throw new CancelledError()
    onProgress(fraction)
  })
  return Promise.race([running, stopped])
}
