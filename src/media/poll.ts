export type AsyncTaskStatus = "PROCESSING" | "SUCCESS" | "FAIL" | string;

export interface PollOptions {
  intervalMs?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  onStatus?: (status: AsyncTaskStatus, raw: unknown) => void;
}

export async function pollUntil<T>(
  fetchOnce: () => Promise<{ done: boolean; status: AsyncTaskStatus; value?: T; raw: unknown }>,
  options: PollOptions = {},
): Promise<T> {
  const intervalMs = options.intervalMs ?? 2000;
  const timeoutMs = options.timeoutMs ?? 180_000;
  const started = Date.now();

  while (true) {
    if (options.signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }
    const once = await fetchOnce();
    options.onStatus?.(once.status, once.raw);
    if (once.done && once.value !== undefined) return once.value;
    if (once.status === "FAIL") {
      throw new Error("异步任务失败（FAIL）");
    }
    if (Date.now() - started > timeoutMs) {
      throw new Error("异步任务超时");
    }
    await sleep(intervalMs, options.signal);
  }
}

function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const t = window.setTimeout(() => resolve(), ms);
    signal?.addEventListener(
      "abort",
      () => {
        window.clearTimeout(t);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });
}
