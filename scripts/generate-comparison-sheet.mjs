import { chromium } from '@playwright/test';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';

const brainDir = resolve('C:/Users/kings/.gemini/antigravity/brain/5b14175b-a4ff-432e-8326-69d9226a3f85/screenshots');
const localDir = resolve('.local/hero-audit');

const toBase64 = (p) => `data:image/png;base64,${readFileSync(p).toString('base64')}`;

const pBase = toBase64(resolve(brainDir, 'baseline-hero-crop.png'));
const pB = toBase64(resolve(brainDir, 'candidate-b-hero-crop.png'));
const pC = toBase64(resolve(brainDir, 'candidate-c-hero-crop.png'));
const pA = toBase64(resolve(brainDir, 'candidate-a-hero-crop.png'));

const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  body {
    margin: 0;
    padding: 30px;
    background: #090e17;
    color: #e2e8f0;
    font-family: system-ui, -apple-system, sans-serif;
  }
  h1 {
    font-size: 24px;
    margin: 0 0 20px;
    text-align: center;
    color: #93c5fd;
  }
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
    max-width: 1400px;
    margin: 0 auto;
  }
  .card {
    background: #111a27;
    border: 1px solid #1e293b;
    border-radius: 12px;
    overflow: hidden;
    padding: 12px;
  }
  .card.selected {
    border-color: #38bdf8;
    box-shadow: 0 0 16px rgba(56, 189, 248, 0.25);
  }
  .card-title {
    font-size: 15px;
    font-weight: 600;
    margin-bottom: 8px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .badge {
    font-size: 11px;
    padding: 3px 8px;
    border-radius: 6px;
    background: #334155;
  }
  .badge.winner {
    background: #0284c7;
    color: #fff;
  }
  img {
    width: 100%;
    height: auto;
    display: block;
    border-radius: 8px;
    border: 1px solid #1e293b;
  }
</style>
</head>
<body>
  <h1>IUT Physics Library — 3D Kinetic Hero Evolution & Candidate Comparison</h1>
  <div class="grid">
    <div class="card">
      <div class="card-title">
        <span>1. Baseline Failed Prototype (Commit 8990133)</span>
        <span class="badge">Flat Extrusions / Disjoint Loops</span>
      </div>
      <img src="${pBase}">
    </div>
    <div class="card">
      <div class="card-title">
        <span>2. Candidate B (Layered Magnetic Crown)</span>
        <span class="badge">High Density / 5 Shells</span>
      </div>
      <img src="${pB}">
    </div>
    <div class="card">
      <div class="card-title">
        <span>3. Candidate C (Kinetic Field Instrument)</span>
        <span class="badge">3 Primary Shells + Orbital Ring</span>
      </div>
      <img src="${pC}">
    </div>
    <div class="card selected">
      <div class="card-title">
        <span>4. FINAL WINNER: Candidate A (Sculptural Dipole)</span>
        <span class="badge winner">Selected: Pure Fluidity & 3D Mass</span>
      </div>
      <img src="${pA}">
    </div>
  </div>
</body>
</html>`;

const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  args: ['--no-sandbox'],
});

const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
await page.setContent(html, { waitUntil: 'load' });
await page.waitForTimeout(400);
await page.screenshot({ path: resolve(brainDir, 'hero-candidates-comparison.png') });
await page.screenshot({ path: resolve(localDir, 'hero-candidates-comparison.png') });
await browser.close();
console.log('Saved hero-candidates-comparison.png');
