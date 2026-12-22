import { GAMIFICATION_CONFIG } from '../data/gamificationConfig';
import { DEMO_SEED } from '../data/mockData';
import {
  Challenge,
  ChallengeDefinition,
  ChallengeView,
  GamificationBalances,
  GamificationState,
  LeaderboardEntry,
  OrderEvent,
  PointLedgerEntry,
  Reward,
  RewardRedemption,
  WeeklyActivityPoint,
  WrappedStats,
} from '../types';

export type IdFactory = () => string;

export interface TransitionResult {
  success: boolean;
  reason: string;
  state: GamificationState;
}

export interface LeaderboardScore {
  points: number;
  reachedAt: string | null;
}

const toLocalDateParts = (value: Date) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: GAMIFICATION_CONFIG.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(value);
  return {
    year: Number(parts.find((part) => part.type === 'year')?.value),
    month: Number(parts.find((part) => part.type === 'month')?.value),
    day: Number(parts.find((part) => part.type === 'day')?.value),
  };
};

export function localDayKey(value: Date): string {
  const { year, month, day } = toLocalDateParts(value);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function weekKey(value: Date): string {
  const { year, month, day } = toLocalDateParts(value);
  const localDate = new Date(Date.UTC(year, month - 1, day));
  const daysAfterMonday = (localDate.getUTCDay() + 6) % 7;
  localDate.setUTCDate(localDate.getUTCDate() - daysAfterMonday);
  return localDate.toISOString().slice(0, 10);
}

function plusCalendarDays(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function createChallengeDefinitions(now: Date, cycleWeek = weekKey(now)): ChallengeDefinition[] {
  const starts = cycleWeek;
  const ends = plusCalendarDays(starts, 7);
  return DEMO_SEED.challenges.map((challenge) => ({
    id: challenge.id,
    title: challenge.title,
    description: challenge.description,
    category: challenge.category,
    targetProgress: challenge.targetProgress,
    unitLabel: challenge.unitLabel,
    stepActionLabel: 'Log demo order',
    startsAt: `${starts}T00:00:00+05:30`,
    endsAt: `${ends}T00:00:00+05:30`,
    rule: GAMIFICATION_CONFIG.challengeRules[challenge.id],
  }));
}

function createLedgerEntry(
  entry: Omit<PointLedgerEntry, 'scoreWeek'>,
  scoreDate: Date
): PointLedgerEntry {
  return { ...entry, scoreWeek: weekKey(scoreDate) };
}

function orderSeedEvents(restaurantIds: string[]): OrderEvent[] {
  return restaurantIds.flatMap((restaurantId, index) => {
    const restaurant = DEMO_SEED.restaurants.find((item) => item.id === restaurantId);
    if (!restaurant) return [];
    return [{
      id: `seed-order-${restaurant.id}`,
      userId: DEMO_SEED.student.id,
      restaurantId,
      cuisine: restaurant.cuisine,
      completedAt: `2024-01-${String(index + 1).padStart(2, '0')}T12:00:00+05:30`,
      status: 'completed' as const,
    }];
  });
}

export function createInitialGamificationState(
  savedRestaurantIds: string[] = [...DEMO_SEED.savedRestaurantIds],
  visitedRestaurantIds: string[] = [...DEMO_SEED.visitedRestaurantIds]
): GamificationState {
  return {
    schemaVersion: GAMIFICATION_CONFIG.schemaVersion,
    ledger: [{
      id: 'seed-starting-balance',
      userId: DEMO_SEED.student.id,
      source: 'demo-seed',
      sourceId: 'initial-demo-balance',
      amount: GAMIFICATION_CONFIG.points.seededStartingBalance,
      createdAt: '2024-01-01T00:00:00+05:30',
      scoreWeek: 'seed',
    }],
    orders: orderSeedEvents(visitedRestaurantIds),
    challengeClaims: [],
    redemptions: [],
    savedRestaurantIds: [...new Set(savedRestaurantIds)],
    visitedRestaurantIds: [...new Set(visitedRestaurantIds)],
  };
}

export function seedDemoLeaderboardLedger(
  state: GamificationState,
  now: Date
): GamificationState {
  if (state.ledger.some((entry) => entry.sourceId.startsWith('leaderboard-seed:'))) {
    return state;
  }
  const scores = new Map<string, number>();
  for (const entry of DEMO_SEED.campusLeaderboard) {
    if (entry.studentId !== DEMO_SEED.student.id) scores.set(entry.studentId, entry.bitePoints);
  }
  for (const board of DEMO_SEED.restaurantLeaderboards) {
    for (const entry of board.entries) {
      if (entry.studentId !== DEMO_SEED.student.id && !scores.has(entry.studentId)) {
        scores.set(entry.studentId, entry.bitePoints);
      }
    }
  }
  const scoreWeek = weekKey(now);
  const seedEntries: PointLedgerEntry[] = Array.from(scores, ([userId, amount]) => ({
    id: `leaderboard-seed:${userId}:${scoreWeek}`,
    userId,
    source: 'demo-seed',
    sourceId: `leaderboard-seed:${userId}`,
    amount,
    createdAt: now.toISOString(),
    scoreWeek,
  }));
  return { ...state, ledger: [...state.ledger, ...seedEntries] };
}

export function deriveBalances(state: GamificationState, userId: string): GamificationBalances {
  const userEntries = state.ledger.filter((entry) => entry.userId === userId);
  const net = userEntries.reduce((sum, entry) => sum + entry.amount, 0);
  const lifetimePoints = userEntries.reduce(
    (sum, entry) => entry.source === 'reward-redemption' ? sum : sum + entry.amount,
    0
  );
  return {
    lifetimePoints: Math.max(0, lifetimePoints),
    spendablePoints: Math.max(0, net),
    pointsDebt: Math.max(0, -net),
  };
}

export function deriveWrappedStats(state: GamificationState): WrappedStats {
  const seededOrderIds = new Set(
    DEMO_SEED.visitedRestaurantIds.map((restaurantId) => `seed-order-${restaurantId}`)
  );
  const completedOrdersForUser = state.orders.filter(
    (order) => order.userId === DEMO_SEED.student.id && order.status === 'completed'
  );
  const additionalOrders = completedOrdersForUser.filter(
    (order) =>
      !seededOrderIds.has(order.id)
  ).length;
  const uniqueRestaurants = new Set(
    completedOrdersForUser.map((order) => order.restaurantId)
  ).size;
  return {
    ...DEMO_SEED.wrappedStats,
    totalQualifyingOrders: DEMO_SEED.wrappedStats.totalQualifyingOrders + additionalOrders,
    uniqueRestaurants: Math.max(DEMO_SEED.wrappedStats.uniqueRestaurants, 12 + uniqueRestaurants),
  };
}

export function deriveWeeklyScore(
  ledger: PointLedgerEntry[],
  userId: string,
  week: string
): LeaderboardScore {
  const scoreEntries = ledger.filter(
    (entry) =>
      entry.userId === userId &&
      entry.scoreWeek === week &&
      entry.source !== 'reward-redemption' &&
      entry.amount !== 0
  );
  const points = scoreEntries.reduce((sum, entry) => sum + entry.amount, 0);
  let accumulated = 0;
  const target = Math.max(0, points);
  const reachedAt = target === 0
    ? null
    : scoreEntries
      .slice()
      .sort((a, b) =>
        Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
        a.id.localeCompare(b.id)
      )
      .find((entry) => {
        accumulated += entry.amount;
        return accumulated >= target;
      })?.createdAt ?? null;
  return { points: Math.max(0, points), reachedAt };
}

export function deriveWeeklyActivity(state: GamificationState, now: Date): WeeklyActivityPoint[] {
  const start = weekKey(now);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${start}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + index);
    return date.toISOString().slice(0, 10);
  });
  return days.map((day) => {
    const pointEntries = state.ledger.filter(
      entry =>
        entry.userId === DEMO_SEED.student.id &&
        entry.scoreWeek === start &&
        localDayKey(new Date(entry.createdAt)) === day
    );
    const discoveryPoints = pointEntries
      .filter((entry) =>
        entry.source === 'completed-order' ||
        entry.source === 'first-restaurant' ||
        entry.source === 'new-cuisine' ||
        (entry.source === 'reversal' && !entry.sourceId.startsWith('challenge:'))
      )
      .reduce((sum, entry) => sum + entry.amount, 0);
    const challengePoints = pointEntries
      .filter((entry) =>
        entry.source === 'challenge-reward' ||
        (entry.source === 'reversal' && entry.sourceId.startsWith('challenge:'))
      )
      .reduce((sum, entry) => sum + entry.amount, 0);
    const orders = state.orders.filter(
      (order) => order.status === 'completed' && localDayKey(new Date(order.completedAt)) === day
    ).length;
    const dayDate = new Date(`${day}T12:00:00Z`);
    const label = new Intl.DateTimeFormat('en-US', {
      timeZone: GAMIFICATION_CONFIG.timezone,
      weekday: 'short',
    }).format(dayDate);
    return {
      day: label,
      discoveryPoints,
      challengePoints,
      orders,
    };
  });
}

