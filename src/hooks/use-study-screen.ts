import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { useAppServices } from '@/app-services';

export function useStudyScreen() {
  const { activity } = useAppServices();
  useFocusEffect(
    useCallback(() => {
      activity.setRouteEligible(true);
      return () => activity.setRouteEligible(false);
    }, [activity]),
  );
  return activity.markActivity.bind(activity);
}
