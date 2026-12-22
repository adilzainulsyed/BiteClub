import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  CAMPUS_LEADERBOARD,
  CURRENT_STUDENT,
  FOOD_PERSONALITIES,
  INITIAL_CHALLENGES,
  RESTAURANTS,
  REWARDS,
} from '../data/mockData';
import { Challenge, FoodPersonality, LeaderboardEntry, StudentProfile } from '../types';

const STORAGE_KEY = 'biteclub_demo_state_v1';

interface PersistedState {
  bitePoints: number;
  challenges: Challenge[];
  redeemedRewardIds: string[];
  savedRestaurantIds: string[];
  visitedRestaurantIds: string[];
}

interface ToastMessage {
  id: number;
  text: string;
  tone: 'default' | 'success' | 'info';
}

interface BiteClubContextValue {
  student: StudentProfile;
  personality: FoodPersonality;
  challenges: Challenge[];
  redeemedRewardIds: string[];
  savedRestaurantIds: string[];
  visitedRestaurantIds: string[];
  liveCampusLeaderboard: LeaderboardEntry[];
  toast: ToastMessage | null;
  dismissToast: () => void;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  advanceChallenge: (challengeId: string) => void;
  claimChallenge: (challengeId: string) => void;
  redeemReward: (rewardId: string) => boolean;
  toggleSavedRestaurant: (restaurantId: string) => void;
  logRestaurantVisit: (restaurantId: string) => void;
  resetDemoProgress: () => void;
}

const DEFAULT_PERSISTED: PersistedState = {
  bitePoints: CURRENT_STUDENT.bitePoints,
  challenges: INITIAL_CHALLENGES,
  redeemedRewardIds: [],
  savedRestaurantIds: ['rest-darshini', 'rest-kobe'],
  visitedRestaurantIds: ['rest-darshini', 'rest-biryani'],
};

function loadInitialState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      bitePoints:
        typeof parsed.bitePoints === 'number' ? parsed.bitePoints : DEFAULT_PERSISTED.bitePoints,
      challenges: Array.isArray(parsed.challenges) && parsed.challenges.length > 0
        ? parsed.challenges
        : DEFAULT_PERSISTED.challenges,
      redeemedRewardIds: Array.isArray(parsed.redeemedRewardIds)
        ? parsed.redeemedRewardIds
        : DEFAULT_PERSISTED.redeemedRewardIds,
      savedRestaurantIds: Array.isArray(parsed.savedRestaurantIds)
        ? parsed.savedRestaurantIds
        : DEFAULT_PERSISTED.savedRestaurantIds,
      visitedRestaurantIds: Array.isArray(parsed.visitedRestaurantIds)
        ? parsed.visitedRestaurantIds
        : DEFAULT_PERSISTED.visitedRestaurantIds,
    };
  } catch {
    return DEFAULT_PERSISTED;
  }
}

const BiteClubContext = createContext<BiteClubContextValue | null>(null);

