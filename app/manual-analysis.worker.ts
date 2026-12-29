import { manualAnalysis, type ManualPersonInput } from '@/lib/manual-compatibility';
import type { SharedChart } from '@/lib/social';

// Short-lived worker. Only the sampled birth window is expensive. Daily updates
// reuse these samples in the view without repeating the astronomical calculation.
self.onmessage = ({ data }: MessageEvent<{ chart: SharedChart; input: ManualPersonInput }>) => {
  try {
    self.postMessage({ result: manualAnalysis(data.chart, data.input) });
  } catch (error) {
    self.postMessage({ error: error instanceof Error && !('issues' in error)
      ? error.message : 'Girdiğin tarih, saat veya dereceyi kontrol et.' });
  }
};
