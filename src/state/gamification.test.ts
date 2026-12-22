import { describe, expect, it } from 'vitest';
import { DEMO_SEED, REWARDS } from '../data/mockData';
import {
  cancelOrder,
  claimChallenge,
  createChallengeDefinitions,
  createInitialGamificationState,
  deriveBalances,
  deriveWeeklyActivity,
  deriveWeeklyScore,
  deriveWrappedStats,
  getChallenges,
  isValidGamificationState,
  LeaderboardScore,
  migrateLegacyGamificationState,
  parseGamificationState,
  rankLeaderboard,
  recordCompletedOrder,
  redeemReward,
  seedDemoLeaderboardLedger,
  weekKey,
} from './gamification';

const monday = new Date('2025-06-02T04:00:00.000Z');
const firstRestaurant = DEMO_SEED.restaurants[0];
const secondRestaurant = DEMO_SEED.restaurants[1];

function emptyState() {
  const state = createInitialGamificationState([], []);
  state.ledger[0] = { ...state.ledger[0], amount: 0 };
  return state;
}

function order(
  state: ReturnType<typeof createInitialGamificationState>,
  id: string,
  restaurantId = firstRestaurant.id,
  completedAt = '2025-06-02T08:00:00.000Z',
) {
  const restaurant = DEMO_SEED.restaurants.find((item) => item.id === restaurantId)!;
  return recordCompletedOrder(
    state,
    { id, restaurantId, cuisine: restaurant.cuisine, completedAt },
    new Date(completedAt)
  );
}

describe('BitePoints ledger', () => {
  it('awards fixed order and first restaurant/cuisine points, caps earning orders, and rejects duplicate events', () => {
    const empty = emptyState();
    const one = order(empty, 'order-1', firstRestaurant.id, '2025-06-02T08:00:00.000Z');
    const two = order(one.state, 'order-2', firstRestaurant.id, '2025-06-02T09:00:00.000Z');
    const three = order(two.state, 'order-3', firstRestaurant.id, '2025-06-02T10:00:00.000Z');
    const fourth = order(three.state, 'order-4', firstRestaurant.id, '2025-06-02T11:00:00.000Z');

    expect(one.state.ledger.reduce((sum, entry) => sum + entry.amount, 0)).toBe(35);
    expect(two.state.ledger.reduce((sum, entry) => sum + entry.amount, 0)).toBe(45);
    expect(three.state.ledger.reduce((sum, entry) => sum + entry.amount, 0)).toBe(55);
    expect(fourth.reason).toBe('daily-cap');
    expect(fourth.state.ledger).toHaveLength(three.state.ledger.length);
    expect(order(three.state, 'order-1', firstRestaurant.id, '2025-06-02T11:00:00.000Z').reason)
      .toBe('duplicate-event');
    expect(deriveBalances(fourth.state, DEMO_SEED.student.id).spendablePoints).toBe(55);
  });

  it('reverses cancelled-order earnings without creating a negative spendable balance', () => {
    const initial = emptyState();
    const earned = order(initial, 'cancel-me');
    const cancelled = cancelOrder(earned.state, 'cancel-me', monday);
    const duplicate = cancelOrder(cancelled.state, 'cancel-me', monday);

    expect(cancelled.success).toBe(true);
    expect(deriveBalances(cancelled.state, DEMO_SEED.student.id)).toEqual({
      lifetimePoints: 0,
      spendablePoints: 0,
      pointsDebt: 0,
    });
    expect(cancelled.state.ledger.filter((entry) => entry.source === 'reversal')).toHaveLength(3);
    expect(duplicate.success).toBe(false);
  });
});

