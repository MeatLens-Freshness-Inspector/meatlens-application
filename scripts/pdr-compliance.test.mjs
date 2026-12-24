import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptsDir, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), "utf8");
}

function exists(relativePath) {
  return fs.existsSync(path.join(repoRoot, relativePath));
}

function walkSourceFiles(relativeDir) {
  const absoluteDir = path.join(repoRoot, relativeDir);
  if (!fs.existsSync(absoluteDir)) return [];

  const results = [];
  for (const entry of fs.readdirSync(absoluteDir, { withFileTypes: true })) {
    const entryRel = path.join(relativeDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkSourceFiles(entryRel));
    } else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) {
      results.push(entryRel);
    }
  }
  return results;
}

// PDR #1: Scope and limitations
test("PDR #1: scope & delimitations document, route, recommended specs, and pork-only scope guard exist", () => {
  assert.equal(exists("meatlens-app-frontend/src/pages/inspector/profile-help-scope-page.tsx"), true);
  assert.equal(exists("meatlens-app-frontend/src/widgets/legal/scope-reference.ts"), true);
  assert.equal(exists("meatlens-app-frontend/src/entities/inspection/model/meat-type-scope.ts"), true);

  const scopeRef = read("meatlens-app-frontend/src/widgets/legal/scope-reference.ts");
  assert.match(scopeRef, /pork/i);
  assert.match(scopeRef, /recommended device/i);
  assert.match(scopeRef, /8 GB of RAM/i);
  assert.match(scopeRef, /50 MP/i);
  assert.match(scopeRef, /Fresh, Not Fresh, or Spoiled/i);
  assert.match(scopeRef, /not validated for beef, poultry, fish/i);

  const meatTypeScope = read("meatlens-app-frontend/src/entities/inspection/model/meat-type-scope.ts");
  assert.match(meatTypeScope, /VALIDATED_MEAT_TYPES\s*=\s*new Set<MeatType>\(\["pork"\]\)/);
  assert.match(meatTypeScope, /Future validation \/ research use/);
});

// PDR #2: Regulatory compliance checklist & revised Terms of Service
test("PDR #2: regulatory compliance checklist and revised Terms and Conditions exist", () => {
  const preScanModel = read("meatlens-app-frontend/src/entities/inspection/model/pre-scan.ts");
  for (const field of [
    "stallNumber",
    "meatInspectionCertificateProof",
    "meatExpiryDate",
    "storageCorrect",
    "lightColorCorrect",
    "lightColorObserved",
    "areaClean",
  ]) {
    assert.match(preScanModel, new RegExp(`\\b${field}\\b`), `missing pre-scan field: ${field}`);
  }
  assert.match(preScanModel, /export function getRegulatoryCompliance\b/);
  assert.match(preScanModel, /EXPIRED_CERTIFICATE_REASON/);

  const preScanUi = read("meatlens-app-frontend/src/widgets/inspection-workspace/ui/InspectPreScanSection.tsx");
  assert.match(preScanUi, /Stall Number/);
  assert.match(preScanUi, /Meat Inspection Certificate Proof/);
  assert.match(preScanUi, /Meat Expiry Date/);
  assert.match(preScanUi, /Storage Correct/);
  assert.match(preScanUi, /Light Color Correct/);
  assert.match(preScanUi, /Area Clean/);

  const termsDoc = read("meatlens-app-documentation/NEW-Terms and Conditions.md");
  const termsUi = read("meatlens-app-frontend/src/widgets/legal/terms-content.tsx");
  for (const [label, content] of [
    ["NEW-Terms and Conditions.md", termsDoc],
    ["terms-content.tsx", termsUi],
  ]) {
    assert.match(content, /Scope and Limitations/i, `${label} missing Scope and Limitations`);
    assert.match(content, /Enforcement and Decision-Making/i, `${label} missing Enforcement section`);
    assert.match(content, /Data Privacy Act of 2012/i, `${label} missing Data Privacy Act reference`);
  }
});

