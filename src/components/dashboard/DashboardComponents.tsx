import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Award, Flame, Sparkles, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Achievement, FoodPersonality, StudentProfile, WeeklyActivityPoint } from '../../types';
import { Avatar } from '../layout/Avatar';

export const StudentProfileCard: React.FC<{
  student: StudentProfile;
  personality: FoodPersonality;
}> = ({ student, personality }) => {
  const rankDelta = student.previousRank - student.campusRank;

  return (
    <section className="flex h-full flex-col justify-between rounded-3xl border border-[#E6DDD0] bg-[#FFFFFF] p-6 sm:p-7">
      <div>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Avatar
              initials={student.initials}
              tone={student.avatarTone}
              textColor={student.avatarTextColor}
              size="lg"
            />
            <div className="min-w-0">
              <h2 className="truncate font-display text-xl font-bold text-[#1A1816]">
                {student.name}
              </h2>
              <p className="mt-0.5 text-sm text-[#5A524A]">
                {student.campus} · {student.year}
              </p>
              <p className="mt-0.5 text-xs text-[#786F66]">{student.program}</p>
              <p className="mt-0.5 text-xs text-[#786F66]">{student.institution}</p>
            </div>
          </div>
          <Link
            to="/leaderboard"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E6DDD0] text-[#5A524A] transition-colors hover:border-[#F2542D] hover:text-[#F2542D]"
            aria-label="Open campus leaderboard"
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-4 border-y border-[#F2ECE3] py-5">
          <div>
            <p className="text-xs text-[#786F66]">Campus rank</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#1A1816] tabular">
              #{student.campusRank}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-[#2D7A59]">
              <TrendingUp className="h-3.5 w-3.5" />
              {rankDelta >= 0 ? `Up ${rankDelta} spots` : `Down ${Math.abs(rankDelta)}`}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#786F66]">BitePoints</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#1A1816] tabular">
              {student.bitePoints.toLocaleString()}
            </p>
            <p className="mt-0.5 text-xs text-[#786F66] tabular">
              of {student.totalCampusStudents} students
            </p>
          </div>
          <div>
            <p className="text-xs text-[#786F66]">Streak</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#1A1816] tabular">
              {student.streakWeeks}w
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-[#F2542D]">
              <Flame className="h-3.5 w-3.5" />
              {student.cuisinesTried} cuisines
            </p>
          </div>
        </div>
      </div>

      {/* Food personality */}
      <div className="mt-5 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs text-[#786F66]">Food personality</p>
          <p className="mt-1 font-display text-lg font-bold" style={{ color: personality.color }}>
            {personality.title}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[#5A524A]">{personality.tagline}</p>
        </div>
        <Link
          to="/wrapped"
          className="mt-1 shrink-0 text-xs font-semibold text-[#1A1816] underline decoration-[#E6DDD0] underline-offset-4 transition-colors hover:decoration-[#F2542D]"
        >
          See why
        </Link>
      </div>
    </section>
  );
};

export const WrappedFeatureBanner: React.FC<{
  totalOrders: number;
  uniqueRestaurants: number;
  percentile: number;
}> = ({ totalOrders, uniqueRestaurants, percentile }) => {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-[#F2542D] p-6 text-white sm:p-8 flex h-full flex-col justify-between">
      {/* Subtle geometric food-inspired illustration motif */}
      <svg
        aria-hidden="true"
        viewBox="0 0 280 280"
        className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 opacity-20"
      >
        <circle cx="150" cy="120" r="88" fill="#FFD166" />
        <path
          d="M65 185 C 110 135, 190 135, 235 185 Z"
          fill="#FFFFFF"
        />
        <circle cx="105" cy="95" r="24" fill="#FFFFFF" />
        <circle cx="192" cy="108" r="14" fill="#1A1816" />
      </svg>

      <div className="relative z-10">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90">
          <Sparkles className="h-3.5 w-3.5" />
          Spring 2026 recap · Demo data
        </p>
        <h2 className="mt-3 max-w-md font-display text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-4xl [text-wrap:balance]">
          Your BiteClub Wrapped is ready.
        </h2>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-white/90">
          {totalOrders} qualifying orders across {uniqueRestaurants} spots, your late-night dish obsession, and how you stack up at MIT Bengaluru (top {100 - percentile}%).
        </p>
      </div>

      <div className="relative z-10 mt-8 flex flex-wrap items-center gap-4">
        <Link
          to="/wrapped"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1A1816] px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:bg-[#2E2A26] active:scale-[0.98] whitespace-nowrap"
        >
          <span>Play my Wrapped</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          to="/leaderboard"
          className="text-sm font-semibold text-white/95 underline decoration-white/40 underline-offset-4 transition-colors hover:decoration-white whitespace-nowrap"
        >
          View standings
        </Link>
      </div>
    </section>
  );
};

export const WeeklyActivityChart: React.FC<{ data: WeeklyActivityPoint[] }> = ({ data }) => {
  return (
    <section className="rounded-3xl border border-[#E6DDD0] bg-[#FFFFFF] p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-bold text-[#1A1816]">Weekly BitePoints</h3>
          <p className="mt-1 text-sm text-[#5A524A]">
            Earned from trying new spots and finishing challenges, not spending volume.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-[#5A524A]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#F2542D]" />
            Discovery
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#E69F15]" />
            Challenges
          </span>
        </div>
      </div>

      <div className="mt-6 h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, left: -24, bottom: 0 }} barGap={4}>
            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#786F66', fontSize: 12 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#786F66', fontSize: 12 }}
            />
            <Tooltip
              cursor={{ fill: '#FAF7F2' }}
              contentStyle={{
                backgroundColor: '#1A1816',
                border: 'none',
                borderRadius: '12px',
                color: '#FFFFFF',
                fontSize: '12px',
                padding: '8px 12px',
              }}
              labelStyle={{ color: '#E6DDD0', marginBottom: '4px', fontWeight: 600 }}
            />
            <Bar dataKey="discoveryPoints" name="Discovery pts" stackId="a" fill="#F2542D" radius={[0, 0, 4, 4]} />
            <Bar dataKey="challengePoints" name="Challenge pts" stackId="a" fill="#E69F15" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};

const TONE_MAP: Record<Achievement['tone'], { bg: string; icon: string }> = {
  coral: { bg: '#FFF0EA', icon: '#F2542D' },
  matcha: { bg: '#EAF4EF', icon: '#2D7A59' },
  saffron: { bg: '#FDF6E7', icon: '#B87A0B' },
  berry: { bg: '#F4EEF3', icon: '#6E3963' },
};

export const AchievementsList: React.FC<{ items: Achievement[] }> = ({ items }) => (
  <section className="rounded-3xl border border-[#E6DDD0] bg-[#FFFFFF] p-6">
    <div className="flex items-center justify-between gap-2">
      <h3 className="font-display text-xl font-bold text-[#1A1816]">Recent achievements</h3>
      <Link
        to="/challenges"
        className="text-xs font-semibold text-[#F2542D] hover:underline whitespace-nowrap"
      >
        All goals
      </Link>
    </div>

    <ul className="mt-4 divide-y divide-[#F2ECE3]">
      {items.map((item) => {
        const tone = TONE_MAP[item.tone];
        return (
          <li key={item.id} className="flex items-start gap-3.5 py-4 first:pt-2 last:pb-1">
            <span
              className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: tone.bg, color: tone.icon }}
            >
              <Award className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-semibold text-sm text-[#1A1816]">{item.title}</p>
                <span className="shrink-0 text-xs font-semibold text-[#2D7A59] tabular">
                  +{item.pointsAwarded}
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-[#5A524A]">{item.detail}</p>
              <p className="mt-1 text-[11px] text-[#786F66]">{item.earnedDate}</p>
            </div>
          </li>
        );
      })}
    </ul>
  </section>
);