describe('challenge lifecycle', () => {
  it('derives progress from qualifying orders and allows a completed challenge to be claimed once', () => {
    let state = emptyState();
    state = order(state, 'new-place-1', firstRestaurant.id, '2025-06-02T08:00:00.000Z').state;
    state = order(state, 'new-place-2', secondRestaurant.id, '2025-06-02T09:00:00.000Z').state;
    const now = new Date('2025-06-02T10:00:00.000Z');
    const challenge = getChallenges(state, now).find((item) => item.id === 'ch-new-spots');

    expect(challenge?.currentProgress).toBe(2);
    expect(challenge?.status).toBe('completed');
    const claimed = claimChallenge(state, 'ch-new-spots', now);
    const duplicate = claimChallenge(claimed.state, 'ch-new-spots', now);
    expect(claimed.success).toBe(true);
    expect(duplicate.success).toBe(false);
    expect(deriveBalances(claimed.state, DEMO_SEED.student.id).spendablePoints).toBeGreaterThan(
      deriveBalances(state, DEMO_SEED.student.id).spendablePoints
    );
  });

  it('rejects invalid transitions and forfeits a completed unclaimed reward after the deadline', () => {
    let state = emptyState();
    expect(claimChallenge(state, 'ch-new-spots', monday).success).toBe(false);
    state = order(state, 'deadline-order-1', firstRestaurant.id, '2025-06-02T08:00:00.000Z').state;
    state = order(state, 'deadline-order-2', secondRestaurant.id, '2025-06-02T09:00:00.000Z').state;
    expect(getChallenges(state, new Date('2025-06-02T10:00:00.000Z'))[0].status).toBe('completed');
    const expiredAt = new Date(createChallengeDefinitions(monday)[0].endsAt);
    expect(getChallenges(state, expiredAt, weekKey(monday))[0].status).toBe('expired');
    expect(claimChallenge(state, 'ch-new-spots', expiredAt, weekKey(monday)).success).toBe(false);
    expect(getChallenges(state, monday, '2025-06-09')[0].status).toBe('upcoming');
  });

  it('reverses a claimed challenge reward only once when an order cancellation invalidates it', () => {
    let state = emptyState();
    state = order(state, 'claim-order-1', firstRestaurant.id, '2025-06-02T08:00:00.000Z').state;
    state = order(state, 'claim-order-2', secondRestaurant.id, '2025-06-02T09:00:00.000Z').state;
    const claimed = claimChallenge(state, 'ch-new-spots', new Date('2025-06-02T10:00:00.000Z'));
    const firstCancellation = cancelOrder(
      claimed.state,
      'claim-order-1',
      new Date('2025-06-03T04:00:00.000Z')
    );
    const secondCancellation = cancelOrder(
      firstCancellation.state,
      'claim-order-2',
      new Date('2025-06-03T04:00:00.000Z')
    );

    expect(firstCancellation.state.ledger.filter(
      (entry) => entry.source === 'reversal' && entry.sourceId === 'challenge:ch-new-spots:2025-06-02'
    )).toHaveLength(1);
    expect(secondCancellation.state.ledger.filter(
      (entry) => entry.source === 'reversal' && entry.sourceId === 'challenge:ch-new-spots:2025-06-02'
    )).toHaveLength(1);
    expect(getChallenges(secondCancellation.state, monday)
      .find((item) => item.id === 'ch-new-spots')?.status).toBe('claimed');
  });

  it('uses a distinct claim and reward entry for each weekly challenge cycle', () => {
    const partner = DEMO_SEED.restaurants.find((item) => item.isCampusPartner)!;
    let state = emptyState();
    state = order(state, 'partner-week-1a', partner.id, '2025-06-02T08:00:00.000Z').state;
    state = order(state, 'partner-week-1b', partner.id, '2025-06-02T09:00:00.000Z').state;
    const firstWeek = claimChallenge(state, 'ch-campus-partner', new Date('2025-06-02T10:00:00.000Z'));
    state = order(firstWeek.state, 'partner-week-2a', partner.id, '2025-06-09T08:00:00.000Z').state;
    state = order(state, 'partner-week-2b', partner.id, '2025-06-09T09:00:00.000Z').state;
    const secondWeek = claimChallenge(state, 'ch-campus-partner', new Date('2025-06-09T10:00:00.000Z'));

    expect(firstWeek.success).toBe(true);
    expect(secondWeek.success).toBe(true);
    expect(secondWeek.state.challengeClaims).toHaveLength(2);
    expect(secondWeek.state.ledger.filter((entry) => entry.source === 'challenge-reward')).toHaveLength(2);
  });
});

describe('weekly leaderboard scoring', () => {
  it('uses Monday 00:00 IST weeks and excludes reward spending from rank scores', () => {
    expect(weekKey(new Date('2025-06-01T18:29:59.000Z'))).toBe('2025-05-26');
    expect(weekKey(new Date('2025-06-01T18:30:00.000Z'))).toBe('2025-06-02');
    const initial = createInitialGamificationState([], []);
    const earned = order(initial, 'rank-order');
    const redeemed = redeemReward(earned.state, REWARDS[0], monday, () => 'redemption-1');

    expect(deriveWeeklyScore(redeemed.state.ledger, DEMO_SEED.student.id, '2025-06-02').points)
      .toBe(35);
    expect(deriveWeeklyActivity(redeemed.state, monday).reduce(
      (sum, activity) => sum + activity.discoveryPoints + activity.challengePoints,
      0
    )).toBe(35);
  });

  it('breaks equal weekly scores by who reached the score first', () => {
    const entries = DEMO_SEED.campusLeaderboard.slice(0, 2).map((entry) => ({
      ...entry,
      bitePoints: 10,
    }));
    const ranked = rankLeaderboard(entries, new Map([
      [entries[0].studentId, { points: 50, reachedAt: '2025-06-02T08:00:00Z' }],
      [entries[1].studentId, { points: 50, reachedAt: '2025-06-02T09:00:00Z' }],
    ]));
    expect(ranked[0].studentId).toBe(entries[0].studentId);
    expect(ranked.map((entry) => entry.rank)).toEqual([1, 2]);
  });
});

