import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  CAMPUS_LEADERBOARD,
  CURRENT_STUDENT,
  FOOD_PERSONALITIES,
  INITIAL_CHALLENGES,
  RESTAURANTS,
  REWARDS,
} from '../data/mockData';
import { Challenge, FoodPersonality, LeaderboardEntry, StudentProfile } from '../types';
import {
  advanceChallengeState,
  claimChallengeState,
  createDefaultState,
  PersistedState,
  redeemRewardState,
  sanitizePersistedState,
} from '../state/demoState';

const STORAGE_KEY = 'biteclub_demo_state_v1';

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
  const defaults = createDefaultState(DEFAULT_PERSISTED);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    return sanitizePersistedState(
      JSON.parse(raw),
      defaults,
      new Set(INITIAL_CHALLENGES.map((challenge) => challenge.id))
    );
  } catch {
    return defaults;
  }
}

const BiteClubContext = createContext<BiteClubContextValue | null>(null);

export const BiteClubProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const stateRef = useRef(state);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const commitState = useCallback((next: PersistedState) => {
    stateRef.current = next;
    setState(next);
  }, []);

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
      const target = stateRef.current.challenges.find((c) => c.id === challengeId);
      if (target) {
        const next = advanceChallengeState(stateRef.current, challengeId);
        commitState(next);
        const updated = next.challenges.find((c) => c.id === challengeId);
        const isFinishing = Boolean(updated && updated.currentProgress >= updated.targetProgress);
        showToast(
          isFinishing
            ? `Challenge ready to claim: ${target.title}`
            : `Demo step logged for "${target.title}"`,
          'info'
        );
      }
    },
    [commitState, showToast]
  );

  const claimChallenge = useCallback(
    (challengeId: string) => {
      const target = stateRef.current.challenges.find((c) => c.id === challengeId);
      if (!target) return;
      const transition = claimChallengeState(stateRef.current, challengeId);
      if (!transition.success) {
        return;
      }
      commitState(transition.state);
      showToast(`+${transition.awarded} BitePoints added to your demo balance`, 'success');
    },
    [commitState, showToast]
  );

  const redeemReward = useCallback(
    (rewardId: string) => {
      const reward = REWARDS.find((r) => r.id === rewardId);
      if (!reward) return false;
      const transition = redeemRewardState(stateRef.current, reward);
      if (transition.reason === 'redeemed') {
        showToast('Reward already unlocked in this demo session', 'info');
        return true;
      }
      if (transition.reason === 'insufficient') {
        showToast(
          `Need ${reward.pointsCost - stateRef.current.bitePoints} more BitePoints to unlock`,
          'default'
        );
        return false;
      }
      if (!transition.success) return false;
      commitState(transition.state);
      showToast(`Unlocked "${reward.title}" (simulated demo code)`, 'success');
      return true;
    },
    [commitState, showToast]
  );

  const toggleSavedRestaurant = useCallback(
    (restaurantId: string) => {
      const restaurant = RESTAURANTS.find((r) => r.id === restaurantId);
      const alreadySaved = stateRef.current.savedRestaurantIds.includes(restaurantId);
      commitState({
        ...stateRef.current,
        savedRestaurantIds: alreadySaved
          ? stateRef.current.savedRestaurantIds.filter((id) => id !== restaurantId)
          : [...stateRef.current.savedRestaurantIds, restaurantId],
      });
      if (restaurant) {
        showToast(
          alreadySaved
            ? `Removed ${restaurant.name} from saved spots`
            : `Saved ${restaurant.name} to your tasting list`,
          'info'
        );
      }
    },
    [commitState, showToast]
  );

  const logRestaurantVisit = useCallback(
    (restaurantId: string) => {
      const restaurant = RESTAURANTS.find((r) => r.id === restaurantId);
      if (!restaurant) return;
      if (stateRef.current.visitedRestaurantIds.includes(restaurantId)) {
        showToast(`Already checked in at ${restaurant.name} (demo)`, 'info');
        return;
      }
      commitState({
        ...stateRef.current,
        bitePoints: stateRef.current.bitePoints + restaurant.discoveryBonusPoints,
        visitedRestaurantIds: [...stateRef.current.visitedRestaurantIds, restaurantId],
      });
      showToast(
        `+${restaurant.discoveryBonusPoints} discovery BitePoints for trying ${restaurant.name} (demo)`,
        'success'
      );
    },
    [commitState, showToast]
  );

  const resetDemoProgress = useCallback(() => {
    commitState(createDefaultState(DEFAULT_PERSISTED));
    showToast('Demo progress reset to default MIT Bengaluru sample data', 'info');
  }, [commitState, showToast]);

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
