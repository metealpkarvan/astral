import { manualAnalysis, type ManualAnalysis, type ManualPersonInput } from '@/lib/manual-compatibility';
import type { SharedChart } from '@/lib/social';

export async function analyzePerson(chart: SharedChart, input: ManualPersonInput, signal: AbortSignal) {
  signal.throwIfAborted();
  const sampleDay = input.birthDate && input.location && !input.birthTime &&
    !Object.values(input.degrees ?? {}).some(v => v !== undefined);
  if (!sampleDay || typeof Worker === 'undefined') return manualAnalysis(chart, input);
  let worker: Worker | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let cancel: (() => void) | undefined;
  try {
    worker = new Worker(new URL('./manual-analysis.worker.ts', import.meta.url), { type: 'module' });
    const task = worker;
    const response = await new Promise<{ result: ManualAnalysis } | { error: string } | null>((resolve, reject) => {
      cancel = () => reject(signal.reason);
      signal.addEventListener('abort', cancel, { once: true });
      task.onmessage = event => resolve(event.data);
      task.onerror = event => { event.preventDefault(); resolve(null); };
      task.onmessageerror = () => resolve(null);
      timer = setTimeout(() => resolve(null), 12000);
      task.postMessage({ chart, input });
    });
    if (response && 'error' in response) throw new Error(response.error);
    if (response) return response.result;
  } catch (error) {
    // Keep an existing cached app usable if a browser blocks the worker.
    if (worker || signal.aborted) throw error;
  } finally {
    clearTimeout(timer);
    worker?.terminate();
    if (cancel) signal.removeEventListener('abort', cancel);
  }
  signal.throwIfAborted();
  return manualAnalysis(chart, input);
}
