import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { localDateString } from '@/src/game/calendar';
import { loadAnalyticsData } from '@/src/storage/analytics';

type DashboardData = Awaited<ReturnType<typeof loadAnalyticsData>>;

export function useStatisticsDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(localDateString);
  const request = useRef(0);
  const refresh = useCallback(() => {
    const id = ++request.current;
    setToday(localDateString());
    loadAnalyticsData().then((next) => {
      if (id === request.current) { setData(next); setError(null); }
    }).catch((failure) => {
      console.error('Unable to load statistics', failure);
      if (id === request.current) setError('Statistics could not be loaded. Please try again.');
    });
  }, []);

  useFocusEffect(useCallback(() => {
    refresh();
    return () => { request.current += 1; };
  }, [refresh]));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') refresh(); });
    const timer = setInterval(() => {
      if (localDateString() !== today) refresh();
    }, 60_000);
    return () => { subscription.remove(); clearInterval(timer); };
  }, [refresh, today]);
  return { data, error, today, refresh };
}
