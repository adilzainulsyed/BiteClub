import React, { useMemo, useState } from 'react';
import { useBiteClub } from '../context/BiteClubContext';
import { DEMO_SEED } from '../data/mockData';
import { LeaderboardEntry } from '../types';
import { Avatar } from '../components/layout/Avatar';
import {
  LeaderboardPodium,
  RankDelta,
  ScoreBreakdownCard,
} from '../components/leaderboard/LeaderboardComponents';

type TabMode = 'campus' | 'restaurant';

export const LeaderboardPage: React.FC = () => {
  const { student, liveCampusLeaderboard, rankLeaderboardEntries } = useBiteClub();
  const [activeTab, setActiveTab] = useState<TabMode>('campus');
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string>(
    DEMO_SEED.restaurantLeaderboards[0].restaurantId
  );
  const [selectedEntry, setSelectedEntry] = useState<LeaderboardEntry | null>(null);

  const selectedRestaurantBoard = useMemo(
    () =>
      DEMO_SEED.restaurantLeaderboards.find((b) => b.restaurantId === selectedRestaurantId) ??
      DEMO_SEED.restaurantLeaderboards[0],
    [selectedRestaurantId]
  );
  const rankedRestaurantEntries = useMemo(
    () => rankLeaderboardEntries(selectedRestaurantBoard.entries),
    [rankLeaderboardEntries, selectedRestaurantBoard.entries]
  );

  const currentEntries =
    activeTab === 'campus' ? liveCampusLeaderboard : rankedRestaurantEntries;

  const myEntry = currentEntries.find((e) => e.isCurrentUser);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#786F66]">
            {student.campus} · Demo standings · Engagement-based scoring
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#1A1816] sm:text-4xl">
            Leaderboards
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5A524A]">
            Rankings reward food discovery, weekly challenges, and qualifying visits — never simply how much money you spend.
          </p>
        </div>

        {/* Tab Switcher */}
        <div
          className="flex w-full max-w-full rounded-xl bg-[#EFE8DD] p-1 sm:inline-flex sm:w-auto"
          role="tablist"
          aria-label="Leaderboard view"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'campus'}
            onClick={() => {
              setActiveTab('campus');
              setSelectedEntry(null);
            }}
            className={`min-h-[40px] flex-1 rounded-lg px-2 py-2 text-xs font-semibold transition-colors sm:flex-none sm:px-4 sm:text-sm sm:whitespace-nowrap ${
              activeTab === 'campus'
                ? 'bg-[#FFFFFF] text-[#1A1816] shadow-xs'
                : 'text-[#5A524A] hover:text-[#1A1816]'
            }`}
          >
            Campus leaderboard
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'restaurant'}
            onClick={() => {
              setActiveTab('restaurant');
              setSelectedEntry(null);
            }}
            className={`min-h-[40px] flex-1 rounded-lg px-2 py-2 text-xs font-semibold transition-colors sm:flex-none sm:px-4 sm:text-sm sm:whitespace-nowrap ${
              activeTab === 'restaurant'
                ? 'bg-[#FFFFFF] text-[#1A1816] shadow-xs'
                : 'text-[#5A524A] hover:text-[#1A1816]'
            }`}
          >
            Restaurant leaderboard
          </button>
        </div>
      </header>

      {/* Restaurant Picker when in Restaurant Tab */}
      {activeTab === 'restaurant' && (
        <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {DEMO_SEED.restaurantLeaderboards.map((board) => {
              const active = board.restaurantId === selectedRestaurantId;
              return (
                <button
                  key={board.restaurantId}
                  type="button"
                  onClick={() => {
                    setSelectedRestaurantId(board.restaurantId);
                    setSelectedEntry(null);
                  }}
                  className={`min-h-[44px] rounded-2xl border px-4 py-2 text-left transition-colors ${
                    active
                      ? 'border-[#1A1816] bg-[#1A1816] text-white'
                      : 'border-[#E6DDD0] bg-[#FFFFFF] text-[#1A1816] hover:bg-[#FAF7F2]'
                  }`}
                >
                  <span className="block text-sm font-semibold whitespace-nowrap">
                    {board.restaurantName}
                  </span>
                  <span className={`block text-[11px] ${active ? 'text-white/75' : 'text-[#786F66]'}`}>
                    {board.cuisine}
                  </span>
                </button>
              );
            })}
          </div>

          <label className="sr-only" htmlFor="restaurant-board-select">
            Choose restaurant leaderboard
          </label>
          <select
            id="restaurant-board-select"
            value={selectedRestaurantId}
            onChange={(e) => {
              setSelectedRestaurantId(e.target.value);
              setSelectedEntry(null);
            }}
            className="min-h-[44px] rounded-xl border border-[#E6DDD0] bg-[#FFFFFF] px-3.5 py-2 text-sm font-medium text-[#1A1816] sm:w-64"
          >
            {DEMO_SEED.restaurantLeaderboards.map((board) => (
              <option key={board.restaurantId} value={board.restaurantId}>
                {board.restaurantName}
              </option>
            ))}
          </select>
        </section>
      )}

      {/* Top 3 Podium */}
      <LeaderboardPodium topThree={currentEntries.slice(0, 3)} onSelectEntry={setSelectedEntry} />

      {/* Current User Highlight Banner */}
      {myEntry && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#F5CFC3] bg-[#FFF0EA] px-5 py-4">
          <div className="flex items-center gap-3">
            <Avatar
              initials={myEntry.initials}
              tone={myEntry.avatarTone}
              textColor={myEntry.avatarTextColor}
              size="sm"
            />
            <div>
              <p className="text-sm font-bold text-[#1A1816]">
                Your position: #{myEntry.rank} {activeTab === 'campus' ? 'at MIT Bengaluru' : `at ${selectedRestaurantBoard.restaurantName}`}
              </p>
              <p className="text-xs text-[#5A524A]">
                {myEntry.cuisinesExplored} cuisines explored · {myEntry.challengesCompleted} challenges completed
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <RankDelta rank={myEntry.rank} previousRank={myEntry.previousRank} />
            <span className="font-display text-xl font-extrabold text-[#1A1816] tabular">
              {myEntry.bitePoints.toLocaleString()} pts
            </span>
          </div>
        </div>
      )}

      {/* Score Breakdown Panel (on row selection) */}
      {selectedEntry && (
        <ScoreBreakdownCard entry={selectedEntry} onClose={() => setSelectedEntry(null)} />
      )}

      {/* Full Leaderboard List */}
      <section className="overflow-hidden rounded-3xl border border-[#E6DDD0] bg-[#FFFFFF]">
        <div className="flex items-center justify-between border-b border-[#F2ECE3] px-5 py-4 sm:px-6">
          <h2 className="font-display text-lg font-bold text-[#1A1816]">
            {activeTab === 'campus'
              ? 'Full campus standings'
              : `${selectedRestaurantBoard.restaurantName} regulars`}
          </h2>
          <span className="text-xs text-[#786F66]">Select a row for score breakdown</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#F2ECE3] text-xs font-medium text-[#786F66]">
                <th className="py-3 pl-5 pr-3 sm:pl-6">Rank</th>
                <th className="py-3 px-3">Student</th>
                <th className="py-3 px-3">Personality</th>
                <th className="py-3 px-3 text-right">Cuisines</th>
                <th className="py-3 px-3 text-right">Trend</th>
                <th className="py-3 pl-3 pr-5 text-right sm:pr-6">BitePoints</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2ECE3]">
              {currentEntries.map((entry) => {
                const isSelected = selectedEntry?.id === entry.id;
                return (
                  <tr
                    key={entry.id}
                    onClick={() => setSelectedEntry(entry)}
                    className={`cursor-pointer transition-colors ${
                      entry.isCurrentUser
                        ? 'bg-[#FFF5F1] hover:bg-[#FFECE4]'
                        : isSelected
                        ? 'bg-[#FAF7F2]'
                        : 'hover:bg-[#FAF7F2]'
                    }`}
                  >
                    <td className="py-4 pl-5 pr-3 font-display text-base font-extrabold text-[#1A1816] tabular sm:pl-6">
                      #{entry.rank}
                    </td>
                    <td className="py-4 px-3">
                      <div className="flex items-center gap-3">
                        <Avatar
                          initials={entry.initials}
                          tone={entry.avatarTone}
                          textColor={entry.avatarTextColor}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#1A1816]">
                            {entry.name}
                            {entry.isCurrentUser ? ' (You)' : ''}
                          </p>
                          <p className="truncate text-xs text-[#786F66]">{entry.program}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-3 text-xs text-[#5A524A] whitespace-nowrap">
                      {entry.personalityLabel}
                    </td>
                    <td className="py-4 px-3 text-right text-sm text-[#5A524A] tabular">
                      {entry.cuisinesExplored}
                    </td>
                    <td className="py-4 px-3 text-right">
                      <div className="inline-flex justify-end">
                        <RankDelta rank={entry.rank} previousRank={entry.previousRank} />
                      </div>
                    </td>
                    <td className="py-4 pl-3 pr-5 text-right font-display text-base font-bold text-[#1A1816] tabular sm:pr-6">
                      {entry.bitePoints.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
