import React from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  Compass,
  Gift,
  Home,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { useBiteClub } from '../../context/BiteClubContext';
import { Avatar } from './Avatar';

interface NavItem {
  to: string;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', mobileLabel: 'Home', icon: Home },
  { to: '/wrapped', label: 'Wrapped', mobileLabel: 'Wrapped', icon: Sparkles },
  { to: '/leaderboard', label: 'Leaderboard', mobileLabel: 'Ranks', icon: Trophy },
  { to: '/challenges', label: 'Challenges', mobileLabel: 'Goals', icon: Target },
  { to: '/rewards', label: 'Rewards', mobileLabel: 'Rewards', icon: Gift },
  { to: '/explore', label: 'Explore', mobileLabel: 'Explore', icon: Compass },
];

export const BiteClubMark: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#F2542D] text-white font-display text-lg font-extrabold leading-none">
      B
    </span>
    <span className={`font-display font-extrabold tracking-tight text-[#1A1816] ${compact ? 'text-lg' : 'text-xl'}`}>
      BiteClub
    </span>
  </span>
);

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { student, toast, dismissToast } = useBiteClub();
  const location = useLocation();
  const isWrapped = location.pathname === '/wrapped';

  return (
    <div className="min-h-dvh bg-[#FAF7F2] text-[#1A1816]">
      {/* Desktop Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] flex-col justify-between border-r border-[#E6DDD0] bg-[#FFFFFF] px-5 py-6 lg:flex">
        <div>
          <Link to="/" className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2542D] rounded-lg">
            <BiteClubMark />
          </Link>
          <p className="mt-2.5 text-xs leading-relaxed text-[#786F66]">
            Your food. Your people. Your leaderboard.
          </p>

          <nav className="mt-8 space-y-1" aria-label="Primary navigation">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2542D] ${
                    isActive
                      ? 'bg-[#FFF0EA] text-[#D9431F]'
                      : 'text-[#5A524A] hover:bg-[#FAF7F2] hover:text-[#1A1816]'
                  }`
                }
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Profile & BitePoints summary in sidebar footer */}
        <div className="border-t border-[#E6DDD0] pt-5">
          <div className="flex items-center justify-between text-xs text-[#786F66] mb-3">
            <span>BitePoints balance</span>
            <Link
              to="/rewards"
              className="font-semibold text-[#F2542D] hover:underline whitespace-nowrap"
            >
              Redeem
            </Link>
          </div>
          <p className="font-display text-2xl font-bold tracking-tight text-[#1A1816] tabular mb-4">
            {student.bitePoints.toLocaleString()}{' '}
            <span className="font-sans text-xs font-medium text-[#786F66]">pts</span>
          </p>

          <Link
            to="/leaderboard"
            className="flex items-center gap-3 rounded-xl bg-[#FAF7F2] p-2.5 transition-colors hover:bg-[#F2ECE3]"
          >
            <Avatar
              initials={student.initials}
              tone={student.avatarTone}
              textColor={student.avatarTextColor}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#1A1816]">{student.name}</p>
              <p className="truncate text-xs text-[#786F66] tabular">
                {student.campus} · #{student.campusRank}
              </p>
            </div>
          </Link>

          <p className="mt-3 text-[11px] leading-snug text-[#786F66]">
            Demo prototype · sample student data
          </p>
        </div>
      </aside>

      {/* Mobile Compact Header (52px) */}
      <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-[#E6DDD0] bg-[#FAF7F2]/95 px-4 backdrop-blur-md lg:hidden">
        <Link to="/" className="shrink-0">
          <BiteClubMark compact />
        </Link>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/rewards"
            className="flex items-center gap-1.5 rounded-lg bg-[#FFFFFF] border border-[#E6DDD0] px-2.5 py-1.5 text-xs font-semibold text-[#1A1816] tabular whitespace-nowrap"
            aria-label="View rewards and BitePoints balance"
          >
            <span>{student.bitePoints.toLocaleString()} pts</span>
          </Link>
          <Avatar
            initials={student.initials}
            tone={student.avatarTone}
            textColor={student.avatarTextColor}
            size="sm"
            className="h-8 w-8 text-[11px]"
          />
        </div>
      </header>

      {/* Main Content Area */}
      <main className={`lg:pl-[252px] ${isWrapped ? 'pb-20 lg:pb-10' : 'pb-24 lg:pb-12'}`}>
        <div className={`mx-auto w-full ${isWrapped ? 'max-w-5xl px-4 pt-5 sm:px-6 lg:px-10 lg:pt-8' : 'max-w-6xl px-4 pt-6 sm:px-6 lg:px-10 lg:pt-9'}`}>
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation (60px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid h-[60px] grid-cols-6 items-center border-t border-[#E6DDD0] bg-[#FFFFFF]/95 px-1 backdrop-blur-md lg:hidden"
      >
        {NAV_ITEMS.map(({ to, mobileLabel, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex h-full min-h-[44px] flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors whitespace-nowrap ${
                isActive ? 'text-[#F2542D]' : 'text-[#5A524A]'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px]" />
            <span>{mobileLabel}</span>
          </NavLink>
        ))}
      </nav>

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-4 right-4 z-50 mx-auto max-w-md animate-toast-in lg:bottom-6 lg:left-auto lg:right-6 lg:mx-0"
        >
          <div
            className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm font-medium shadow-lg ${
              toast.tone === 'success'
                ? 'bg-[#1A1816] text-white'
                : toast.tone === 'info'
                ? 'bg-[#FFFFFF] text-[#1A1816] border border-[#E6DDD0]'
                : 'bg-[#252236] text-white'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 opacity-75 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2542D]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
