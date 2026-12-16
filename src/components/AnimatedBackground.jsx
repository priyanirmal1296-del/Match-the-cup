import { motion } from 'framer-motion';

export default function AnimatedBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-[#0b0720]">
      {/* Base deep purple-blue gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, rgba(88, 28, 135, 0.55) 0%, transparent 45%), radial-gradient(circle at 80% 15%, rgba(30, 64, 175, 0.55) 0%, transparent 50%), radial-gradient(circle at 50% 85%, rgba(109, 40, 217, 0.4) 0%, transparent 55%), linear-gradient(160deg, #0b0720 0%, #170f3b 48%, #0e1638 100%)',
        }}
      />

      {/* Subtle arcade grid */}
      <div
        className="absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(167, 139, 250, 0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(56, 189, 248, 0.35) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />

      {/* Floating neon orbs */}
      <motion.div
        animate={{
          x: [0, 40, -20, 0],
          y: [0, -30, 20, 0],
          scale: [1, 1.12, 0.96, 1],
        }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-fuchsia-600/25 blur-[110px]"
      />
      <motion.div
        animate={{
          x: [0, -45, 25, 0],
          y: [0, 35, -25, 0],
          scale: [1, 0.94, 1.1, 1],
        }}
        transition={{ duration: 17, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-1/3 -right-24 h-[28rem] w-[28rem] rounded-full bg-cyan-500/20 blur-[120px]"
      />
      <motion.div
        animate={{
          x: [0, 30, -30, 0],
          y: [0, -20, 30, 0],
        }}
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-24 left-1/3 h-96 w-96 rounded-full bg-indigo-500/25 blur-[110px]"
      />
    </div>
  );
}
