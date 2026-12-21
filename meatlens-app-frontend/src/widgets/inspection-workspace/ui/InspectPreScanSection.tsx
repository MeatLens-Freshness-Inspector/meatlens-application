import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, ShieldAlert } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { Input } from "@/shared/ui";
import { Label } from "@/shared/ui";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { isCertificateExpired, type InspectionPreScanForm } from "@/entities/inspection";

type InspectPreScanSectionProps = {
  form: InspectionPreScanForm;
  isBypassed: boolean;
  isChecklistComplete: boolean;
  isLocked: boolean;
  onFieldChange: (field: keyof InspectionPreScanForm, value: string) => void;
};

type RadioFieldProps = {
  label: string;
  field: keyof InspectionPreScanForm;
  value: string;
  disabled: boolean;
  onFieldChange: (field: keyof InspectionPreScanForm, value: string) => void;
};

const RADIO_OPTIONS = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
] as const;

function RadioField({
  label,
  field,
  value,
  disabled,
  onFieldChange,
}: RadioFieldProps) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-xs font-medium text-foreground">
        {label}
      </legend>
      <RadioGroup
        value={value}
        disabled={disabled}
        aria-label={label}
        onValueChange={(nextValue) => onFieldChange(field, nextValue)}
        className="grid grid-cols-1 gap-2 sm:grid-cols-2"
      >
        {RADIO_OPTIONS.map((option) => {
          const id = `${field}-${option.value}`;
          const isSelected = value === option.value;

          return (
            <Label
              key={option.value}
              htmlFor={id}
              className={cn(
                "flex min-h-10 cursor-pointer touch-manipulation items-center gap-2.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
                isSelected
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-input bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                disabled && "cursor-not-allowed opacity-60",
              )}
            >
              <RadioGroupItem
                id={id}
                value={option.value}
                aria-label={`${label}: ${option.label}`}
                className="h-4 w-4 shrink-0"
              />
              <span>{option.label}</span>
            </Label>
          );
        })}
      </RadioGroup>
    </fieldset>
  );
}

export function InspectPreScanSection({
  form,
  isBypassed,
  isChecklistComplete,
  isLocked,
  onFieldChange,
}: InspectPreScanSectionProps) {
  const areInputsDisabled = isLocked || isBypassed;
  const certificateExpired = isCertificateExpired(form.meatExpiryDate);
  const [isExpanded, setIsExpanded] = useState(!isChecklistComplete);

  useEffect(() => {
    setIsExpanded(!isChecklistComplete);
  }, [isChecklistComplete]);

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <ShieldAlert className="h-4 w-4 text-muted-foreground" />
            Before you scan
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Check the stall details and safety conditions before taking a photo. Any safety answer marked
            <span className="font-semibold text-foreground"> No </span>
            skips AI analysis and records the inspection as spoiled.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "rounded-md border px-2 py-0.5 text-xs font-medium",
              isChecklistComplete
                ? "border-fresh/30 bg-fresh/10 text-fresh"
                : "border-border bg-secondary text-muted-foreground",
            )}
          >
            {isBypassed ? "Developer bypass" : isChecklistComplete ? "Complete" : "Required"}
          </span>
          {(isChecklistComplete || isBypassed) && (
            <button
              type="button"
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
              aria-controls="inspect-pre-scan-fields"
              aria-expanded={isExpanded}
              onClick={() => setIsExpanded((expanded) => !expanded)}
            >
              {isExpanded ? "Hide checklist" : "Review checklist"}
              {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>
      </div>

      {certificateExpired && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
        >
          Certificate is expired. Any captured meat will be automatically classified as
          spoiled, and AI analysis will be skipped.
        </div>
      )}

      {isExpanded && (
        <div id="inspect-pre-scan-fields" className="mt-4 border-t border-border pt-4">
          {isBypassed && (
            <div className="mb-4 rounded-lg border border-warning/30 bg-warning/10 px-3.5 py-2.5 text-xs text-foreground">
              Developer bypass active. Pre-scan answers are optional for this session.
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <Label
            htmlFor="stall-number"
            className="text-xs font-medium text-foreground"
          >
            Stall Number
          </Label>
          <Input
            id="stall-number"
            aria-label="Stall Number"
            value={form.stallNumber}
            disabled={areInputsDisabled}
            onChange={(event) => onFieldChange("stallNumber", event.target.value)}
            className="h-10 rounded-lg"
            placeholder="e.g. 12-A"
          />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="certificate-proof"
            className="text-xs font-medium text-foreground"
          >
            Meat Inspection Certificate Proof
          </Label>
          <Input
            id="certificate-proof"
            aria-label="Meat Inspection Certificate Proof"
            value={form.meatInspectionCertificateProof}
            disabled={areInputsDisabled}
            onChange={(event) =>
              onFieldChange("meatInspectionCertificateProof", event.target.value)
            }
            className="h-10 rounded-lg"
            placeholder="Certificate number or proof reference"
          />
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="meat-expiry-date"
            className="text-xs font-medium text-foreground"
          >
            Meat Expiry Date
          </Label>
          <Input
            id="meat-expiry-date"
            aria-label="Meat Expiry Date"
            type="date"
            value={form.meatExpiryDate}
            disabled={areInputsDisabled}
            onChange={(event) => onFieldChange("meatExpiryDate", event.target.value)}
            className="h-10 rounded-lg"
          />
        </div>

        <RadioField
          label="Storage Correct"
          field="storageCorrect"
          value={form.storageCorrect}
          disabled={areInputsDisabled}
          onFieldChange={onFieldChange}
        />

        <RadioField
          label="Light Color Correct"
          field="lightColorCorrect"
          value={form.lightColorCorrect}
          disabled={areInputsDisabled}
          onFieldChange={onFieldChange}
        />

        {!isBypassed && form.lightColorCorrect === "no" && (
          <div className="space-y-1.5">
            <Label
              htmlFor="light-color-observed"
              className="text-xs font-medium text-foreground"
            >
              What Color?
            </Label>
            <Input
              id="light-color-observed"
              aria-label="What Color?"
              value={form.lightColorObserved}
              disabled={areInputsDisabled}
              onChange={(event) => onFieldChange("lightColorObserved", event.target.value)}
              className="h-10 rounded-lg"
              placeholder="Describe the observed light color"
            />
          </div>
        )}

        <RadioField
          label="Area Clean"
          field="areaClean"
          value={form.areaClean}
          disabled={areInputsDisabled}
          onFieldChange={onFieldChange}
        />
          </div>
        </div>
      )}
    </section>
  );
}
