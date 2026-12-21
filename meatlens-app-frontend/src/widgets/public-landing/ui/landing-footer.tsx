import { Link } from "react-router-dom";

type LandingFooterProps = {
  isSignedIn?: boolean;
};

export function LandingFooter({ isSignedIn = false }: LandingFooterProps) {
  return (
    <footer className="border-t border-[var(--landing-rule)] bg-[var(--landing-surface)] py-10">
      <div className="landing-container grid gap-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] md:items-start">
        <div className="text-left">
          <div className="flex items-center gap-2">
            <img
              src="/android-chrome-192x192.png"
              alt=""
              width={18}
              height={18}
              className="h-[18px] w-[18px] shrink-0 object-contain"
            />
            <p className="text-sm font-semibold tracking-[-0.02em] text-[var(--landing-ink)]">
              MeatLens
            </p>
          </div>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--landing-ink-muted)]">
            Decision-support tool for wet market pork freshness inspections under
            the Ikot-Palengke Program of Olongapo City.
          </p>
        </div>

        <p className="max-w-md text-left text-xs leading-relaxed text-[var(--landing-ink-muted)]">
          MeatLens provides advisory visual assessments only. It does not perform
          microbiological or chemical testing and does not replace licensed
          veterinary or regulatory authority judgment.
        </p>

        <nav
          aria-label="Footer links"
          className="flex flex-wrap gap-x-6 gap-y-2 text-left text-sm font-medium text-[var(--landing-ink)]"
        >
          <a
            href="#scope"
            className="transition-colors hover:text-[var(--landing-accent)]"
          >
            Scope
          </a>
          <a
            href="#workflow"
            className="transition-colors hover:text-[var(--landing-accent)]"
          >
            Workflow
          </a>
          {isSignedIn ? (
            <Link
              to="/inspect"
              className="transition-colors hover:text-[var(--landing-accent)]"
            >
              Open app
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="transition-colors hover:text-[var(--landing-accent)]"
              >
                Sign in
              </Link>
              <Link
                to="/signup"
                className="transition-colors hover:text-[var(--landing-accent)]"
              >
                Create account
              </Link>
            </>
          )}
        </nav>
      </div>
    </footer>
  );
}
