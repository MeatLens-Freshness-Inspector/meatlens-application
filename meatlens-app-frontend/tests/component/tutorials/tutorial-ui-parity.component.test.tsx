import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { JSDOM } from "jsdom";
import { MemoryRouter } from "react-router-dom";
import { test } from "node:test";

// Ensure automatic-JSX components render cleanly under tsx's classic transform.
(globalThis as { React?: typeof React }).React = React;
import {
  firstRunOnboardingSteps,
  MockHotspot,
  MockPhoneFrame,
  TutorialAppShell,
  tutorialDefinitions,
} from "../../../src/features/tutorials";
import { scrollHotspotIntoView } from "../../../src/features/tutorials/ui/mock-hotspot";
import { renderRealTutorialScene } from "../../../src/widgets/tutorial-scenes";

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

function renderWithRouter(node: React.ReactNode): string {
  return renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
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

test("MockPhoneFrame renders a scaled 390px mobile viewport and device status bar", () => {
  const markup = renderToStaticMarkup(
    <MockPhoneFrame>
      <div />
    </MockPhoneFrame>,
  );

  assert.match(markup, /data-tutorial-phone-status-bar/);
  assert.match(markup, /data-tutorial-real-viewport/);
  assert.match(markup, /data-tutorial-real-viewport[^>]*class="[^"]*absolute left-0 top-0/);
  assert.match(markup, /data-tutorial-real-viewport[^>]*class="[^"]*shrink-0/);
  assert.match(markup, /width:390px/);
  assert.match(markup, /height:133\.5616%/);
  assert.match(markup, /transform:scale\(0\.748718\)/);
  assert.match(markup, /overflow-hidden rounded-\[42px\] border-\[4px\]/);
});

test("TutorialAppShell strictly mirrors real BottomNav and floating AssistantWidget FAB", () => {
  const markup = renderToStaticMarkup(
    <TutorialAppShell activeTab="inspect" title="Inspect" subtitle="Capture and assess a meat sample">
      <div />
    </TutorialAppShell>,
  );

  assert.match(markup, /data-tutorial-assistant-fab/);
  assert.match(markup, /bg-primary\/12/);
  assert.match(markup, /h-7 w-11/);
  assert.match(markup, /h-\[18px\] w-\[18px\]/);
  assert.match(markup, /text-\[11px\] leading-none/);
  assert.match(markup, /border-t border-border bg-card\/95/);
  assert.match(markup, /stroke-width="2\.25"/);
  assert.match(markup, /stroke-width="1\.75"/);
});

test("real Inspect tutorial scene renders the actual InspectHeroSection, InspectPreScanSection, and InspectCaptureSection", () => {
  const prescanMarkup = renderWithRouter(
    renderRealTutorialScene(tutorialDefinitions.inspect.find((s) => s.id === "inspect-prescan")!, () => {}),
  );

  // Real InspectHeroSection
  assert.match(prescanMarkup, /<h1[^>]*>Inspect<\/h1>/);
  assert.match(prescanMarkup, /Capture and assess a meat sample/);
  // Real InspectPreScanSection (exact form inputs & radio buttons)
  assert.match(prescanMarkup, /Before you scan/);
  assert.match(prescanMarkup, /Check the stall details and safety conditions before taking a photo/);
  assert.match(prescanMarkup, /id="stall-number"/);
  assert.match(prescanMarkup, /id="certificate-proof"/);
  assert.match(prescanMarkup, /id="meat-expiry-date"/);
  assert.match(prescanMarkup, /id="storageCorrect-yes"/);
  assert.match(prescanMarkup, /id="lightColorCorrect-yes"/);
  assert.match(prescanMarkup, /id="areaClean-yes"/);
  // Real InspectCaptureSection
  assert.match(prescanMarkup, /Capture Station/);
  assert.match(prescanMarkup, /Location will be detected automatically after capture\./);
  assert.match(prescanMarkup, /Complete the required pre-scan checklist before opening the camera\./);
  assert.match(prescanMarkup, /Analyze sample/);
  assert.match(prescanMarkup, /Take photo only/);
  assert.match(prescanMarkup, /data-tutorial-assistant-fab/);

  // Real InspectAnalysisSection & InspectActionsSection on save step
  const saveMarkup = renderWithRouter(
    renderRealTutorialScene(tutorialDefinitions.inspect.find((s) => s.id === "inspect-save")!, () => {}),
  );
  assert.match(saveMarkup, /Analysis Output/);
  assert.match(saveMarkup, /Save Record/);
  assert.match(saveMarkup, /Retake/);
  assert.match(saveMarkup, /data-tutorial-dispute-state="before-save"/);
});

