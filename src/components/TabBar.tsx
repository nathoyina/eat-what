"use client";

import { useSavedSpots } from "@/lib/hooks";
import Link from "next/link";
import { usePathname } from "next/navigation";

function WheelIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden fill="none" stroke="currentColor" strokeWidth={active ? 2.4 : 2}>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 5v16M4 13h16M6.3 7.3l11.4 11.4M17.7 7.3 6.3 18.7" />
      <path d="M12 1.5 9.8 5h4.4L12 1.5Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function BookmarkIcon({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth={active ? 2.4 : 2} strokeLinejoin="round">
      <path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5v16L12 16.5 6 20.5v-16Z" />
    </svg>
  );
}

export function TabBar() {
  const pathname = usePathname();
  const savedCount = useSavedSpots().length;
  const tabs = [
    { href: "/", label: "Spin", Icon: WheelIcon, active: pathname === "/" },
    {
      href: "/spots",
      label: "Spots",
      Icon: BookmarkIcon,
      active: pathname.startsWith("/spots") || pathname.startsWith("/shared"),
    },
  ];

  return (
    <nav
      aria-label="Main"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 backdrop-blur-md"
    >
      <ul className="mx-auto grid max-w-md grid-cols-2" style={{ height: "var(--tabbar-h)" }}>
        {tabs.map(({ href, label, Icon, active }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold transition ${
                active ? "text-chilli" : "text-ink-muted"
              }`}
            >
              <span className="relative">
                <Icon active={active} />
                {href === "/spots" && savedCount > 0 ? (
                  <span className="absolute -right-3 -top-1.5 min-w-4 rounded-full bg-ink px-1 text-center text-[10px] leading-4 text-white">
                    {savedCount}
                  </span>
                ) : null}
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
