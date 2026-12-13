export default function SlotGrid({ count }: { count: number }) {
  return <div className="grid grid-cols-6 gap-1">{Array.from({ length: 6 }).map((_, i) => <div key={i} className={`h-10 rounded-lg border ${i < count ? "border-lime bg-lime/20" : "border-white/10"}`} />)}</div>;
}