describe('time-based demo views', () => {
  it('keeps fresh and saved challenges and leaderboards usable after 1, 7, and 30 days', () => {
    const firstLaunch = new Date('2026-12-22T12:00:00+05:30');
    const daysAfterLaunch = [1, 7, 30];

    for (const saved of [false, true]) {
      let state = seedDemoLeaderboardLedger(createInitialGamificationState(), firstLaunch);
      if (saved) {
        const restaurant = DEMO_SEED.restaurants.find(
          (item) => !state.visitedRestaurantIds.includes(item.id)
        )!;
        state = recordCompletedOrder(
          state,
          {
            id: 'saved-first-week-order',
            restaurantId: restaurant.id,
            cuisine: restaurant.cuisine,
            completedAt: firstLaunch.toISOString(),
          },
          firstLaunch
        ).state;
      }

      for (const days of daysAfterLaunch) {
        const now = new Date(firstLaunch.getTime() + days * 24 * 60 * 60 * 1000);
        const challenges = getChallenges(state, now);
        const expectedPoints = saved && days === 1 ? 35 : 0;
        const currentWeek = weekKey(now);
        const rankEntries = (entries: typeof DEMO_SEED.campusLeaderboard) => {
          const scores = new Map<string, LeaderboardScore>();
          entries.forEach((entry) => scores.set(
            entry.studentId,
            deriveWeeklyScore(
              state.ledger,
              entry.studentId,
              currentWeek
            )
          ));
          return rankLeaderboard(entries, scores);
        };

        expect(challenges).toHaveLength(DEMO_SEED.challenges.length);
        expect(challenges.every((challenge) => challenge.status !== 'expired')).toBe(true);
        expect(rankEntries(DEMO_SEED.campusLeaderboard)).toHaveLength(
          DEMO_SEED.campusLeaderboard.length
        );
        expect(rankEntries(DEMO_SEED.campusLeaderboard)
          .find((entry) => entry.isCurrentUser)?.bitePoints).toBe(expectedPoints);
        const expectedPeerPoints = days === 1
          ? DEMO_SEED.campusLeaderboard.find((entry) => entry.studentId === 'stu-devika')?.bitePoints
          : 0;
        expect(rankEntries(DEMO_SEED.campusLeaderboard)
          .find((entry) => entry.studentId === 'stu-devika')?.bitePoints).toBe(expectedPeerPoints);
        for (const board of DEMO_SEED.restaurantLeaderboards) {
          const ranked = rankEntries(board.entries);
          expect(ranked.length).toBeGreaterThan(0);
          expect(ranked.find((entry) => entry.isCurrentUser)?.bitePoints).toBe(expectedPoints);
          if (ranked.some((entry) => entry.studentId === 'stu-devika')) {
            expect(ranked.find((entry) => entry.studentId === 'stu-devika')?.bitePoints)
              .toBe(expectedPeerPoints);
          }
        }
        const campusPeer = rankEntries(DEMO_SEED.campusLeaderboard)
          .find((entry) => entry.studentId === 'stu-devika');
        const restaurantPeer = rankEntries(DEMO_SEED.restaurantLeaderboards[0].entries)
          .find((entry) => entry.studentId === 'stu-devika');
        expect(restaurantPeer?.bitePoints).toBe(campusPeer?.bitePoints);
        expect(deriveWeeklyActivity(state, now).reduce(
          (sum, activity) => sum + activity.discoveryPoints + activity.challengePoints,
          0
        )).toBe(saved && days === 1 ? 35 : 0);
      }
    }
  });
});

