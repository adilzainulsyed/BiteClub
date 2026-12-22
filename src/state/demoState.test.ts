import { describe, expect, it } from 'vitest';
import { Challenge, Reward } from '../types';
import {
  advanceChallengeState,
  claimChallengeState,
  createDefaultState,
  redeemRewardState,
  sanitizePersistedState,
  PersistedState,
} from './demoState';

const challenge: Challenge = {
  id: 'test-challenge',
  title: 'Test challenge',
  description: 'Test',
  category: 'Discovery',
  currentProgress: 0,
  targetProgress: 2,
  unitLabel: 'spots',
  deadlineLabel: 'This week',
  rewardPoints: 250,
  stepActionLabel: 'Log spot',
  claimed: false,
};

const secondChallenge: Challenge = {
  ...challenge,
  id: 'second-challenge',
  title: 'Second test challenge',
  targetProgress: 3,
};

const reward: Reward = {
  id: 'test-reward',
  title: 'Test reward',
  restaurantName: 'Test kitchen',
  category: 'Discount',
  description: 'Test',
  pointsCost: 300,
  terms: 'Demo',
  expiryLabel: 'Soon',
  expiresAt: '2030-01-01T00:00:00+05:30',
  demoCode: 'TESTCODE',
  spotsLeft: 1,
};

const defaults: PersistedState = {
  bitePoints: 1000,
  challenges: [challenge, secondChallenge],
  redeemedRewardIds: [],
  savedRestaurantIds: [],
  visitedRestaurantIds: [],
};

describe('challenge state transitions', () => {
  it('advances and awards points only once when claimed', () => {
    let state = advanceChallengeState(defaults, challenge.id);
    state = advanceChallengeState(state, challenge.id);

    const first = claimChallengeState(state, challenge.id);
    const duplicate = claimChallengeState(first.state, challenge.id);

    expect(first.success).toBe(true);
    expect(first.awarded).toBe(250);
    expect(first.state.bitePoints).toBe(1250);
    expect(duplicate.success).toBe(false);
    expect(duplicate.state.bitePoints).toBe(1250);
  });

  it('does not claim incomplete challenges or advance beyond the target', () => {
    const advanced = advanceChallengeState(defaults, challenge.id);
    const capped = advanceChallengeState(
      advanceChallengeState(advanced, challenge.id),
      challenge.id
    );
    const incomplete = claimChallengeState(defaults, challenge.id);

    expect(capped.challenges[0].currentProgress).toBe(2);
    expect(incomplete.success).toBe(false);
  });
});

describe('reward state transitions', () => {
  it('deducts points and prevents duplicate redemption', () => {
    const first = redeemRewardState(defaults, reward);
    const duplicate = redeemRewardState(first.state, reward);

    expect(first.success).toBe(true);
    expect(first.state.bitePoints).toBe(700);
    expect(duplicate.success).toBe(false);
    expect(duplicate.reason).toBe('redeemed');
  });

  it('rejects insufficient BitePoints without producing a negative balance', () => {
    const result = redeemRewardState({ ...defaults, bitePoints: 299 }, reward);

    expect(result.success).toBe(false);
    expect(result.reason).toBe('insufficient');
    expect(result.state.bitePoints).toBe(299);
  });
});

describe('persisted state recovery', () => {
  it('repairs malformed values and rejects unknown challenges', () => {
    const recovered = sanitizePersistedState(
      {
        bitePoints: -50,
        challenges: [
          { id: 'test-challenge', currentProgress: 99, claimed: true },
          { id: 'unknown', currentProgress: 3, claimed: false },
        ],
        redeemedRewardIds: ['a', 'a', 42],
      },
      defaults,
      new Set(['test-challenge', 'second-challenge'])
    );

    expect(recovered.bitePoints).toBe(1000);
    expect(recovered.challenges[0].currentProgress).toBe(2);
    expect(recovered.challenges[0].claimed).toBe(true);
    expect(recovered.challenges.map((item) => item.id)).toEqual([
      'test-challenge',
      'second-challenge',
    ]);
    expect(recovered.redeemedRewardIds).toEqual(['a']);
  });

  it('falls back safely for invalid JSON-shaped state and resets to fresh defaults', () => {
    const recovered = sanitizePersistedState(null, defaults, new Set(['test-challenge']));
    const reset = createDefaultState(defaults);
    reset.challenges[0].currentProgress = 2;

    expect(recovered.bitePoints).toBe(1000);
    expect(recovered.challenges[0].currentProgress).toBe(0);
    expect(defaults.challenges[0].currentProgress).toBe(0);
  });
});
