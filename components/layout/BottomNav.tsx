"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/", label: "Home", icon: "⌂" },
  { href: "/camera", label: "Kamera", icon: "◉" },
  { href: "/gallery", label: "Galeri", icon: "▦" },
  { href: "/admin", label: "Admin", icon: "⚙" }
];

export default function BottomNav({ fixed = true }: { fixed?: boolean }) {
  const pathname = usePathname();
  return (
    <nav className={`${fixed ? "fixed bottom-0 left-0 right-0 z-40" : "relative w-full shrink-0"} border-t border-white/10 bg-ink/95 px-3 py-2 backdrop-blur-xl safe-bottom`}>
      <div className="mx-auto grid max-w-lg grid-cols-4">
        {items.map((item) => (
          <Link key={item.href} href={item.href} className={`flex flex-col items-center rounded-xl py-2 text-xs ${pathname === item.href ? "text-lime" : "text-zinc-500"}`}>
            <span className="text-xl">{item.icon}</span>{item.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
