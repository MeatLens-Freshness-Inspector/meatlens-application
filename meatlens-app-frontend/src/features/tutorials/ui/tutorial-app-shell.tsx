import type { ReactNode } from "react";
import React from "react";
import { Camera, ClipboardList, MessageCircle, MessageSquare, UserRound } from "lucide-react";
import { cn } from "@/shared/lib/utils";

export type TutorialAppTab = "inspect" | "history" | "messages" | "profile";

interface TutorialAppShellProps {
  activeTab: TutorialAppTab;
  title: string;
  subtitle: string;
  showPageHeader?: boolean;
  showAssistantButton?: boolean;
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
  showPageHeader = true,
  showAssistantButton = true,
  children,
}: TutorialAppShellProps) {
  const HeaderIcon = tutorialTabIcons[activeTab];

  return (
    <div
      data-tutorial-app-shell
      className="relative flex h-full min-h-0 flex-1 flex-col bg-background"
    >
      {showPageHeader ? (
        <header className="border-b border-border bg-background px-4 pb-3 pt-4">
          <div className="flex items-center gap-2">
            <HeaderIcon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold leading-tight tracking-tight text-foreground">{title}</p>
              <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
            </div>
          </div>
        </header>
      ) : null}

      <div data-tutorial-app-content className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        {children}
      </div>

      {/* Matches real AssistantWidget floating toggle button */}
      {showAssistantButton ? (
        <div
          data-tutorial-assistant-fab
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[76px] right-3 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md"
        >
          <MessageCircle className="h-5 w-5" />
        </div>
      ) : null}

      {/* Exact replica of real BottomNav component */}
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
                "relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-1 py-1.5 transition-colors",
                isActive ? "font-medium text-primary" : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                  isActive ? "bg-primary/12" : "bg-transparent",
                )}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
              </span>
              <span className="truncate text-[11px] leading-none">
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
