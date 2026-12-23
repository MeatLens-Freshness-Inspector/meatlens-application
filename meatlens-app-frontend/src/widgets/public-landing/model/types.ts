import type { LucideIcon } from "lucide-react";
import type { MeatType } from "@/entities/inspection";

export type AnimatedStatData = {
  label: string;
  rawValue: number;
  suffix?: string;
};

export type LandingSpecItem = {
  id: string;
  label: string;
  value: string;
  detail: string;
};

export type LandingFeature = {
  desc: string;
  icon: LucideIcon;
  index: string;
  tag: string;
  title: string;
};

export type LandingWorkflowStep = {
  desc: string;
  icon: LucideIcon;
  index: string;
  title: string;
};

export type LandingMockSample = {
  accentHex: string;
  border: string;
  color: string;
  conf: number;
  icon: LucideIcon;
  id: string;
  label: string;
  meatType: MeatType;
  scopeLabel: string | null;
  text: string;
  textCol: string;
  type: string;
};
