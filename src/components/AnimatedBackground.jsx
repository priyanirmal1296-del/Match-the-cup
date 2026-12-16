export default function AnimatedBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-[#0c0a1d]">
      {/* Deep arcade spotlight backdrop */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(79, 70, 229, 0.34) 0%, transparent 65%), radial-gradient(circle at 15% 85%, rgba(30, 58, 138, 0.35) 0%, transparent 50%), radial-gradient(circle at 85% 80%, rgba(109, 40, 217, 0.25) 0%, transparent 50%), linear-gradient(180deg, #0d0b1e 0%, #110f29 55%, #090816 100%)',
        }}
      />

      {/* Subtle stage vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, transparent 55%, rgba(5, 4, 14, 0.65) 100%)',
        }}
      />
    </div>
  );
}