// PDR #3: In-app "how to use" / User Guide / Tutorials
test("PDR #3: onboarding tutorial gate is mandatory and profile revisit actions exist", () => {
  const protectedRoute = read("meatlens-app-frontend/src/app/router/guards/protected-route.tsx");
  assert.match(protectedRoute, /!profile\?\.onboarding_completed_at/);
  assert.match(protectedRoute, /Navigate to="\/onboarding"/);
  assert.doesNotMatch(protectedRoute, /skippedForSession/);

  const onboardingPage = read("meatlens-app-frontend/src/features/onboarding/ui/onboarding-page.tsx");
  assert.doesNotMatch(onboardingPage, /onSkip/);

  const router = read("meatlens-app-frontend/src/app/router/app-router.tsx");
  assert.match(router, /ROUTE_PATHS\.onboarding/);
  assert.match(router, /ROUTE_PATHS\.profileTutorial/);
  assert.match(router, /ROUTE_PATHS\.profileHelp/);

  const profilePrimary = read("meatlens-app-frontend/src/widgets/profile/profile-primary-column.tsx");
  assert.match(profilePrimary, /Replay Full Tutorial/);
  assert.match(profilePrimary, /Open Help Tutorials/);
});

// PDR #4 (AI accuracy intentionally skipped) & PDR #6: Data analysis and role-based report generation
test("PDR #4 & #6: regulatory data analysis, org templates, and role-based report generation exist", () => {
  // AI accuracy is intentionally excluded from automated PDR gating.
  assert.equal(exists("meatlens-app-backend/src/modules/analytics/presentation/routes.ts"), true);
  assert.equal(exists("meatlens-app-frontend/src/features/reports/lib/adapters/admin-range-report.ts"), true);
  assert.equal(exists("meatlens-app-frontend/src/features/reports/lib/adapters/inspector-daily-report.ts"), true);

  for (const template of ["dtiTemplate.ts", "cityVetTemplate.ts", "gcccsTemplate.ts"]) {
    assert.equal(
      exists(`meatlens-app-frontend/src/features/reports/lib/templates/${template}`),
      true,
      `missing report template: ${template}`,
    );
  }

  const organizations = read("meatlens-app-frontend/src/features/reports/model/organizations.ts");
  assert.match(organizations, /"dti"/);
  assert.match(organizations, /"city_veterinary_office_olongapo"/);
  assert.match(organizations, /"gordon_college_ccs"/);
});

