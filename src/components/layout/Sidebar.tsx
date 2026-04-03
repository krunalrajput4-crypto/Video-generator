"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Mic,
  User,
  Video,
  Library,
  Settings,
  LayoutDashboard,
  Sparkles,
  Sliders,
} from "lucide-react";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/voice", label: "Voice Setup", icon: Mic },
  { href: "/avatar", label: "Avatar Setup", icon: User },
  { href: "/create", label: "Create Video", icon: Sparkles },
  { href: "/library", label: "Video Library", icon: Library },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 min-h-screen bg-surface border-r border-border flex flex-col">
      <div className="p-6">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <Video className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-foreground">AI Video</h1>
            <p className="text-xs text-foreground/50">Creator Studio</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg mb-1 transition-all ${
                isActive
                  ? "bg-primary/20 text-primary-light border border-primary/30"
                  : "text-foreground/60 hover:bg-surface-light hover:text-foreground"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-sm font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 mx-3 mb-4 rounded-lg bg-gradient-to-br from-primary/10 to-accent/10 border border-primary/20">
        <p className="text-xs text-foreground/60">
          All videos include AI-generated content disclaimer
        </p>
      </div>
    </aside>
  );
}