function completedOrders(state: GamificationState): OrderEvent[] {
  return state.orders
    .filter((order) => order.status === 'completed')
    .sort((a, b) =>
      Date.parse(a.completedAt) - Date.parse(b.completedAt) ||
      a.id.localeCompare(b.id)
    );
}

function occurredBefore(candidate: OrderEvent, order: OrderEvent): boolean {
  const timeDifference = Date.parse(candidate.completedAt) - Date.parse(order.completedAt);
  return timeDifference < 0 || (timeDifference === 0 && candidate.id.localeCompare(order.id) < 0);
}

function pointsEarnedForOrder(state: GamificationState, order: OrderEvent): number {
  const eventDate = new Date(order.completedAt);
  const day = localDayKey(eventDate);
  const earnedOrderIds = new Set(
    state.ledger
      .filter((entry) => entry.source === 'completed-order' && localDayKey(new Date(entry.createdAt)) === day)
      .map((entry) => entry.sourceId)
  );
  if (earnedOrderIds.size >= GAMIFICATION_CONFIG.points.maximumEarningOrdersPerDay) return 0;

  const priorOrders = completedOrders(state).filter(
    (item) => item.id !== order.id && occurredBefore(item, order)
  );
  const firstRestaurant = !priorOrders.some((item) => item.restaurantId === order.restaurantId);
  const newCuisineThisWeek = !priorOrders.some(
    (item) => item.cuisine === order.cuisine && weekKey(new Date(item.completedAt)) === weekKey(eventDate)
  );
  return GAMIFICATION_CONFIG.points.completedOrder +
    (firstRestaurant ? GAMIFICATION_CONFIG.points.firstRestaurant : 0) +
    (newCuisineThisWeek ? GAMIFICATION_CONFIG.points.newCuisinePerWeek : 0);
}

