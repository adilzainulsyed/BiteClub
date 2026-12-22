import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DEMO_SEED } from '../data/mockData';
import { GAMIFICATION_CONFIG } from '../data/gamificationConfig';
import {
  claimChallenge as claimChallengeTransition,
  createInitialGamificationState,
  deriveBalances,
  deriveWeeklyActivity,
  deriveWeeklyScore,
  getChallenges,
  IdFactory,
  isValidGamificationState,
  LeaderboardScore,
  migrateLegacyGamificationState,
  rankLeaderboard,
  recordCompletedOrder,
  redeemReward as redeemRewardTransition,
  weekKey,
} from '../state/gamification';
import {
  ChallengeView,
  FoodPersonality,
  GamificationState,
  LeaderboardEntry,
  Reward,
  StudentProfile,
} from '../types';

const STORAGE_KEY = 'biteclub_demo_state_v2';
const LEGACY_STORAGE_KEY = 'biteclub_demo_state_v1';
const newId: IdFactory = () => crypto.randomUUID();

interface ToastMessage {
  id: number;
  text: string;
  tone: 'default' | 'success' | 'info';
}

interface BiteClubContextValue {
  student: StudentProfile;
  personality: FoodPersonality;
  challenges: ChallengeView[];
  rewards: Reward[];
  redeemedRewardIds: string[];
  savedRestaurantIds: string[];
  visitedRestaurantIds: string[];
  liveCampusLeaderboard: LeaderboardEntry[];
  weeklyActivity: ReturnType<typeof deriveWeeklyActivity>;
  rankLeaderboardEntries: (entries: LeaderboardEntry[]) => LeaderboardEntry[];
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

function loadInitialState(): GamificationState {
  const defaults = createInitialGamificationState(
    [...DEMO_SEED.savedRestaurantIds],
    [...DEMO_SEED.visitedRestaurantIds]
  );
  try {
    const current = window.localStorage.getItem(STORAGE_KEY);
    if (current) {
      const parsed: unknown = JSON.parse(current);
      return isValidGamificationState(parsed) ? parsed : defaults;
    }
    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) return migrateLegacyGamificationState(JSON.parse(legacy), new Date());
  } catch {
    return defaults;
  }
  return defaults;
}

const BiteClubContext = createContext<BiteClubContextValue | null>(null);

