import { useEffect, useRef, useState } from "react";
import { Button } from "@/shared/ui";
import { AlertTriangle, Check, Play } from "lucide-react";
import { landingMockSamples } from "../lib/landing-data";

const pipelineStages = [
  "Pre-scan checklist",
  "ROI segmentation (224 × 224)",
  "MobileNetV3Small inference",
  "Advisory classification",
];

function getMeatTypeLabel(meatType: string): string {
  return meatType.charAt(0).toUpperCase() + meatType.slice(1);
}

export function Simulator() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [protocolFailed, setProtocolFailed] = useState(false);
  const [activeStage, setActiveStage] = useState<number | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
    };
  }, []);

  const activeSample = landingMockSamples[selectedIdx];
  const isRunning = activeStage !== null;

  const stopRun = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setActiveStage(null);
  };

  const handleReplay = () => {
    if (isRunning) return;

    const maxStage = protocolFailed ? 0 : pipelineStages.length - 1;
    setActiveStage(0);

    if (maxStage === 0) {
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setActiveStage(null);
      }, 650);
      return;
    }

    let step = 0;
    timerRef.current = window.setInterval(() => {
      step += 1;
      if (step <= maxStage) {
        setActiveStage(step);
        return;
      }
      stopRun();
    }, 450);
  };

  const displayResult = protocolFailed
    ? {
        classification: "Spoiled",
        confidence: 100,
        decisionSource: "Pre-scan protocol rule",
        accentHex: "#b42318",
        summary:
          "Expired certificate or failed storage, lighting, or cleanliness check. AI analysis was skipped.",
      }
    : {
        classification: activeSample.type,
        confidence: activeSample.conf,
        decisionSource: "On-device model (illustrative)",
        accentHex: activeSample.accentHex,
        summary: activeSample.text,
      };

  return (
    <aside
      aria-label="Decision rule preview"
      className="w-full border border-[var(--landing-ink)] bg-[var(--landing-surface)] text-left"
    >
      <div className="flex items-center justify-between gap-4 border-b border-[var(--landing-rule)] px-5 py-3.5">
        <span className="text-xs font-semibold text-[var(--landing-ink)]">
          Decision rule preview
        </span>
        <span className="text-xs text-[var(--landing-ink-muted)]">
          Illustrative samples
        </span>
      </div>

      <div className="divide-y divide-[var(--landing-rule)]">
        <div className="px-5 py-4">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-[var(--landing-ink-muted)]">
              01. Sample preset
            </span>
            <span className="text-xs font-medium text-[var(--landing-ink)]">
              {getMeatTypeLabel(activeSample.meatType)} · {activeSample.label}
            </span>
          </div>

          <div className="grid grid-cols-2 border-l border-t border-[var(--landing-rule)]">
            {landingMockSamples.map((sample, index) => {
              const selected = selectedIdx === index;
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    stopRun();
                    setSelectedIdx(index);
                  }}
                  aria-pressed={selected}
                  className={`border-b border-r border-[var(--landing-rule)] px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                    selected
                      ? "bg-[var(--landing-ink)] text-white"
                      : "bg-[var(--landing-surface)] text-[var(--landing-ink)] hover:bg-[var(--landing-surface-muted)]"
                  }`}
                >
                  <span className="block font-semibold">{sample.type}</span>
                  <span
                    className={`mt-0.5 block text-[11px] ${
                      selected ? "text-white/75" : "text-[var(--landing-ink-muted)]"
                    }`}
                  >
                    {getMeatTypeLabel(sample.meatType)}
                  </span>
                </button>
              );
            })}
          </div>

          {activeSample.scopeLabel && !protocolFailed && (
            <div className="mt-3 flex items-start gap-2 border-l-2 border-[var(--landing-status-warn)] bg-[var(--landing-surface-muted)] px-3 py-2 text-xs text-[var(--landing-ink)]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--landing-status-warn)]" />
              <span>{activeSample.scopeLabel}</span>
            </div>
          )}
        </div>

        <div className="px-5 py-4">
          <p className="mb-3 text-xs font-medium text-[var(--landing-ink-muted)]">
            02. Pre-scan safety gate
          </p>
          <label className="flex cursor-pointer items-start gap-3 text-sm text-[var(--landing-ink)]">
            <span className="relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
              <input
                type="checkbox"
                checked={protocolFailed}
                onChange={(event) => {
                  stopRun();
                  setProtocolFailed(event.target.checked);
                }}
                className="h-4 w-4 cursor-pointer appearance-none rounded-none border border-[var(--landing-ink-muted)] bg-[var(--landing-surface)] transition-colors checked:border-[#218c5a] checked:bg-[#218c5a]"
              />
              {protocolFailed && (
                <Check
                  aria-hidden="true"
                  className="pointer-events-none absolute h-3 w-3 stroke-[2.5] text-white"
                />
              )}
            </span>
            <span>
              <span className="font-medium">
                Simulate failed pre-scan check
              </span>
              <span className="mt-0.5 block text-xs leading-relaxed text-[var(--landing-ink-muted)]">
                Expired certificate, improper storage, altered lighting, or
                unclean stall area overrides AI scoring.
              </span>
            </span>
          </label>
        </div>

        <div className="px-5 py-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[var(--landing-ink-muted)]">
              03. Pipeline stages
            </span>
            <Button
              id="btn-simulator-scan"
              type="button"
              variant="outline"
              size="sm"
              onClick={handleReplay}
              disabled={isRunning}
              className="h-8 gap-1.5 rounded-none border-[var(--landing-rule)] bg-[var(--landing-surface)] px-3 text-xs font-medium text-[var(--landing-ink)] shadow-none hover:bg-[var(--landing-surface-muted)]"
            >
              <Play className="h-3 w-3" />
              {isRunning ? "Running" : "Run preview"}
            </Button>
          </div>

          <ol className="divide-y divide-[var(--landing-rule)] border-y border-[var(--landing-rule)]">
            {pipelineStages.map((stage, index) => {
              const skipped = protocolFailed && index > 0;
              const current = activeStage === index;
              const completed =
                !skipped &&
                (activeStage === null ? true : activeStage > index);

              return (
                <li
                  key={stage}
                  className={`flex items-center justify-between gap-3 py-2 text-xs ${
                    current
                      ? "font-semibold text-[var(--landing-accent)]"
                      : skipped
                        ? "text-[var(--landing-ink-muted)] line-through"
                        : "text-[var(--landing-ink)]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="landing-numeral text-[11px] text-[var(--landing-ink-muted)]">
                      0{index + 1}
                    </span>
                    <span>{stage}</span>
                  </span>
                  <span className="text-[11px] text-[var(--landing-ink-muted)]">
                    {skipped ? (
                      "Skipped"
                    ) : current ? (
                      "Active"
                    ) : completed ? (
                      <Check className="h-3.5 w-3.5 text-[var(--landing-accent)]" />
                    ) : (
                      "Pending"
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        <div
          className="bg-[var(--landing-surface-muted)] px-5 py-5"
          aria-live="polite"
        >
          <div
            className="border-l-4 pl-4"
            style={{ borderColor: displayResult.accentHex }}
          >
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[var(--landing-ink-muted)]">
                  {displayResult.decisionSource}
                </p>
                <p
                  className="mt-1 text-2xl font-semibold tracking-[-0.03em]"
                  style={{ color: displayResult.accentHex }}
                >
                  {displayResult.classification}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-medium text-[var(--landing-ink-muted)]">
                  Score
                </p>
                <p
                  className="landing-numeral text-3xl font-semibold leading-none"
                  style={{ color: displayResult.accentHex }}
                >
                  {displayResult.confidence}%
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[var(--landing-ink)]">
              {displayResult.summary}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
