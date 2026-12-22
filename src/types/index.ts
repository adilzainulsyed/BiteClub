export type FoodPersonalityId =
  | 'explorer'
  | 'loyalist'
  | 'night-owl'
  | 'comfort-eater'
  | 'deal-hunter';

export interface FoodPersonality {
  id: FoodPersonalityId;
  title: string;
  tagline: string;
  description: string;
  color: string;
  accentBg: string;
  traits: string[];
}

export interface StudentProfile {
  id: string;
  name: string;
  firstName: string;
  institution: string;
  initials: string;
  avatarTone: string;
  avatarTextColor: string;
  campus: string;
  program: string;
  year: string;
  campusRank: number;
  previousRank: number;
  totalCampusStudents: number;
  bitePoints: number;
  streakWeeks: number;
  cuisinesTried: number;
  restaurantsExplored: number;
  personalityId: FoodPersonalityId;
}

export type PointLedgerSource =
  | 'demo-seed'
  | 'completed-order'
  | 'first-restaurant'
  | 'new-cuisine'
  | 'challenge-reward'
  | 'reward-redemption'
  | 'reversal';

export interface PointLedgerEntry {
  id: string;
  userId: string;
  source: PointLedgerSource;
  sourceId: string;
  amount: number;
  createdAt: string;
  scoreWeek: string;
  restaurantId?: string;
  reversesEntryId?: string;
}

export interface OrderEvent {
  id: string;
  userId: string;
  restaurantId: string;
  cuisine: string;
  completedAt: string;
  status: 'completed' | 'cancelled';
  cancelledAt?: string;
  groupMeal?: boolean;
  reviewSubmitted?: boolean;
}

export type ChallengeRule =
  | 'new-restaurants'
  | 'new-cuisine'
  | 'campus-partner-orders'
  | 'group-meals'
  | 'morning-orders'
  | 'reviewed-orders';

export type ChallengeStatus = 'upcoming' | 'active' | 'completed' | 'claimed' | 'expired';

export interface ChallengeDefinition {
  id: string;
  title: string;
  description: string;
  category: ChallengeCategory;
  targetProgress: number;
  unitLabel: string;
  stepActionLabel: string;
  startsAt: string;
  endsAt: string;
  rule: ChallengeRule;
}

export interface ChallengeView extends ChallengeDefinition {
  currentProgress: number;
  rewardPoints: number;
  claimed: boolean;
  status: ChallengeStatus;
  deadlineLabel: string;
}

export interface RewardRedemption {
  id: string;
  userId: string;
  rewardId: string;
  redeemedAt: string;
  status: 'simulated';
}

export interface GamificationState {
  schemaVersion: number;
  ledger: PointLedgerEntry[];
  orders: OrderEvent[];
  challengeClaims: string[];
  redemptions: RewardRedemption[];
  savedRestaurantIds: string[];
  visitedRestaurantIds: string[];
}

export interface GamificationBalances {
  lifetimePoints: number;
  spendablePoints: number;
  pointsDebt: number;
}

export interface ScoreBreakdown {
  discovery: number;
  challenges: number;
  qualifyingOrders: number;
  community: number;
}

export interface LeaderboardEntry {
  id: string;
  studentId: string;
  name: string;
  initials: string;
  avatarTone: string;
  avatarTextColor: string;
  program: string;
  bitePoints: number;
  previousRank: number;
  rank: number;
  cuisinesExplored: number;
  challengesCompleted: number;
  personalityLabel: string;
  scoreBreakdown: ScoreBreakdown;
  isCurrentUser?: boolean;
}

export interface RestaurantLeaderboardData {
  restaurantId: string;
  restaurantName: string;
  cuisine: string;
  seasonLabel: string;
  entries: LeaderboardEntry[];
}

export interface MenuItem {
  id: string;
  name: string;
  priceInr: number;
  isVeg: boolean;
  isPopular?: boolean;
  description: string;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  neighborhood: string;
  distanceLabel: string;
  priceRange: '₹' | '₹₹' | '₹₹₹';
  avgForTwo: string;
  rating: number;
  reviewCount: number;
  deliveryMinutes: string;
  imageUrl: string;
  popularDishes: string[];
  isCampusPartner: boolean;
  partnerPerk: string;
  description: string;
  menuPreview: MenuItem[];
  dataSource: 'demo';
}

export type ChallengeCategory =
  | 'Discovery'
  | 'Cuisine'
  | 'Campus Partner'
  | 'Group';

export interface Challenge {
  id: string;
  title: string;
  description: string;
  category: ChallengeCategory;
  currentProgress: number;
  targetProgress: number;
  unitLabel: string;
  deadlineLabel: string;
  rewardPoints: number;
  stepActionLabel: string;
  claimed: boolean;
}

export type RewardCategory =
  | 'Discount'
  | 'Free Add-on'
  | 'Combo Offer'
  | 'Exclusive';

export interface Reward {
  id: string;
  title: string;
  restaurantName: string;
  restaurantId?: string;
  category: RewardCategory;
  description: string;
  pointsCost: number;
  terms: string;
  expiryLabel: string;
  expiresAt: string;
  demoCode: string;
  spotsLeft: number;
  eligibleStudentIds?: string[];
}

export interface Achievement {
  id: string;
  title: string;
  detail: string;
  earnedDate: string;
  pointsAwarded: number;
  tone: 'coral' | 'matcha' | 'saffron' | 'berry';
}

export interface WeeklyActivityPoint {
  day: string;
  discoveryPoints: number;
  challengePoints: number;
  orders: number;
}

export interface CuisineStat {
  cuisine: string;
  orders: number;
  share: number;
  color: string;
}

export interface OrderingHourStat {
  slot: string;
  orders: number;
}

export interface WrappedStats {
  periodLabel: string;
  totalQualifyingOrders: number;
  uniqueRestaurants: number;
  uniqueCuisines: number;
  favoriteCuisine: string;
  favoriteCuisineOrders: number;
  topRestaurant: string;
  topRestaurantVisits: number;
  topRestaurantImage: string;
  favoriteDish: string;
  favoriteDishCount: number;
  favoriteDishRestaurant: string;
  mostActiveTime: string;
  mostActiveHourDetail: string;
  campusPercentile: number;
  challengesWon: number;
  personality: FoodPersonality;
  cuisineBreakdown: CuisineStat[];
  orderingSlots: OrderingHourStat[];
  funFact: string;
}

export interface DiscoveryProviderMeta {
  provider: 'local-demo';
  integrationTarget: 'Swiggy MCP';
  status: 'planned';
  note: string;
}
