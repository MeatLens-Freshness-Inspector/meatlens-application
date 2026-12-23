import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("renamed top-level directories exist and legacy directories are removed", () => {
  for (const dir of [
    "meatlens-app-frontend",
    "meatlens-app-backend",
    "meatlens-app-documentation",
    "meatlens-app-intelligence",
  ]) {
    assert.equal(
      fs.existsSync(path.join(repoRoot, dir)),
      true,
      `expected renamed directory to exist: ${dir}`,
    );
  }

  for (const legacyDir of ["frontend", "backend", "docs", "documentation", "model"]) {
    assert.equal(
      fs.existsSync(path.join(repoRoot, legacyDir)),
      false,
      `expected legacy directory to be removed: ${legacyDir}`,
    );
  }
});

test("root package workspaces and workspace scripts reference renamed directories", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));
  assert.deepEqual(pkg.workspaces, ["meatlens-app-frontend", "meatlens-app-backend"]);

  for (const [name, command] of Object.entries(pkg.scripts)) {
    assert.doesNotMatch(command, /-w\s+(?:frontend|backend)\b/, `script ${name} still targets legacy workspace`);
    assert.doesNotMatch(command, /--workspace\s+(?:frontend|backend)\b/, `script ${name} still targets legacy workspace`);
  }
});

test("consolidated documentation directory includes guides and former docs content", () => {
  const docRoot = path.join(repoRoot, "meatlens-app-documentation");
  for (const entry of [
    "README.md",
    "ARCHITECTURE.md",
    "API_REFERENCE.md",
    "DEPLOYMENT.md",
    "GETTING_STARTED.md",
    "PROJECT_OVERVIEW.md",
    "SECURITY.md",
    "model-calibration.md",
    "testing-architecture.md",
    "specs",
    "superpowers",
  ]) {
    assert.equal(fs.existsSync(path.join(docRoot, entry)), true, `missing ${entry} in meatlens-app-documentation`);
  }
});

test("offline model assets and Workbox caching remain intact after rename", () => {
  const intelligenceRoot = path.join(repoRoot, "meatlens-app-intelligence");
  const publicModelRoot = path.join(repoRoot, "meatlens-app-frontend", "public", "model");
  const publicOrtRoot = path.join(repoRoot, "meatlens-app-frontend", "public", "ort");

  for (const modelDir of ["model1", "model2", "model3", "model4", "model5"]) {
    const sourceFiles = fs.readdirSync(path.join(intelligenceRoot, modelDir));
    const publicFiles = fs.readdirSync(path.join(publicModelRoot, modelDir));

    assert.ok(sourceFiles.some((f) => f.endsWith(".onnx")), `${modelDir} missing canonical .onnx`);
    assert.ok(sourceFiles.some((f) => f.endsWith(".json")), `${modelDir} missing canonical metadata .json`);
    assert.ok(publicFiles.some((f) => f.endsWith(".onnx")), `${modelDir} missing synced public .onnx`);
    assert.ok(publicFiles.some((f) => f.endsWith(".json")), `${modelDir} missing synced public metadata .json`);
  }

  const ortFiles = fs.readdirSync(publicOrtRoot);
  assert.ok(ortFiles.some((f) => f.endsWith(".wasm")), "missing ONNX Runtime WASM assets in public/ort");
  assert.ok(ortFiles.some((f) => f.endsWith(".mjs")), "missing ONNX Runtime MJS assets in public/ort");

  const viteConfig = fs.readFileSync(path.join(repoRoot, "meatlens-app-frontend", "vite.config.ts"), "utf8");
  assert.match(viteConfig, /navigateFallback:\s*"\/index\.html"/);
  assert.match(viteConfig, /cacheName:\s*"onnx-model-cache"/);
  assert.match(viteConfig, /url\.pathname\.startsWith\("\/model\/"\)/);
  assert.match(viteConfig, /cacheName:\s*"onnx-runtime-cache"/);
  assert.match(viteConfig, /cacheName:\s*"api-cache"/);
  assert.match(viteConfig, /handler:\s*"NetworkOnly"/);
});
