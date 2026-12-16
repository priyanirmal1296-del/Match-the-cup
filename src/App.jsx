import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import AnimatedBackground from './components/AnimatedBackground';
import Navbar from './components/Navbar';
import AuthModal from './components/AuthModal';
import HomePage from './pages/HomePage';
import LobbyPage from './pages/LobbyPage';
import ArenaPage from './pages/ArenaPage';
import ResultsPage from './pages/ResultsPage';
import LeaderboardPage from './pages/LeaderboardPage';
import HowToPlayPage from './pages/HowToPlayPage';
import { AVATARS } from './data/previewData';

export default function App() {
  const [playerName, setPlayerName] = useState('GuestRacer');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATARS[1]);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen text-slate-100">
          <AnimatedBackground />
          <Navbar onOpenAuth={() => setAuthModalOpen(true)} />
          <AuthModal
            isOpen={authModalOpen}
            onClose={() => setAuthModalOpen(false)}
          />

          <main>
            <Routes>
              <Route
                path="/"
                element={
                  <HomePage
                    playerName={playerName}
                    setPlayerName={setPlayerName}
                    selectedAvatar={selectedAvatar}
                    setSelectedAvatar={setSelectedAvatar}
                    onOpenAuth={() => setAuthModalOpen(true)}
                  />
                }
              />
              <Route
                path="/lobby/:roomCode"
                element={
                  <LobbyPage
                    playerName={playerName}
                    selectedAvatar={selectedAvatar}
                    onOpenAuth={() => setAuthModalOpen(true)}
                  />
                }
              />
              <Route
                path="/arena/:roomCode"
                element={
                  <ArenaPage
                    playerName={playerName}
                    selectedAvatar={selectedAvatar}
                  />
                }
              />
              <Route
                path="/results/:roomCode"
                element={
                  <ResultsPage
                    playerName={playerName}
                    selectedAvatar={selectedAvatar}
                  />
                }
              />
              <Route path="/leaderboard" element={<LeaderboardPage />} />
              <Route path="/how-to-play" element={<HowToPlayPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          <footer className="mx-auto max-w-6xl px-4 pb-8 pt-4 text-center text-xs text-slate-500 sm:px-6">
            Match the Cup – Race Arena • 4-Player Real-Time Cup Shuffle
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
