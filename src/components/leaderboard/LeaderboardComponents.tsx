import React from 'react';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { LeaderboardEntry } from '../../types';
import { Avatar } from '../layout/Avatar';

export const RankDelta: React.FC<{ rank: number; previousRank: number }> = ({
  rank,
  previousRank,
}) => {
  const diff = previousRank - rank;
  if (diff > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#2D7A59] tabular">
        <ArrowUp className="h-3.5 w-3.5" />
        {diff}
      </span>
    );
  }
  if (diff < 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#B44332] tabular">
        <ArrowDown className="h-3.5 w-3.5" />
        {Math.abs(diff)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 text-xs font-medium text-[#786F66]">
      <Minus className="h-3.5 w-3.5" />
      <span>0</span>
    </span>
  );
};

export const LeaderboardPodium: React.FC<{
  topThree: LeaderboardEntry[];
  onSelectEntry?: (entry: LeaderboardEntry) => void;
}> = ({ topThree, onSelectEntry }) => {
  const first = topThree[0];
  const second = topThree[1];
  const third = topThree[2];

  const ordered = [
    { entry: second, place: 2, heightClass: 'sm:h-32', surfaceClass: 'bg-[#F2ECE3] text-[#1A1816]' },
    { entry: first, place: 1, heightClass: 'sm:h-44', surfaceClass: 'bg-[#1A1816] text-white' },
    { entry: third, place: 3, heightClass: 'sm:h-24', surfaceClass: 'bg-[#FFF0EA] text-[#1A1816]' },
  ].filter((slot) => Boolean(slot.entry));

  return (
    <section
      aria-label="Top three standings"
      className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end sm:gap-4"
    >
      {ordered.map(({ entry, place, heightClass, surfaceClass }) => (
        <button
          key={entry.id}
          type="button"
          onClick={() => onSelectEntry?.(entry)}
          className={`flex flex-col items-center justify-end text-center transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2542D] rounded-3xl ${
            place === 1 ? 'order-first sm:order-2' : place === 2 ? 'sm:order-1' : 'sm:order-3'
          }`}
        >
          <div className="mb-3 flex flex-col items-center">
            <Avatar
              initials={entry.initials}
              tone={entry.avatarTone}
              textColor={entry.avatarTextColor}
              size={place === 1 ? 'xl' : 'lg'}
            />
            <p className="mt-2.5 font-display text-base font-bold text-[#1A1816]">
              {entry.name}
              {entry.isCurrentUser ? ' (You)' : ''}
            </p>
            <p className="text-xs text-[#786F66]">{entry.personalityLabel}</p>
          </div>

          <div
            className={`flex w-full items-center justify-between rounded-2xl px-5 py-4 sm:flex-col sm:justify-center ${heightClass} ${surfaceClass}`}
          >
            <span
              className={`font-display text-2xl font-extrabold tabular sm:text-3xl ${
                place === 1 ? 'text-[#FFD166]' : 'text-[#1A1816]'
              }`}
            >
              #{place}
            </span>
            <span
              className={`font-display text-lg font-bold tabular sm:mt-1 ${
                place === 1 ? 'text-white' : 'text-[#1A1816]'
              }`}
            >
              {entry.bitePoints.toLocaleString()}{' '}
              <span className={`font-sans text-xs font-medium ${place === 1 ? 'text-white/70' : 'text-[#5A524A]'}`}>
                pts
              </span>
            </span>
          </div>
        </button>
      ))}
    </section>
  );
};

export const ScoreBreakdownCard: React.FC<{
  entry: LeaderboardEntry;
  onClose: () => void;
}> = ({ entry, onClose }) => {
  const parts = [
    { label: 'Discovery & new spots', value: entry.scoreBreakdown.discovery, color: '#F2542D' },
    { label: 'Weekly challenges', value: entry.scoreBreakdown.challenges, color: '#E69F15' },
    { label: 'Qualifying orders', value: entry.scoreBreakdown.qualifyingOrders, color: '#2D7A59' },
    { label: 'Group & community', value: entry.scoreBreakdown.community, color: '#6E3963' },
  ];
  const total = parts.reduce((sum, p) => sum + p.value, 0) || 1;

  return (
    <div className="rounded-3xl border border-[#E6DDD0] bg-[#FFFFFF] p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <Avatar
            initials={entry.initials}
            tone={entry.avatarTone}
            textColor={entry.avatarTextColor}
            size="md"
          />
          <div>
            <p className="font-display text-lg font-bold text-[#1A1816]">
              {entry.name} · #{entry.rank}
            </p>
            <p className="text-xs text-[#786F66]">
              {entry.program} · {entry.personalityLabel}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-semibold text-[#5A524A] hover:text-[#1A1816]"
        >
          Close
        </button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {parts.map((part) => (
          <div key={part.label}>
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-medium text-[#5A524A]">{part.label}</span>
              <span className="font-semibold text-[#1A1816] tabular">{part.value} pts</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F2ECE3]">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.round((part.value / total) * 100)}%`,
                  backgroundColor: part.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <p className="mt-4 text-xs text-[#786F66]">
        Scoring rewards exploration, consistency, and challenge participation — not total rupees spent.
      </p>
    </div>
  );
};
