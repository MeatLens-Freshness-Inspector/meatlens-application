import { Link } from "react-router-dom";
import { Button } from "@/shared/ui";
import { ArrowRight } from "lucide-react";
import type { LandingStatCard } from "@/features/public-landing";
import { AnimatedStat } from "./animated-stat";
import { Simulator } from "./simulator";

type HeroSectionProps = {
  isSignedIn: boolean;
  statCards: LandingStatCard[];
};

export function HeroSection({ isSignedIn, statCards }: HeroSectionProps) {
  return (
    <section
      id="hero"
      className="border-b border-[var(--landing-rule)] bg-[var(--landing-surface)]"
    >
      <div className="landing-container grid items-start gap-12 py-12 lg:grid-cols-[minmax(0,1.12fr)_minmax(380px,0.88fr)] lg:gap-16 lg:py-20">
        <div className="text-left">
          <p className="mb-6 border-l-2 border-[var(--landing-accent)] pl-3 text-xs font-semibold text-[var(--landing-ink-muted)]">
            Ikot-Palengke Program · Olongapo Wet Markets
          </p>

          <h1 className="mb-6 max-w-2xl text-4xl font-semibold leading-[1.03] tracking-[-0.045em] text-[var(--landing-ink)] sm:text-5xl lg:text-[4rem]">
            Objective pork freshness checks for wet market inspections
          </h1>

          <p className="mb-9 max-w-xl text-base leading-relaxed text-[var(--landing-ink-muted)] sm:text-lg">
            MeatLens pairs a mandatory stall pre-scan checklist with an on-device
            MobileNetV3Small model so inspectors can document advisory freshness
            checks consistently, online or offline.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link to={isSignedIn ? "/inspect" : "/signup"} className="w-full sm:w-auto">
              <Button
                id="btn-hero-inspect"
                size="lg"
                className="h-11 w-full gap-2 rounded-none bg-[var(--landing-accent)] px-6 text-sm font-medium text-white shadow-none transition-colors hover:bg-[var(--landing-accent-dark)] sm:w-auto"
              >
                {isSignedIn ? "Start inspecting" : "Create account"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to={isSignedIn ? "/history" : "/login"} className="w-full sm:w-auto">
              <Button
                id="btn-hero-history"
                variant="outline"
                size="lg"
                className="h-11 w-full rounded-none border-[var(--landing-rule)] bg-[var(--landing-surface)] px-6 text-sm font-medium text-[var(--landing-ink)] shadow-none transition-colors hover:bg-[var(--landing-surface-muted)] sm:w-auto"
              >
                {isSignedIn ? "View history" : "Sign in"}
              </Button>
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 divide-y divide-[var(--landing-rule)] border-t border-[var(--landing-rule)] sm:mt-16 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {statCards.map((stat) => (
              <div
                key={stat.label}
                className="py-5 sm:px-6 sm:first:pl-0 sm:last:pr-0"
              >
                <AnimatedStat
                  rawValue={stat.rawValue}
                  suffix={stat.suffix}
                  label={stat.label}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="w-full">
          <Simulator />
        </div>
      </div>
    </section>
  );
}
