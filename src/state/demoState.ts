import { Challenge, Reward } from '../types';

export interface PersistedState {
  bitePoints: number;
  challenges: Challenge[];
  redeemedRewardIds: string[];
  savedRestaurantIds: string[];
  visitedRestaurantIds: string[];
}

export interface ChallengeTransition {
  state: PersistedState;
  success: boolean;
  awarded: number;
}

export interface RewardTransition {
  state: PersistedState;
  success: boolean;
  reason: 'redeemed' | 'insufficient' | 'invalid' | 'success';
}

const cloneArray = <T>(items: T[]): T[] => items.map((item) => (
  typeof item === 'object' && item !== null ? { ...item } : item
)) as T[];

export function createDefaultState(defaults: PersistedState): PersistedState {
  return {
    ...defaults,
    challenges: cloneArray(defaults.challenges),
    redeemedRewardIds: [...defaults.redeemedRewardIds],
    savedRestaurantIds: [...defaults.savedRestaurantIds],
    visitedRestaurantIds: [...defaults.visitedRestaurantIds],
  };
}

export function sanitizePersistedState(
  value: unknown,
  defaults: PersistedState,
  validChallengeIds: Set<string>
): PersistedState {
  const fallback = createDefaultState(defaults);
  if (!value || typeof value !== 'object') return fallback;
  const parsed = value as Partial<PersistedState>;

  const bitePoints =
    typeof parsed.bitePoints === 'number' &&
    Number.isFinite(parsed.bitePoints) &&
    parsed.bitePoints >= 0
      ? Math.floor(parsed.bitePoints)
      : fallback.bitePoints;

  const stringArray = (items: unknown, fallbackItems: string[]) =>
    Array.isArray(items)
      ? Array.from(new Set(items.filter((item): item is string => typeof item === 'string')))
      : [...fallbackItems];

  let challenges = fallback.challenges;
  if (Array.isArray(parsed.challenges) && parsed.challenges.length > 0) {
    const storedChallenges = new Map<string, Partial<Challenge>>();
    for (const item of parsed.challenges) {
      if (!item || typeof item !== 'object') continue;
      const candidate = item as Partial<Challenge>;
      if (
        typeof candidate.id === 'string' &&
        validChallengeIds.has(candidate.id) &&
        !storedChallenges.has(candidate.id)
      ) {
        storedChallenges.set(candidate.id, candidate);
      }
    }
    challenges = fallback.challenges.map((fixture) => {
      const item = storedChallenges.get(fixture.id);
      if (!item) return fixture;
      const currentProgress =
        typeof item.currentProgress === 'number' && Number.isFinite(item.currentProgress)
          ? Math.max(0, Math.min(fixture.targetProgress, Math.floor(item.currentProgress)))
          : fixture.currentProgress;
      return {
        ...fixture,
        currentProgress,
        claimed: typeof item.claimed === 'boolean'
          ? item.claimed && currentProgress >= fixture.targetProgress
          : fixture.claimed,
      };
    });
  }

  return {
    bitePoints,
    challenges,
    redeemedRewardIds: stringArray(parsed.redeemedRewardIds, fallback.redeemedRewardIds),
    savedRestaurantIds: stringArray(parsed.savedRestaurantIds, fallback.savedRestaurantIds),
    visitedRestaurantIds: stringArray(parsed.visitedRestaurantIds, fallback.visitedRestaurantIds),
  };
}

export function advanceChallengeState(
  state: PersistedState,
  challengeId: string
): PersistedState {
  return {
    ...state,
    challenges: state.challenges.map((challenge) => {
      if (
        challenge.id !== challengeId ||
        challenge.claimed ||
        challenge.currentProgress >= challenge.targetProgress
      ) {
        return challenge;
      }
      return {
        ...challenge,
        currentProgress: Math.min(challenge.targetProgress, challenge.currentProgress + 1),
      };
    }),
  };
}

export function claimChallengeState(
  state: PersistedState,
  challengeId: string
): ChallengeTransition {
  const challenge = state.challenges.find((item) => item.id === challengeId);
  if (
    !challenge ||
    challenge.claimed ||
    challenge.currentProgress < challenge.targetProgress
  ) {
    return { state, success: false, awarded: 0 };
  }
  return {
    state: {
      ...state,
      bitePoints: state.bitePoints + challenge.rewardPoints,
      challenges: state.challenges.map((item) =>
        item.id === challengeId
          ? {
              ...item,
              claimed: true,
              deadlineLabel: 'Claimed just now',
              stepActionLabel: 'Claimed',
            }
          : item
      ),
    },
    success: true,
    awarded: challenge.rewardPoints,
  };
}

export function redeemRewardState(
  state: PersistedState,
  reward: Reward
): RewardTransition {
  if (!reward) {
    return { state, success: false, reason: 'invalid' };
  }
  if (state.redeemedRewardIds.includes(reward.id)) {
    return { state, success: false, reason: 'redeemed' };
  }
  if (state.bitePoints < reward.pointsCost) {
    return { state, success: false, reason: 'insufficient' };
  }
  return {
    state: {
      ...state,
      bitePoints: state.bitePoints - reward.pointsCost,
      redeemedRewardIds: [...state.redeemedRewardIds, reward.id],
    },
    success: true,
    reason: 'success',
  };
}
