import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatPage, ChatSummary } from './types';

// A list of chats that keeps itself fresh: the newest page on mount and then every `pollIntervalMs` (skipped while the
// tab is hidden or `pausePolling` says so), older pages on demand. The newest page replaces the start of the list and
// keeps the older ones already loaded that come after it.
export function useChatList(
  fetchPage: ((before?: string) => Promise<ChatPage>) | undefined,
  { pollIntervalMs = 15_000, pausePolling }: { pollIntervalMs?: number; pausePolling?: () => boolean } = {},
) {
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [loading, setLoading] = useState(!!fetchPage);
  const [more, setMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const fetchRef = useRef(fetchPage);
  fetchRef.current = fetchPage;
  const pauseRef = useRef(pausePolling);
  pauseRef.current = pausePolling;
  const olderLoaded = useRef(false);
  const seq = useRef(0);

  const refresh = useCallback(async () => {
    const fetcher = fetchRef.current;
    if (!fetcher) return;
    const mine = ++seq.current;
    try {
      const page = await fetcher();
      if (mine !== seq.current) return;
      setChats((prev) => {
        if (!page.items.length) return [];
        const ids = new Set(page.items.map((c) => c.id));
        const oldest = new Date(page.items[page.items.length - 1].lastMessageAt).getTime();
        return [...page.items, ...prev.filter((c) => !ids.has(c.id) && new Date(c.lastMessageAt).getTime() <= oldest)];
      });
      if (!olderLoaded.current) setMore(page.more);
    } catch {
      // The next check tries again; what is on screen stays.
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!fetchPage) return;
    refresh();
    const interval = setInterval(() => {
      if (document.visibilityState !== 'hidden' && !pauseRef.current?.()) refresh();
    }, pollIntervalMs);
    function onVisible() {
      if (document.visibilityState === 'visible' && !pauseRef.current?.()) refresh();
    }
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      seq.current++;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
    // A new fetcher (another person) starts the list over.
  }, [fetchPage, pollIntervalMs, refresh]);

  const loadMore = useCallback(async () => {
    const fetcher = fetchRef.current;
    if (!fetcher || loadingMore) return;
    setLoadingMore(true);
    try {
      const last = chats[chats.length - 1];
      const page = await fetcher(last?.cursor);
      olderLoaded.current = true;
      setChats((prev) => {
        const have = new Set(prev.map((c) => c.id));
        return [...prev, ...page.items.filter((c) => !have.has(c.id))];
      });
      setMore(page.more);
    } finally {
      setLoadingMore(false);
    }
  }, [chats, loadingMore]);

  return { chats, loading, more, loadingMore, loadMore, refresh };
}
