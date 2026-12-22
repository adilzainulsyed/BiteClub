import React from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { Check, Clock, Copy, Share2, Sparkles, Utensils } from 'lucide-react';
import { WrappedStats } from '../../types';
import { FoodImage } from '../layout/FoodImage';

export interface WrappedSlideProps {
  stats: WrappedStats;
  studentName: string;
  campus: string;
  copied: boolean;
  onCopySummary: () => void;
  onRestart: () => void;
}

export const SlideIntro: React.FC<{ stats: WrappedStats; studentFirstName: string; campus: string }> = ({
  stats,
  studentFirstName,
  campus,
}) => (
  <div className="relative flex min-h-[460px] flex-col justify-between overflow-hidden rounded-[32px] bg-[#1A1816] p-7 text-white sm:p-10">
    <svg
      aria-hidden="true"
      viewBox="0 0 360 360"
      className="pointer-events-none absolute -right-16 -top-16 h-80 w-80 animate-float-slow opacity-90"
    >
      <circle cx="200" cy="145" r="105" fill="#F2542D" />
      <circle cx="145" cy="215" r="64" fill="#E69F15" />
      <circle cx="245" cy="235" r="36" fill="#FAF7F2" opacity="0.9" />
    </svg>

    <div className="relative z-10">
      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFD166]">
        <Sparkles className="h-3.5 w-3.5" />
        {stats.periodLabel}
      </p>
      <h2 className="mt-6 max-w-lg font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl [text-wrap:balance]">
        {studentFirstName}, your semester had flavor.
      </h2>
      <p className="mt-4 max-w-md text-base leading-relaxed text-white/80">
        Here is how you explored food around {campus} — from morning ghee roasts to post-lab ramen runs.
      </p>
    </div>

    <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 border-t border-white/15 pt-6">
      <div>
        <p className="text-xs text-white/60">Total qualifying orders</p>
        <p className="mt-1 font-display text-5xl font-extrabold text-[#FFD166] tabular">
          {stats.totalQualifyingOrders}
        </p>
      </div>
      <div className="text-left sm:text-right">
        <p className="text-xs text-white/60">New kitchens discovered</p>
        <p className="mt-1 font-display text-3xl font-bold tabular">
          {stats.uniqueRestaurants} spots · {stats.uniqueCuisines} cuisines
        </p>
      </div>
    </div>
  </div>
);

