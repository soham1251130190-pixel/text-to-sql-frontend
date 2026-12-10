import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import type { HealthStatus } from '../types/api';

export function useHealth() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getHealth();
      setHealth(data);
      setOffline(false);
    } catch {
      setHealth(null);
      setOffline(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { health, loading, offline, refresh };
}
