'use client';
import { useEffect, useState, useRef } from 'react';
import type { Period, Sky } from '@/lib/astrology';
import { isSkyCurrent, startSkyRefresh, skyCacheKey } from '@/lib/sky-refresh';

export function useSky(period: Period, initialSky: Sky) {
  // At most one public snapshot per period. Never cache profile or session data here.
  const recent=useRef<Partial<Record<Period,Sky>>>({[initialSky.period]:initialSky});
  const [sky, setSky] = useState(initialSky);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState<number|null>(null);
  const [checkedAt, setCheckedAt] = useState<number|null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => startSkyRefresh<Sky>({
    async load(signal) {
      const cached=recent.current[period];
      const now=Date.now();
      if(cached && isSkyCurrent(cached,period,now) && skyCacheKey(period,cached.generatedAt)===skyCacheKey(period,now))return cached;
      const response = await fetch(`/api/sky?period=${period}`, {
        signal, cache: 'no-store', credentials: 'same-origin',
      });
      if (!response.ok) throw new Error('Gökyüzü güncellenemedi. Bağlantını kontrol et; yeniden denenecek.');
      const value=await response.json() as Sky;
      if(!isSkyCurrent(value,period,Date.now()))throw new Error('Dönemi geçmiş gökyüzü yanıtı.');
      return value;
    },
    onStart() { setCheckedAt(Date.now()); setBusy(true); },
    onData(value) { const now=Date.now(); recent.current[period]=value; setSky(value); setError(''); setCheckedAt(now); setUpdatedAt(value.generatedAt??now); },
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
