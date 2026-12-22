import { ChallengeRule } from '../types';

export interface GamificationConfig {
  schemaVersion: number;
  timezone: 'Asia/Kolkata';
  points: {
    completedOrder: number;
    firstRestaurant: number;
    newCuisinePerWeek: number;
    maximumEarningOrdersPerDay: number;
    seededStartingBalance: number;
  };
  challengeRewards: Record<string, number>;
  rewardCosts: Record<string, number>;
  challengeRules: Record<string, ChallengeRule>;
  rewardPerUserLimit: number;
}

export const GAMIFICATION_CONFIG: GamificationConfig = {
  schemaVersion: 2,
  timezone: 'Asia/Kolkata',
  points: {
    completedOrder: 10,
    firstRestaurant: 15,
    newCuisinePerWeek: 10,
    maximumEarningOrdersPerDay: 3,
    seededStartingBalance: 1840,
  },
  challengeRewards: {
    'ch-new-spots': 180,
    'ch-new-cuisine': 140,
    'ch-campus-partner': 120,
    'ch-group-crawl': 220,
    'ch-breakfast-club': 150,
    'ch-five-star-review': 90,
  },
  rewardCosts: {
    'rew-dosa-coffee': 220,
    'rew-ramen-momos': 420,
    'rew-burger-combo': 350,
    'rew-biryani-dessert': 280,
    'rew-pizza-drop': 580,
    'rew-supper-pass': 850,
  },
  challengeRules: {
    'ch-new-spots': 'new-restaurants',
    'ch-new-cuisine': 'new-cuisine',
    'ch-campus-partner': 'campus-partner-orders',
    'ch-group-crawl': 'group-meals',
    'ch-breakfast-club': 'morning-orders',
    'ch-five-star-review': 'reviewed-orders',
  },
  rewardPerUserLimit: 1,
};
