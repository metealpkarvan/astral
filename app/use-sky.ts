'use client';
import { useEffect, useState } from 'react';
import type { Period, Sky } from '@/lib/astrology';
import { isSkyCurrent, startSkyRefresh } from '@/lib/sky-refresh';

export function useSky(period: Period, initialSky: Sky) {
  const [sky, setSky] = useState(initialSky);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState<number|null>(null);
  const [checkedAt, setCheckedAt] = useState<number|null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => startSkyRefresh<Sky>({
    async load(signal) {
      const response = await fetch(`/api/sky?period=${period}`, {
        signal, cache: 'no-store', credentials: 'same-origin',
      });
      if (!response.ok) throw new Error('Gökyüzü güncellenemedi. Bağlantını kontrol et; yeniden denenecek.');
      const value=await response.json() as Sky;
      if(!isSkyCurrent(value,period,Date.now()))throw new Error('Dönemi geçmiş gökyüzü yanıtı.');
      return value;
    },
    onStart() { setCheckedAt(Date.now()); setBusy(true); },
    onData(value) { const now=Date.now(); setSky(value); setError(''); setCheckedAt(now); setUpdatedAt(now); },
    onError() { setError('Gökyüzü güncellenemedi. Bağlantını kontrol et; yeniden denenecek.'); },
    onFinish() { setCheckedAt(Date.now()); setBusy(false); },
    visible: () => document.visibilityState === 'visible',
    subscribe(wake) {
      document.addEventListener('visibilitychange', wake);
      for (const event of ['focus', 'pageshow', 'online']) window.addEventListener(event, wake);
      return () => {
        document.removeEventListener('visibilitychange', wake);
        for (const event of ['focus', 'pageshow', 'online']) window.removeEventListener(event, wake);
      };
    },
  }), [period,attempt]);
  return { sky, current:checkedAt===null?sky.period===period:isSkyCurrent(sky,period,checkedAt), busy: busy || sky.period !== period, error, updatedAt, retry:()=>setAttempt(value=>value+1) };
}
