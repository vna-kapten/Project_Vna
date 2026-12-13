export default function ISOSlider({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return <label className="block"><span className="text-xs">ISO {value}</span><input type="range" min={100} max={3200} step={100} value={value} onChange={(event) => onChange(Number(event.target.value))} className="mt-1 w-full accent-lime" /></label>;
}
