export default function TimestampBadge({ value }: { value: string }) {
  return <span className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/70 px-3 py-1 text-[10px]">{value}</span>;
}
