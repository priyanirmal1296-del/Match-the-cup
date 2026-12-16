import { Link, useLocation } from 'react-router-dom';
import { Trophy, HelpCircle, Home, Sparkles, LogIn, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ onOpenAuth }) {
  const location = useLocation();
  const { user, profile, currentAvatar, isConfigured, signOut } = useAuth();

  const navLinks = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
    { to: '/how-to-play', label: 'How to Play', icon: HelpCircle },
  ];

  return (
    <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
      <div className="mx-auto flex max-w-6xl items-center justify-between rounded-2xl glass-panel px-4 py-2.5 sm:px-6">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-600 shadow-lg shadow-cyan-500/30 transition-transform group-hover:scale-105">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div className="leading-tight">
            <span className="font-display block text-lg font-bold tracking-wide text-white sm:text-xl">
              MATCH THE CUP
            </span>
            <span className="block text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300">
              Race Arena
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1.5 md:flex">
          {navLinks.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all ${
                  active
                    ? 'bg-white/15 text-cyan-300 shadow-inner border border-cyan-400/30'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <div className="flex items-center gap-2 rounded-xl border border-purple-400/30 bg-purple-950/50 px-3 py-1.5 text-sm font-semibold text-purple-100">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br ${currentAvatar.gradient} text-xs`}
                >
                  {currentAvatar.emoji}
                </span>
                <span className="hidden sm:inline">
                  {profile?.display_name || 'Racer'}
                </span>
              </div>
              <button
                type="button"
                onClick={signOut}
                title="Sign Out"
                className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-white/15 hover:text-white cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={!isConfigured}
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 px-3.5 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/30 cursor-pointer disabled:opacity-50"
            >
              <LogIn className="h-3.5 w-3.5" />
              {isConfigured ? 'Sign In' : 'Offline Mode'}
            </button>
          )}
        </div>
      </div>

      {/* Compact mobile nav */}
      <nav className="mx-auto mt-2 flex max-w-6xl items-center justify-center gap-1.5 md:hidden">
        {navLinks.map(({ to, label, icon: Icon }) => {
          const active = location.pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                active
                  ? 'glass-panel text-cyan-300 border border-cyan-400/30'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
