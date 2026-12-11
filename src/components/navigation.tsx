"use client";

import { BookOpen, Brain, ChartNoAxesColumn, House } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/home", label: "홈", icon: House },
  { href: "/training", label: "훈련", icon: BookOpen },
  { href: "/records", label: "기록", icon: ChartNoAxesColumn },
  { href: "/brain", label: "내 브레인", icon: Brain },
];

export function Navigation() {
  const pathname = usePathname();
  return (
    <nav className="bottom-navigation" aria-label="주 메뉴">
      {tabs.map(({ href, label, icon: Icon }) => {
        const current = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link key={href} href={href} aria-current={current ? "page" : undefined}>
            <Icon size={21} strokeWidth={1.8} aria-hidden />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
