"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/chat", label: "Chat" },
  { href: "/voice", label: "Voice" },
  { href: "/notes", label: "Notes" },
  { href: "/memory", label: "Memory" },
  { href: "/insights", label: "Insights" },
  { href: "/sessions", label: "Sessions" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex">
      <aside className="w-56 border-r border-stone-200 bg-sage-50/50 p-4 flex flex-col">
        <Link href="/" className="font-serif text-xl text-sage-800 mb-8 block">
          Reflect
        </Link>
        <nav className="flex flex-col gap-1 flex-1">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                pathname.startsWith(item.href)
                  ? "bg-sage-200/60 text-sage-900 font-medium"
                  : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <p className="text-xs text-stone-400 mt-4 leading-relaxed">
          Reflect is not a substitute for professional mental health care.
        </p>
      </aside>
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
