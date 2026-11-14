import { execSync } from "node:child_process";

// Run playwright test --grep @smoke --list
const cmd = process.platform === "win32"
  ? "cmd /c npx playwright test --grep @smoke --list"
  : "npx playwright test --grep @smoke --list";

console.log("Verifying smoke test suite selection...");
const output = execSync(cmd, { encoding: "utf8" });

const lines = output.split("\n");
const smokeTests = [];

for (const line of lines) {
  const match = line.match(/^\s*([^:]+\.spec\.js):(\d+):(\d+)\s*›\s*(.*)$/);
  if (match) {
    smokeTests.push({
      file: match[1],
      line: parseInt(match[2], 10),
      title: match[4].trim(),
    });
  }
}

console.log(`Discovered ${smokeTests.length} smoke tests:`);
smokeTests.forEach((t, i) => {
  console.log(`  [${i + 1}] ${t.file}:${t.line} › ${t.title}`);
});

const errors = [];

// Minimum count check
if (smokeTests.length < 12) {
  errors.push(`Smoke test count is ${smokeTests.length}, which is below minimum threshold of 12`);
}

// Disallow visual-qa.spec.js in smoke
const visualQaSmoke = smokeTests.filter((t) => t.file.includes("visual-qa.spec.js"));
if (visualQaSmoke.length > 0) {
  errors.push(`visual-qa.spec.js must NOT be included in smoke suite, found: ${visualQaSmoke.length}`);
}

// Required coverage files
const requiredFiles = [
  "backend.spec.js",
  "download.spec.js",
  "ui.spec.js",
  "hero.spec.js",
  "optics.spec.js",
];

for (const rf of requiredFiles) {
  const found = smokeTests.some((t) => t.file.includes(rf));
  if (!found) {
    errors.push(`Required file ${rf} has no tests in smoke suite`);
  }
}

// Ensure catalog integrity assertion is selected
const catalogSmoke = smokeTests.some((t) => t.title.includes("86 files") && t.title.includes("11 courses"));
if (!catalogSmoke) {
  errors.push("Missing critical catalog integrity test (86 files, 11 courses)");
}

// Ensure secure config / unsafe url assertion is selected
const securitySmoke = smokeTests.some((t) => t.title.includes("config validation") || t.title.includes("rejects unsafe URLs"));
if (!securitySmoke) {
  errors.push("Missing critical secure config / unsafe URL validation test");
}

if (errors.length > 0) {
  console.error("\n❌ Smoke selection verification FAILED with errors:");
  errors.forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}

console.log("\n✅ Smoke test suite selection verified successfully!");