export function recordCompletedOrder(
  state: GamificationState,
  input: Omit<OrderEvent, 'userId' | 'completedAt' | 'status' | 'cancelledAt'> & { completedAt?: string },
  now: Date,
): TransitionResult {
  if (state.orders.some((order) => order.id === input.id)) {
    return { success: false, reason: 'duplicate-event', state };
  }
  if (!input.id) return { success: false, reason: 'invalid-event-id', state };
  if (Number.isNaN(now.getTime())) return { success: false, reason: 'invalid-clock', state };
  if (!DEMO_SEED.restaurants.some((restaurant) => restaurant.id === input.restaurantId)) {
    return { success: false, reason: 'unknown-restaurant', state };
  }
  if (input.completedAt && Number.isNaN(Date.parse(input.completedAt))) {
    return { success: false, reason: 'invalid-timestamp', state };
  }
  const order: OrderEvent = {
    ...input,
    userId: DEMO_SEED.student.id,
    completedAt: input.completedAt ?? now.toISOString(),
    status: 'completed',
  };
  const nextState: GamificationState = {
    ...state,
    orders: [...state.orders, order],
    visitedRestaurantIds: state.visitedRestaurantIds.includes(order.restaurantId)
      ? state.visitedRestaurantIds
      : [...state.visitedRestaurantIds, order.restaurantId],
  };
  const amount = pointsEarnedForOrder(nextState, order);
  if (amount === 0) {
    return { success: true, reason: 'daily-cap', state: nextState };
  }
  const earnedAt = new Date(order.completedAt);
  const orderEntry = createLedgerEntry({
    id: `order:${order.id}`,
    userId: order.userId,
    source: 'completed-order',
    sourceId: order.id,
    amount: GAMIFICATION_CONFIG.points.completedOrder,
    createdAt: order.completedAt,
  }, earnedAt);
  const bonusEntries: PointLedgerEntry[] = [];
  const priorOrders = completedOrders(state).filter((item) => occurredBefore(item, order));
  if (!priorOrders.some((item) => item.restaurantId === order.restaurantId)) {
    bonusEntries.push(createLedgerEntry({
      id: `first-restaurant:${order.id}`,
      userId: order.userId,
      source: 'first-restaurant',
      sourceId: order.id,
      amount: GAMIFICATION_CONFIG.points.firstRestaurant,
      createdAt: order.completedAt,
      restaurantId: order.restaurantId,
    }, earnedAt));
  }
  if (!priorOrders.some(
    (item) => item.cuisine === order.cuisine && weekKey(new Date(item.completedAt)) === weekKey(earnedAt)
  )) {
    bonusEntries.push(createLedgerEntry({
      id: `new-cuisine:${order.id}`,
      userId: order.userId,
      source: 'new-cuisine',
      sourceId: order.id,
      amount: GAMIFICATION_CONFIG.points.newCuisinePerWeek,
      createdAt: order.completedAt,
    }, earnedAt));
  }
  return {
    success: true,
    reason: 'completed',
    state: { ...nextState, ledger: [...nextState.ledger, orderEntry, ...bonusEntries] },
  };
}

