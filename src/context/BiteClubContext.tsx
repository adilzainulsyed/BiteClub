import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DEMO_SEED } from '../data/mockData';
import { GAMIFICATION_CONFIG } from '../data/gamificationConfig';
import {
  claimChallenge as claimChallengeTransition,
  createInitialGamificationState,
  deriveBalances,
  deriveWeeklyActivity,
  deriveWeeklyScore,
  deriveWrappedStats,
  getChallenges,
  IdFactory,
  LeaderboardScore,
  migrateLegacyGamificationState,
  seedDemoLeaderboardLedger,
  rankLeaderboard,
  parseGamificationState,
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
  WrappedStats,
} from '../types';
import { updateSerializedState } from '../utils/stateLock';

const STORAGE_KEY = 'biteclub_demo_state_v2';
const LEGACY_STORAGE_KEY = 'biteclub_demo_state_v1';
const newId: IdFactory = () => crypto.randomUUID();

interface ToastMessage {
  id: number;
  text: string;
  tone: 'default' | 'success' | 'info';
}

type ChallengeOrderOutcome =
  | { kind: 'invalid' }
  | { kind: 'no-restaurant' }
  | { kind: 'failed' }
  | { kind: 'recorded'; reason: string; title: string };

type RewardOutcome =
  | { success: false; reason: string; title?: string; pointsCost?: number; balance?: number }
  | { success: true; reason: string; title: string; pointsCost: number; balance: number };

interface BiteClubContextValue {
  student: StudentProfile;
  wrappedStats: WrappedStats;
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
  redeemReward: (rewardId: string) => Promise<boolean>;
  toggleSavedRestaurant: (restaurantId: string) => void;
  logRestaurantVisit: (restaurantId: string) => void;
  resetDemoProgress: () => void;
}

