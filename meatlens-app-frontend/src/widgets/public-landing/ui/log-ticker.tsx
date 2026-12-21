import { landingSpecs } from "../lib/landing-data";

export function LogTicker() {
  return (
    <section
      id="scope"
      aria-label="Validated scope and runtime specifications"
      className="border-b border-[var(--landing-rule)] bg-[var(--landing-surface-muted)]"
    >
      <div className="landing-container grid grid-cols-1 divide-y divide-[var(--landing-rule)] sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        {landingSpecs.map((item, index) => (
          <div
            key={item.id}
            className="flex flex-col items-start py-6 text-left sm:pr-6 lg:px-6 lg:first:pl-0 lg:last:pr-0"
          >
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[var(--landing-ink-muted)]">
              <span className="landing-numeral text-[11px]">0{index + 1}</span>
              <span>{item.label}</span>
            </div>
            <p className="text-base font-semibold tracking-[-0.02em] text-[var(--landing-ink)]">
              {item.value}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--landing-ink-muted)]">
              {item.detail}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
