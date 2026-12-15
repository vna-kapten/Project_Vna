export default function GuideFrame({ ratio }: { ratio: "4:5" | "16:9" }) {
  return (
    <div
      className={`pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 border-2 border-white/70 shadow-[0_0_0_9999px_rgba(0,0,0,.58)] ${ratio === "4:5" ? "aspect-[4/5] w-[78%]" : "aspect-[16/9] w-[92%]"}`}
      aria-label={`Guide frame rasio ${ratio}`}
    >
      <div className="absolute inset-1/3 border border-white/25" />
      <div className="absolute inset-x-1/3 inset-y-0 border-x border-white/15" />
      <div className="absolute inset-x-0 inset-y-1/3 border-y border-white/15" />
    </div>
  );
}
