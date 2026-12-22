import React from 'react';
import { Check, Copy, X } from 'lucide-react';
import { Reward } from '../../types';

interface RewardCardProps {
  reward: Reward;
  userPoints: number;
  isRedeemed: boolean;
  onOpenRedeem: (reward: Reward) => void;
}

export const RewardCard: React.FC<RewardCardProps> = ({
  reward,
  userPoints,
  isRedeemed,
  onOpenRedeem,
}) => {
  const canAfford = userPoints >= reward.pointsCost;

  return (
    <article
      className={`flex h-full flex-col justify-between rounded-3xl border p-6 transition-transform duration-200 hover:-translate-y-0.5 ${
        isRedeemed
          ? 'border-[#2D7A59]/30 bg-[#F4FAF7]'
          : 'border-[#E6DDD0] bg-[#FFFFFF]'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 text-xs text-[#786F66]">
          <span className="truncate">{reward.category} · {reward.restaurantName}</span>
          <span className="shrink-0 tabular">{reward.spotsLeft} left</span>
        </div>

        <h3 className="mt-2 font-display text-xl font-bold leading-snug text-[#1A1816]">
          {reward.title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#5A524A]">{reward.description}</p>
        <p className="mt-3 text-[11px] text-[#786F66]">{reward.expiryLabel}</p>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#EAE2D6] pt-4">
        <div>
          <p className="text-[11px] text-[#786F66]">Requires</p>
          <p className="font-display text-xl font-extrabold text-[#1A1816] tabular">
            {reward.pointsCost.toLocaleString()}{' '}
            <span className="font-sans text-xs font-medium text-[#786F66]">pts</span>
          </p>
        </div>

        {isRedeemed ? (
          <button
            type="button"
            onClick={() => onOpenRedeem(reward)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#2D7A59] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#236348] whitespace-nowrap"
          >
            <Check className="h-3.5 w-3.5" />
            View demo code
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onOpenRedeem(reward)}
            className={`inline-flex min-h-[42px] items-center justify-center rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              canAfford
                ? 'bg-[#F2542D] text-white hover:bg-[#D9431F]'
                : 'bg-[#F2ECE3] text-[#786F66] hover:bg-[#E6DDD0]'
            }`}
          >
            {canAfford ? 'Redeem (demo)' : 'Not enough pts'}
          </button>
        )}
      </div>
    </article>
  );
};

interface RewardModalProps {
  reward: Reward | null;
  userPoints: number;
  isRedeemed: boolean;
  copiedCode: boolean;
  onClose: () => void;
  onConfirmRedeem: (rewardId: string) => void;
  onCopyCode: (code: string) => void;
}

export const RewardModal: React.FC<RewardModalProps> = ({
  reward,
  userPoints,
  isRedeemed,
  copiedCode,
  onClose,
  onConfirmRedeem,
  onCopyCode,
}) => {
  if (!reward) return null;
  const canAfford = userPoints >= reward.pointsCost;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1A1816]/55 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reward-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl bg-[#FFFFFF] p-6 sm:rounded-3xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-[#786F66]">
              {reward.restaurantName} · {reward.category}
            </p>
            <h2
              id="reward-modal-title"
              className="mt-1 font-display text-2xl font-extrabold text-[#1A1816]"
            >
              {reward.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reward dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FAF7F2] text-[#5A524A] hover:text-[#1A1816]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#5A524A]">{reward.description}</p>

        {isRedeemed ? (
          <div className="mt-6 rounded-2xl bg-[#EAF4EF] p-4">
            <p className="text-xs font-semibold text-[#2D7A59]">Simulated reward unlocked</p>
            <div className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-[#FFFFFF] px-4 py-3 border border-[#CBE2D6]">
              <code className="font-mono text-base font-bold tracking-wider text-[#1A1816]">
                {reward.demoCode}
              </code>
              <button
                type="button"
                onClick={() => onCopyCode(reward.demoCode)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2D7A59] hover:underline whitespace-nowrap"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedCode ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-[#466B5A]">
              Demo voucher only. This code is simulated for the BiteClub prototype and cannot be redeemed on Swiggy.
            </p>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl bg-[#FAF7F2] p-4">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-[#5A524A]">Cost</span>
              <span className="font-display font-bold text-[#1A1816] tabular">
                {reward.pointsCost.toLocaleString()} pts
              </span>
            </div>
            <div className="mt-2 flex items-baseline justify-between text-sm">
              <span className="text-[#5A524A]">Your demo balance</span>
              <span className="font-semibold text-[#1A1816] tabular">
                {userPoints.toLocaleString()} pts
              </span>
            </div>
            <div className="mt-2 border-t border-[#E6DDD0] pt-2 flex items-baseline justify-between text-sm">
              <span className="text-[#5A524A]">After unlock</span>
              <span className={`font-bold tabular ${canAfford ? 'text-[#2D7A59]' : 'text-[#B44332]'}`}>
                {canAfford
                  ? `${(userPoints - reward.pointsCost).toLocaleString()} pts`
                  : `Short by ${(reward.pointsCost - userPoints).toLocaleString()} pts`}
              </span>
            </div>
          </div>
        )}

        <p className="mt-4 text-[11px] text-[#786F66]">{reward.terms}</p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-[#E6DDD0] px-4 py-2 text-sm font-semibold text-[#1A1816] hover:bg-[#FAF7F2]"
          >
            {isRedeemed ? 'Done' : 'Cancel'}
          </button>
          {!isRedeemed && (
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => onConfirmRedeem(reward.id)}
              className={`min-h-[44px] rounded-xl px-5 py-2 text-sm font-semibold transition-colors ${
                canAfford
                  ? 'bg-[#F2542D] text-white hover:bg-[#D9431F]'
                  : 'bg-[#E6DDD0] text-[#786F66] cursor-not-allowed'
              }`}
            >
              Confirm demo unlock
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
