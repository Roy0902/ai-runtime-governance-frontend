import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchDiagnosticLogs,
  type DiagnosticCounts,
  type DiagnosticLevel,
  type DiagnosticLogEntry,
} from './DiagnosticLogsApi';

const POLL_INTERVAL_MS = 5_000;
const MAX_ITEMS = 500;

export interface DiagnosticLogsState {
  items: DiagnosticLogEntry[];
  counts: DiagnosticCounts | null;
  nextCursor: string | null;
  loading: boolean;
  pending: boolean;
  error: unknown;
  refresh: () => void;
  loadMore: () => void;
}

function mergeNewest(
  previous: DiagnosticLogEntry[],
  incoming: DiagnosticLogEntry[],
): DiagnosticLogEntry[] {
  const known = new Set(previous.map((entry) => entry.id));
  const additions = incoming.filter((entry) => !known.has(entry.id));
  return additions.length ? [...additions, ...previous].slice(0, MAX_ITEMS) : previous;
}

/**
 * Paginated warning/error console for one severity filter.
 *
 * The first page also carries current totals. Polling merges new rows at the
 * top without disturbing the load-more cursor, so a reader can keep scrolling
 * through older entries while fresh warnings and errors arrive.
 */
export function useDiagnosticLogs(level: DiagnosticLevel | null): DiagnosticLogsState {
  const [items, setItems] = useState<DiagnosticLogEntry[]>([]);
  const [counts, setCounts] = useState<DiagnosticCounts | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const cursor = useRef<string | null>(null);
  const generation = useRef(0);
  const loadingRef = useRef(true);
  const pendingRef = useRef(false);
  const pollingRef = useRef(false);

  const load = useCallback(async (append: boolean) => {
    if (append && pendingRef.current) {
      return;
    }
    const current = ++generation.current;
    setError(null);
    if (append) {
      pendingRef.current = true;
      setPending(true);
    } else {
      loadingRef.current = true;
      setLoading(true);
    }
    try {
      const page = await fetchDiagnosticLogs(level, append ? cursor.current : null);
      if (current !== generation.current) {
        return;
      }
      cursor.current = page.nextCursor;
      setNextCursor(page.nextCursor);
      if (page.counts) {
        setCounts(page.counts);
      }
      setItems((previous) => (append ? [...previous, ...page.items] : page.items));
    } catch (caught) {
      if (current === generation.current) {
        setError(caught);
      }
    } finally {
      pendingRef.current = false;
      if (current === generation.current) {
        loadingRef.current = false;
        setLoading(false);
        setPending(false);
      }
    }
  }, [level]);

  useEffect(() => {
    cursor.current = null;
    setItems([]);
    setNextCursor(null);
    setError(null);
    void load(false);
    return () => {
      generation.current += 1;
    };
  }, [load]);

  const poll = useCallback(async () => {
    if (loadingRef.current || pendingRef.current || pollingRef.current || document.hidden) {
      return;
    }
    const current = generation.current;
    pollingRef.current = true;
    try {
      const page = await fetchDiagnosticLogs(level, null);
      if (current !== generation.current) {
        return;
      }
      if (page.counts) {
        setCounts(page.counts);
      }
      setItems((previous) => mergeNewest(previous, page.items));
    } catch {
      // A failed poll keeps the entries already shown. The manual refresh
      // surfaces the error when the reader asks for it.
    } finally {
      pollingRef.current = false;
    }
  }, [level]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void poll();
    }, POLL_INTERVAL_MS);
    const onVisibility = () => {
      if (!document.hidden) {
        void poll();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [poll]);

  const refresh = useCallback(() => {
    cursor.current = null;
    void load(false);
  }, [load]);

  const loadMore = useCallback(() => {
    if (cursor.current) {
      void load(true);
    }
  }, [load]);

  return { items, counts, nextCursor, loading, pending, error, refresh, loadMore };
}
