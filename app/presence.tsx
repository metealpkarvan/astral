'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';
import { lastSeenLabel, pulseIntervalMs, type PresenceSnapshot } from '@/lib/presence';
import type { Member } from '@/lib/social';

type Session = {
  data: PresenceSnapshot | null;
  failed: boolean;
  refresh: (visible?: boolean) => void;
};
const Presence = createContext<Session>({ data: null, failed: false, refresh: () => {} });

export function PresenceProvider({
  enabled,
  watch,
  children,
}: {
  enabled: boolean;
  watch: boolean;
  children: ReactNode;
}) {
  const [data, setData] = useState<PresenceSnapshot | null>(null);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const refresh = useCallback((visible?: boolean) => {
    if (visible !== undefined) setData((prev) => (prev ? { ...prev, visible } : prev));
    setVersion((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let request: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function pause() {
      clearTimeout(timer);
      request?.abort();
      request = undefined;
      setData(null);
      setFailed(!navigator.onLine);
    }
    async function tick() {
      clearTimeout(timer);
      if (!active || request || document.visibilityState !== 'visible') return;
      if (!navigator.onLine) return pause();
      const controller = (request = new AbortController());
      const timeout = setTimeout(() => controller.abort(), 10000);
      try {
        const next = await api<PresenceSnapshot>('social/presence', 'POST', { watch }, controller.signal);
        if (active && request === controller) {
          setData(watch ? next : null);
          setFailed(false);
        }
      } catch {
        if (active && request === controller) {
          setData(null);
          setFailed(true);
        }
      } finally {
        clearTimeout(timeout);
        if (active && request === controller) {
          request = undefined;
          timer = setTimeout(tick, pulseIntervalMs);
        }
      }
    }
    function wake() {
      if (document.visibilityState === 'visible' && navigator.onLine) void tick();
      else pause();
    }
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('pagehide', pause);
    window.addEventListener('pageshow', wake);
    window.addEventListener('online', wake);
    window.addEventListener('offline', pause);
    // Leave the account and home requests on the critical path. Friends need an immediate snapshot.
    timer = setTimeout(tick, watch ? 0 : 1200);
    return () => {
      active = false;
      clearTimeout(timer);
      request?.abort();
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('pagehide', pause);
      window.removeEventListener('pageshow', wake);
      window.removeEventListener('online', wake);
      window.removeEventListener('offline', pause);
    };
  }, [enabled, watch, version]);

  return (
    <Presence.Provider value={{ data: enabled && watch ? data : null, failed, refresh }}>
      {children}
    </Presence.Provider>
  );
}

export const usePresenceRefresh = () => useContext(Presence).refresh;

type Contact = Pick<Member, 'requestId' | 'connection'>;

export function PresenceHint({ friends }: { friends: Contact[] }) {
  const { data } = useContext(Presence);
  if (!data) return null;
  const known = new Set(data.friends.filter((f) => f.online || f.lastSeen !== null).map((f) => f.id));
  if (!friends.some((m) => m.connection === 'accepted' && m.requestId && !known.has(m.requestId))) return null;
  return (
    <p className="tiny-note presence-hint">
      Son görülme, arkadaşın Astral’ı paylaşım açıkken kullandığında görünür. Paylaşım kapalıysa gizli kalır.
    </p>
  );
}

export function FriendStatus({ member }: { member: Contact }) {
  const { data, failed } = useContext(Presence);
  if (member.connection !== 'accepted' || !member.requestId) return null;
  const item = data?.friends.find((f) => f.id === member.requestId);
  let label = 'Son görülme bilgisi yok';
  if (!data) label = failed ? 'Durum alınamadı' : 'Durum yükleniyor…';
  else if (item?.online) label = 'Çevrimiçi';
  else if (item?.lastSeen != null) label = lastSeenLabel(item.lastSeen, data.now);
  return (
    <span className={'friend-presence' + (item?.online ? ' online' : '')}>
      <i aria-hidden="true" />
      {label}
    </span>
  );
}

export function PresenceSetting() {
  const { data, failed, refresh } = useContext(Presence);
  const [saving, setSaving] = useState(false);
  async function change(visible: boolean) {
    setSaving(true);
    try {
      await api('social/presence', 'PUT', { visible });
      refresh(visible);
      toast.success(visible ? 'Durumun arkadaşlarına açık.' : 'Çevrimiçi durumun ve son görülmen gizlendi.');
    } catch {
      toast.error('Durum ayarın kaydedilemedi. Tekrar dene.');
    } finally {
      setSaving(false);
    }
  }
  if (failed && !data)
    return (
      <button className="editorial-link" onClick={() => refresh()}>
        Durumlar yüklenemedi · Tekrar dene
      </button>
    );
  return (
    <label className="presence-setting">
      <span>Çevrimiçi durumumu ve son görülmemi arkadaşlarıma göster</span>
      <input
        type="checkbox"
        role="switch"
        disabled={!data || saving}
        checked={!!data?.visible}
        onChange={(e) => void change(e.target.checked)}
      />
    </label>
  );
}
