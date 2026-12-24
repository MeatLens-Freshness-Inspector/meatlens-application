import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { test } from "node:test";
import {
  HistoryMockScene,
  InspectMockScene,
  MessagesMockScene,
  ProfileMockScene,
  SafetyMockScene,
  TutorialAppShell,
  tutorialDefinitions,
} from "../../../src/features/tutorials";

const testDir = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(testDir, "../../..");
const tutorialUiDir = path.join(frontendRoot, "src/features/tutorials/ui");

const LEGACY_STYLE_PATTERNS: ReadonlyArray<{ label: string; pattern: RegExp }> = [
  { label: "legacy rounded-2xl card radius", pattern: /\brounded-2xl\b/ },
  { label: "legacy translucent card surface (bg-card/90|92)", pattern: /\bbg-card\/9[02]\b/ },
  { label: "legacy translucent background (bg-background/50|60|70|85)", pattern: /\bbg-background\/(?:50|60|70|85)\b/ },
  { label: "legacy raw hsl wrapper background", pattern: /bg-\[hsl\(var\(--(?:background|primary|warning)\)/ },
  { label: "legacy font-display class", pattern: /\bfont-display\b/ },
  { label: "legacy glowing hotspot shadow", pattern: /shadow-\[0_0_0_6px_/ },
  { label: "legacy uppercase tracking-widest label", pattern: /\buppercase\s+tracking-(?:wider|widest)\b/ },
];

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

test("all tutorial UI files strictly exclude legacy pre-redesign classes", () => {
  const violations: string[] = [];

  for (const filePath of walkFiles(tutorialUiDir)) {
    const relPath = path.relative(frontendRoot, filePath).replaceAll("\\", "/");
    const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);

    lines.forEach((line, index) => {
      for (const { label, pattern } of LEGACY_STYLE_PATTERNS) {
        if (pattern.test(line)) {
          violations.push(`${relPath}:${index + 1}: ${label}`);
        }
      }
    });
  }

  assert.deepEqual(violations, []);
});

test("TutorialAppShell strictly mirrors BottomNav active pill and flat header", () => {
  const markup = renderToStaticMarkup(
    <TutorialAppShell activeTab="inspect" title="Inspect" subtitle="Capture and assess a meat sample">
      <div />
    </TutorialAppShell>,
  );

  assert.match(markup, /bg-primary\/12/, "active tab should render BottomNav pill indicator");
  assert.match(markup, /border-t border-border bg-card\/95/, "bottom nav should match BottomNav surface");
  assert.match(markup, /border-b border-border bg-background/, "header should use flat app header surface");
  assert.match(markup, /stroke-width="2\.25"/, "active icon should use BottomNav active stroke width");
  assert.match(markup, /stroke-width="1\.75"/, "inactive icon should use BottomNav inactive stroke width");
});

test("every tutorial mock scene matches real app copy and flat card structure", () => {
  const safety = renderToStaticMarkup(
    <SafetyMockScene step={tutorialDefinitions.safety[0]} onAdvance={() => {}} />,
  );
  assert.match(safety, /border-warning\/30 bg-warning\/10/);
  assert.match(safety, /Official protocol still applies/);

  const profile = renderToStaticMarkup(
    <ProfileMockScene step={tutorialDefinitions.profile[0]} onAdvance={() => {}} />,
  );
  assert.match(profile, /My Profile/);
  assert.match(profile, /Detailed Information/);
  assert.match(profile, /Replay Full Tutorial/);
  assert.match(profile, /Open Help Tutorials/);

  const inspectCapture = renderToStaticMarkup(
    <InspectMockScene
      step={tutorialDefinitions.inspect.find((s) => s.id === "inspect-capture")!}
      onAdvance={() => {}}
    />,
  );
  assert.match(inspectCapture, /Capture and assess a meat sample/);
  assert.match(inspectCapture, /Before you scan/);
  assert.match(inspectCapture, /Capture Station/);
  assert.match(inspectCapture, /Checks freshness after capture\./);

  const inspectAnalysis = renderToStaticMarkup(
    <InspectMockScene
      step={tutorialDefinitions.inspect.find((s) => s.id === "inspect-save")!}
      onAdvance={() => {}}
    />,
  );
  assert.match(inspectAnalysis, /Analysis Output/);
  assert.match(inspectAnalysis, /Save Record/);
  assert.match(inspectAnalysis, /Dispute result/);

  const historyList = renderToStaticMarkup(
    <HistoryMockScene step={tutorialDefinitions.history[0]} onAdvance={() => {}} />,
  );
  assert.match(historyList, /Open a saved inspection to review its result\./);
  assert.match(historyList, /Saved without running freshness analysis\./);
  assert.match(historyList, /Export all inspections as PDF/);

  const messagesDirectory = renderToStaticMarkup(
    <MessagesMockScene step={tutorialDefinitions.messages[0]} onAdvance={() => {}} />,
  );
  assert.match(messagesDirectory, /People you can message/);
  assert.match(messagesDirectory, /Refresh contacts/);
  assert.match(messagesDirectory, /Find a person by name/);

  const messagesThread = renderToStaticMarkup(
    <MessagesMockScene step={tutorialDefinitions.messages[1]} onAdvance={() => {}} />,
  );
  assert.match(messagesThread, /role="status"/);
  assert.match(messagesThread, /bg-fresh/);
  assert.match(messagesThread, /Send the first message to start this thread\./);
  assert.match(messagesThread, /Type your message/);
});