// PDR #5: Developer dashboard plug-and-play dataset curation, export, and training-run import
test("PDR #5: developer dashboard exposes plug-and-play dataset export and training-run import flows", () => {
  const routes = read("meatlens-app-backend/src/modules/developer/presentation/dashboard-routes.ts");
  assert.match(routes, /router\.get\("\/datasets",\s*requireDeveloper/);
  assert.match(routes, /router\.post\("\/datasets\/export\/start",\s*requireDeveloper/);
  assert.match(routes, /router\.get\("\/datasets\/exports",\s*requireDeveloper/);
  assert.match(routes, /router\.patch\("\/datasets\/:inspectionId\/manual-classification",\s*requireDeveloper/);
  assert.match(routes, /router\.get\("\/training-runs",\s*requireDeveloper/);
  assert.match(routes, /router\.post\(\s*"\/training-runs\/import",\s*requireDeveloper/);

  const service = read("meatlens-app-backend/src/modules/developer/infrastructure/DeveloperDashboardService.ts");
  assert.match(service, /"training_manifest_template\.json"/);
  assert.match(service, /"README\.md"/);
  assert.match(service, /buildDatasetExportReadme/);
  assert.match(service, /buildTrainingManifestTemplate/);

  assert.equal(exists("meatlens-app-intelligence/training/README.md"), true);
  assert.equal(exists("meatlens-app-intelligence/training/package_training_run.py"), true);

  const datasetsUi = read("meatlens-app-frontend/src/features/developer-tools/ui/datasets-section.tsx");
  assert.match(datasetsUi, /Export Dataset/);
  assert.match(datasetsUi, /Download history/);

  const trainingUi = read("meatlens-app-frontend/src/features/developer-tools/ui/training-section.tsx");
  assert.match(trainingUi, /Import Run Results/);
});

// PDR #7: Real-time GPS tracking with manual market selection fallback
test("PDR #7: GPS tracking and manual market selection fallback are wired", () => {
  const locationModel = read("meatlens-app-frontend/src/entities/inspection/model/location.ts");
  assert.match(locationModel, /geolocation\.getCurrentPosition/);
  assert.match(locationModel, /enableHighAccuracy:\s*true/);
  assert.match(locationModel, /export function formatInspectionLocationLabel/);

  const captureSection = read("meatlens-app-frontend/src/widgets/inspection-workspace/ui/InspectCaptureSection.tsx");
  assert.match(captureSection, /data-location-resolution="automatic"/);
  assert.match(captureSection, /data-location-resolution="manual"/);
  assert.match(captureSection, /Select market location/);
});

// PDR #8: Classification vocabulary consistency (no deprecated labels)
test("PDR #8 & #10: canonical freshness labels exclude deprecated 'OK Fresh' and 'Suspect' terms across runtime code", () => {
  const sourceDirs = [
    "meatlens-app-frontend/src",
    "meatlens-app-backend/src",
  ];
  const violations = [];

  for (const dir of sourceDirs) {
    for (const file of walkSourceFiles(dir)) {
      const content = read(file);
      const lines = content.split(/\r?\n/);
      lines.forEach((line, index) => {
        if (/ok[\s_-]*fresh/i.test(line)) {
          violations.push(`${file}:${index + 1}: forbidden 'OK Fresh' label`);
        }
        if (/\bsuspect\b/i.test(line)) {
          violations.push(`${file}:${index + 1}: forbidden 'Suspect' label`);
        }
      });
    }
  }

  assert.deepEqual(violations, []);

  const badge = read("meatlens-app-frontend/src/entities/inspection/ui/freshness-badge.tsx");
  assert.match(badge, /fresh:\s*\{\s*label:\s*"Fresh"/);
});

// PDR #9: Camera optimization (native phone camera, autofocus preference, blur prevention)
test("PDR #9: camera exports to native phone camera, prefers continuous autofocus, and enforces blur rejection", () => {
  const captureView = read("meatlens-app-frontend/src/features/inspection-capture/ui/camera-capture-view.tsx");
  assert.match(captureView, /type="file"/);
  assert.match(captureView, /accept="image\/\*"/);
  assert.match(captureView, /capture="environment"/);
  assert.match(captureView, /Open Camera/);

  const cameraDevice = read("meatlens-app-frontend/src/features/inspection-capture/model/camera-device.ts");
  assert.match(cameraDevice, /focusMode:\s*\{\s*ideal:\s*"continuous"\s*\}/);
  assert.match(cameraDevice, /getUserMedia\(\{\s*video:\s*true\s*\}\)/);

  const captureQuality = read("meatlens-app-frontend/src/features/inspection-capture/lib/capture-quality.ts");
  assert.match(captureQuality, /computeLaplacianVariance/);
  assert.match(captureQuality, /evaluateBlur/);
  assert.match(captureQuality, /Image appears blurry/);
});

// PDR #10: Landing page, normalized profile UI, and tutorial UI parity exist
test("PDR #10: landing page, normalized profile cards, and redesigned tutorial UI exist", () => {
  const landing = read("meatlens-app-frontend/src/pages/public/landing-page.tsx");
  assert.match(landing, /HeroSection/);
  assert.match(landing, /WorkflowSection/);
  assert.match(landing, /FeaturesSection/);
  assert.match(landing, /LandingFooter/);

  const profileSecondary = read("meatlens-app-frontend/src/widgets/profile/profile-secondary-column.tsx");
  assert.match(profileSecondary, /View Terms and Conditions/);
  assert.match(profileSecondary, /View Privacy Policy/);

  const tutorialViolations = [];
  for (const file of walkSourceFiles("meatlens-app-frontend/src/features/tutorials/ui")) {
    const content = read(file);
    if (/\brounded-2xl\b|\bfont-display\b|\bbg-card\/9[02]\b|shadow-\[0_0_0_6px_/.test(content)) {
      tutorialViolations.push(file);
    }
  }
  assert.deepEqual(tutorialViolations, []);

  for (const page of [
    "meatlens-app-frontend/src/pages/inspector/onboarding-page.tsx",
    "meatlens-app-frontend/src/pages/inspector/profile-tutorial-page.tsx",
    "meatlens-app-frontend/src/pages/inspector/profile-help-page.tsx",
  ]) {
    assert.match(read(page), /renderRealTutorialScene/, `${page} must render real app scenes`);
  }
});

// CI/CD integration check
test("CI workflow runs PDR compliance gate and includes it in the blocking quality gate", () => {
  const workflow = read(".github/workflows/ci.yml");
  assert.match(workflow, /pdr-compliance:/);
  assert.match(workflow, /name:\s*PDR Compliance Gate/);
  assert.match(workflow, /npm run test:pdr/);

  const qualityGate = workflow.slice(workflow.indexOf("  quality-gate:"));
  assert.match(qualityGate, /- pdr-compliance/);
  assert.match(qualityGate, /PDR_COMPLIANCE:\s*\$\{\{\s*needs\['pdr-compliance'\]\.result\s*\}\}/);
  assert.match(qualityGate, /"\$PDR_COMPLIANCE"/);
});
