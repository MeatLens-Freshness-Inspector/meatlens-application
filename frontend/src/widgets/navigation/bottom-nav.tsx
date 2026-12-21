import React from "react";
import { NavLink as RouterNavLink } from "react-router-dom";
import { Camera, ClipboardList, Shield, UserRound, MessageSquare } from "lucide-react";
import { cn } from "@/shared/lib/utils";

const navItems = [
  { to: "/inspect", icon: Camera, label: "Inspect" },
  { to: "/history", icon: ClipboardList, label: "History" },
  { to: "/messages", icon: MessageSquare, label: "Messages" },
];

export type BottomNavProps = {
  isAdmin: boolean;
};

export function BottomNav({ isAdmin }: BottomNavProps) {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-1 py-1.5 transition-colors",
      isActive ? "text-primary font-medium" : "text-muted-foreground hover:text-foreground",
    );

  return (
    <nav className="fixed bottom-0 inset-x-0 z-50 border-t border-border bg-card/95 backdrop-blur-md safe-bottom">
      <div className="mx-auto flex w-full max-w-md items-stretch justify-between gap-1 px-2 py-1.5">
        {navItems.map(({ to, icon: Icon, label }) => (
          <RouterNavLink key={to} to={to} className={linkClass}>
            {({ isActive }) => (
              <>
                <span
                  className={cn(
                    "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                    isActive ? "bg-primary/12" : "bg-transparent",
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.25 : 1.75} />
                </span>
                <span className="truncate text-[11px] leading-none">{label}</span>
              </>
            )}
          </RouterNavLink>
        ))}
        {isAdmin && (
          <RouterNavLink to="/admin" className={linkClass}>
            {({ isActive }) => (
              <>
                <span
                  className={cn(
                    "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                    isActive ? "bg-primary/12" : "bg-transparent",
                  )}
                >
                  <Shield className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.25 : 1.75} />
                </span>
                <span className="truncate text-[11px] leading-none">Admin</span>
              </>
            )}
          </RouterNavLink>
        )}
        <RouterNavLink to="/profile" className={linkClass}>
          {({ isActive }) => (
            <>
              <span
                className={cn(
                  "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                  isActive ? "bg-primary/12" : "bg-transparent",
                )}
              >
                <UserRound className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.25 : 1.75} />
              </span>
              <span className="truncate text-[11px] leading-none">Profile</span>
            </>
          )}
        </RouterNavLink>
      </div>
    </nav>
  );
}
