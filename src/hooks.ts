import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { api, getCachedResource, setCachedResource } from './api';

export function useDebounce<T>(value: T, ms = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

export function useResource<T>(path: string) {
  const initial = getCachedResource<T>(path);
  const [data, setData] = useState<T | null>(initial ? initial.data : null),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(!initial),
    [revision, setRevision] = useState(0);

  useEffect(() => {
    let live = true;
    const cached = revision === 0 ? getCachedResource<T>(path) : null;
    if (cached) {
      setData(cached.data);
      setLoading(false);
      setError('');
      if (cached.fresh) return () => { live = false; };
    } else {
      setLoading(true);
      setError('');
    }

    api<T>(path)
      .then((v) => {
        if (!live) return;
        setCachedResource(path, v);
        setData(v);
      })
      .catch((e) => {
        if (!live) return;
        setError(e.message);
        toast.error(e.message, { id: `fetch-err-${path}` });
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [path, revision]);

  return { data, error, loading, reload: () => setRevision((v) => v + 1) };
}
