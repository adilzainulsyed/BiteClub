import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { BiteClubProvider } from './context/BiteClubContext';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { WrappedPage } from './pages/WrappedPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { ChallengesPage } from './pages/ChallengesPage';
import { RewardsPage } from './pages/RewardsPage';
import { ExplorePage } from './pages/ExplorePage';

export default function App() {
  return (
    <BrowserRouter>
      <BiteClubProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/wrapped" element={<WrappedPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/challenges" element={<ChallengesPage />} />
            <Route path="/rewards" element={<RewardsPage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </BiteClubProvider>
    </BrowserRouter>
  );
}
