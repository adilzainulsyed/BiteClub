import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { useBiteClub } from '../context/BiteClubContext';
import {
  RECENT_ACHIEVEMENTS,
  RESTAURANTS,
  WEEKLY_ACTIVITY,
  WRAPPED_STATS,
} from '../data/mockData';
import { Restaurant } from '../types';
import {
  AchievementsList,
  StudentProfileCard,
  WeeklyActivityChart,
  WrappedFeatureBanner,
} from '../components/dashboard/DashboardComponents';
import { ChallengeCard } from '../components/challenges/ChallengeCard';
import { RestaurantCard } from '../components/restaurants/RestaurantCard';
import { RestaurantModal } from '../components/restaurants/RestaurantModal';

export const DashboardPage: React.FC = () => {
  const {
    student,
    personality,
    challenges,
    savedRestaurantIds,
    visitedRestaurantIds,
    advanceChallenge,
    claimChallenge,
    toggleSavedRestaurant,
    logRestaurantVisit,
    resetDemoProgress,
  } = useBiteClub();

  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);

  const activeChallenges = challenges.filter((c) => !c.claimed).slice(0, 2);
  const featuredRestaurants = RESTAURANTS.slice(0, 3);

  return (
    <div className="space-y-8 lg:space-y-10">
      {/* Page Header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#786F66]">
            {student.campus} · Demo dataset for prototype preview
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#1A1816] sm:text-4xl [text-wrap:balance]">
            Hey {student.firstName}, what&apos;s cooking?
          </h1>
        </div>

        <button
          type="button"
          onClick={resetDemoProgress}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E6DDD0] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#5A524A] transition-colors hover:bg-[#F2ECE3] hover:text-[#1A1816] whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset demo data
        </button>
      </header>

      {/* Top Split: Wrapped Hero + Profile Card */}
      <div className="grid gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7">
          <WrappedFeatureBanner
            totalOrders={WRAPPED_STATS.totalQualifyingOrders}
            uniqueRestaurants={student.restaurantsExplored}
            percentile={WRAPPED_STATS.campusPercentile}
          />
        </div>
        <div className="lg:col-span-5">
          <StudentProfileCard student={student} personality={personality} />
        </div>
      </div>

      {/* Weekly Challenges Preview */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#1A1816]">
              Weekly challenges
            </h2>
            <p className="mt-1 text-sm text-[#5A524A]">
              Small food-discovery goals that unlock bonus BitePoints.
            </p>
          </div>
          <Link
            to="/challenges"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#F2542D] hover:underline whitespace-nowrap"
          >
            See all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {activeChallenges.map((challenge) => (
            <ChallengeCard
              key={challenge.id}
              challenge={challenge}
              onAdvance={advanceChallenge}
              onClaim={claimChallenge}
            />
          ))}
        </div>
      </section>

      {/* Activity Chart & Recent Achievements */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7">
          <WeeklyActivityChart data={WEEKLY_ACTIVITY} />
        </div>
        <div className="lg:col-span-5">
          <AchievementsList items={RECENT_ACHIEVEMENTS} />
        </div>
      </div>

      {/* Featured Restaurants */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#1A1816]">
              Featured around campus
            </h2>
            <p className="mt-1 text-sm text-[#5A524A]">
              Sample partner kitchens near MIT Bengaluru · demo listings only.
            </p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#F2542D] hover:underline whitespace-nowrap"
          >
            Explore all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featuredRestaurants.map((restaurant) => (
            <RestaurantCard
              key={restaurant.id}
              restaurant={restaurant}
              isSaved={savedRestaurantIds.includes(restaurant.id)}
              isVisited={visitedRestaurantIds.includes(restaurant.id)}
              onSelect={setSelectedRestaurant}
              onToggleSave={toggleSavedRestaurant}
            />
          ))}
        </div>
      </section>

      <RestaurantModal
        restaurant={selectedRestaurant}
        isSaved={selectedRestaurant ? savedRestaurantIds.includes(selectedRestaurant.id) : false}
        isVisited={selectedRestaurant ? visitedRestaurantIds.includes(selectedRestaurant.id) : false}
        onClose={() => setSelectedRestaurant(null)}
        onToggleSave={toggleSavedRestaurant}
        onLogVisit={logRestaurantVisit}
      />
    </div>
  );
};
