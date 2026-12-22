import React, { useMemo, useState } from 'react';
import { useBiteClub } from '../context/BiteClubContext';
import { REWARDS } from '../data/mockData';
import { Reward, RewardCategory } from '../types';
import { RewardCard, RewardModal } from '../components/rewards/RewardCard';

const CATEGORIES: ('All' | RewardCategory)[] = [
  'All',
  'Discount',
  'Free Add-on',
  'Combo Offer',
  'Exclusive',
];

export const RewardsPage: React.FC = () => {
  const { student, redeemedRewardIds, redeemReward, showToast } = useBiteClub();
  const [selectedCategory, setSelectedCategory] = useState<'All' | RewardCategory>('All');
  const [activeReward, setActiveReward] = useState<Reward | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const filteredRewards = useMemo(() => {
    if (selectedCategory === 'All') return REWARDS;
    return REWARDS.filter((r) => r.category === selectedCategory);
  }, [selectedCategory]);

  const handleConfirmRedeem = (rewardId: string) => {
    const ok = redeemReward(rewardId);
    if (!ok) {
      setActiveReward(null);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      showToast(`Copied demo code ${code}`, 'success');
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      showToast('Select the code manually to copy', 'default');
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#786F66]">
            Simulated marketplace · Prototype demo offers, not live Swiggy vouchers
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#1A1816] sm:text-4xl">
            Rewards
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#5A524A]">
            Trade earned BitePoints for student perks, free add-ons, and tasting table seats.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6DDD0] bg-[#FFFFFF] px-5 py-3 text-right">
          <p className="text-[11px] text-[#786F66]">Available BitePoints</p>
          <p className="font-display text-2xl font-extrabold text-[#1A1816] tabular">
            {student.bitePoints.toLocaleString()}{' '}
            <span className="font-sans text-xs font-medium text-[#786F66]">pts</span>
          </p>
        </div>
      </header>

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Reward categories">
        {CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(category)}
              className={`min-h-[40px] shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
                active
                  ? 'bg-[#1A1816] text-white'
                  : 'border border-[#E6DDD0] bg-[#FFFFFF] text-[#5A524A] hover:text-[#1A1816]'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Rewards Grid */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filteredRewards.map((reward) => (
          <RewardCard
            key={reward.id}
            reward={reward}
            userPoints={student.bitePoints}
            isRedeemed={redeemedRewardIds.includes(reward.id)}
            onOpenRedeem={(item) => {
              setCopiedCode(false);
              setActiveReward(item);
            }}
          />
        ))}
      </div>

      <p className="text-xs leading-relaxed text-[#786F66]">
        Unlocked vouchers: <strong className="text-[#1A1816] tabular">{redeemedRewardIds.length}</strong> in this browser session. All rewards above are simulated for the BiteClub student prototype.
      </p>

      <RewardModal
        reward={activeReward}
        userPoints={student.bitePoints}
        isRedeemed={activeReward ? redeemedRewardIds.includes(activeReward.id) : false}
        copiedCode={copiedCode}
        onClose={() => setActiveReward(null)}
        onConfirmRedeem={handleConfirmRedeem}
        onCopyCode={handleCopyCode}
      />
    </div>
  );
};
