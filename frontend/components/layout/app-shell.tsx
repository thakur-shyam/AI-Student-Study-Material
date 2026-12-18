"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  Bookmark,
  BookOpen,
  FileQuestion,
  FileText,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LayoutTemplate,
  Menu,
  MessageSquareText,
  Network,
  Settings,
  Shapes,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { isClerkConfigured } from "@/lib/auth-config";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "My Subjects", href: "/subjects", icon: FolderKanban },
  { label: "Study Materials", href: "/study-material", icon: BookOpen },
  { label: "AI Study Assistant", href: "/ai-assistant", icon: MessageSquareText },
  { label: "My Notes", href: "/notes", icon: FileText },
  { label: "Diagrams and Figures", href: "/diagrams", icon: Shapes },
  { label: "Wireframe Generator", href: "/wireframes", icon: LayoutTemplate },
  { label: "Architecture Diagrams", href: "/architecture", icon: Network },
  { label: "Previous Year Questions", href: "/pyq", icon: FileQuestion },
  { label: "Saved Materials", href: "/saved", icon: Bookmark },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const clerkReady = isClerkConfigured();

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-border bg-surface">
      <div className="flex items-center gap-2.5 border-b border-border px-5 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
          <GraduationCap className="h-4 w-4" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-bold text-primary-dark">StudyMate AI</span>
          <span className="text-[11px] text-ink-secondary">Student Workspace</span>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary-light text-primary"
                  : "text-ink-secondary hover:bg-canvas hover:text-ink-primary"
              )}
            >
              <Icon className={cn("h-4 w-4 shrink-0", active ? "text-primary" : "text-ink-secondary")} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-ink-primary">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64">
            <button
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 rounded-md p-1 text-ink-secondary hover:bg-canvas"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-border bg-surface px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-ink-secondary hover:bg-canvas lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-ink-secondary">
              AI Student Study Material
            </span>
          </div>

          <div className="flex items-center gap-3">
            {clerkReady ? (
              <UserButton afterSignOutUrl="/" />
            ) : (
              <span className="rounded-full bg-primary-light px-3 py-1 text-xs font-medium text-primary">
                Local Dev Mode
              </span>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
