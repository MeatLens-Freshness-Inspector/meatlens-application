import { landingFeatures } from "../lib/landing-data";

export function FeaturesSection() {
  return (
    <section
      id="capabilities"
      className="border-b border-[var(--landing-rule)] bg-[var(--landing-surface-muted)] py-16 lg:py-24"
    >
      <div className="landing-container">
        <div className="mb-10 grid gap-4 md:grid-cols-[minmax(0,0.45fr)_minmax(0,0.55fr)] md:items-end">
          <h2 className="text-left text-3xl font-semibold tracking-[-0.04em] text-[var(--landing-ink)] sm:text-4xl">
            Capabilities and limits
          </h2>
          <p className="max-w-lg text-left text-sm leading-relaxed text-[var(--landing-ink-muted)] sm:text-base">
            Designed around field realities in public wet markets—with clear
            boundaries around what visual screening can and cannot establish.
          </p>
        </div>

        <div className="grid grid-cols-1 border-l border-t border-[var(--landing-rule)] bg-[var(--landing-surface)] md:grid-cols-2">
          {landingFeatures.map((feature) => (
            <article
              key={feature.title}
              className="group flex flex-col items-start border-b border-r border-[var(--landing-rule)] p-7 text-left transition-colors hover:bg-[var(--landing-surface-muted)]/60 sm:p-9"
            >
              <div className="mb-6 flex w-full items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="landing-numeral text-xs font-semibold text-[var(--landing-accent)]">
                    {feature.index}
                  </span>
                  <span className="h-3 w-px bg-[var(--landing-rule)]" aria-hidden="true" />
                  <span className="text-xs font-medium text-[var(--landing-ink-muted)]">
                    {feature.tag}
                  </span>
                </div>
                <feature.icon
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-[var(--landing-ink-muted)] transition-colors group-hover:text-[var(--landing-accent)]"
                />
              </div>

              <h3 className="mb-3 text-xl font-semibold tracking-[-0.025em] text-[var(--landing-ink)]">
                {feature.title}
              </h3>
              <p className="max-w-prose text-sm leading-relaxed text-[var(--landing-ink-muted)]">
                {feature.desc}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
