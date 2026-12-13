export default function GuideFrame({ ratio }: { ratio: "4:5" | "16:9" }) {
  return <div className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border border-white/50 ${ratio === "4:5" ? "h-[62%] w-[78%]" : "h-[44%] w-[92%]"}`} />;
}
