import React, { useEffect } from 'react';
import { Bookmark, Check, Clock, MapPin, Star, X } from 'lucide-react';
import { Restaurant } from '../../types';
import { FoodImage } from '../layout/FoodImage';

interface RestaurantModalProps {
  restaurant: Restaurant | null;
  isSaved: boolean;
  isVisited: boolean;
  onClose: () => void;
  onToggleSave: (restaurantId: string) => void;
  onLogVisit: (restaurantId: string) => void;
}

export const RestaurantModal: React.FC<RestaurantModalProps> = ({
  restaurant,
  isSaved,
  isVisited,
  onClose,
  onToggleSave,
  onLogVisit,
}) => {
  useEffect(() => {
    if (!restaurant) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [restaurant, onClose]);

  if (!restaurant) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1A1816]/55 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="restaurant-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-[#FFFFFF] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/9] w-full bg-[#F2ECE3]">
          <FoodImage
            src={restaurant.imageUrl}
            alt={restaurant.name}
            fallbackLabel={restaurant.name}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close restaurant details"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-[#1A1816]/80 text-white transition-colors hover:bg-[#1A1816]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs text-[#786F66]">
                {restaurant.cuisine} · {restaurant.priceRange} · {restaurant.avgForTwo}
                {restaurant.isCampusPartner ? ' · Campus partner' : ''}
              </p>
              <h2
                id="restaurant-modal-title"
                className="mt-1 font-display text-2xl font-extrabold text-[#1A1816] sm:text-3xl"
              >
                {restaurant.name}
              </h2>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#FDF6E7] px-3 py-1.5 text-sm font-bold text-[#1A1816] tabular">
              <Star className="h-4 w-4 fill-[#E69F15] text-[#E69F15]" />
              <span>{restaurant.rating.toFixed(1)}</span>
              <span className="text-xs font-normal text-[#786F66]">({restaurant.reviewCount})</span>
            </div>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-[#5A524A]">{restaurant.description}</p>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#5A524A]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#F2542D]" />
              {restaurant.neighborhood} ({restaurant.distanceLabel})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#F2542D]" />
              Est. {restaurant.deliveryMinutes}
            </span>
          </div>

          <div className="mt-5 rounded-2xl bg-[#FAF7F2] p-4">
            <p className="text-xs font-semibold text-[#1A1816]">Student highlight</p>
            <p className="mt-1 text-sm text-[#5A524A]">{restaurant.partnerPerk}</p>
          </div>

          {/* Menu Preview */}
          <div className="mt-6">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-[#1A1816]">Popular dishes</h3>
              <span className="text-[11px] text-[#786F66]">
                Demo menu preview · Future Swiggy MCP slot
              </span>
            </div>

            <ul className="mt-3 divide-y divide-[#F2ECE3]">
              {restaurant.menuPreview.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-4 py-3.5">
                  <div>
                    <p className="text-sm font-semibold text-[#1A1816]">
                      {item.name}
                      <span className="ml-2 text-[11px] font-normal text-[#786F66]">
                        {item.isVeg ? 'Veg' : 'Non-veg'}
                        {item.isPopular ? ' · Bestseller' : ''}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#5A524A]">
                      {item.description}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-[#1A1816] tabular">
                    ₹{item.priceInr}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#E6DDD0] pt-5">
            <button
              type="button"
              onClick={() => onLogVisit(restaurant.id)}
              disabled={isVisited}
              className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                isVisited
                  ? 'bg-[#EAF4EF] text-[#2D7A59] cursor-default'
                  : 'bg-[#F2542D] text-white hover:bg-[#D9431F]'
              }`}
            >
              {isVisited ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Discovery checked in</span>
                </>
              ) : (
                <span>Log tasting check-in (+{restaurant.discoveryBonusPoints} pts)</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(restaurant.id)}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#E6DDD0] bg-[#FFFFFF] px-4 py-2.5 text-sm font-semibold text-[#1A1816] transition-colors hover:bg-[#FAF7F2] whitespace-nowrap"
            >
              <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
              <span>{isSaved ? 'Saved' : 'Save spot'}</span>
            </button>
          </div>

          <p className="mt-3 text-[11px] leading-relaxed text-[#786F66]">
            Demo prototype only: no live ordering, payment, or Swiggy API calls happen here. Check-ins update your local BiteClub demo balance.
          </p>
        </div>
      </div>
    </div>
  );
};
