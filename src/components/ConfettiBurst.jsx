import { motion } from 'framer-motion';
import { useMemo } from 'react';

const COLORS = ['#22d3ee', '#f472b6', '#facc15', '#a855f7', '#34d399', '#fb923c'];

export default function ConfettiBurst({ count = 42 }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        delay: Math.random() * 0.8,
        duration: 2.2 + Math.random() * 1.6,
        rotate: (Math.random() - 0.5) * 720,
        xDrift: (Math.random() - 0.5) * 140,
        color: COLORS[i % COLORS.length],
        size: 8 + Math.floor(Math.random() * 7),
      })),
    [count]
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p) => (
        <motion.div
          key={p.id}
          initial={{ y: -30, x: 0, opacity: 1, rotate: 0 }}
          animate={{
            y: '105vh',
            x: p.xDrift,
            opacity: [1, 1, 0],
            rotate: p.rotate,
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            ease: 'easeIn',
          }}
          style={{
            position: 'absolute',
            left: p.left,
            width: p.size,
            height: p.size * 0.65,
            backgroundColor: p.color,
            borderRadius: 2,
          }}
        />
      ))}
    </div>
  );
}
