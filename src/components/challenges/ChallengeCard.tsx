import React from 'react';
import { Check, Clock } from 'lucide-react';
import { ChallengeView } from '../../types';
import { isRepeatedClick } from '../../utils/clickGuard';

interface ChallengeCardProps {
  challenge: ChallengeView;
  onAdvance: (challengeId: string) => void;
  onClaim: (challengeId: string) => void;
}

export const ChallengeCard: React.FC<ChallengeCardProps> = ({
  challenge,
  onAdvance,
  onClaim,
}) => {
  const ratio = Math.min(100, Math.round((challenge.currentProgress / challenge.targetProgress) * 100));
  const isReadyToClaim = challenge.status === 'completed';
  const isCompleted = challenge.status === 'claimed';
  const isExpired = challenge.status === 'expired';
  const isUpcoming = challenge.status === 'upcoming';

  return (
    <article
      className={`flex h-full flex-col justify-between rounded-3xl border p-6 transition-colors ${
        isCompleted
          ? 'border-[#E6DDD0] bg-[#FAF7F2]'
          : isReadyToClaim
          ? 'border-[#F2542D]/40 bg-[#FFF8F5]'
          : 'border-[#E6DDD0] bg-[#FFFFFF]'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 text-xs text-[#786F66]">
          <span>{challenge.category}</span>
          <span className="font-display text-sm font-bold text-[#F2542D] tabular">
            +{challenge.rewardPoints} pts
          </span>
        </div>

        <h3 className="mt-2 font-display text-xl font-bold leading-snug text-[#1A1816]">
          {challenge.title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#5A524A]">{challenge.description}</p>

        <div className="mt-5">
          <div className="flex items-baseline justify-between text-xs">
            <span className="font-semibold text-[#1A1816] tabular">
              {challenge.currentProgress} / {challenge.targetProgress} {challenge.unitLabel}
            </span>
            <span className="text-[#786F66] tabular">{ratio}%</span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#EFE8DD]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${ratio}%`,
                backgroundColor: isCompleted ? '#2D7A59' : '#F2542D',
              }}
            />
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE2D6] pt-4">
        <span className="inline-flex items-center gap-1.5 text-xs text-[#786F66]">
          {isCompleted ? (
            <Check className="h-3.5 w-3.5 text-[#2D7A59]" />
          ) : (
            <Clock className="h-3.5 w-3.5" />
          )}
          {challenge.deadlineLabel}
        </span>

        {isCompleted ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D7A59]">
            <Check className="h-3.5 w-3.5" />
            Claimed
          </span>
        ) : isReadyToClaim ? (
          <button
            type="button"
            onClick={(event) => {
              if (isRepeatedClick(event.detail)) return;
              onClaim(challenge.id);
            }}
            className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[#F2542D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#D9431F] whitespace-nowrap"
          >
            Claim +{challenge.rewardPoints} pts
          </button>
        ) : isExpired ? (
          <span className="text-xs font-semibold text-[#786F66]">Expired</span>
        ) : (
          <button
            type="button"
            onClick={(event) => {
              if (isRepeatedClick(event.detail)) return;
              onAdvance(challenge.id);
            }}
            disabled={isUpcoming}
            className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[#1A1816] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2F2B27] whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isUpcoming ? 'Upcoming' : challenge.stepActionLabel}
          </button>
        )}
      </div>
    </article>
  );
};