export const BiteClubProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues in restricted browser contexts.
    }
  }, [state]);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'default') => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((prev) => (prev?.id === toast.id ? null : prev));
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const advanceChallenge = useCallback(
    (challengeId: string) => {
      setState((prev) => {
        const nextChallenges = prev.challenges.map((challenge) => {
          if (challenge.id !== challengeId || challenge.currentProgress >= challenge.targetProgress) {
            return challenge;
          }
          const updated = challenge.currentProgress + 1;
          return { ...challenge, currentProgress: updated };
        });
        return { ...prev, challenges: nextChallenges };
      });
      const target = state.challenges.find((c) => c.id === challengeId);
      if (target) {
        const isFinishing = target.currentProgress + 1 >= target.targetProgress;
        showToast(
          isFinishing
            ? `Challenge ready to claim: ${target.title}`
            : `Demo step logged for "${target.title}"`,
          'info'
        );
      }
    },
    [showToast, state.challenges]
  );

  const claimChallenge = useCallback(
    (challengeId: string) => {
      const target = state.challenges.find((c) => c.id === challengeId);
      if (!target || target.claimed || target.currentProgress < target.targetProgress) {
        return;
      }
      setState((prev) => ({
        ...prev,
        bitePoints: prev.bitePoints + target.rewardPoints,
        challenges: prev.challenges.map((challenge) =>
          challenge.id === challengeId
            ? {
                ...challenge,
                claimed: true,
                deadlineLabel: 'Claimed just now',
                stepActionLabel: 'Claimed',
              }
            : challenge
        ),
      }));
      showToast(`+${target.rewardPoints} BitePoints added to your demo balance`, 'success');
    },
    [showToast, state.challenges]
  );

  const redeemReward = useCallback(
    (rewardId: string) => {
      const reward = REWARDS.find((r) => r.id === rewardId);
      if (!reward) return false;
      if (state.redeemedRewardIds.includes(rewardId)) {
        showToast('Reward already unlocked in this demo session', 'info');
        return true;
      }
      if (state.bitePoints < reward.pointsCost) {
        showToast(`Need ${reward.pointsCost - state.bitePoints} more BitePoints to unlock`, 'default');
        return false;
      }
      setState((prev) => ({
        ...prev,
        bitePoints: prev.bitePoints - reward.pointsCost,
        redeemedRewardIds: [...prev.redeemedRewardIds, rewardId],
      }));
      showToast(`Unlocked "${reward.title}" (simulated demo code)`, 'success');
      return true;
    },
    [showToast, state.bitePoints, state.redeemedRewardIds]
  );

  const toggleSavedRestaurant = useCallback(
    (restaurantId: string) => {
      const restaurant = RESTAURANTS.find((r) => r.id === restaurantId);
      const alreadySaved = state.savedRestaurantIds.includes(restaurantId);
      setState((prev) => ({
        ...prev,
        savedRestaurantIds: alreadySaved
          ? prev.savedRestaurantIds.filter((id) => id !== restaurantId)
          : [...prev.savedRestaurantIds, restaurantId],
      }));
      if (restaurant) {
        showToast(
          alreadySaved
            ? `Removed ${restaurant.name} from saved spots`
            : `Saved ${restaurant.name} to your tasting list`,
          'info'
        );
      }
    },
    [showToast, state.savedRestaurantIds]
  );

  const logRestaurantVisit = useCallback(
    (restaurantId: string) => {
      const restaurant = RESTAURANTS.find((r) => r.id === restaurantId);
      if (!restaurant) return;
      if (state.visitedRestaurantIds.includes(restaurantId)) {
        showToast(`Already checked in at ${restaurant.name} (demo)`, 'info');
        return;
      }
      setState((prev) => ({
        ...prev,
        bitePoints: prev.bitePoints + restaurant.discoveryBonusPoints,
        visitedRestaurantIds: [...prev.visitedRestaurantIds, restaurantId],
      }));
      showToast(
        `+${restaurant.discoveryBonusPoints} discovery BitePoints for trying ${restaurant.name} (demo)`,
        'success'
      );
    },
    [showToast, state.visitedRestaurantIds]
  );

  const resetDemoProgress = useCallback(() => {
    setState(DEFAULT_PERSISTED);
    showToast('Demo progress reset to default MIT Bengaluru sample data', 'info');
  }, [showToast]);

  const liveCampusLeaderboard = useMemo<LeaderboardEntry[]>(() => {
    const merged = CAMPUS_LEADERBOARD.map((entry) =>
      entry.isCurrentUser ? { ...entry, bitePoints: state.bitePoints } : entry
    );
    merged.sort((a, b) => b.bitePoints - a.bitePoints);
    return merged.map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
    }));
  }, [state.bitePoints]);

  const student = useMemo<StudentProfile>(() => {
    const me = liveCampusLeaderboard.find((e) => e.isCurrentUser);
    return {
      ...CURRENT_STUDENT,
      bitePoints: state.bitePoints,
      campusRank: me?.rank ?? CURRENT_STUDENT.campusRank,
      restaurantsExplored: Math.max(
        CURRENT_STUDENT.restaurantsExplored,
        12 + state.visitedRestaurantIds.length
      ),
    };
  }, [liveCampusLeaderboard, state.bitePoints, state.visitedRestaurantIds.length]);

  const value = useMemo<BiteClubContextValue>(
    () => ({
      student,
      personality: FOOD_PERSONALITIES[student.personalityId],
      challenges: state.challenges,
      redeemedRewardIds: state.redeemedRewardIds,
      savedRestaurantIds: state.savedRestaurantIds,
      visitedRestaurantIds: state.visitedRestaurantIds,
      liveCampusLeaderboard,
      toast,
      dismissToast,
      showToast,
      advanceChallenge,
      claimChallenge,
      redeemReward,
      toggleSavedRestaurant,
      logRestaurantVisit,
      resetDemoProgress,
    }),
    [
      advanceChallenge,
      claimChallenge,
      dismissToast,
      liveCampusLeaderboard,
      logRestaurantVisit,
      redeemReward,
      resetDemoProgress,
      showToast,
      state.challenges,
      state.redeemedRewardIds,
      state.savedRestaurantIds,
      state.visitedRestaurantIds,
      student,
      toast,
      toggleSavedRestaurant,
    ]
  );

  return <BiteClubContext.Provider value={value}>{children}</BiteClubContext.Provider>;
};

export function useBiteClub(): BiteClubContextValue {
  const ctx = useContext(BiteClubContext);
  if (!ctx) {
    throw new Error('useBiteClub must be used inside BiteClubProvider');
  }
  return ctx;
}