export function cancelOrder(
  state: GamificationState,
  orderId: string,
  now: Date
): TransitionResult {
  if (Number.isNaN(now.getTime())) return { success: false, reason: 'invalid-clock', state };
  const order = state.orders.find((item) => item.id === orderId);
  if (!order || order.status !== 'completed') {
    return { success: false, reason: 'invalid-cancellation', state };
  }
  const cancelledAt = now.toISOString();
  const nextOrders = state.orders.map((item) =>
    item.id === orderId ? { ...item, status: 'cancelled' as const, cancelledAt } : item
  );
  const reversals = state.ledger
    .filter((entry) => entry.sourceId === orderId && entry.amount > 0)
    .filter((entry) => !state.ledger.some((candidate) => candidate.reversesEntryId === entry.id))
    .map((entry) => ({
      id: `reversal:${entry.id}`,
      userId: entry.userId,
      source: 'reversal' as const,
      sourceId: orderId,
      amount: -entry.amount,
      createdAt: cancelledAt,
      scoreWeek: entry.scoreWeek,
      restaurantId: entry.restaurantId,
      reversesEntryId: entry.id,
    }));

  let ledger = [...state.ledger, ...reversals];
  for (const claimKey of state.challengeClaims) {
    const separator = claimKey.lastIndexOf(':');
    const challengeId = claimKey.slice(0, separator);
    const challengeRewardEntries = ledger.filter(
      (entry) => entry.source === 'challenge-reward' && entry.sourceId === claimKey && entry.amount > 0
    );
    if (!challengeRewardEntries.length || ledger.some(
      (entry) => entry.source === 'reversal' && entry.sourceId === `challenge:${claimKey}`
    )) continue;
    const updatedState = { ...state, orders: nextOrders, ledger };
    const definition = createChallengeDefinitions(
      new Date(`${claimKey.slice(separator + 1)}T12:00:00Z`),
      claimKey.slice(separator + 1)
    ).find((item) => item.id === challengeId);
    if (!definition || calculateChallengeProgress(updatedState, definition) >= definition.targetProgress) continue;
    const cancelledChallengeReward = challengeRewardEntries.reduce((sum, entry) => sum + entry.amount, 0);
    ledger = [...ledger, {
      id: `reversal:challenge:${claimKey}`,
      userId: DEMO_SEED.student.id,
      source: 'reversal',
      sourceId: `challenge:${claimKey}`,
      amount: -cancelledChallengeReward,
      createdAt: cancelledAt,
      scoreWeek: challengeRewardEntries[0].scoreWeek,
      reversesEntryId: challengeRewardEntries[0].id,
    }];
  }
  return {
    success: true,
    reason: 'cancelled',
    state: {
      ...state,
      orders: nextOrders,
      ledger,
      visitedRestaurantIds: Array.from(new Set(
        nextOrders.filter((item) => item.status === 'completed').map((item) => item.restaurantId)
      )),
    },
  };
}

