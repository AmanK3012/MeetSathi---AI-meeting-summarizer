export function Background() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute -top-48 left-1/2 h-[640px] w-[980px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(117,52,245,0.10),transparent)] blur-2xl" />
      <div className="absolute top-[28%] -left-48 h-[520px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(148,163,184,0.22),transparent)] blur-3xl" />
      <div className="absolute -right-52 top-[55%] h-[640px] w-[640px] rounded-full bg-[radial-gradient(closest-side,rgba(91,124,255,0.10),transparent)] blur-3xl" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.03)_1px,transparent_1px)] bg-[size:88px_88px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]" />
    </div>
  );
}
