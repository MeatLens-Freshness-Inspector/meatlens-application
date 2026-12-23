import { useCountUp } from "../model/use-count-up";

type AnimatedStatProps = {
  label: string;
  rawValue: number;
  suffix?: string;
};

export function AnimatedStat({ rawValue, suffix = "", label }: AnimatedStatProps) {
  const { value, ref } = useCountUp(rawValue);

  return (
    <div ref={ref} className="flex flex-col items-start text-left">
      <div className="landing-numeral text-3xl font-semibold leading-none text-[var(--landing-ink)] sm:text-4xl">
        {value.toLocaleString()}
        {suffix}
      </div>
      <div className="mt-2.5 text-left text-xs font-medium text-[var(--landing-ink-muted)]">
        {label}
      </div>
    </div>
  );
}
