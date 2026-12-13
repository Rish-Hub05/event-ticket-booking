import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import type { EventFilters, EventItem } from '../api/types';
import { hasActiveFilters } from '../components/FilterBar';

/**
 * Load events for the given filters (debounced). With no filters this is the
 * upcoming list; with filters it uses the search endpoint. `all` forces search
 * so admins also see past events.
 */
export function useEvents(filters: EventFilters, { all = false } = {}) {
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const key = JSON.stringify(filters);

  useEffect(() => {
    let cancelled = false;
    const parsed = JSON.parse(key) as EventFilters;
    const timer = setTimeout(() => {
      setError(null);
      const request = all || hasActiveFilters(parsed) ? api.searchEvents(parsed) : api.listEvents();
      request
        .then(({ events }) => !cancelled && setEvents(events))
        .catch((e: Error) => !cancelled && setError(e.message));
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key, all, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const replace = useCallback((updated: EventItem) => setEvents((list) => list?.map((e) => (e.id === updated.id ? updated : e)) ?? null), []);
  const remove = useCallback((id: string) => setEvents((list) => list?.filter((e) => e.id !== id) ?? null), []);

  return { events, error, reload, replace, remove };
}
