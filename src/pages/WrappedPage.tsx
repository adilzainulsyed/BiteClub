import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useBiteClub } from '../context/BiteClubContext';
import { DEMO_SEED } from '../data/mockData';
import {
  SlideCuisine,
  SlideFavoriteDish,
  SlideIntro,
  SlideOrderingTime,
  SlidePersonalityAndSummary,
  SlideTopRestaurant,
} from '../components/wrapped/WrappedSlides';

const SLIDE_LABELS = [
  'Overview',
  'Top cuisine',
  'Top spot',
  'Signature dish',
  'Peak time',
  'Summary',
];

export const WrappedPage: React.FC = () => {
  const { student, showToast } = useBiteClub();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [copied, setCopied] = useState(false);

  const totalSlides = SLIDE_LABELS.length;

  const goNext = useCallback(() => {
    setCurrentSlide((prev) => Math.min(totalSlides - 1, prev + 1));
  }, [totalSlides]);

  const goPrev = useCallback(() => {
    setCurrentSlide((prev) => Math.max(0, prev - 1));
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [goNext, goPrev]);

  const handleCopySummary = async () => {
    const text = [
      `My BiteClub Wrapped (Spring 2026 Demo) — ${student.campus}`,
      `Food personality: ${DEMO_SEED.wrappedStats.personality.title}`,
      `Qualifying orders: ${DEMO_SEED.wrappedStats.totalQualifyingOrders}`,
      `Top cuisine: ${DEMO_SEED.wrappedStats.favoriteCuisine}`,
      `Most-ordered restaurant: ${DEMO_SEED.wrappedStats.topRestaurant}`,
      `Favorite dish: ${DEMO_SEED.wrappedStats.favoriteDish} (${DEMO_SEED.wrappedStats.favoriteDishCount}x)`,
      `Peak ordering window: ${DEMO_SEED.wrappedStats.mostActiveTime}`,
      'Your food. Your people. Your leaderboard.',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      showToast('Wrapped recap copied to clipboard', 'success');
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      showToast('Could not copy automatically — select text to share', 'default');
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#786F66]">
            {student.campus} · Personalised recap (demo data)
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#1A1816]">
            BiteClub Wrapped
          </h1>
        </div>
        <p className="text-xs font-semibold text-[#5A524A] tabular">
          Slide {currentSlide + 1} of {totalSlides} · {SLIDE_LABELS[currentSlide]}
        </p>
      </header>

      {/* Story Progress Bars */}
      <div className="grid grid-cols-6 gap-2" role="tablist" aria-label="Wrapped slides">
        {SLIDE_LABELS.map((label, idx) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={idx === currentSlide}
            aria-label={`Jump to slide ${idx + 1}: ${label}`}
            onClick={() => setCurrentSlide(idx)}
            className="group py-2 focus-visible:outline-none"
          >
            <span className="block h-1.5 w-full overflow-hidden rounded-full bg-[#E6DDD0]">
              <span
                className={`block h-full rounded-full transition-all duration-300 ${
                  idx <= currentSlide ? 'w-full bg-[#F2542D]' : 'w-0'
                }`}
              />
            </span>
          </button>
        ))}
      </div>

      {/* Active Slide Card */}
      <div key={currentSlide} className="animate-slide-reveal">
        {currentSlide === 0 && (
          <SlideIntro
            stats={DEMO_SEED.wrappedStats}
            studentFirstName={student.firstName}
            campus={student.campus}
          />
        )}
        {currentSlide === 1 && <SlideCuisine stats={DEMO_SEED.wrappedStats} />}
        {currentSlide === 2 && <SlideTopRestaurant stats={DEMO_SEED.wrappedStats} />}
        {currentSlide === 3 && <SlideFavoriteDish stats={DEMO_SEED.wrappedStats} />}
        {currentSlide === 4 && <SlideOrderingTime stats={DEMO_SEED.wrappedStats} />}
        {currentSlide === 5 && (
          <SlidePersonalityAndSummary
            stats={DEMO_SEED.wrappedStats}
            studentName={student.name}
            campus={student.campus}
            copied={copied}
            onCopySummary={handleCopySummary}
            onRestart={() => setCurrentSlide(0)}
          />
        )}
      </div>

      {/* Slide Controls */}
      <div className="flex items-center justify-between gap-4 pt-1">
        <button
          type="button"
          onClick={goPrev}
          disabled={currentSlide === 0}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
            currentSlide === 0
              ? 'border-[#E6DDD0] bg-[#FAF7F2] text-[#A89F95] cursor-not-allowed'
              : 'border-[#E6DDD0] bg-[#FFFFFF] text-[#1A1816] hover:bg-[#F2ECE3]'
          }`}
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </button>

        <p className="hidden text-xs text-[#786F66] sm:block">
          Tip: use left and right arrow keys to flip through slides.
        </p>

        <button
          type="button"
          onClick={currentSlide === totalSlides - 1 ? () => setCurrentSlide(0) : goNext}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1A1816] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#2F2B27] whitespace-nowrap"
        >
          <span>{currentSlide === totalSlides - 1 ? 'Start over' : 'Next'}</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
