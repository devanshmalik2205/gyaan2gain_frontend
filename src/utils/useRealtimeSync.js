import { useEffect, useRef } from 'react';

const CHANNEL_NAME = 'g2g-realtime-sync';
const listeners = new Set();

let broadcastChannel = null;
if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
  try {
    broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
    broadcastChannel.onmessage = (event) => {
      const topics = Array.isArray(event?.data?.topics) ? event.data.topics : ['all'];
      notifyLocal(topics);
    };
  } catch {
    broadcastChannel = null;
  }
}

function notifyLocal(topics) {
  const topicSet = new Set(topics);
  for (const listener of listeners) {
    if (
      topicSet.has('all') ||
      listener.topics.includes('all') ||
      listener.topics.some((t) => topicSet.has(t))
    ) {
      listener.fn();
    }
  }
}

/**
 * Broadcasts a real-time invalidation event to all mounted modules
 * (and any other open browser tabs of the app).
 */
export function emitSync(topics = ['all']) {
  const list = Array.isArray(topics) ? topics : [topics];
  notifyLocal(list);
  if (broadcastChannel) {
    try {
      broadcastChannel.postMessage({ topics: list, ts: Date.now() });
    } catch {
      // ignore closed channel errors
    }
  }
}

/**
 * Keeps any module synchronized in real time via:
 * 1. Immediate cross-module & cross-tab event bus invalidation
 * 2. Window focus / tab visibility / network reconnect refresh
 * 3. Adaptive silent background polling (pauses automatically when tab is hidden)
 */
export function useRealtimeSync(
  syncFn,
  {
    topics = ['all'],
    intervalMs = 6000,
    enabled = true,
  } = {}
) {
  const fnRef = useRef(syncFn);
  const inFlightRef = useRef(false);
  const topicsKey = Array.isArray(topics) ? topics.join('|') : String(topics);

  useEffect(() => {
    fnRef.current = syncFn;
  }, [syncFn]);

  useEffect(() => {
    if (!enabled) return;

    const trigger = async () => {
      if (inFlightRef.current) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      inFlightRef.current = true;
      try {
        await fnRef.current?.({ silent: true });
      } catch {
        // swallow transient background sync errors
      } finally {
        inFlightRef.current = false;
      }
    };

    const topicList = topicsKey.split('|').filter(Boolean);
    const entry = { topics: topicList.length ? topicList : ['all'], fn: trigger };
    listeners.add(entry);

    const handleVisibility = () => {
      if (!document.hidden) trigger();
    };
    const handleFocus = () => trigger();
    const handleOnline = () => trigger();

    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);

    let timer = null;
    if (intervalMs > 0) {
      timer = setInterval(trigger, intervalMs);
    }

    return () => {
      listeners.delete(entry);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (timer) clearInterval(timer);
    };
  }, [enabled, intervalMs, topicsKey]);
}