export const BiteClubProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<GamificationState>(loadInitialState);
  const stateRef = useRef(state);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const now = new Date();

  const commitState = useCallback((next: GamificationState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'default') => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      showToast('Unable to save demo progress in this browser', 'default');
    }
  }, [showToast, state]);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((previous) => (previous?.id === toast.id ? null : previous));
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const challenges = useMemo(() => getChallenges(state, now), [state, now.getTime()]);
  const balances = useMemo(
    () => deriveBalances(state, DEMO_SEED.student.id),
    [state]
  );
  const currentWeek = useMemo(
    () => deriveWeeklyScore(state.ledger, DEMO_SEED.student.id, weekKey(now)),
    [state.ledger, weekKey(now)]
  );

  const redeemedRewardIds = useMemo(
    () => state.redemptions
      .filter((redemption) => redemption.userId === DEMO_SEED.student.id)
      .map((redemption) => redemption.rewardId),
    [state.redemptions]
  );
  const rewards = useMemo(
    () => DEMO_SEED.rewards.map((reward) => ({
      ...reward,
      spotsLeft: Math.max(0, reward.spotsLeft - state.redemptions.filter(
        (redemption) => redemption.rewardId === reward.id
      ).length),
    })),
    [state.redemptions]
  );
  const visitedRestaurantIds = useMemo(
    () => Array.from(new Set([
      ...state.visitedRestaurantIds,
      ...state.orders.filter((order) => order.status === 'completed').map((order) => order.restaurantId),
    ])),
    [state.orders, state.visitedRestaurantIds]
  );

  const rankEntries = useCallback((entries: LeaderboardEntry[]) => {
    const scores = new Map<string, LeaderboardScore>(entries.map((entry) => [
      entry.studentId,
      { points: entry.bitePoints, reachedAt: null },
    ] as [string, LeaderboardScore]));
    if (entries.some((entry) => entry.studentId === DEMO_SEED.student.id)) {
      scores.set(DEMO_SEED.student.id, currentWeek);
    }
    return rankLeaderboard(entries, scores);
  }, [currentWeek]);

  const liveCampusLeaderboard = useMemo(
    () => rankEntries([...DEMO_SEED.campusLeaderboard]),
    [rankEntries]
  );
  const weeklyActivity = useMemo(
    () => deriveWeeklyActivity(state, now),
    [state, weekKey(now)]
  );

  const student = useMemo<StudentProfile>(() => {
    const currentEntry = liveCampusLeaderboard.find((entry) => entry.isCurrentUser);
    return {
      ...DEMO_SEED.student,
      bitePoints: balances.spendablePoints,
      campusRank: currentEntry?.rank ?? DEMO_SEED.student.campusRank,
      restaurantsExplored: Math.max(
        DEMO_SEED.student.restaurantsExplored,
        12 + visitedRestaurantIds.length
      ),
    };
  }, [balances.spendablePoints, liveCampusLeaderboard, visitedRestaurantIds.length]);

  const advanceChallenge = useCallback((challengeId: string) => {
    const challenge = challenges.find((item) => item.id === challengeId);
    if (!challenge || challenge.status !== 'active') return;
    const visited = new Set(visitedRestaurantIds);
    const weeklyCuisines = new Set(stateRef.current.orders
      .filter((order) =>
        order.status === 'completed' &&
        Date.parse(order.completedAt) >= Date.parse(challenge.startsAt)
      )
      .map((order) => order.cuisine));
    let restaurant = DEMO_SEED.restaurants.find((item) => !visited.has(item.id));
    if (challenge.rule === 'campus-partner-orders') {
      restaurant = DEMO_SEED.restaurants.find((item) => item.isCampusPartner);
    } else if (challenge.rule === 'new-cuisine') {
      restaurant = DEMO_SEED.restaurants.find((item) => !weeklyCuisines.has(item.cuisine));
    } else if (challenge.rule === 'group-meals' || challenge.rule === 'morning-orders' ||
      challenge.rule === 'reviewed-orders') {
      restaurant = DEMO_SEED.restaurants.find((item) => item.isCampusPartner) ?? restaurant;
    }
    if (!restaurant) {
      showToast('No qualifying demo restaurant is available', 'default');
      return;
    }
    const orderDate = new Date();
    if (challenge.rule === 'morning-orders') {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: GAMIFICATION_CONFIG.timezone,
        weekday: 'short',
        hour: 'numeric',
        hourCycle: 'h23',
      }).formatToParts(orderDate);
      const weekday = parts.find((part) => part.type === 'weekday')?.value;
      const hour = Number(parts.find((part) => part.type === 'hour')?.value);
      if (weekday === 'Sat' || weekday === 'Sun') {
        orderDate.setDate(orderDate.getDate() - (weekday === 'Sat' ? 1 : 2));
      }
      if (weekday === 'Sat' || weekday === 'Sun' || hour >= 10) {
        const local = new Intl.DateTimeFormat('en-CA', {
          timeZone: GAMIFICATION_CONFIG.timezone,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(orderDate);
        orderDate.setTime(new Date(`${local}T09:00:00+05:30`).getTime());
      }
    }
    const result = recordCompletedOrder(
      stateRef.current,
      {
        id: newId(),
        restaurantId: restaurant.id,
        cuisine: restaurant.cuisine,
        completedAt: orderDate.toISOString(),
        groupMeal: challenge.rule === 'group-meals',
        reviewSubmitted: challenge.rule === 'reviewed-orders',
      },
      new Date()
    );
    if (!result.success) {
      showToast('Could not record this demo order', 'default');
      return;
    }
    commitState(result.state);
    showToast(
      result.reason === 'daily-cap'
        ? 'Demo order recorded; daily BitePoints earning limit reached'
        : `Qualifying demo order recorded for "${challenge.title}"`,
      result.reason === 'daily-cap' ? 'info' : 'success'
    );
  }, [challenges, commitState, showToast, visitedRestaurantIds]);

  const claimChallenge = useCallback((challengeId: string) => {
    const transition = claimChallengeTransition(stateRef.current, challengeId, new Date());
    if (!transition.success) {
      showToast('This challenge cannot be claimed in its current state', 'default');
      return;
    }
    commitState(transition.state);
    const challenge = challenges.find((item) => item.id === challengeId);
    showToast(`+${challenge?.rewardPoints ?? 0} BitePoints added`, 'success');
  }, [challenges, commitState, showToast]);

  const redeemReward = useCallback((rewardId: string) => {
    const reward = rewards.find((item) => item.id === rewardId);
    if (!reward) return false;
    const transition = redeemRewardTransition(stateRef.current, reward, new Date(), newId);
    if (!transition.success) {
      const message = transition.reason === 'insufficient-balance'
        ? `Need ${Math.max(0, reward.pointsCost - deriveBalances(stateRef.current, DEMO_SEED.student.id).spendablePoints)} more BitePoints`
        : transition.reason === 'already-redeemed' || transition.reason === 'per-user-limit'
          ? 'This simulated reward has already been redeemed'
          : transition.reason === 'out-of-stock'
            ? 'This simulated reward is out of stock'
            : transition.reason === 'expired'
              ? 'This simulated reward has expired'
              : 'You are not eligible for this simulated reward';
      showToast(message, 'default');
      return false;
    }
    commitState(transition.state);
    showToast(`Redeemed "${reward.title}" (simulated)`, 'success');
    return true;
  }, [commitState, rewards, showToast]);

  const toggleSavedRestaurant = useCallback((restaurantId: string) => {
    const restaurant = DEMO_SEED.restaurants.find((item) => item.id === restaurantId);
    if (!restaurant) return;
    const wasSaved = stateRef.current.savedRestaurantIds.includes(restaurantId);
    commitState({
      ...stateRef.current,
      savedRestaurantIds: wasSaved
        ? stateRef.current.savedRestaurantIds.filter((id) => id !== restaurantId)
        : [...stateRef.current.savedRestaurantIds, restaurantId],
    });
    showToast(wasSaved ? `Removed ${restaurant.name} from saved spots` : `Saved ${restaurant.name}`, 'info');
  }, [commitState, showToast]);

  const logRestaurantVisit = useCallback((restaurantId: string) => {
    const restaurant = DEMO_SEED.restaurants.find((item) => item.id === restaurantId);
    if (!restaurant) return;
    const result = recordCompletedOrder(
      stateRef.current,
      { id: newId(), restaurantId, cuisine: restaurant.cuisine },
      new Date()
    );
    if (!result.success) {
      showToast('Could not record demo order', 'default');
      return;
    }
    commitState(result.state);
    showToast(
      result.reason === 'daily-cap'
        ? 'Demo order recorded; daily BitePoints earning limit reached'
        : `Demo order at ${restaurant.name} recorded`,
      result.reason === 'daily-cap' ? 'info' : 'success'
    );
  }, [commitState, showToast]);

  const resetDemoProgress = useCallback(() => {
    commitState(createInitialGamificationState(
      [...DEMO_SEED.savedRestaurantIds],
      [...DEMO_SEED.visitedRestaurantIds]
    ));
    showToast('Demo progress reset to the seeded sample data', 'info');
  }, [commitState, showToast]);

  const value = useMemo<BiteClubContextValue>(() => ({
    student,
    personality: DEMO_SEED.foodPersonalities[student.personalityId],
    challenges,
    rewards,
    redeemedRewardIds,
    savedRestaurantIds: state.savedRestaurantIds,
    visitedRestaurantIds,
    liveCampusLeaderboard,
    weeklyActivity,
    rankLeaderboardEntries: rankEntries,
    toast,
    dismissToast,
    showToast,
    advanceChallenge,
    claimChallenge,
    redeemReward,
    toggleSavedRestaurant,
    logRestaurantVisit,
    resetDemoProgress,
  }), [
    advanceChallenge,
    challenges,
    claimChallenge,
    dismissToast,
    liveCampusLeaderboard,
    logRestaurantVisit,
    rankEntries,
    redeemReward,
    redeemedRewardIds,
    resetDemoProgress,
    rewards,
    showToast,
    state.savedRestaurantIds,
    student,
    toast,
    toggleSavedRestaurant,
    weeklyActivity,
    visitedRestaurantIds,
  ]);

  return <BiteClubContext.Provider value={value}>{children}</BiteClubContext.Provider>;
};

export function useBiteClub(): BiteClubContextValue {
  const context = useContext(BiteClubContext);
  if (!context) throw new Error('useBiteClub must be used inside BiteClubProvider');
  return context;
}
