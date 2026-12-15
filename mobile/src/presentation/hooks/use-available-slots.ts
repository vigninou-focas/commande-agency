import { useCallback, useEffect, useRef, useState } from 'react';
import { Slot } from '../../domain/entities/slot';
import { useUseCases } from '../container';
import { toDisplayMessage } from '../error-message';

export interface AvailableSlots {
  slots: Slot[];
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  reload: () => Promise<void>;
}

const MILLISECONDS_PER_DAY = 86_400_000;

export interface AvailableSlotsFilters {
  onlyAvailable: boolean;
  horizonInDays: number;
}

export function useAvailableSlots(filters: AvailableSlotsFilters): AvailableSlots {
  const { listAvailableSlots } = useUseCases();
  const { onlyAvailable, horizonInDays } = filters;
  const [slots, setSlots] = useState<Slot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const load = useCallback(
    async (silent: boolean) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const found = await listAvailableSlots.execute({
          to: new Date(Date.now() + horizonInDays * MILLISECONDS_PER_DAY),
          onlyAvailable,
        });
        if (!isMounted.current) {
          return;
        }
        setSlots(found);
        setError(null);
      } catch (caught) {
        if (isMounted.current) {
          setError(toDisplayMessage(caught));
        }
      } finally {
        if (isMounted.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [listAvailableSlots, onlyAvailable, horizonInDays],
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  const refresh = useCallback(() => load(true), [load]);
  const reload = useCallback(() => load(false), [load]);

  return { slots, isLoading, isRefreshing, error, refresh, reload };
}