export function calculateChallengeProgress(
  state: GamificationState,
  challenge: ChallengeDefinition
): number {
  const startsAt = new Date(challenge.startsAt).getTime();
  const endsAt = new Date(challenge.endsAt).getTime();
  const orders = completedOrders(state).filter((order) => {
    const time = new Date(order.completedAt).getTime();
    return time >= startsAt && time < endsAt;
  });
  const firstOrderAtRestaurant = (order: OrderEvent) =>
    !completedOrders(state).some(
      (candidate) => candidate.restaurantId === order.restaurantId && occurredBefore(candidate, order)
    );
  const firstCuisineThisWeek = (order: OrderEvent) =>
    !orders.some(
      (candidate) => candidate.cuisine === order.cuisine && occurredBefore(candidate, order)
    );
  const matching = orders.filter((order) => {
    switch (challenge.rule) {
      case 'new-restaurants':
        return firstOrderAtRestaurant(order);
      case 'new-cuisine':
        return firstCuisineThisWeek(order);
      case 'campus-partner-orders':
        return DEMO_SEED.restaurants.find((restaurant) => restaurant.id === order.restaurantId)?.isCampusPartner;
      case 'group-meals':
        return order.groupMeal === true;
      case 'morning-orders': {
        const parts = new Intl.DateTimeFormat('en-US', {
          timeZone: GAMIFICATION_CONFIG.timezone,
          weekday: 'short',
          hour: 'numeric',
          hourCycle: 'h23',
        }).formatToParts(new Date(order.completedAt));
        const hour = Number(parts.find((part) => part.type === 'hour')?.value);
        const weekday = parts.find((part) => part.type === 'weekday')?.value;
        return hour < 10 && weekday !== 'Sat' && weekday !== 'Sun';
      }
      case 'reviewed-orders':
        return order.reviewSubmitted === true;
      default:
        return false;
    }
  });
  return Math.min(challenge.targetProgress, matching.length);
}

