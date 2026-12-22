import { DISCOVERY_PROVIDER_META, RESTAURANTS } from '../data/mockData';
import { DiscoveryProviderMeta, MenuItem, Restaurant } from '../types';

export interface RestaurantQueryParams {
  search?: string;
  cuisine?: string;
  partnersOnly?: boolean;
  sortBy?: 'rating' | 'bonus' | 'name';
}

export interface DiscoveryResult<T> {
  data: T;
  meta: DiscoveryProviderMeta;
}

/**
 * Placeholder discovery adapter defining the contract for a future Swiggy MCP
 * integration. No live network or Swiggy API calls are performed in this
 * prototype; all responses come directly from local demo fixtures.
 */
export const discoveryAdapter = {
  getMetadata(): DiscoveryProviderMeta {
    return DISCOVERY_PROVIDER_META;
  },

  listRestaurants(params: RestaurantQueryParams = {}): DiscoveryResult<Restaurant[]> {
    const query = (params.search ?? '').trim().toLowerCase();
    const cuisine = params.cuisine ?? 'All';

    let results = RESTAURANTS.filter((restaurant) => {
      const matchesCuisine = cuisine === 'All' || restaurant.cuisine === cuisine;
      const matchesPartner = !params.partnersOnly || restaurant.isCampusPartner;
      const matchesQuery =
        !query ||
        restaurant.name.toLowerCase().includes(query) ||
        restaurant.cuisine.toLowerCase().includes(query) ||
        restaurant.neighborhood.toLowerCase().includes(query) ||
        restaurant.popularDishes.some((dish) => dish.toLowerCase().includes(query));

      return matchesCuisine && matchesPartner && matchesQuery;
    });

    if (params.sortBy === 'rating') {
      results = [...results].sort((a, b) => b.rating - a.rating);
    } else if (params.sortBy === 'bonus') {
      results = [...results].sort((a, b) => b.discoveryBonusPoints - a.discoveryBonusPoints);
    } else if (params.sortBy === 'name') {
      results = [...results].sort((a, b) => a.name.localeCompare(b.name));
    }

    return {
      data: results,
      meta: DISCOVERY_PROVIDER_META,
    };
  },

  getMenuPreview(restaurantId: string): DiscoveryResult<MenuItem[]> {
    const found = RESTAURANTS.find((item) => item.id === restaurantId);
    return {
      data: found ? found.menuPreview : [],
      meta: DISCOVERY_PROVIDER_META,
    };
  },

  getAvailableCuisines(): string[] {
    const unique = Array.from(new Set(RESTAURANTS.map((r) => r.cuisine)));
    return ['All', ...unique];
  },
};
