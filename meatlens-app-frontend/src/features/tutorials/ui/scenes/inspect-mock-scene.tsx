import React from "react";
import { ArrowRight, Camera, CheckCircle2, ChevronDown, ChevronUp, Info, MapPin, Save, Scale, ScanLine, ShieldAlert, TestTube2 } from "lucide-react";
import { tutorialFixtures } from "../../model/tutorial-fixtures";
import type { TutorialStepDefinition } from "../../model/inspection-tutorial";
import { MockHotspot } from "../mock-hotspot";
import { TutorialAppShell } from "../tutorial-app-shell";
import { Button } from "@/shared/ui";

interface InspectMockSceneProps {
  step: TutorialStepDefinition;
  onAdvance: () => void;
}

export function InspectMockScene({ step, onAdvance }: InspectMockSceneProps) {
  const fixture = tutorialFixtures.inspect;
  const isMode = step.id === "inspect-mode";
  const isScope = step.id === "inspect-scope";
  const isMarket = step.id === "inspect-market";
  const isPreScan = step.id === "inspect-prescan";
  const isCapture = step.id === "inspect-capture";
  const isSave = step.id === "inspect-save";
  const isDispute = step.id === "inspect-dispute";
  const hasCapture = isCapture || isSave || isDispute;
  const hasAnalysis = isSave || isDispute;

  return (
    <TutorialAppShell activeTab="inspect" title="Inspect" subtitle="Capture and assess a meat sample">
      <div className="flex flex-col gap-2.5 p-3">
        {/* Mirrors InspectHeroSection location badge & status summary */}
        <section className="rounded-xl border border-border bg-card p-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5 rounded-lg border border-border bg-surface-elevated px-2 py-1">
              <MapPin className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate text-[10px] font-medium text-foreground">{fixture.locationLabel}</span>
            </div>
            <span className="shrink-0 rounded-md border border-border bg-secondary px-1.5 py-0.5 text-[9px] font-medium text-muted-foreground">
              {hasAnalysis ? "Ready" : hasCapture ? "Captured" : fixture.captureStatus}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-2 divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface-elevated">
            <div className="px-2 py-1.5">
              <p className="text-[9px] font-medium text-muted-foreground">GPS status</p>
              <p className="mt-0.5 truncate text-[10px] font-semibold text-foreground">{fixture.gpsStatus}</p>
            </div>
            <div className="border-l border-border !border-t-0 px-2 py-1.5">
              <p className="text-[9px] font-medium text-muted-foreground">Confidence</p>
              <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-fresh">{hasAnalysis ? "94%" : fixture.confidenceLabel}</p>
            </div>
          </div>
        </section>

        {/* Mirrors InspectScopeReminder */}
        <MockHotspot active={isScope} onAdvance={onAdvance} label="Tap here" ariaLabel={step.hotspotLabel}>
          <section className="rounded-xl border border-border bg-card px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <p className="text-xs font-medium text-foreground">{fixture.scopeTitle}</p>
              </div>
              {isScope ? (
                <ChevronUp className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
            </div>
            {isScope ? (
              <div className="mt-2 border-t border-border pt-2">
                <p className="text-[10px] leading-relaxed text-muted-foreground">
                  Pork samples only. Screening support, not diagnosis. Final decision remains with the inspector.
                </p>
                <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium text-primary">
                  {fixture.scopeCtaLabel}
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </p>
              </div>
            ) : (
              <p className="mt-1 text-[9px] text-muted-foreground">Show scope reminder details</p>
            )}
          </section>
        </MockHotspot>

        {/* Mirrors InspectPreScanSection */}
        <MockHotspot active={isPreScan} onAdvance={onAdvance} label="Tap here" ariaLabel={step.hotspotLabel}>
          <section className="rounded-xl border border-border bg-card p-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <p className="text-xs font-semibold text-foreground">Before you scan</p>
                </div>
                <p className="mt-0.5 text-[9px] leading-relaxed text-muted-foreground">
                  Pre-Scan Safety Protocol · Complete before opening the camera.
                </p>
              </div>
              <span className="rounded-md border border-border bg-secondary px-1.5 py-0.5 text-[9px] font-medium text-muted-foreground">
                {fixture.preScanStatus}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5 text-[9px]">
              <div className="rounded-lg border border-input bg-background px-2 py-1.5 font-medium text-foreground">
                Stall Number<br /><span className="font-normal text-muted-foreground">e.g. 12-A</span>
              </div>
              <div className="rounded-lg border border-input bg-background px-2 py-1.5 font-medium text-foreground">
                Certificate Proof<br /><span className="font-normal text-muted-foreground">Required reference</span>
              </div>
              <div className="rounded-lg border border-input bg-background px-2 py-1.5 font-medium text-foreground">
                Meat Expiry Date<br /><span className="font-normal text-muted-foreground">Select date</span>
              </div>
              <div className="rounded-lg border border-input bg-background px-2 py-1.5 font-medium text-foreground">
                Storage Correct<br /><span className="font-normal text-muted-foreground">Yes / No</span>
              </div>
              <div className="rounded-lg border border-input bg-background px-2 py-1.5 font-medium text-foreground">
                Light Color Correct<br /><span className="font-normal text-muted-foreground">Yes / No</span>
              </div>
              <div className="rounded-lg border border-input bg-background px-2 py-1.5 font-medium text-foreground">
                Area Clean<br /><span className="font-normal text-muted-foreground">Yes / No</span>
              </div>
            </div>
          </section>
        </MockHotspot>

        <section className="rounded-xl border border-border bg-card p-2.5">
          <div className="mb-2 flex items-center gap-1.5"><TestTube2 className="h-3.5 w-3.5 text-muted-foreground" /><p className="text-[10px] font-semibold text-foreground">Capture Station</p></div>
          <MockHotspot active={isMode} onAdvance={onAdvance} label="Tap here" ariaLabel={step.hotspotLabel}>
            <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-primary/50 bg-[hsl(var(--primary)/0.08)] px-2 py-2">
              <div className="min-w-0"><p className="text-[8px] uppercase tracking-widest text-muted-foreground">Capture mode</p><p className="text-[10px] font-semibold">Analyze sample</p><p className="text-[8px] text-muted-foreground">The camera opens ready to check freshness.</p></div>
              <div className="shrink-0 rounded-lg border border-input bg-background px-2 py-2 text-[8px] font-semibold">Take photo only</div>
            </div>
          </MockHotspot>
          <MockHotspot active={isMarket} onAdvance={onAdvance} label={isMarket ? "Choose market" : "Tap here"} ariaLabel={step.hotspotLabel}>
            <div className="rounded-xl border border-input bg-background/60 p-2"><div className="flex items-center justify-between"><p className="text-[8px] uppercase tracking-widest text-muted-foreground">Location Selection</p>{isMarket && <span className="rounded-full border border-primary/50 bg-[hsl(var(--primary)/0.14)] px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-primary">Choose market</span>}</div><div data-tutorial-market-selector role="combobox" aria-label="Select market location" className={`mt-1 flex min-h-10 items-center justify-between rounded-lg border px-2 ${isMarket ? "border-primary/70 bg-[hsl(var(--primary)/0.12)]" : "border-input"}`}><span className="flex items-center gap-1.5"><MapPin className="h-3 w-3 shrink-0 text-muted-foreground" /><span className="flex flex-col text-left"><span className="text-[8px] uppercase tracking-wider text-muted-foreground">Select market location</span><span className="text-[9px] font-medium text-foreground">{fixture.locationLabel}</span></span></span><ChevronDown className="h-3 w-3 shrink-0 text-muted-foreground" /></div><p className="mt-1 text-[8px] text-muted-foreground">Manual location is saved; {fixture.gpsStatus.toLowerCase()}.</p></div>
          </MockHotspot>
          {!isPreScan && !isScope && <MockHotspot active={isCapture} onAdvance={onAdvance} label="Tap here" ariaLabel={step.hotspotLabel}><div className="mt-2 flex aspect-[4/3] flex-col items-center justify-center rounded-xl border border-dashed border-border/70 bg-background/50">{hasCapture ? <div className="flex h-full w-full flex-col items-center justify-center rounded-xl bg-gradient-to-br from-rose-900/30 via-amber-900/20 to-rose-800/30"><CheckCircle2 className="h-7 w-7 text-fresh" /><span className="mt-1 text-[8px] text-white/60">Tutorial sample captured</span></div> : <><Camera className="h-6 w-6 text-muted-foreground/40" /><p className="mt-1 text-[9px] text-muted-foreground/40">Open camera</p></>}</div></MockHotspot>}
          {isCapture && <div data-tutorial-analysis-handoff className="mt-2 flex items-center gap-2 rounded-xl border border-primary/30 bg-[hsl(var(--primary)/0.08)] px-3 py-2"><ScanLine className="h-4 w-4 text-primary" /><div><p className="text-[9px] font-semibold">Analysis starts automatically</p><p className="mt-0.5 text-[8px] text-muted-foreground">After you accept the photo, MeatLens checks the sample for you.</p></div></div>}
          {isCapture && <p className="mt-2 text-[8px] text-muted-foreground">Model status: {fixture.modelStatus}</p>}
        </section>

        {hasAnalysis && <section className="rounded-2xl border border-border/70 bg-card/90 p-3"><div className="flex items-center justify-between"><p className="font-display text-[9px] uppercase tracking-wider text-muted-foreground">Analysis Output</p><span className="rounded-md border border-fresh/40 bg-fresh/20 px-1.5 py-0.5 font-display text-[9px] font-semibold text-fresh">Fresh</span></div><div className="mt-2 flex items-center gap-1.5"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary"><div className="h-full w-[94%] rounded-full bg-fresh" /></div><span className="font-display text-[10px] font-bold text-fresh">94%</span></div><p className="mt-1.5 text-[9px] leading-relaxed text-muted-foreground">Sample exhibits consistent coloration and firm texture indicative of fresh pork.</p></section>}
        {isSave && <MockHotspot active onAdvance={onAdvance} label="Tap here" ariaLabel={step.hotspotLabel}><div className="flex h-9 items-center justify-center gap-1.5 rounded-xl bg-primary font-display text-[10px] font-semibold uppercase tracking-wider text-primary-foreground"><Save className="h-3.5 w-3.5" />Save Record</div></MockHotspot>}
        {isSave && <section data-tutorial-dispute-state="before-save" className="rounded-2xl border border-primary/25 bg-[hsl(var(--primary)/0.05)] p-3"><div className="flex items-start justify-between gap-2"><div><p className="flex items-center gap-1.5 text-[9px] font-display uppercase tracking-wider text-primary"><Scale className="h-3.5 w-3.5" />Dispute result</p><p className="mt-1 text-[8px] leading-relaxed text-muted-foreground">Save the inspection first to dispute this result.</p></div><Button type="button" size="sm" variant="outline" disabled>Dispute result</Button></div></section>}
        {isDispute && <section data-tutorial-dispute-state="after-save" className="rounded-2xl border border-primary/25 bg-[hsl(var(--primary)/0.05)] p-3"><div className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 text-fresh" /><div><p className="text-[9px] font-display uppercase tracking-wider text-primary">Saved inspection</p><p className="mt-1 text-[8px] leading-relaxed text-muted-foreground">The result is stored in your inspection history and ready to dispute if needed.</p></div></div><MockHotspot active onAdvance={onAdvance} label="Tap here" ariaLabel={step.hotspotLabel} className="mt-3"><div className="flex h-9 items-center justify-center gap-1.5 rounded-xl border border-primary/50 bg-[hsl(var(--primary)/0.12)] font-display text-[10px] font-semibold uppercase tracking-wider text-primary"><Scale className="h-3.5 w-3.5" />Dispute result</div></MockHotspot></section>}
      </div>
    </TutorialAppShell>
  );
}
