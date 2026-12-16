import { motion } from 'framer-motion';

const UNIFORM_CUP_THEME = {
  body: 'from-cyan-300 via-blue-500 to-purple-700',
  rim: 'from-cyan-200 to-indigo-400',
  glow: 'rgba(34, 211, 238, 0.5)',
};

export default function Cup3D({
  label,
  isLifted = false,
  hasBall = false,
  isSelected = false,
  isCorrect = false,
  isWrong = false,
  disabled = false,
  onClick,
  size = 'md',
}) {
  const theme = UNIFORM_CUP_THEME;

  const sizeClasses =
    size === 'sm'
      ? { wrapper: 'w-20 h-28', cup: 'w-16 h-20', ball: 'w-7 h-7' }
      : size === 'lg'
      ? { wrapper: 'w-28 h-36 sm:w-32 sm:h-40', cup: 'w-24 h-28 sm:w-28 sm:h-32', ball: 'w-10 h-10' }
      : { wrapper: 'w-24 h-32 sm:w-28 sm:h-36', cup: 'w-20 h-24 sm:w-24 sm:h-28', ball: 'w-9 h-9' };

  return (
    <motion.button
      layout
      transition={{
        layout: { type: 'spring', stiffness: 320, damping: 24 },
      }}
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`group relative flex flex-col items-center justify-end focus:outline-none ${sizeClasses.wrapper} ${
        disabled ? 'cursor-default' : 'cursor-pointer'
      }`}
    >
      {/* Hidden Golden Ball: only rendered when lifted & hasBall so answer isn't exposed prematurely */}
      {hasBall && isLifted && (
        <motion.div
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.22 }}
          className={`absolute bottom-3 z-0 rounded-full ${sizeClasses.ball}`}
          style={{
            background:
              'radial-gradient(circle at 30% 30%, #fef08a 0%, #facc15 45%, #ea580c 100%)',
            boxShadow:
              '0 0 22px rgba(250, 204, 21, 0.9), inset -3px -4px 8px rgba(154, 52, 18, 0.55)',
          }}
        />
      )}

      {/* Cup Shadow on Stage */}
      <motion.div
        animate={{
          scale: isLifted ? 0.72 : 1,
          opacity: isLifted ? 0.35 : 0.75,
        }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        className="absolute bottom-1 z-0 h-4 w-4/5 rounded-full bg-black/70 blur-sm"
      />

      {/* Glossy 3D Cup Body */}
      <motion.div
        animate={{
          y: isLifted ? -48 : isSelected ? -10 : 0,
          scale: isSelected ? 1.07 : 1,
        }}
        whileHover={!disabled ? { y: isLifted ? -48 : -8, scale: 1.05 } : undefined}
        whileTap={!disabled ? { scale: 0.96 } : undefined}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        className={`relative z-10 flex flex-col items-center ${sizeClasses.cup}`}
      >
        {/* Top Base (upside-down cup) */}
        <div
          className={`h-3.5 w-[72%] rounded-t-full bg-gradient-to-r ${theme.rim} border border-white/40 shadow-inner`}
        />

        {/* Main Trapezoid Body */}
        <div
          className={`relative flex w-full flex-1 items-center justify-center overflow-hidden rounded-b-2xl rounded-t-lg bg-gradient-to-br ${theme.body} border-x border-b border-white/30`}
          style={{
            clipPath: 'polygon(12% 0%, 88% 0%, 100% 100%, 0% 100%)',
            boxShadow: isSelected
              ? `0 0 28px ${theme.glow}, inset 0 2px 6px rgba(255,255,255,0.5)`
              : `0 10px 24px rgba(0,0,0,0.45), inset 0 2px 6px rgba(255,255,255,0.45)`,
          }}
        >
          {/* Specular Gloss Highlight */}
          <div className="pointer-events-none absolute top-0 left-[18%] h-full w-[22%] -skew-x-6 bg-gradient-to-r from-white/55 via-white/20 to-transparent" />
          {/* Secondary Rim Light */}
          <div className="pointer-events-none absolute top-0 right-[10%] h-full w-[8%] bg-white/15" />

          {/* Cup Number / Label */}
          {label !== undefined && (
            <span className="font-display relative z-10 rounded-full bg-black/30 px-2.5 py-0.5 text-sm font-bold text-white backdrop-blur-sm border border-white/20">
              {label}
            </span>
          )}
        </div>

        {/* Bottom Rim */}
        <div
          className={`-mt-1 h-2.5 w-[104%] rounded-full bg-gradient-to-r ${theme.rim} border border-white/50 shadow-md`}
        />
      </motion.div>

      {/* Selection / Result Ring */}
      {(isSelected || isCorrect || isWrong) && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`pointer-events-none absolute -bottom-1.5 h-5 w-full rounded-full border-2 ${
            isCorrect
              ? 'border-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.9)]'
              : isWrong
              ? 'border-rose-400 shadow-[0_0_16px_rgba(251,113,133,0.9)]'
              : 'border-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.9)]'
          }`}
        />
      )}
    </motion.button>
  );
}