describe('ledger-backed dashboard and Wrapped data', () => {
  it('increments Wrapped order count for completed events and removes cancelled orders', () => {
    const initial = createInitialGamificationState();
    const seedTotal = DEMO_SEED.wrappedStats.totalQualifyingOrders;
    const seededRestaurantIds = new Set<string>(DEMO_SEED.visitedRestaurantIds);
    const restaurant = DEMO_SEED.restaurants.find(
      (item) => !seededRestaurantIds.has(item.id)
    )!;
    const completed = recordCompletedOrder(
      initial,
      {
        id: 'wrapped-order',
        restaurantId: restaurant.id,
        cuisine: restaurant.cuisine,
      },
      monday
    ).state;
    const cancelled = cancelOrder(completed, 'wrapped-order', monday).state;

    expect(deriveWrappedStats(initial).totalQualifyingOrders).toBe(seedTotal);
    expect(deriveWrappedStats(completed).totalQualifyingOrders).toBe(seedTotal + 1);
    expect(deriveWrappedStats(cancelled).totalQualifyingOrders).toBe(seedTotal);
    expect(deriveWrappedStats(initial).uniqueRestaurants).toBe(DEMO_SEED.wrappedStats.uniqueRestaurants);
    expect(deriveWrappedStats(completed).uniqueRestaurants).toBe(
      DEMO_SEED.wrappedStats.uniqueRestaurants + 1
    );
    expect(deriveWrappedStats(cancelled).uniqueRestaurants).toBe(
      DEMO_SEED.wrappedStats.uniqueRestaurants
    );
  });

  it('accepts valid persisted state and rejects corrupt or incompatible storage payloads', () => {
    const state = createInitialGamificationState();

    expect(parseGamificationState(JSON.stringify(state))).toEqual(state);
    expect(parseGamificationState('{')).toBeNull();
    expect(parseGamificationState(JSON.stringify({ ...state, schemaVersion: 1 }))).toBeNull();
  });
});

describe('reward safeguards and demo state recovery', () => {
  it('blocks insufficient balance and makes redemption atomic and idempotent', () => {
    const lowBalance = createInitialGamificationState([], []);
    lowBalance.ledger[0] = { ...lowBalance.ledger[0], amount: 100 };
    const insufficient = redeemReward(lowBalance, REWARDS[0], monday, () => 'redemption-1');
    expect(insufficient.success).toBe(false);
    expect(insufficient.reason).toBe('insufficient-balance');
    expect(insufficient.state).toBe(lowBalance);

    const success = redeemReward(createInitialGamificationState([], []), REWARDS[0], monday, () => 'redemption-1');
    const duplicate = redeemReward(success.state, REWARDS[0], monday, () => 'redemption-2');
    expect(success.state.redemptions).toHaveLength(1);
    expect(success.state.ledger[success.state.ledger.length - 1]?.source).toBe('reward-redemption');
    expect(duplicate.success).toBe(false);
    expect(duplicate.reason).toBe('already-redeemed');
  });

  it('checks stock, expiry and user eligibility before redeeming', () => {
    const state = createInitialGamificationState();
    const soldOut = { ...REWARDS[0], spotsLeft: 0 };
    const expired = { ...REWARDS[0], expiresAt: '2025-06-01T00:00:00.000Z' };
    const restricted = { ...REWARDS[0], eligibleStudentIds: ['somebody-else'] };
    const negativeCost = { ...REWARDS[0], pointsCost: -10 };
    expect(redeemReward(state, soldOut, monday, () => '1').reason).toBe('out-of-stock');
    expect(redeemReward(state, expired, monday, () => '2').reason).toBe('expired');
    expect(redeemReward(state, restricted, monday, () => '3').reason).toBe('ineligible');
    expect(redeemReward(state, negativeCost, monday, () => '4').reason).toBe('invalid-reward');
  });

  it('migrates a valid v1 balance and safely rejects corrupt or incompatible state', () => {
    const migrated = migrateLegacyGamificationState({
      bitePoints: 950,
      savedRestaurantIds: ['rest-darshini', 'unknown'],
      visitedRestaurantIds: ['rest-biryani'],
      redeemedRewardIds: ['rew-dosa-coffee'],
      challenges: [{ id: 'ch-breakfast-club', claimed: true }],
    }, monday);
    const corrupt = migrateLegacyGamificationState({ bitePoints: -1 }, monday);

    expect(isValidGamificationState(migrated)).toBe(true);
    expect(deriveBalances(migrated, DEMO_SEED.student.id).spendablePoints).toBe(950);
    expect(migrated.savedRestaurantIds).toEqual(['rest-darshini']);
    expect(migrated.challengeClaims).toContain('ch-breakfast-club:2025-06-02');
    expect(isValidGamificationState(corrupt)).toBe(true);
    expect(deriveBalances(corrupt, DEMO_SEED.student.id).spendablePoints).toBe(1840);
    expect(createInitialGamificationState()).toEqual(createInitialGamificationState());
  });
});
