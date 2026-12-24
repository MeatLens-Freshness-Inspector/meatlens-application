import type { ReactNode } from "react";
import React from "react";
import { Camera, ClipboardList, MessageSquare, UserRound } from "lucide-react";
import { cn } from "@/shared/lib/utils";

export type TutorialAppTab = "inspect" | "history" | "messages" | "profile";

interface TutorialAppShellProps {
  activeTab: TutorialAppTab;
  title: string;
  subtitle: string;
  children: ReactNode;
}

const tutorialTabs = [
  { id: "inspect", label: "Inspect", icon: Camera },
  { id: "history", label: "History", icon: ClipboardList },
  { id: "messages", label: "Messages", icon: MessageSquare },
  { id: "profile", label: "Profile", icon: UserRound },
] as const;

const tutorialTabIcons = {
  inspect: Camera,
  history: ClipboardList,
  messages: MessageSquare,
  profile: UserRound,
} as const;

export function TutorialAppShell({
  activeTab,
  title,
  subtitle,
  children,
}: TutorialAppShellProps) {
  const HeaderIcon = tutorialTabIcons[activeTab];

  return (
    <div
      data-tutorial-app-shell
      className="flex min-h-full flex-col bg-background"
    >
      <div className="flex items-center justify-between px-4 py-1 text-[9px] text-muted-foreground">
        <span>9:41</span>
        <span>Online · Battery</span>
      </div>

      <header className="border-b border-border bg-background px-3.5 pb-2.5 pt-1.5">
        <div className="flex items-center gap-2">
          <HeaderIcon className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold leading-tight tracking-tight text-foreground">{title}</p>
            <p className="truncate text-[10px] text-muted-foreground">{subtitle}</p>
          </div>
        </div>
      </header>

      <div data-tutorial-app-content className="min-h-0 flex-1 overflow-y-auto">
        {children}
      </div>

      <nav
        aria-label="Tutorial app navigation"
        data-tutorial-bottom-nav
        className="flex flex-shrink-0 items-stretch justify-between gap-1 border-t border-border bg-card/95 px-2 py-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] backdrop-blur-md"
      >
        {tutorialTabs.map(({ id, label, icon: Icon }) => {
          const isActive = id === activeTab;

          return (
            <button
              type="button"
              key={id}
              data-tutorial-tab={id}
              data-active={isActive ? "true" : "false"}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-1 py-1 transition-colors",
                isActive ? "font-medium text-primary" : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-10 items-center justify-center rounded-full transition-colors",
                  isActive ? "bg-primary/12" : "bg-transparent",
                )}
              >
                <Icon className="h-[16px] w-[16px]" strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
              </span>
              <span className="truncate text-[10px] leading-none">
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
