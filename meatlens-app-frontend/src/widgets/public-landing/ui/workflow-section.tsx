import { landingWorkflow } from "../lib/landing-data";

export function WorkflowSection() {
  return (
    <section
      id="workflow"
      className="border-b border-[var(--landing-rule)] bg-[var(--landing-surface)] py-16 lg:py-24"
    >
      <div className="landing-container">
        <div className="mb-10 grid gap-4 md:grid-cols-[minmax(0,0.45fr)_minmax(0,0.55fr)] md:items-end">
          <h2 className="text-left text-3xl font-semibold tracking-[-0.04em] text-[var(--landing-ink)] sm:text-4xl">
            Inspection workflow
          </h2>
          <p className="max-w-lg text-left text-sm leading-relaxed text-[var(--landing-ink-muted)] sm:text-base">
            Every sample passes through a fixed four-step record sequence so
            stall compliance checks remain consistent across shifts and devices.
          </p>
        </div>

        <ol className="grid grid-cols-1 divide-y divide-[var(--landing-rule)] border-y border-[var(--landing-rule)] sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {landingWorkflow.map((step) => (
            <li
              key={step.title}
              className="group flex flex-col items-start py-7 text-left transition-colors sm:odd:pr-8 sm:even:pl-8 lg:px-7 lg:py-8 lg:first:pl-0 lg:last:pr-0"
            >
              <div className="mb-8 flex w-full items-start justify-between gap-4">
                <span className="landing-numeral text-5xl font-semibold leading-none text-[var(--landing-ink)] transition-colors group-hover:text-[var(--landing-accent)]">
                  {step.index}
                </span>
                <step.icon
                  aria-hidden="true"
                  className="mt-1 h-5 w-5 shrink-0 text-[var(--landing-accent)]"
                />
              </div>
              <h3 className="mb-2 text-lg font-semibold tracking-[-0.02em] text-[var(--landing-ink)]">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--landing-ink-muted)]">
                {step.desc}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
