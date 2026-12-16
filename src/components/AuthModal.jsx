import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Lock, User, Sparkles, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AVATARS } from '../data/previewData';

export default function AuthModal({ isOpen, onClose, onSuccess }) {
  const { signInWithEmail, signUpWithEmail, signInAsGuest } = useAuth();
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('Racer');
  const [avatarId, setAvatarId] = useState('cyber');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(email, password, displayName, avatarId);
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGuest = async () => {
    setError('');
    setBusy(true);
    try {
      await signInAsGuest(displayName || 'GuestRacer', avatarId);
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Guest sign-in failed. Make sure Anonymous Sign-Ins are enabled in Supabase Auth.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94 }}
          className="relative w-full max-w-md rounded-3xl glass-panel-bright p-6 sm:p-7"
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 rounded-xl bg-white/10 p-2 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-cyan-300">
            <Sparkles className="h-4 w-4" /> Player Account
          </div>
          <h2 className="font-display mt-1 text-2xl font-bold text-white">
            {mode === 'signin' ? 'Sign In to Race' : 'Create Racer Profile'}
          </h2>

          {/* Mode Tabs */}
          <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-950/60 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError('');
              }}
              className={`rounded-lg py-2 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                mode === 'signin' ? 'bg-cyan-500/25 text-cyan-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`rounded-lg py-2 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                mode === 'signup' ? 'bg-pink-500/25 text-pink-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">
                    Racer Name
                  </label>
                  <div className="relative">
                    <User className="absolute top-3 left-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      maxLength={16}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full rounded-xl border border-purple-400/30 bg-slate-950/70 py-2.5 pl-9 pr-3 text-sm text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">
                    Choose Avatar
                  </label>
                  <div className="flex gap-1.5">
                    {AVATARS.map((av) => (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setAvatarId(av.id)}
                        className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${av.gradient} text-base cursor-pointer ${
                          avatarId === av.id ? 'ring-2 ring-cyan-300 scale-105' : 'opacity-70'
                        }`}
                      >
                        {av.emoji}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-300">Email</label>
              <div className="relative">
                <Mail className="absolute top-3 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="racer@example.com"
                  className="w-full rounded-xl border border-purple-400/30 bg-slate-950/70 py-2.5 pl-9 pr-3 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-300">Password</label>
              <div className="relative">
                <Lock className="absolute top-3 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-purple-400/30 bg-slate-950/70 py-2.5 pl-9 pr-3 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-rose-500/15 border border-rose-400/30 px-3 py-2 text-xs font-semibold text-rose-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="arcade-btn-primary w-full rounded-xl py-3 font-display text-base font-bold text-white cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Please wait...' : mode === 'signin' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-xs text-slate-500">
            <div className="h-px flex-1 bg-white/10" />
            OR
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleGuest}
            className="arcade-btn-pink flex w-full items-center justify-center gap-2 rounded-xl py-2.5 font-display text-sm font-bold text-white cursor-pointer disabled:opacity-60"
          >
            <Zap className="h-4 w-4" />
            Quick Guest Play
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