export const SlideCuisine: React.FC<{ stats: WrappedStats }> = ({ stats }) => (
  <div className="relative flex min-h-[460px] flex-col justify-between overflow-hidden rounded-[32px] bg-[#2D7A59] p-7 text-white sm:p-10">
    <div className="relative z-10">
      <p className="text-xs font-semibold text-white/80">Most-ordered cuisine</p>
      <h2 className="mt-4 font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl [text-wrap:balance]">
        {stats.favoriteCuisine} ran your timetable.
      </h2>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-white/85">
        {stats.favoriteCuisineOrders} of your {stats.totalQualifyingOrders} orders came from this category — mostly between 8 AM lectures and quick evening breaks.
      </p>
    </div>

    <div className="relative z-10 mt-8 grid gap-3 sm:grid-cols-2">
      {stats.cuisineBreakdown.map((item) => (
        <div key={item.cuisine} className="rounded-2xl bg-black/15 p-3.5">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-semibold">{item.cuisine}</span>
            <span className="tabular text-white/85">{item.share}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${item.share}%`, backgroundColor: item.color === '#2D7A59' ? '#FFD166' : '#FAF7F2' }}
            />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const SlideTopRestaurant: React.FC<{ stats: WrappedStats }> = ({ stats }) => (
  <div className="relative flex min-h-[460px] flex-col justify-between overflow-hidden rounded-[32px] bg-[#FFF0EA] p-7 text-[#1A1816] sm:p-10 border border-[#F5CFC3]">
    <div className="grid h-full flex-1 gap-8 md:grid-cols-12 md:items-center">
      <div className="md:col-span-7">
        <p className="text-xs font-semibold text-[#D9431F]">Most-ordered restaurant</p>
        <h2 className="mt-3 font-display text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl [text-wrap:balance]">
          {stats.topRestaurant}
        </h2>
        <p className="mt-4 text-base leading-relaxed text-[#5A524A]">
          You checked in <strong className="text-[#1A1816] tabular">{stats.topRestaurantVisits} times</strong> this semester — making you a top campus regular without chasing expensive combos.
        </p>

        <div className="mt-6 flex items-center gap-6 border-t border-[#EBD2C8] pt-5">
          <div>
            <p className="text-xs text-[#786F66]">Go-to dish</p>
            <p className="mt-0.5 font-display text-lg font-bold text-[#1A1816]">
              Ghee Roast Dosa
            </p>
          </div>
          <div>
            <p className="text-xs text-[#786F66]">Campus standing</p>
            <p className="mt-0.5 font-display text-lg font-bold text-[#F2542D] tabular">
              #2 Regular
            </p>
          </div>
        </div>
      </div>

      <div className="md:col-span-5">
        <div className="aspect-[4/3] overflow-hidden rounded-3xl border border-[#EBD2C8] shadow-sm">
          <FoodImage
            src={stats.topRestaurantImage}
            alt={stats.topRestaurant}
            fallbackLabel={stats.topRestaurant}
          />
        </div>
      </div>
    </div>
  </div>
);

export const SlideFavoriteDish: React.FC<{ stats: WrappedStats }> = ({ stats }) => (
  <div className="relative flex min-h-[460px] flex-col justify-between overflow-hidden rounded-[32px] bg-[#E69F15] p-7 text-[#1A1816] sm:p-10">
    <svg
      aria-hidden="true"
      viewBox="0 0 280 280"
      className="pointer-events-none absolute -bottom-16 -right-12 h-72 w-72 opacity-25"
    >
      <circle cx="140" cy="140" r="110" fill="#1A1816" />
      <circle cx="140" cy="140" r="72" fill="#FAF7F2" />
      <path d="M90 140 Q140 90 190 140" stroke="#F2542D" strokeWidth="14" fill="none" strokeLinecap="round" />
    </svg>

    <div className="relative z-10">
      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A1816]/80">
        <Utensils className="h-3.5 w-3.5" />
        Signature dish repeat
      </p>
      <h2 className="mt-5 max-w-xl font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl [text-wrap:balance]">
        {stats.favoriteDish}
      </h2>
      <p className="mt-4 max-w-md text-base leading-relaxed text-[#1A1816]/80">
        Ordered from <strong className="text-[#1A1816]">{stats.favoriteDishRestaurant}</strong> whenever assignments pushed past sunset.
      </p>
    </div>

    <div className="relative z-10 mt-8 flex items-baseline gap-3">
      <span className="font-display text-6xl font-extrabold tabular sm:text-7xl">
        {stats.favoriteDishCount}x
      </span>
      <span className="text-sm font-semibold text-[#1A1816]/75">
        this semester · your #1 repeat order
      </span>
    </div>
  </div>
);

export const SlideOrderingTime: React.FC<{ stats: WrappedStats }> = ({ stats }) => (
  <div className="relative flex min-h-[460px] flex-col justify-between overflow-hidden rounded-[32px] bg-[#252236] p-7 text-white sm:p-10">
    <div>
      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFD166]">
        <Clock className="h-3.5 w-3.5" />
        Peak appetite window
      </p>
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-4">
        <h2 className="font-display text-5xl font-extrabold tracking-tight tabular sm:text-6xl">
          {stats.mostActiveTime}
        </h2>
        <p className="max-w-xs text-sm leading-relaxed text-white/75">
          {stats.mostActiveHourDetail}
        </p>
      </div>
    </div>

    <div className="mt-8 h-[210px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={stats.orderingSlots} margin={{ top: 12, right: 8, left: 8, bottom: 0 }}>
          <XAxis
            dataKey="slot"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#D7D3E3', fontSize: 12 }}
          />
          <Tooltip
            cursor={{ fill: 'rgba(255,255,255,0.06)' }}
            contentStyle={{
              backgroundColor: '#1A1816',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: '12px',
              color: '#FFFFFF',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="orders" name="Demo orders" radius={[10, 10, 4, 4]}>
            {stats.orderingSlots.map((entry) => (
              <Cell
                key={entry.slot}
                fill={entry.slot === '8:45 PM' ? '#F2542D' : 'rgba(255,255,255,0.28)'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  </div>
);

export const SlidePersonalityAndSummary: React.FC<WrappedSlideProps> = ({
  stats,
  studentName,
  campus,
  copied,
  onCopySummary,
  onRestart,
}) => (
  <div className="relative overflow-hidden rounded-[32px] border border-[#E6DDD0] bg-[#FFFFFF] p-7 text-[#1A1816] sm:p-10">
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-7 flex flex-col justify-between">
        <div>
          <p className="text-xs font-semibold text-[#F2542D]">Your food personality · {campus}</p>
          <h2 className="mt-2 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            {stats.personality.title}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#5A524A]">
            {stats.personality.description}
          </p>

          <p className="mt-5 rounded-2xl bg-[#FAF7F2] px-4 py-3 text-sm text-[#5A524A]">
            {stats.funFact}
          </p>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onCopySummary}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F2542D] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#D9431F] whitespace-nowrap"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Summary copied' : 'Copy shareable recap'}</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E6DDD0] bg-[#FFFFFF] px-4 py-2.5 text-sm font-semibold text-[#1A1816] transition-colors hover:bg-[#FAF7F2] whitespace-nowrap"
          >
            <Share2 className="h-4 w-4" />
            <span>Replay story</span>
          </button>
        </div>
      </div>

      {/* Shareable poster card */}
      <div className="lg:col-span-5">
        <div className="rounded-3xl bg-[#1A1816] p-6 text-white">
          <div className="flex items-center justify-between text-xs text-white/65">
            <span className="font-display font-bold text-white">BiteClub Wrapped</span>
            <span>Spring 2026</span>
          </div>

          <p className="mt-6 font-display text-2xl font-extrabold leading-tight">
            {studentName}
          </p>
          <p className="text-xs text-[#FFD166] font-semibold mt-0.5">
            {stats.personality.title} · {campus}
          </p>

          <dl className="mt-6 space-y-3 border-t border-white/15 pt-4 text-sm">
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-white/65">Orders</dt>
              <dd className="font-display font-bold tabular">{stats.totalQualifyingOrders}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-white/65">Top cuisine</dt>
              <dd className="font-semibold text-right">{stats.favoriteCuisine}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-white/65">Top spot</dt>
              <dd className="font-semibold text-right">{stats.topRestaurant}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-white/65">Favorite dish</dt>
              <dd className="font-semibold text-right">{stats.favoriteDish}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-white/65">Peak window</dt>
              <dd className="font-semibold tabular">{stats.mostActiveTime}</dd>
            </div>
          </dl>

          <p className="mt-5 text-[11px] text-white/45">
            Demo recap generated from sample MIT Bengaluru activity
          </p>
        </div>
      </div>
    </div>
  </div>
);