export function getChallenges(
  state: GamificationState,
  now: Date,
  cycleWeek = weekKey(now)
): ChallengeView[] {
  return createChallengeDefinitions(now, cycleWeek).map((definition) => {
    const currentProgress = calculateChallengeProgress(state, definition);
    const claimKey = `${definition.id}:${cycleWeek}`;
    const claimed = state.challengeClaims.includes(claimKey);
    const startsAt = new Date(definition.startsAt).getTime();
    const endsAt = new Date(definition.endsAt).getTime();
    const status = claimed
      ? 'claimed'
      : now.getTime() < startsAt
        ? 'upcoming'
        : now.getTime() >= endsAt
          ? 'expired'
          : currentProgress >= definition.targetProgress
            ? 'completed'
            : 'active';
    return {
      ...definition,
      currentProgress,
      rewardPoints: GAMIFICATION_CONFIG.challengeRewards[definition.id],
      claimed,
      status,
      deadlineLabel: status === 'claimed'
        ? 'Claimed'
        : status === 'completed'
          ? 'Ready to claim'
          : status === 'expired'
            ? 'Expired · reward forfeited'
            : `Ends ${new Intl.DateTimeFormat('en-IN', {
              timeZone: GAMIFICATION_CONFIG.timezone,
              weekday: 'short',
              hour: 'numeric',
              minute: '2-digit',
            }).format(new Date(definition.endsAt))}`,
      stepActionLabel: status === 'completed'
        ? 'Claim BitePoints'
        : status === 'expired'
          ? 'Expired'
          : definition.stepActionLabel,
    };
  });
}

export function claimChallenge(
  state: GamificationState,
  challengeId: string,
  now: Date,
  cycleWeek = weekKey(now)
): TransitionResult {
  if (Number.isNaN(now.getTime())) return { success: false, reason: 'invalid-clock', state };
  const challenge = getChallenges(state, now, cycleWeek).find((item) => item.id === challengeId);
  if (!challenge || challenge.status !== 'completed') {
    return { success: false, reason: 'invalid-challenge-transition', state };
  }
  const ledgerEntry = createLedgerEntry({
    id: `challenge-reward:${challengeId}:${cycleWeek}`,
    userId: DEMO_SEED.student.id,
    source: 'challenge-reward',
    sourceId: `${challengeId}:${cycleWeek}`,
    amount: challenge.rewardPoints,
    createdAt: now.toISOString(),
  }, now);
  return {
    success: true,
    reason: 'claimed',
    state: {
      ...state,
      ledger: [...state.ledger, ledgerEntry],
      challengeClaims: [...state.challengeClaims, `${challengeId}:${cycleWeek}`],
    },
  };
}

export function redeemReward(
  state: GamificationState,
  reward: Reward,
  now: Date,
  idFactory: IdFactory
): TransitionResult {
  if (!reward) return { success: false, reason: 'invalid-reward', state };
  const configuredCost = GAMIFICATION_CONFIG.rewardCosts[reward.id];
  if (
    configuredCost === undefined ||
    reward.pointsCost !== configuredCost ||
    !Number.isSafeInteger(reward.pointsCost) ||
    reward.pointsCost <= 0 ||
    !Number.isSafeInteger(reward.spotsLeft) ||
    Number.isNaN(Date.parse(reward.expiresAt)) ||
    Number.isNaN(now.getTime())
  ) return { success: false, reason: 'invalid-reward', state };
  if (state.redemptions.some((item) => item.rewardId === reward.id && item.userId === DEMO_SEED.student.id)) {
    return { success: false, reason: 'already-redeemed', state };
  }
  if (reward.spotsLeft <= 0) return { success: false, reason: 'out-of-stock', state };
  if (Date.parse(reward.expiresAt) <= now.getTime()) return { success: false, reason: 'expired', state };
  if (reward.eligibleStudentIds && !reward.eligibleStudentIds.includes(DEMO_SEED.student.id)) {
    return { success: false, reason: 'ineligible', state };
  }
  const userRedemptions = state.redemptions.filter(
    (item) => item.userId === DEMO_SEED.student.id && item.rewardId === reward.id
  ).length;
  if (userRedemptions >= GAMIFICATION_CONFIG.rewardPerUserLimit) {
    return { success: false, reason: 'per-user-limit', state };
  }
  const balance = deriveBalances(state, DEMO_SEED.student.id).spendablePoints;
  if (balance < reward.pointsCost) return { success: false, reason: 'insufficient-balance', state };

  const redeemedAt = now.toISOString();
  const redemption: RewardRedemption = {
    id: idFactory(),
    userId: DEMO_SEED.student.id,
    rewardId: reward.id,
    redeemedAt,
    status: 'simulated',
  };
  if (
    !redemption.id ||
    state.redemptions.some((item) => item.id === redemption.id) ||
    state.ledger.some((entry) => entry.id === `redemption:${redemption.id}`)
  ) return { success: false, reason: 'invalid-redemption-id', state };
  const deduction = createLedgerEntry({
    id: `redemption:${redemption.id}`,
    userId: DEMO_SEED.student.id,
    source: 'reward-redemption',
    sourceId: redemption.id,
    amount: -reward.pointsCost,
    createdAt: redeemedAt,
  }, now);
  return {
    success: true,
    reason: 'redeemed-simulated',
    state: {
      ...state,
      ledger: [...state.ledger, deduction],
      redemptions: [...state.redemptions, redemption],
    },
  };
}