test("real History, Messages, Profile, and Safety scenes render actual app components", () => {
  const safety = renderWithRouter(
    renderRealTutorialScene(tutorialDefinitions.safety[0], () => {}),
  );
  assert.match(safety, /<h1[^>]*>Safety Reminder<\/h1>/);
  assert.match(safety, /Official protocol still applies/);
  assert.match(safety, /I understand the reminder/);

  const profile = renderWithRouter(
    renderRealTutorialScene(tutorialDefinitions.profile[0], () => {}),
  );
  assert.match(profile, /<h1[^>]*>My Profile<\/h1>/);
  assert.match(profile, /data-testid="profile-detailed-info-card"/);
  assert.match(profile, /data-testid="profile-passkeys-card"/);
  assert.match(profile, /data-testid="profile-tutorials-card"/);
  assert.match(profile, /data-testid="profile-legal-card"/);

  const historyList = renderWithRouter(
    renderRealTutorialScene(tutorialDefinitions.history[0], () => {}),
  );
  assert.match(historyList, /<h1[^>]*>History<\/h1>/);
  assert.match(historyList, /Open a saved inspection to review its result\./);
  assert.match(historyList, /id="history-search"/);
  assert.match(historyList, /data-testid="inspection-card-layout"/);
  assert.match(historyList, /id="documentation-photos-heading"/);
  assert.match(historyList, /id="history-report-heading"/);
  assert.match(historyList, /Export all inspections as PDF/);

  const messagesDir = renderWithRouter(
    renderRealTutorialScene(tutorialDefinitions.messages[0], () => {}),
  );
  assert.match(messagesDir, /<h1[^>]*>Messages<\/h1>/);
  assert.match(messagesDir, /People you can message/);
  assert.match(messagesDir, /Refresh contacts/);
  assert.match(messagesDir, /Find a person by name/);

  const messagesThread = renderWithRouter(
    renderRealTutorialScene(tutorialDefinitions.messages[1], () => {}),
  );
  assert.match(messagesThread, /<h1[^>]*>Messages<\/h1>/);
  assert.match(messagesThread, /Chat with Inspection support contact/);
  assert.match(messagesThread, /role="status"/);
  assert.match(messagesThread, /No messages yet/);
  assert.match(messagesThread, /Type your message/);
});

test("all three tutorial route pages wire renderRealTutorialScene", () => {
  for (const pagePath of [
    "src/pages/inspector/onboarding-page.tsx",
    "src/pages/inspector/profile-tutorial-page.tsx",
    "src/pages/inspector/profile-help-page.tsx",
  ]) {
    const source = fs.readFileSync(path.join(frontendRoot, pagePath), "utf8");
    assert.match(source, /renderRealTutorialScene/, `${pagePath} must render real app scenes`);
  }
});

test("active tutorial hotspot marks itself for auto-scroll and scrolls scaled phone viewport", () => {
  const saveMarkup = renderWithRouter(
    renderRealTutorialScene(tutorialDefinitions.inspect.find((s) => s.id === "inspect-save")!, () => {}),
  );
  assert.match(saveMarkup, /data-tutorial-active-hotspot="true"/);

  let scrolledTo: { top: number; behavior: string } | null = null;
  const fakeContainer = {
    clientHeight: 700,
    scrollTop: 0,
    getBoundingClientRect: () => ({ top: 100, height: 525 }), // 0.75 scale
    scrollTo: (opts: { top: number; behavior: string }) => {
      scrolledTo = opts;
    },
  };
  const fakeHotspot = {
    closest: (selector: string) => (selector === "[data-tutorial-app-content]" ? fakeContainer : null),
    getBoundingClientRect: () => ({ top: 760, height: 30 }), // 880px down in unscaled viewport
  } as unknown as HTMLElement;

  scrollHotspotIntoView(fakeHotspot);
  assert.ok(scrolledTo, "should scroll offscreen bottom hotspot into view");
  assert.equal((scrolledTo as { top: number; behavior: string }).behavior, "smooth");
  assert.ok((scrolledTo as { top: number; behavior: string }).top > 400);
});