function loadInitialState(): GamificationState {
  const now = new Date();
  const defaults = createInitialGamificationState(
    [...DEMO_SEED.savedRestaurantIds],
    [...DEMO_SEED.visitedRestaurantIds]
  );
  const seededDefaults = seedDemoLeaderboardLedger(defaults, now);
  try {
    const current = window.localStorage.getItem(STORAGE_KEY);
    if (current) {
      const saved = parseGamificationState(current);
      return saved ? seedDemoLeaderboardLedger(saved, now) : seededDefaults;
    }
    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      return seedDemoLeaderboardLedger(
        migrateLegacyGamificationState(JSON.parse(legacy), now),
        now
      );
    }
  } catch {
    return seededDefaults;
  }
  return seededDefaults;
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
    const synchronizeState = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      if (event.newValue === null) {
        commitState(seedDemoLeaderboardLedger(
          createInitialGamificationState(
            [...DEMO_SEED.savedRestaurantIds],
            [...DEMO_SEED.visitedRestaurantIds]
          ),
          new Date()
        ));
        return;
      }
      const stored = parseGamificationState(event.newValue);
      if (!stored) {
        showToast('Unable to sync demo progress from another tab', 'default');
        return;
      }
      commitState(seedDemoLeaderboardLedger(stored, new Date()));
    };
    window.addEventListener('storage', synchronizeState);
    return () => window.removeEventListener('storage', synchronizeState);
  }, [commitState, showToast]);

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

  const updateStoredState = useCallback(async <T,>(
    update: (current: GamificationState) => { state: GamificationState; value: T }
  ): Promise<T | null> => {
    try {
      const outcome = await updateSerializedState(
        navigator.locks,
        window.localStorage,
        STORAGE_KEY,
        () => stateRef.current,
        parseGamificationState,
        (persisted) => seedDemoLeaderboardLedger(persisted, new Date()),
        update,
        commitState
      );
      if (outcome === null) showToast('Unable to save demo progress in this browser', 'default');
      return outcome;
    } catch (error) {
      console.error('Failed to update BiteClub demo progress', error);
      showToast('Unable to update demo progress in this browser', 'default');
      return null;
    }
  }, [commitState, showToast]);

  const challenges = useMemo(() => getChallenges(state, now), [state, now.getTime()]);
  const balances = useMemo(
    () => deriveBalances(state, DEMO_SEED.student.id),
    [state]
  );
  const wrappedStats = useMemo(() => deriveWrappedStats(state), [state]);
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
    const scores = new Map<string, LeaderboardScore>();
    entries.forEach((entry) => scores.set(
      entry.studentId,
      entry.studentId === DEMO_SEED.student.id
        ? currentWeek
        : deriveWeeklyScore(state.ledger, entry.studentId, weekKey(now))
    ));
    return rankLeaderboard(entries, scores);
  }, [currentWeek, now.getTime(), state.ledger]);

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
    void (async () => {
      const outcome = await updateStoredState<ChallengeOrderOutcome>((current) => {
        const actionNow = new Date();
        const challenge = getChallenges(current, actionNow)
          .find((item) => item.id === challengeId);
        if (!challenge || challenge.status !== 'active') {
          return { state: current, value: { kind: 'invalid' as const } };
        }

        const visited = new Set([
          ...current.visitedRestaurantIds,
          ...current.orders
            .filter((order) => order.status === 'completed')
            .map((order) => order.restaurantId),
        ]);
        const weeklyCuisines = new Set(current.orders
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
          return { state: current, value: { kind: 'no-restaurant' as const } };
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
          current,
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
          return { state: current, value: { kind: 'failed' as const } };
        }
        return {
          state: result.state,
          value: { kind: 'recorded' as const, reason: result.reason, title: challenge.title },
        };
      });
      if (!outcome) return;
      if (outcome.kind === 'invalid') {
        showToast('This challenge cannot be advanced in its current state', 'default');
      } else if (outcome.kind === 'no-restaurant') {
        showToast('No qualifying demo restaurant is available', 'default');
      } else if (outcome.kind === 'failed') {
        showToast('Could not record this demo order', 'default');
      } else {
        showToast(
          outcome.reason === 'daily-cap'
            ? 'Demo order recorded; daily BitePoints earning limit reached'
            : `Qualifying demo order recorded for "${outcome.title}"`,
          outcome.reason === 'daily-cap' ? 'info' : 'success'
        );
      }
    })();
  }, [showToast, updateStoredState]);

  const claimChallenge = useCallback((challengeId: string) => {
    void (async () => {
      const outcome = await updateStoredState((current) => {
        const actionNow = new Date();
        const challenge = getChallenges(current, actionNow)
          .find((item) => item.id === challengeId);
        const transition = claimChallengeTransition(current, challengeId, actionNow);
        return {
          state: transition.success ? transition.state : current,
          value: {
            success: transition.success,
            rewardPoints: challenge?.rewardPoints ?? 0,
          },
        };
      });
      if (!outcome) return;
      if (!outcome.success) {
        showToast('This challenge cannot be claimed in its current state', 'default');
        return;
      }
      showToast(`+${outcome.rewardPoints} BitePoints added`, 'success');
    })();
  }, [showToast, updateStoredState]);

  const redeemReward = useCallback(async (rewardId: string) => {
    const outcome = await updateStoredState<RewardOutcome>((current) => {
      const configuredReward = DEMO_SEED.rewards.find((item) => item.id === rewardId);
      if (!configuredReward) {
        return { state: current, value: { success: false, reason: 'invalid-reward' } };
      }
      const reward = {
        ...configuredReward,
        spotsLeft: Math.max(0, configuredReward.spotsLeft - current.redemptions.filter(
          (redemption) => redemption.rewardId === rewardId
        ).length),
      };
      const transition = redeemRewardTransition(current, reward, new Date(), newId);
      const balance = deriveBalances(current, DEMO_SEED.student.id).spendablePoints;
      if (!transition.success) {
        return {
          state: current,
          value: {
            success: false,
            reason: transition.reason,
            title: configuredReward.title,
            pointsCost: reward.pointsCost,
            balance,
          },
        };
      }
      return {
        state: transition.state,
        value: {
          success: true,
          reason: transition.reason,
          title: configuredReward.title,
          pointsCost: reward.pointsCost,
          balance,
        },
      };
    });
    if (!outcome) return false;
    if (!outcome.success) {
      const message = outcome.reason === 'insufficient-balance'
        ? `Need ${Math.max(0, (outcome.pointsCost ?? 0) - (outcome.balance ?? 0))} more BitePoints`
        : outcome.reason === 'already-redeemed' || outcome.reason === 'per-user-limit'
          ? 'This simulated reward has already been redeemed'
          : outcome.reason === 'out-of-stock'
            ? 'This simulated reward is out of stock'
            : outcome.reason === 'expired'
              ? 'This simulated reward has expired'
              : 'You are not eligible for this simulated reward';
      showToast(message, 'default');
      return false;
    }
    showToast(`Redeemed "${outcome.title}" (simulated)`, 'success');
    return true;
  }, [showToast, updateStoredState]);

  const toggleSavedRestaurant = useCallback((restaurantId: string) => {
    const restaurant = DEMO_SEED.restaurants.find((item) => item.id === restaurantId);
    if (!restaurant) return;
    void (async () => {
      const wasSaved = await updateStoredState((current) => {
        const saved = current.savedRestaurantIds.includes(restaurantId);
        return {
          state: {
            ...current,
            savedRestaurantIds: saved
              ? current.savedRestaurantIds.filter((id) => id !== restaurantId)
              : [...current.savedRestaurantIds, restaurantId],
          },
          value: saved,
        };
      });
      if (wasSaved !== null) {
        showToast(
          wasSaved ? `Removed ${restaurant.name} from saved spots` : `Saved ${restaurant.name}`,
          'info'
        );
      }
    })();
  }, [showToast, updateStoredState]);

  const logRestaurantVisit = useCallback((restaurantId: string) => {
    const restaurant = DEMO_SEED.restaurants.find((item) => item.id === restaurantId);
    if (!restaurant) return;
    void (async () => {
      const outcome = await updateStoredState((current) => {
        const result = recordCompletedOrder(
          current,
          { id: newId(), restaurantId, cuisine: restaurant.cuisine },
          new Date()
        );
        return {
          state: result.success ? result.state : current,
          value: { success: result.success, reason: result.reason },
        };
      });
      if (!outcome) return;
      if (!outcome.success) {
        showToast('Could not record demo order', 'default');
      } else {
        showToast(
          outcome.reason === 'daily-cap'
            ? 'Demo order recorded; daily BitePoints earning limit reached'
            : `Demo order at ${restaurant.name} recorded`,
          outcome.reason === 'daily-cap' ? 'info' : 'success'
        );
      }
    })();
  }, [showToast, updateStoredState]);

  const resetDemoProgress = useCallback(() => {
    void (async () => {
      const reset = await updateStoredState(() => {
        const state = seedDemoLeaderboardLedger(
          createInitialGamificationState(
            [...DEMO_SEED.savedRestaurantIds],
            [...DEMO_SEED.visitedRestaurantIds]
          ),
          new Date()
        );
        return { state, value: true };
      });
      if (reset) showToast('Demo progress reset to the seeded sample data', 'info');
    })();
  }, [showToast, updateStoredState]);

  const value = useMemo<BiteClubContextValue>(() => ({
    student,
    wrappedStats,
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
    wrappedStats,
  ]);

  return <BiteClubContext.Provider value={value}>{children}</BiteClubContext.Provider>;
};

export function useBiteClub(): BiteClubContextValue {
  const context = useContext(BiteClubContext);
  if (!context) throw new Error('useBiteClub must be used inside BiteClubProvider');
  return context;
}
