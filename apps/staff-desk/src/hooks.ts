import { useCallback, useEffect, useState } from 'react';
import { errorText } from './api';

/** Loads data once (and again on reload), keeping the last good data while reloading. Errors are plain text. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]): { data: T | null; error: string; reload: () => Promise<void> } {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(load, deps);
  const reload = useCallback(async () => {
    try {
      setData(await run());
      setError('');
    } catch (e) {
      setError(errorText(e));
    }
  }, [run]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { data, error, reload };
}

/** Runs one action at a time and reports how it went, for buttons that change something. */
export function useAction(): {
  busy: string | null;
  result: { kind: 'error' | 'success'; text: string } | null;
  run: (label: string, action: () => Promise<string>) => Promise<boolean>;
  clear: () => void;
} {
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const run = useCallback(async (label: string, action: () => Promise<string>): Promise<boolean> => {
    setBusy(label);
    setResult(null);
    try {
      const text = await action();
      setResult({ kind: 'success', text });
      return true;
    } catch (e) {
      setResult({ kind: 'error', text: errorText(e) });
      return false;
    } finally {
      setBusy(null);
    }
  }, []);
  return { busy, result, run, clear: () => setResult(null) };
}

/** The part of the address after #, split into parts: "#/tickets/12" -> ["tickets", "12"]. */
export function useRoute(): string[] {
  const read = (): string[] => window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = (): void => setRoute(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export const go = (path: string): void => {
  window.location.hash = `#/${path}`;
};