test("every onboarding step exposes exactly one accessible button matching its hotspotLabel", () => {
  for (const step of firstRunOnboardingSteps) {
    const markup = renderWithRouter(renderRealTutorialScene(step, () => {}));

    // Only the overlay hotspot button should remain exposed outside aria-hidden preview wrappers.
    const hiddenWrapperMatches = markup.match(/aria-hidden="true"/g) ?? [];
    assert.ok(hiddenWrapperMatches.length >= 1, `${step.id} should hide preview children from a11y tree`);

    const escapedLabel = step.hotspotLabel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const overlayButtonMatches = markup.match(
      new RegExp(`<button[^>]*aria-label="${escapedLabel}"`, "g"),
    ) ?? [];
    assert.equal(
      overlayButtonMatches.length,
      1,
      `${step.id} must expose exactly 1 overlay button with aria-label="${step.hotspotLabel}"`,
    );
  }
});

test("MockHotspot keeps overlay button clickable when transitioning from inactive to active", async () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost/" });
  const prevWindow = globalThis.window;
  const prevDoc = globalThis.document;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCaf = globalThis.cancelAnimationFrame;

  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: true });
  Object.defineProperty(globalThis, "window", { configurable: true, value: dom.window });
  Object.defineProperty(globalThis, "document", { configurable: true, value: dom.window.document });
  Object.defineProperty(globalThis, "requestAnimationFrame", { configurable: true, value: () => 0 });
  Object.defineProperty(globalThis, "cancelAnimationFrame", { configurable: true, value: () => {} });

  const container = dom.window.document.createElement("div");
  dom.window.document.body.appendChild(container);
  const root = createRoot(container);
  let clicked = false;

  try {
    await act(async () => {
      root.render(
        <MockHotspot active={false} onAdvance={() => { clicked = true; }} ariaLabel="Show my access code">
          <button type="button">Inner</button>
        </MockHotspot>,
      );
    });

    await act(async () => {
      root.render(
        <MockHotspot active onAdvance={() => { clicked = true; }} ariaLabel="Show my access code">
          <button type="button">Inner</button>
        </MockHotspot>,
      );
    });

    const overlayButton = container.querySelector('button[aria-label="Show my access code"]') as HTMLButtonElement | null;
    const preview = container.querySelector("[data-tutorial-hotspot-preview]") as HTMLDivElement | null;
    const hotspotRoot = container.querySelector('[data-tutorial-active-hotspot="true"]') as HTMLDivElement | null;

    assert.ok(overlayButton, "overlay button must render when activated");
    assert.ok(preview, "dedicated preview wrapper must exist");
    assert.ok(hotspotRoot, "active hotspot root must exist");
    assert.equal(hotspotRoot.inert, false, "hotspot root must NEVER become inert");
    assert.equal(preview.inert, true, "preview wrapper must stay inert");
    assert.equal(preview.contains(overlayButton), false, "overlay button must NOT be nested inside inert preview");

    await act(async () => {
      overlayButton.click();
    });
    assert.equal(clicked, true);
  } finally {
    await act(async () => root.unmount());
    Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", { configurable: true, value: undefined });
    Object.defineProperty(globalThis, "window", { configurable: true, value: prevWindow });
    Object.defineProperty(globalThis, "document", { configurable: true, value: prevDoc });
    Object.defineProperty(globalThis, "requestAnimationFrame", { configurable: true, value: prevRaf });
    Object.defineProperty(globalThis, "cancelAnimationFrame", { configurable: true, value: prevCaf });
    dom.window.close();
  }
});
