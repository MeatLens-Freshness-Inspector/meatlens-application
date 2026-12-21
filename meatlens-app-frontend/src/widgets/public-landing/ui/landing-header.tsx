import { Link } from "react-router-dom";
import { Button } from "@/shared/ui";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/shared/ui/sheet";
import { ArrowRight, Menu } from "lucide-react";

type LandingHeaderProps = {
  isSignedIn: boolean;
};

const navLinks = [
  { href: "#scope", label: "Scope" },
  { href: "#workflow", label: "Workflow" },
  { href: "#capabilities", label: "Capabilities" },
];

export function LandingHeader({ isSignedIn }: LandingHeaderProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-[var(--landing-rule)] bg-[var(--landing-surface)]">
      <div className="landing-container flex h-16 items-center justify-between gap-6">
        <div className="flex items-center gap-10">
          <Link
            to="/"
            className="flex items-center gap-3 text-left text-[var(--landing-ink)]"
          >
            <svg
              aria-hidden="true"
              className="h-7 w-7 shrink-0"
              viewBox="0 0 28 28"
              fill="none"
            >
              <rect width="28" height="28" fill="#111312" />
              <rect
                x="6"
                y="6"
                width="16"
                height="16"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <rect x="11" y="11" width="6" height="6" fill="#218c5a" />
            </svg>
            <span className="text-base font-semibold tracking-[-0.03em]">
              MeatLens
            </span>
          </Link>

          <nav
            aria-label="Primary sections"
            className="hidden items-center gap-7 md:flex"
          >
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-[var(--landing-ink-muted)] transition-colors hover:text-[var(--landing-ink)]"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-3 sm:flex">
          {isSignedIn ? (
            <Link to="/inspect">
              <Button
                size="sm"
                className="h-9 gap-2 rounded-none bg-[var(--landing-accent)] px-4 text-sm font-medium text-white shadow-none transition-colors hover:bg-[var(--landing-accent-dark)]"
              >
                Open app
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          ) : (
            <>
              <Link to="/login">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 rounded-none px-4 text-sm font-medium text-[var(--landing-ink)] shadow-none hover:bg-[var(--landing-surface-muted)] hover:text-[var(--landing-ink)]"
                >
                  Sign in
                </Button>
              </Link>
              <Link to="/signup">
                <Button
                  size="sm"
                  className="h-9 rounded-none bg-[var(--landing-accent)] px-4 text-sm font-medium text-white shadow-none transition-colors hover:bg-[var(--landing-accent-dark)]"
                >
                  Create account
                </Button>
              </Link>
            </>
          )}
        </div>

        <div className="sm:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-none border border-[var(--landing-rule)] bg-[var(--landing-surface)] text-[var(--landing-ink)] shadow-none hover:bg-[var(--landing-surface-muted)]"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[85vw] max-w-xs rounded-none border-l border-[var(--landing-rule)] bg-[var(--landing-surface)] p-6 shadow-none"
            >
              <SheetHeader className="mb-6 border-b border-[var(--landing-rule)] pb-4 text-left">
                <SheetTitle className="text-sm font-semibold text-[var(--landing-ink)]">
                  Menu
                </SheetTitle>
              </SheetHeader>

              <nav
                aria-label="Mobile sections"
                className="mb-6 flex flex-col divide-y divide-[var(--landing-rule)] border-y border-[var(--landing-rule)]"
              >
                {navLinks.map((item) => (
                  <SheetClose key={item.href} asChild>
                    <a
                      href={item.href}
                      className="py-3 text-sm font-medium text-[var(--landing-ink)] hover:text-[var(--landing-accent)]"
                    >
                      {item.label}
                    </a>
                  </SheetClose>
                ))}
              </nav>

              <div className="grid gap-3">
                {isSignedIn ? (
                  <SheetClose asChild>
                    <Link to="/inspect">
                      <Button className="h-10 w-full gap-2 rounded-none bg-[var(--landing-accent)] text-sm font-medium text-white shadow-none hover:bg-[var(--landing-accent-dark)]">
                        Open app
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </SheetClose>
                ) : (
                  <>
                    <SheetClose asChild>
                      <Link to="/signup">
                        <Button className="h-10 w-full rounded-none bg-[var(--landing-accent)] text-sm font-medium text-white shadow-none hover:bg-[var(--landing-accent-dark)]">
                          Create account
                        </Button>
                      </Link>
                    </SheetClose>
                    <SheetClose asChild>
                      <Link to="/login">
                        <Button
                          variant="outline"
                          className="h-10 w-full rounded-none border-[var(--landing-rule)] bg-[var(--landing-surface)] text-sm font-medium text-[var(--landing-ink)] shadow-none hover:bg-[var(--landing-surface-muted)]"
                        >
                          Sign in
                        </Button>
                      </Link>
                    </SheetClose>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
