import React from 'react';
import { Bookmark, Check, Star } from 'lucide-react';
import { GAMIFICATION_CONFIG } from '../../data/gamificationConfig';
import { Restaurant } from '../../types';
import { FoodImage } from '../layout/FoodImage';

interface RestaurantCardProps {
  restaurant: Restaurant;
  isSaved: boolean;
  isVisited: boolean;
  onSelect: (restaurant: Restaurant) => void;
  onToggleSave: (restaurantId: string) => void;
}

export const RestaurantCard: React.FC<RestaurantCardProps> = ({
  restaurant,
  isSaved,
  isVisited,
  onSelect,
  onToggleSave,
}) => {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-[#E6DDD0] bg-[#FFFFFF] transition-transform duration-200 hover:-translate-y-0.5">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2ECE3]">
        <button
          type="button"
          onClick={() => onSelect(restaurant)}
          className="block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F2542D]"
          aria-label={`View details for ${restaurant.name}`}
        >
          <FoodImage
            src={restaurant.imageUrl}
            alt={`${restaurant.name} signature ${restaurant.cuisine} dish`}
            fallbackLabel={restaurant.name}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(restaurant.id);
          }}
          aria-label={isSaved ? `Remove ${restaurant.name} from saved` : `Save ${restaurant.name}`}
          className={`absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-md transition-colors ${
            isSaved
              ? 'bg-[#1A1816] text-white'
              : 'bg-[#FFFFFF]/90 text-[#1A1816] hover:bg-[#FFFFFF]'
          }`}
        >
          <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#786F66]">
          <span className="truncate">
            {restaurant.cuisine} · {restaurant.priceRange}
            {restaurant.isCampusPartner ? ' · Partner' : ''}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#1A1816] tabular">
            <Star className="h-3.5 w-3.5 fill-[#E69F15] text-[#E69F15]" />
            {restaurant.rating.toFixed(1)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(restaurant)}
          className="mt-1.5 text-left focus-visible:outline-none"
        >
          <h3 className="font-display text-xl font-bold text-[#1A1816] group-hover:text-[#F2542D] transition-colors">
            {restaurant.name}
          </h3>
        </button>

        <p className="mt-1 text-xs text-[#5A524A]">
          {restaurant.neighborhood} · {restaurant.deliveryMinutes}
        </p>

        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#5A524A]">
          Popular: {restaurant.popularDishes.join(', ')}
        </p>

        <div className="mt-auto pt-4 border-t border-[#F2ECE3] flex items-center justify-between gap-3">
          {isVisited ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D7A59]">
              <Check className="h-3.5 w-3.5" />
              Ordered here (demo)
            </span>
          ) : (
            <span className="text-xs font-semibold text-[#F2542D] tabular">
              +{GAMIFICATION_CONFIG.points.completedOrder} base pts/order
            </span>
          )}

          <button
            type="button"
            onClick={() => onSelect(restaurant)}
            className="text-xs font-semibold text-[#1A1816] hover:text-[#F2542D] transition-colors whitespace-nowrap"
          >
            View menu
          </button>
        </div>
      </div>
    </article>
  );
};
