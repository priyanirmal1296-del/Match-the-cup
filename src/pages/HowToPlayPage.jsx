import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Users, Timer, Zap, Trophy, Swords } from 'lucide-react';

const RULES = [
  {
    icon: Users,
    title: '4 Players Per Match',
    desc: 'Create or join a 6-character room. The match starts once all 4 players are connected and ready.',
    color: 'text-cyan-300',
  },
  {
    icon: Timer,
    title: '10 Intense Rounds',
    desc: 'Early rounds use 3 cups. Advanced rounds ramp up to 5 cups! You have 20 seconds per round to lock in your pick.',
    color: 'text-purple-300',
  },
  {
    icon: Zap,
    title: '+10 Correct & +5 Speed Bonus',
    desc: 'Every correct cup earns 10 points. The fastest player to pick the right cup earns an extra +5 speed bonus!',
    color: 'text-amber-300',
  },
  {
    icon: Swords,
    title: 'Sudden-Death Tiebreakers',
    desc: 'If players tie for 1st place after 10 rounds, sudden-death tiebreaker rounds decide the true champion.',
    color: 'text-pink-300',
  },
];

export default function HowToPlayPage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6">
      <button
        type="button"
        onClick={() => navigate('/')}
        className="mb-6 inline-flex items-center gap-2 rounded-xl glass-panel px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </button>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl glass-panel-bright p-6 sm:p-8"
      >
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-cyan-300">
          <Trophy className="h-4 w-4" /> Official Arena Rules
        </div>
        <h1 className="font-display mt-1 text-3xl font-bold text-white">
          How to Play Match the Cup
        </h1>
        <p className="mt-2 text-slate-300">
          All four players watch the exact same ball placement and shuffle sequence in real time. Track carefully and pick fast!
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {RULES.map(({ icon: Icon, title, desc, color }) => (
            <div
              key={title}
              className="rounded-2xl bg-white/5 p-5 border border-white/10"
            >
              <Icon className={`h-6 w-6 ${color}`} />
              <h2 className="font-display mt-3 text-lg font-bold text-white">
                {title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
