import React, { useMemo, useState } from 'react';
import { useBiteClub } from '../context/BiteClubContext';
import { ChallengeCard } from '../components/challenges/ChallengeCard';

type ChallengeFilter = 'all' | 'active' | 'completed';

export const ChallengesPage: React.FC = () => {
  const { challenges, student, advanceChallenge, claimChallenge } = useBiteClub();
  const [filter, setFilter] = useState<ChallengeFilter>('all');

  const counts = useMemo(() => {
    const completed = challenges.filter(
      (challenge) => challenge.status === 'completed' ||
        challenge.status === 'claimed' ||
        challenge.status === 'expired'
    ).length;
    const active = challenges.filter(
      (challenge) => challenge.status === 'active' || challenge.status === 'upcoming'
    ).length;
    const availablePoints = challenges
      .filter((challenge) => challenge.status !== 'claimed' && challenge.status !== 'expired')
      .reduce((sum, c) => sum + c.rewardPoints, 0);
    return { total: challenges.length, active, completed, availablePoints };
  }, [challenges]);

  const filtered = useMemo(() => {
    if (filter === 'active') {
      return challenges.filter(
        (challenge) => challenge.status === 'active' ||
          challenge.status === 'upcoming' ||
          challenge.status === 'completed'
      );
    }
    if (filter === 'completed') {
      return challenges.filter(
        (challenge) => challenge.status === 'completed' ||
          challenge.status === 'claimed' ||
          challenge.status === 'expired'
      );
    }
    return challenges;
  }, [challenges, filter]);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#786F66]">
            Weekly discovery goals · Demo progress saved locally
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#1A1816] sm:text-4xl">
            Challenges
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#5A524A]">
            Explore new kitchens, try unfamiliar cuisines, and team up with classmates to earn BitePoints.
          </p>
        </div>

        {/* Filter Control */}
        <div
          className="inline-flex rounded-xl bg-[#EFE8DD] p-1"
          role="tablist"
          aria-label="Filter challenges"
        >
          {([
            { id: 'all', label: `All (${counts.total})` },
            { id: 'active', label: `Active (${counts.active})` },
            { id: 'completed', label: `Completed (${counts.completed})` },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
                filter === tab.id
                  ? 'bg-[#FFFFFF] text-[#1A1816] shadow-xs'
                  : 'text-[#5A524A] hover:text-[#1A1816]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Summary Strip */}
      <section className="grid grid-cols-2 gap-4 rounded-3xl border border-[#E6DDD0] bg-[#FFFFFF] p-5 sm:grid-cols-4 sm:p-6">
        <div>
          <p className="text-xs text-[#786F66]">Your balance</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#1A1816] tabular">
            {student.bitePoints.toLocaleString()} pts
          </p>
        </div>
        <div>
          <p className="text-xs text-[#786F66]">Active goals</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#1A1816] tabular">
            {counts.active}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#786F66]">Completed</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#2D7A59] tabular">
            {counts.completed}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#786F66]">Pts up for grabs</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#F2542D] tabular">
            +{counts.availablePoints}
          </p>
        </div>
      </section>

      {/* Challenge Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-[#E6DDD0] bg-[#FFFFFF] p-10 text-center">
          <p className="font-display text-lg font-bold text-[#1A1816]">Nothing in this view yet</p>
          <p className="mt-1 text-sm text-[#5A524A]">
            Switch filters or record a qualifying demo order to update your weekly goals.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((challenge) => (
            <ChallengeCard
              key={challenge.id}
              challenge={challenge}
              onAdvance={advanceChallenge}
              onClaim={claimChallenge}
            />
          ))}
        </div>
      )}
    </div>
  );
};
