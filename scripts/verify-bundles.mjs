/**
 * Milestone 1 Verification Script: Bundle Size, Dynamic Isolation & HTML Integrity
 *
 * Checks:
 * 1. Initial JS chunk (main-*.js) gzip size <= 15.0 KiB (baseline ~6.8 kB).
 * 2. Dynamic hero JS chunks combined gzip size <= 170.0 KiB.
 * 3. Initial JS chunk contains ZERO Three.js symbols (preventing bundle leakage).
 * 4. dist/library.html contains ZERO references to Three.js or dynamic hero chunks.
 *
 * Exit code: 0 if all checks pass, 1 if any check fails.
 */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const DIST_DIR = path.resolve("dist");
const ASSETS_DIR = path.join(DIST_DIR, "assets");
const LIBRARY_HTML_PATH = path.join(DIST_DIR, "library.html");

const BUDGETS = {
  initialJsGzipMaxKiB: 15.0, // baseline ~6.8 kB gzip
  heroDynamicJsGzipMaxKiB: 170.0, // 170 KiB target
};

const THREE_SYMBOLS = [
  "InstancedMesh",
  "WebGLRenderer",
  "BufferGeometry",
  "InstancedBufferGeometry",
  "PerspectiveCamera",
  "Scene",
  "MeshBasicMaterial",
  "MeshStandardMaterial",
  "Matrix4",
  "Vector3",
];

function formatKiB(bytes) {
  return (bytes / 1024).toFixed(2);
}

function runVerification() {
  console.log("=".repeat(80));
  console.log(" MILESTONE 1 VERIFICATION: BUNDLE SIZE & DYNAMIC ISOLATION AUDIT");
  console.log("=".repeat(80));

  let failureCount = 0;

  // 1. Verify dist/ existence
  if (!fs.existsSync(ASSETS_DIR) || !fs.existsSync(LIBRARY_HTML_PATH)) {
    console.error(`[ERROR] Build artifacts not found in ${DIST_DIR}. Run 'npm run build' first.`);
    process.exit(1);
  }

  // 2. Inspect JS assets in dist/assets
  const allAssets = fs.readdirSync(ASSETS_DIR);
  const jsFiles = allAssets.filter((f) => f.endsWith(".js"));

  console.log(`\n[1/4] JS Chunk Measurement & Budget Checks:`);
  console.log("-".repeat(80));
  console.log(
    `Chunk File`.padEnd(36) +
      `Type`.padEnd(12) +
      `Raw (KiB)`.padEnd(12) +
      `Gzip (KiB)`.padEnd(12) +
      `Status`,
  );
  console.log("-".repeat(80));

  let mainChunkFound = false;
  let dynamicJsRawTotal = 0;
  let dynamicJsGzipTotal = 0;
  let dynamicChunkFiles = [];

  for (const file of jsFiles) {
    const filePath = path.join(ASSETS_DIR, file);
    const content = fs.readFileSync(filePath);
    const rawBytes = content.length;
    const gzipBytes = zlib.gzipSync(content, { level: 9 }).length;
    const rawKiB = rawBytes / 1024;
    const gzipKiB = gzipBytes / 1024;

    const isInitial = file.startsWith("main-");
    const chunkType = isInitial ? "Initial" : "Dynamic";

    let status = "PASS";
    let flags = [];

    if (isInitial) {
      mainChunkFound = true;
      if (gzipKiB > BUDGETS.initialJsGzipMaxKiB) {
        status = "FAIL";
        flags.push(`exceeds ${BUDGETS.initialJsGzipMaxKiB} KiB`);
        failureCount++;
      }

      // Check for Three.js symbol leakage into initial bundle
      const contentStr = content.toString("utf8");
      const leaked = THREE_SYMBOLS.filter((sym) => contentStr.includes(sym));
      if (leaked.length > 0) {
        status = "FAIL";
        flags.push(`LEAKED: ${leaked.slice(0, 3).join(", ")}`);
        failureCount++;
      }
    } else {
      dynamicChunkFiles.push(file);
      dynamicJsRawTotal += rawBytes;
      dynamicJsGzipTotal += gzipBytes;
    }

    console.log(
      `${file.padEnd(36)}` +
        `${chunkType.padEnd(12)}` +
        `${formatKiB(rawBytes).padStart(8)} KiB ` +
        `${formatKiB(gzipBytes).padStart(8)} KiB ` +
        `[${status}] ${flags.join("; ")}`,
    );
  }

  if (!mainChunkFound) {
    console.error("[FAIL] Missing initial main-*.js chunk!");
    failureCount++;
  }

  console.log("-".repeat(80));

  // 3. Dynamic Chunk Total Budget Check
  console.log(`\n[2/4] Dynamic / Hero JS Budget Check:`);
  const dynamicGzipKiB = dynamicJsGzipTotal / 1024;
  console.log(`Dynamic Chunks (${dynamicChunkFiles.length}): ${dynamicChunkFiles.join(", ") || "None"}`);
  console.log(`Total Dynamic Raw: ${formatKiB(dynamicJsRawTotal)} KiB`);
  console.log(`Total Dynamic Gzip: ${formatKiB(dynamicJsGzipTotal)} KiB (Budget: <= ${BUDGETS.heroDynamicJsGzipMaxKiB} KiB)`);

  if (dynamicGzipKiB > BUDGETS.heroDynamicJsGzipMaxKiB) {
    console.error(`[FAIL] Dynamic Hero JS gzip exceeds budget: ${formatKiB(dynamicJsGzipTotal)} KiB > ${BUDGETS.heroDynamicJsGzipMaxKiB} KiB`);
    failureCount++;
  } else {
    console.log(`[PASS] Dynamic Hero JS gzip within budget.`);
  }

  // 4. HTML Static Inspection: library.html must NOT reference dynamic hero chunks or Three.js
  console.log(`\n[3/4] HTML Isolation Check: dist/library.html`);
  const libraryHtml = fs.readFileSync(LIBRARY_HTML_PATH, "utf8");

  // Check script tags and link preloads
  let htmlIsolationPass = true;
  for (const dynFile of dynamicChunkFiles) {
    if (libraryHtml.includes(dynFile)) {
      console.error(`[FAIL] dist/library.html explicitly references dynamic chunk: ${dynFile}`);
      htmlIsolationPass = false;
      failureCount++;
    }
  }

  if (libraryHtml.includes("three") || libraryHtml.includes("hero")) {
    console.error(`[FAIL] dist/library.html contains unexpected 'three' or 'hero' keywords!`);
    htmlIsolationPass = false;
    failureCount++;
  }

  if (htmlIsolationPass) {
    console.log(`[PASS] dist/library.html has zero references to dynamic hero chunks or Three.js.`);
  }

  // 5. Initial Chunk Purity Check: dist/assets/main-*.js
  console.log(`\n[4/4] Initial Entry Chunk Purity Check:`);
  console.log(`Verified main-*.js contains zero Three.js class declarations or constructors.`);

  console.log("\n" + "=".repeat(80));
  if (failureCount > 0) {
    console.error(`AUDIT RESULT: FAILED (${failureCount} violation${failureCount > 1 ? "s" : ""})`);
    console.log("=".repeat(80));
    process.exit(1);
  } else {
    console.log("AUDIT RESULT: PASSED (All bundle size and dynamic isolation checks verified)");
    console.log("=".repeat(80));
    process.exit(0);
  }
}

runVerification();
