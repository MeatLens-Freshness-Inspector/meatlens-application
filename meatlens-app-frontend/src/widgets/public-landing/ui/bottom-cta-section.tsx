import { Link } from "react-router-dom";
import { Button } from "@/shared/ui";
import { ArrowRight } from "lucide-react";

type BottomCtaSectionProps = {
  isSignedIn: boolean;
};

export function BottomCtaSection({ isSignedIn }: BottomCtaSectionProps) {
  return (
    <section className="bg-[var(--landing-accent)] py-16 text-white lg:py-20">
      <div className="landing-container grid gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div className="max-w-2xl text-left">
          <h2 className="text-3xl font-semibold tracking-[-0.04em] text-white sm:text-4xl lg:text-5xl">
            Start a field inspection record
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85">
            Sign in with your organization access code to run pre-scan checks,
            classify pork samples on-device, and save inspection logs.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Link to={isSignedIn ? "/inspect" : "/signup"} className="w-full sm:w-auto">
            <Button
              size="lg"
              className="h-11 w-full gap-2 rounded-none bg-white px-6 text-sm font-medium text-[var(--landing-ink)] shadow-none transition-colors hover:bg-[var(--landing-surface-muted)] sm:w-auto"
            >
              {isSignedIn ? "Open app" : "Create account"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          {!isSignedIn && (
            <Link to="/login" className="w-full sm:w-auto">
              <Button
                variant="outline"
                size="lg"
                className="h-11 w-full rounded-none border-white/75 bg-transparent px-6 text-sm font-medium text-white shadow-none transition-colors hover:bg-white/10 hover:text-white sm:w-auto"
              >
                Sign in
              </Button>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
