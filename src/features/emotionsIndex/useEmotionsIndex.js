// Hook for the Emotions Index: loads a user's mood history for the last 30
// days once (both the 7 and 30 day views use it), and again when their mood
// changes.
import { useEffect, useState } from "react";
import { friendlyError } from "../../utils/errors";
import { getLastDays } from "../../utils/time";
import { collectMoodChanges, findDailyMoods } from "./emotionsIndex";
import { fetchMoodDays } from "./moodHistoryService";

export const LONGEST_RANGE = 30;

// Takes the user's ID and profile. Returns dailyMoods (the last 30 days,
// oldest first, each with its moodKey; null before the first load),
// isLoading and errorMessage.
export default function useEmotionsIndex(uid, profile) {
  const [savedDays, setSavedDays] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState(null);
  // Loads again after the user changes their mood (a new time is saved).
  const moodTime = profile?.moodUpdatedAt?.toMillis() ?? null;

  useEffect(() => {
    if (!uid) return undefined;
    // Stops a slow, older load from replacing a newer one.
    let isCurrent = true;
    setErrorMessage(null);
    fetchMoodDays(uid, getLastDays(LONGEST_RANGE)[0].key)
      .then((days) => {
        if (isCurrent) setSavedDays(days);
      })
      .catch((error) => {
        if (isCurrent) setErrorMessage(friendlyError(error));
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [uid, moodTime]);

  const dailyMoods = savedDays
    ? findDailyMoods(collectMoodChanges(savedDays, profile), getLastDays(LONGEST_RANGE))
    : null;

  return { dailyMoods, isLoading, errorMessage };
}
