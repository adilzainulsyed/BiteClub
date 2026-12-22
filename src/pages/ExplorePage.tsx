import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { useBiteClub } from '../context/BiteClubContext';
import { discoveryAdapter } from '../services/discoveryAdapter';
import { Restaurant } from '../types';
import { RestaurantCard } from '../components/restaurants/RestaurantCard';
import { RestaurantModal } from '../components/restaurants/RestaurantModal';

export const ExplorePage: React.FC = () => {
  const {
    savedRestaurantIds,
    visitedRestaurantIds,
    toggleSavedRestaurant,
    logRestaurantVisit,
  } = useBiteClub();

  const [search, setSearch] = useState('');
  const [cuisine, setCuisine] = useState('All');
  const [partnersOnly, setPartnersOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'rating' | 'bonus' | 'name'>('rating');
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);

  const cuisines = useMemo(() => discoveryAdapter.getAvailableCuisines(), []);
  const result = useMemo(
    () => discoveryAdapter.listRestaurants({ search, cuisine, partnersOnly, sortBy }),
    [cuisine, partnersOnly, search, sortBy]
  );

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-medium text-[#786F66]">
          MIT Bengaluru neighborhood · Local demo fixtures
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#1A1816] sm:text-4xl">
          Explore restaurants
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5A524A]">
          Find your next favorite bowl, filter by cuisine, and log demo tasting check-ins to earn discovery BitePoints.
        </p>
      </header>

      {/* Search & Controls */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#786F66]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search restaurants, dishes, or neighborhoods"
              aria-label="Search restaurants"
              className="min-h-[44px] w-full rounded-xl border border-[#E6DDD0] bg-[#FFFFFF] pl-10 pr-4 text-sm text-[#1A1816] placeholder:text-[#8E857B] focus:border-[#F2542D] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPartnersOnly((prev) => !prev)}
              aria-pressed={partnersOnly}
              className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                partnersOnly
                  ? 'border-[#F2542D] bg-[#FFF0EA] text-[#D9431F]'
                  : 'border-[#E6DDD0] bg-[#FFFFFF] text-[#5A524A] hover:text-[#1A1816]'
              }`}
            >
              Campus partners only
            </button>

            <label className="sr-only" htmlFor="sort-restaurants">
              Sort restaurants
            </label>
            <div className="relative inline-flex items-center">
              <SlidersHorizontal className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#786F66]" />
              <select
                id="sort-restaurants"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'rating' | 'bonus' | 'name')}
                className="min-h-[44px] rounded-xl border border-[#E6DDD0] bg-[#FFFFFF] pl-8 pr-3 text-xs font-semibold text-[#1A1816] focus:border-[#F2542D] focus:outline-none"
              >
                <option value="rating">Highest rated</option>
                <option value="bonus">Most BitePoints</option>
                <option value="name">Alphabetical</option>
              </select>
            </div>
          </div>
        </div>

        {/* Cuisine Filters */}
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
          role="tablist"
          aria-label="Filter by cuisine"
        >
          {cuisines.map((item) => {
            const active = cuisine === item;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCuisine(item)}
                className={`min-h-[40px] shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
                  active
                    ? 'bg-[#1A1816] text-white'
                    : 'border border-[#E6DDD0] bg-[#FFFFFF] text-[#5A524A] hover:text-[#1A1816]'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      </section>

      {/* Results */}
      {result.data.length === 0 ? (
        <div className="rounded-3xl border border-[#E6DDD0] bg-[#FFFFFF] p-10 text-center">
          <p className="font-display text-lg font-bold text-[#1A1816]">No matching restaurants</p>
          <p className="mt-1 text-sm text-[#5A524A]">
            Try clearing your search or switching back to all cuisines.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCuisine('All');
              setPartnersOnly(false);
            }}
            className="mt-4 min-h-[40px] rounded-xl bg-[#1A1816] px-4 py-2 text-xs font-semibold text-white"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {result.data.map((restaurant) => (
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
      )}

      {/* Honest Architecture Placeholder for Future Swiggy MCP Integration */}
      <section className="rounded-3xl border border-[#E6DDD0] bg-[#F2ECE3] p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#5A524A]">
              Future integration · {result.meta.integrationTarget} ({result.meta.status})
            </p>
            <h2 className="mt-1 font-display text-lg font-bold text-[#1A1816]">
              Connected to local demo fixtures for now
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#5A524A]">{result.meta.note}</p>
          </div>
          <p className="shrink-0 font-mono text-xs text-[#786F66]">
            discoveryAdapter.listRestaurants()
          </p>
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
