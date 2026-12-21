import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  History,
  Info,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
  Zap,
} from "lucide-react";
import type {
  LandingFeature,
  LandingMockSample,
  LandingSpecItem,
  LandingWorkflowStep,
} from "../model/types";
import { getMeatTypeScopeLabel } from "@/entities/inspection";

export const landingSpecs: LandingSpecItem[] = [
  {
    id: "scope",
    label: "Validated scope",
    value: "Pork",
    detail: "Other meat types carry future-validation notice",
  },
  {
    id: "model",
    label: "Model backbone",
    value: "MobileNetV3Small",
    detail: "CNN-only HSV/LAB segmented ROI pipeline",
  },
  {
    id: "input",
    label: "Runtime input",
    value: "224 × 224 RGB",
    detail: "Executed locally via ONNX Runtime Web",
  },
  {
    id: "classes",
    label: "Output classes",
    value: "Fresh · Not fresh · Spoiled",
    detail: "Advisory visual freshness indicators",
  },
];

export const landingFeatures: LandingFeature[] = [
  {
    icon: WifiOff,
    index: "01",
    tag: "Offline runtime",
    title: "On-device analysis without connectivity",
    desc: "Runs MobileNetV3Small inference directly on the device using ONNX Runtime Web. Records store locally and sync when network access returns.",
  },
  {
    icon: ShieldAlert,
    index: "02",
    tag: "Safety gate",
    title: "Pre-scan protocol overrides AI output",
    desc: "An expired meat inspection certificate or failed storage, lighting, or area-cleanliness check automatically flags the sample as Spoiled before AI runs.",
  },
  {
    icon: History,
    index: "03",
    tag: "Traceability",
    title: "Searchable inspection history",
    desc: "Logs freshness category, confidence score, stall number, notes, and timestamps with handling governed by the Philippine Data Privacy Act of 2012.",
  },
  {
    icon: Info,
    index: "04",
    tag: "Scope boundary",
    title: "Decision support, not certification",
    desc: "Visual freshness checks cannot detect pathogens, chemical adulteration, or disease. Final decisions remain with licensed veterinary and market authorities.",
  },
];

export const landingWorkflow: LandingWorkflowStep[] = [
  {
    icon: ClipboardCheck,
    index: "01",
    title: "Pre-scan",
    desc: "Verify stall number, inspection certificate expiry, storage, lighting color, and area cleanliness.",
  },
  {
    icon: Camera,
    index: "02",
    title: "Capture",
    desc: "Take or upload a clear photo of the pork sample under neutral market lighting.",
  },
  {
    icon: Cpu,
    index: "03",
    title: "Analyze",
    desc: "Run the on-device 224 × 224 MobileNetV3Small model, or stop early if a pre-scan rule fails.",
  },
  {
    icon: CheckCircle2,
    index: "04",
    title: "Record",
    desc: "Save the advisory classification, confidence score, and inspector notes to history.",
  },
];

export const landingMockSamples: LandingMockSample[] = [
  {
    id: "fresh",
    label: "Standard Pork Cut",
    meatType: "pork",
    scopeLabel: getMeatTypeScopeLabel("pork"),
    type: "Fresh",
    color: "bg-fresh",
    border: "border-fresh/50",
    textCol: "text-fresh",
    accentHex: "#218c5a",
    conf: 94,
    icon: ShieldCheck,
    text: "Visual indicators within fresh range",
  },
  {
    id: "acceptable",
    label: "Beef Sample",
    meatType: "beef",
    scopeLabel: getMeatTypeScopeLabel("beef"),
    type: "Acceptable",
    color: "bg-acceptable",
    border: "border-acceptable/50",
    textCol: "text-acceptable",
    accentHex: "#2a7d6d",
    conf: 78,
    icon: CheckCircle2,
    text: "Minor color variation; monitor display window",
  },
  {
    id: "warning",
    label: "Poultry Sample",
    meatType: "chicken",
    scopeLabel: getMeatTypeScopeLabel("chicken"),
    type: "Warning",
    color: "bg-warning",
    border: "border-warning/50",
    textCol: "text-warning",
    accentHex: "#a65c00",
    conf: 45,
    icon: Zap,
    text: "Requires manual inspector attention",
  },
  {
    id: "spoiled",
    label: "Other Meat Sample",
    meatType: "other",
    scopeLabel: getMeatTypeScopeLabel("other"),
    type: "Spoiled",
    color: "bg-spoiled",
    border: "border-spoiled/50",
    textCol: "text-spoiled",
    accentHex: "#b42318",
    conf: 12,
    icon: AlertTriangle,
    text: "Spoilage indicators detected; do not rely solely on AI",
  },
];