export function rankLeaderboard(
  entries: LeaderboardEntry[],
  scores: Map<string, LeaderboardScore>
): LeaderboardEntry[] {
  return entries
    .map((entry, originalIndex) => ({
      entry,
      originalIndex,
      score: scores.get(entry.studentId) ?? { points: entry.bitePoints, reachedAt: null },
    }))
    .sort((a, b) => {
      const pointsDifference = b.score.points - a.score.points;
      if (pointsDifference) return pointsDifference;
      if (a.score.reachedAt && b.score.reachedAt) {
        const reachedDifference = Date.parse(a.score.reachedAt) - Date.parse(b.score.reachedAt);
        if (reachedDifference) return reachedDifference;
      }
      return a.originalIndex - b.originalIndex;
    })
    .map(({ entry, score }, index) => ({
      ...entry,
      bitePoints: score.points,
      rank: index + 1,
    }));
}

export function migrateLegacyGamificationState(
  legacy: unknown,
  now: Date
): GamificationState {
  const defaults = createInitialGamificationState();
  if (!legacy || typeof legacy !== 'object') return defaults;
  const oldState = legacy as {
    bitePoints?: unknown;
    challenges?: unknown;
    redeemedRewardIds?: unknown;
    savedRestaurantIds?: unknown;
    visitedRestaurantIds?: unknown;
  };
  if (typeof oldState.bitePoints !== 'number' || !Number.isFinite(oldState.bitePoints) || oldState.bitePoints < 0) {
    return defaults;
  }
  const strings = (value: unknown, fallback: string[]) =>
    Array.isArray(value)
      ? Array.from(new Set(value.filter((item): item is string => typeof item === 'string')))
      : fallback;
  const visited = strings(oldState.visitedRestaurantIds, defaults.visitedRestaurantIds)
    .filter((id) => DEMO_SEED.restaurants.some((restaurant) => restaurant.id === id));
  const saved = strings(oldState.savedRestaurantIds, defaults.savedRestaurantIds)
    .filter((id) => DEMO_SEED.restaurants.some((restaurant) => restaurant.id === id));
  const state = createInitialGamificationState(saved, visited);
  state.ledger = [{
    id: 'legacy-balance-import',
    userId: DEMO_SEED.student.id,
    source: 'demo-seed',
    sourceId: 'legacy-v1-balance',
    amount: Math.floor(oldState.bitePoints),
    createdAt: now.toISOString(),
    scoreWeek: 'seed',
  }];
  if (Array.isArray(oldState.challenges)) {
    state.challengeClaims = oldState.challenges
      .filter((item): item is Challenge => Boolean(item) && typeof item === 'object')
      .filter((item) => item.claimed && DEMO_SEED.challenges.some((challenge) => challenge.id === item.id))
      .map((item) => `${item.id}:${weekKey(now)}`);
  }
  state.redemptions = strings(oldState.redeemedRewardIds, [])
    .filter((id) => GAMIFICATION_CONFIG.rewardCosts[id] !== undefined)
    .map((rewardId, index) => ({
      id: `legacy-redemption-${index + 1}`,
      userId: DEMO_SEED.student.id,
      rewardId,
      redeemedAt: '2024-01-01T00:00:00+05:30',
      status: 'simulated' as const,
    }));
  return state;
}

