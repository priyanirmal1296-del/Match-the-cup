import { Link, useLocation } from 'react-router-dom';
import { Trophy, HelpCircle, Home, LogIn, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function CupLogoIcon() {
  return (
    <svg viewBox="0 0 32 32" className="h-6 w-6 text-white" fill="none">
      <path
        d="M8 23L10.5 9H21.5L24 23H8Z"
        fill="currentColor"
        fillOpacity="0.92"
      />
      <rect x="6" y="22.5" width="20" height="3" rx="1.5" fill="#fde047" />
      <circle cx="16" cy="17" r="3" fill="#f59e0b" />
    </svg>
  );
}

export default function Navbar({ onOpenAuth }) {
  const location = useLocation();
  const { user, profile, currentAvatar, isConfigured, signOut } = useAuth();

  const navLinks = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
    { to: '/how-to-play', label: 'Rules', icon: HelpCircle },
  ];

  return (
    <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
      <div className="mx-auto flex max-w-6xl items-center justify-between rounded-2xl border border-white/10 bg-[#141132]/90 px-4 py-2.5 shadow-xl backdrop-blur-md sm:px-6">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-b from-blue-500 to-indigo-700 shadow-md ring-1 ring-white/20 transition-transform group-hover:scale-105">
            <CupLogoIcon />
          </div>
          <div className="leading-tight">
            <span className="font-display block text-lg font-bold tracking-wide text-white sm:text-xl">
              Match the Cup
            </span>
            <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300">
              Race Arena
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-white/12 text-white border border-white/15'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 text-amber-300" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-sm font-semibold text-white">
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
              className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-500 cursor-pointer disabled:opacity-50"
            >
              <LogIn className="h-3.5 w-3.5" />
              {isConfigured ? 'Sign In' : 'Offline'}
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
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#1a1640] text-white border border-white/15'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-amber-300" />
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
