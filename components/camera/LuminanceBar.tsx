export default function LuminanceBar({ value, zone }: { value: number; zone: string }) {
  return <div><span>{value} · {zone}</span><div className="h-1.5 w-28 rounded-full bg-zinc-700"><div className="h-full bg-lime" style={{ width: `${value / 255 * 100}%` }} /></div></div>;
}