export function isValidGamificationState(value: unknown): value is GamificationState {
  if (!value || typeof value !== 'object') return false;
  const state = value as Partial<GamificationState>;
  if (
    state.schemaVersion !== GAMIFICATION_CONFIG.schemaVersion ||
    !Array.isArray(state.ledger) ||
    !Array.isArray(state.orders) ||
    !Array.isArray(state.challengeClaims) ||
    !Array.isArray(state.redemptions) ||
    !Array.isArray(state.savedRestaurantIds) ||
    !Array.isArray(state.visitedRestaurantIds)
  ) return false;
  const sources = new Set([
    'demo-seed',
    'completed-order',
    'first-restaurant',
    'new-cuisine',
    'challenge-reward',
    'reward-redemption',
    'reversal',
  ]);
  const ids = new Set<string>();
  for (const entry of state.ledger) {
    if (!entry || typeof entry.id !== 'string' || !entry.id || ids.has(entry.id) ||
      typeof entry.userId !== 'string' || !entry.userId ||
      !sources.has(entry.source) ||
      typeof entry.amount !== 'number' || !Number.isSafeInteger(entry.amount) ||
      typeof entry.sourceId !== 'string' || !entry.sourceId ||
      typeof entry.scoreWeek !== 'string' ||
      typeof entry.createdAt !== 'string' ||
      Number.isNaN(Date.parse(entry.createdAt))) return false;
    ids.add(entry.id);
  }
  const orderIds = new Set<string>();
  for (const order of state.orders) {
    if (!order || typeof order.id !== 'string' || !order.id || orderIds.has(order.id) ||
      typeof order.userId !== 'string' || !order.userId ||
      typeof order.cuisine !== 'string' || !order.cuisine ||
      typeof order.completedAt !== 'string' ||
      Number.isNaN(Date.parse(order.completedAt)) ||
      !DEMO_SEED.restaurants.some((restaurant) => restaurant.id === order.restaurantId) ||
      (order.status !== 'completed' && order.status !== 'cancelled') ||
      (order.status === 'cancelled' && (
        typeof order.cancelledAt !== 'string' ||
        Number.isNaN(Date.parse(order.cancelledAt))
      ))) {
      return false;
    }
    orderIds.add(order.id);
  }
  const redemptionIds = new Set<string>();
  const redeemedByUser = new Set<string>();
  for (const redemption of state.redemptions) {
    const userRewardKey = `${redemption?.userId}:${redemption?.rewardId}`;
    if (!redemption || typeof redemption.id !== 'string' || !redemption.id ||
      redemptionIds.has(redemption.id) ||
      typeof redemption.userId !== 'string' || !redemption.userId ||
      GAMIFICATION_CONFIG.rewardCosts[redemption.rewardId] === undefined ||
      typeof redemption.redeemedAt !== 'string' ||
      Number.isNaN(Date.parse(redemption.redeemedAt)) ||
      redemption.status !== 'simulated' || redeemedByUser.has(userRewardKey)) return false;
    redemptionIds.add(redemption.id);
    redeemedByUser.add(userRewardKey);
  }
  const challengeIds = new Set(DEMO_SEED.challenges.map((challenge) => challenge.id));
  const restaurantIds = new Set(DEMO_SEED.restaurants.map((restaurant) => restaurant.id));
  return state.challengeClaims.every((key) => {
    if (typeof key !== 'string') return false;
    const separator = key.lastIndexOf(':');
    return separator > 0 && challengeIds.has(key.slice(0, separator)) &&
      /^\d{4}-\d{2}-\d{2}$/.test(key.slice(separator + 1));
  }) &&
    state.savedRestaurantIds.every((id) => typeof id === 'string' && restaurantIds.has(id)) &&
    state.visitedRestaurantIds.every((id) => typeof id === 'string' && restaurantIds.has(id));
}

export function parseGamificationState(raw: string): GamificationState | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return isValidGamificationState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
