/**
 * Stylized Editorial Human Twin Character Bust & Continuous Aging Helper
 *
 * Local helper for src/courseVisuals/modernPhysicsTwins.ts.
 * Builds two identical calm, warm, mature stylized 3D portrait busts (matte terracotta-sand
 * ceramic skin, swept chestnut-umber hair, and muted slate technical crewneck torso)
 * driven by one shared continuous aging function evaluateTwinAgingState(ageYears):
 *   - Relative morph-target facial maturity (subtle forehead expression lines, brow furrow,
 *     gentle nasolabial contour, and softened cheek plane) on shared character topology.
 *   - Warm, dignified vertex-color patina & temple-first hair silvering (never gaunt or greyed-out skin).
 *   - Surface-evaluated placement for calm almond eyes, hooded lids, brows, and ears so
 *     every feature integrates cleanly with the head surface.
 */

import * as THREE from "three";

export interface TwinAgingState {
  readonly ageYears: number;
  readonly normalizedAge: number;
  readonly creaseFactor: number;
  readonly silverFactor: number;
  readonly morphInfluence: number;
}

export interface TwinPortraitController {
  readonly group: THREE.Group;
  readonly headMesh: THREE.Mesh;
  readonly hairMesh: THREE.Mesh;
  readonly browLeftMesh: THREE.Mesh;
  readonly browRightMesh: THREE.Mesh;
  readonly torsoMesh: THREE.Mesh;
  readonly accentCollarMesh: THREE.Mesh;
  getAgingState(): TwinAgingState;
  setAge(ageYears: number, opacity?: number, force?: boolean): void;
}

const INITIAL_AGE_YEARS = 30.0;
const MAX_AGE_SPAN_YEARS = 20.0;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

function gauss(x: number, center: number, width: number): number {
  const d = (x - center) / width;
  return Math.exp(-d * d);
}

/**
 * Shared deterministic continuous aging response applied identically to both twins.
 * Illustrative scaling separates Age 46 (Traveler) and Age 50 (Earth) visibly at reunion
 * while keeping both mature, healthy, and coherent.
 */
export function evaluateTwinAgingState(ageYears: number): TwinAgingState {
  const safeAge = Number.isFinite(ageYears)
    ? clamp(ageYears, INITIAL_AGE_YEARS, INITIAL_AGE_YEARS + MAX_AGE_SPAN_YEARS)
    : INITIAL_AGE_YEARS;
  const u = (safeAge - INITIAL_AGE_YEARS) / MAX_AGE_SPAN_YEARS; // 0 at 30, 0.80 at 46, 1.0 at 50
  const creaseFactor = clamp(0.24 * u + 0.76 * Math.pow(u, 2.35), 0.0, 1.0);
  const silverFactor = clamp(0.16 * u + 0.84 * Math.pow(u, 2.95), 0.0, 1.0);
  return {
    ageYears: safeAge,
    normalizedAge: u,
    creaseFactor,
    silverFactor,
    morphInfluence: creaseFactor,
  };
}

interface HeadGeometryData {
  readonly geometry: THREE.BufferGeometry;
  readonly creaseWeights: Float32Array;
}

/**
 * Evaluates clean stylized human head+neck vertex positions in bust-local coordinates.
 * Used for both mesh construction and exact surface feature placement.
 */
function evaluateHeadVertex(
  u: number,
  v: number,
  aged: boolean,
): { x: number; y: number; z: number; creaseWeight: number } {
  // u in [-PI, +PI] (0 = front +Z); v in [0, 1] (0 = lower neck -0.14, 1 = crown +0.46)
  const cosU = Math.cos(u);
  const sinU = Math.sin(u);
  const absU = Math.abs(u);
  const frontMask = smoothstep(1.65, 0.25, absU);

  const y = -0.14 + v * 0.60;

  // Proportional column neck -> warm oval jaw -> soft cheek planes -> cranial dome
  const neckMask = 1.0 - smoothstep(0.15, 0.30, v);
  const ovalBlend = smoothstep(0.22, 0.64, v);
  let rx = 0.078 * neckMask + (1.0 - neckMask) * (0.118 + 0.044 * ovalBlend);
  let rz = 0.084 * neckMask + (1.0 - neckMask) * (0.140 + 0.042 * ovalBlend);

  // Smooth neck flare slightly near collarbone base (v < 0.14) for seamless torso join
  if (v < 0.14) {
    const flare = 1.0 - smoothstep(0.0, 0.14, v);
    rx += 0.018 * flare;
    rz += 0.014 * flare;
  }

  // Smooth rounded cranial dome tapering cleanly to 0 at pole v = 1.0 (no flat opening)
  if (v > 0.70) {
    const t = clamp((v - 0.70) / 0.30, 0.0, 1.0);
    const dome = Math.sqrt(Math.max(0.0, 1.0 - t * t));
    rx *= dome;
    rz *= dome;
  }

  // Forward head poise & clean soft rounded jawline (less boxy/tall lower face)
  let zShift = -0.010 * neckMask + 0.014 * (1.0 - neckMask);
  const jawZone = smoothstep(0.21, 0.32, v) * (1.0 - smoothstep(0.41, 0.56, v));
  if (cosU > 0) {
    rx *= 1.0 - 0.14 * jawZone * Math.pow(cosU, 1.4);
    zShift += 0.012 * jawZone * Math.pow(cosU, 1.3);
  }

  // Back of skull contour
  if (cosU < 0) {
    rz += 0.012 * gauss(v, 0.62, 0.18) * Math.abs(cosU);
    rz -= 0.008 * gauss(v, 0.24, 0.12) * Math.abs(cosU);
  }

  const x = rx * sinU;
  let z = rz * cosU + zShift;

  // Stylized warm facial plane sculpting (clean broad forms, never gaunt/pinched)
  let featureDeltaZ = 0.0;
  let creaseWeight = 0.0;

  if (frontMask > 0.001) {
    // Rounded chin
    featureDeltaZ += 0.012 * gauss(v, 0.275, 0.048) * gauss(u, 0.0, 0.25);

    // Calm neutral closed mouth contour (warm gentle curve)
    const mouthSpan = gauss(u, 0.0, 0.21);
    featureDeltaZ += 0.0085 * gauss(v, 0.362, 0.022) * mouthSpan;
    featureDeltaZ += 0.0085 * gauss(v, 0.392, 0.020) * mouthSpan;
    featureDeltaZ -= 0.0014 * gauss(v, 0.376, 0.008) * gauss(u, 0.0, 0.175);

    // Smooth sculpted editorial nose bridge & rounded gentle tip (soft underside shadow)
    const noseBridge =
      0.028 * gauss(u, 0.0, 0.11) * smoothstep(0.44, 0.52, v) * (1.0 - smoothstep(0.60, 0.68, v));
    const noseTip = 0.013 * gauss(v, 0.482, 0.040) * gauss(u, 0.0, 0.125);
    const nostrils = 0.004 * gauss(v, 0.468, 0.022) * gauss(absU, 0.14, 0.068);
    featureDeltaZ += noseBridge + noseTip + nostrils;

    // Gentle healthy cheek warmth (smoothly broad)
    featureDeltaZ += 0.011 * gauss(v, 0.495, 0.095) * gauss(absU, 0.42, 0.31);

    // Shallow calm eye-plane recess
    const eyeSocket = gauss(v, 0.588, 0.048) * gauss(absU, 0.33, 0.155);
    featureDeltaZ -= 0.008 * eyeSocket;

    // Gentle relaxed brow ridge above eye plane
    const browArchV = 0.648 - 0.006 * Math.pow(absU / 0.60, 2.0);
    featureDeltaZ += 0.008 * gauss(v, browArchV, 0.032) * smoothstep(0.72, 0.15, absU);

    // Restrained, dignified aging expression cues (Age 30 -> Age 50 morph target)
    const f1 = gauss(v, 0.718, 0.010) * smoothstep(0.52, 0.10, absU);
    const f2 = gauss(v, 0.754, 0.010) * smoothstep(0.46, 0.10, absU);
    const foreheadCrease = f1 + 0.8 * f2;

    const glabella = gauss(v, 0.652, 0.026) * gauss(absU, 0.072, 0.028);

    const foldCenterU = 0.22 + ((0.49 - v) / 0.17) * 0.125;
    const nasolabial =
      gauss(absU, foldCenterU, 0.036) * smoothstep(0.32, 0.365, v) * (1.0 - smoothstep(0.465, 0.51, v));

    const crowsFeet =
      gauss(absU, 0.54, 0.055) * (gauss(v, 0.605, 0.010) + gauss(v, 0.580, 0.010));

    creaseWeight = clamp(
      0.85 * foreheadCrease + 0.78 * glabella + 0.90 * nasolabial + 0.72 * crowsFeet,
      0.0,
      1.0,
    );

    if (aged) {
      featureDeltaZ -= 0.0032 * foreheadCrease;
      featureDeltaZ -= 0.0028 * glabella;
      featureDeltaZ -= 0.0044 * nasolabial;
      featureDeltaZ -= 0.0026 * crowsFeet;
    }
  }

  z += featureDeltaZ * frontMask;
  return { x, y, z, creaseWeight };
}

function buildHeadGeometry(): HeadGeometryData {
  const segU = 96;
  const segV = 72;
  const vertCount = (segU + 1) * (segV + 1);

  const basePositions = new Float32Array(vertCount * 3);
  const agedPositions = new Float32Array(vertCount * 3);
  const baseColors = new Float32Array(vertCount * 3);
  const creaseWeights = new Float32Array(vertCount);
  const indices: number[] = [];

  const warmSkinYouth = new THREE.Color(0xd8b197);

  let idx = 0;
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    for (let iu = 0; iu <= segU; iu++) {
      const iuWrapped = iu === segU ? 0 : iu;
      const u = -Math.PI + (iuWrapped / segU) * (2.0 * Math.PI);
      const b = evaluateHeadVertex(u, v, false);
      const a = evaluateHeadVertex(u, v, true);

      basePositions[idx * 3] = b.x;
      basePositions[idx * 3 + 1] = b.y;
      basePositions[idx * 3 + 2] = b.z;

      agedPositions[idx * 3] = a.x;
      agedPositions[idx * 3 + 1] = a.y;
      agedPositions[idx * 3 + 2] = a.z;

      baseColors[idx * 3] = warmSkinYouth.r;
      baseColors[idx * 3 + 1] = warmSkinYouth.g;
      baseColors[idx * 3 + 2] = warmSkinYouth.b;

      creaseWeights[idx] = b.creaseWeight;
      idx += 1;
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = (iv + 1) * (segU + 1) + iu;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const baseGeo = new THREE.BufferGeometry();
  baseGeo.setIndex(indices);
  baseGeo.setAttribute("position", new THREE.BufferAttribute(basePositions, 3));
  baseGeo.computeVertexNormals();
  const baseNormals = (baseGeo.getAttribute("normal") as THREE.BufferAttribute).array as Float32Array;

  const agedGeo = new THREE.BufferGeometry();
  agedGeo.setIndex(indices);
  agedGeo.setAttribute("position", new THREE.BufferAttribute(agedPositions, 3));
  agedGeo.computeVertexNormals();
  const agedNormals = (agedGeo.getAttribute("normal") as THREE.BufferAttribute).array as Float32Array;

  const deltaPositions = new Float32Array(vertCount * 3);
  const deltaNormals = new Float32Array(vertCount * 3);
  for (let i = 0; i < vertCount * 3; i++) {
    deltaPositions[i] = agedPositions[i] - basePositions[i];
    deltaNormals[i] = agedNormals[i] - baseNormals[i];
  }
  agedGeo.dispose();

  baseGeo.morphTargetsRelative = true;
  baseGeo.morphAttributes.position = [new THREE.BufferAttribute(deltaPositions, 3)];
  baseGeo.morphAttributes.normal = [new THREE.BufferAttribute(deltaNormals, 3)];

  const colorAttr = new THREE.BufferAttribute(baseColors, 3);
  colorAttr.setUsage(THREE.DynamicDrawUsage);
  baseGeo.setAttribute("color", colorAttr);

  return { geometry: baseGeo, creaseWeights };
}

interface HairGeometryData {
  readonly geometry: THREE.BufferGeometry;
  readonly greySensitivity: Float32Array;
}

function buildHairGeometry(): HairGeometryData {
  const segU = 72;
  const segV = 36;
  const vertCount = (segU + 1) * (segV + 1);
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const greySensitivity = new Float32Array(vertCount);
  const indices: number[] = [];

  const warmChestnut = new THREE.Color(0x3b2c25);

  let idx = 0;
  for (let iv = 0; iv <= segV; iv++) {
    const t = iv / segV; // 0 = natural beveled hairline, 1 = soft crown
    for (let iu = 0; iu <= segU; iu++) {
      const iuWrapped = iu === segU ? 0 : iu;
      const u = -Math.PI + (iuWrapped / segU) * (2.0 * Math.PI);
      const absU = Math.abs(u);

      // Soft natural swept hairline framing forehead with higher gentle temples & tapered nape
      const templeCurve = 0.18 * gauss(absU, 1.46, 0.34);
      const napeDip = 0.42 * smoothstep(1.75, 2.75, absU);
      const fringeWave =
        0.048 * gauss(u, -0.30, 0.30) - 0.022 * gauss(u, 0.22, 0.25);
      const vStart = clamp(0.805 - templeCurve - napeDip + fringeWave, 0.34, 0.855);

      const v = vStart + t * (1.0 - vStart);
      const headPt = evaluateHeadVertex(u, v, false);

      // Hairline nests flush at t=0 and builds soft sculpted volume across brow & crown
      const flushEdge = -0.002 * (1.0 - smoothstep(0.0, 0.12, t));
      const softWave = 0.004 * Math.cos(u * 3.0 + t * 2.2) * smoothstep(0.15, 0.6, t);
      const loft = flushEdge + smoothstep(0.05, 0.42, t) * (0.015 + 0.009 * t) + softWave;

      const radLen = Math.hypot(headPt.x, headPt.z) || 1.0;
      const nx = headPt.x / radLen;
      const nz = headPt.z / radLen;
      const ny = smoothstep(0.66, 1.0, v) * 0.85;

      positions[idx * 3] = headPt.x + nx * loft;
      positions[idx * 3 + 1] = headPt.y + ny * loft;
      positions[idx * 3 + 2] = headPt.z + nz * loft;

      colors[idx * 3] = warmChestnut.r;
      colors[idx * 3 + 1] = warmChestnut.g;
      colors[idx * 3 + 2] = warmChestnut.b;

      // Temple-first silvering with natural front-lock frost at Age 50 vs warmer crown at Age 46
      const templeZone = gauss(absU, 1.42, 0.48) * (1.0 - smoothstep(0.18, 0.70, t));
      const lockStreak = gauss(u, -0.30, 0.16) * (1.0 - smoothstep(0.25, 0.85, t));
      const crownBase = 0.10 + 0.18 * smoothstep(0.22, 0.90, t);
      greySensitivity[idx] = clamp(Math.max(crownBase, Math.max(templeZone, lockStreak * 0.76)), 0.10, 1.0);
      idx += 1;
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = (iv + 1) * (segU + 1) + iu;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  const colorAttr = new THREE.BufferAttribute(colors, 3);
  colorAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("color", colorAttr);

  return { geometry: geo, greySensitivity };
}

function buildTorsoGeometry(): THREE.BufferGeometry {
  // Compact stylized technical crewneck shoulders & upper chest (y in [-0.33, -0.10], width ~ 0.60)
  const segU = 64;
  const segV = 30;
  const vertCount = (segU + 1) * (segV + 1);
  const positions = new Float32Array(vertCount * 3);
  const indices: number[] = [];

  let idx = 0;
  for (let iv = 0; iv <= segV; iv++) {
    const t = iv / segV; // 0 = clean hem (-0.33), 1 = crewneck collar (-0.10)
    const y = -0.33 + t * 0.23;

    const shoulderWidthFactor = Math.pow(1.0 - smoothstep(0.32, 1.0, t), 0.56);
    const hemBevel = t < 0.08 ? 0.96 + 0.04 * (t / 0.08) : 1.0;
    const rx = (0.090 + 0.212 * shoulderWidthFactor) * hemBevel;
    const rz = (0.090 + 0.064 * shoulderWidthFactor) * hemBevel;

    for (let iu = 0; iu <= segU; iu++) {
      const iuWrapped = iu === segU ? 0 : iu;
      const u = -Math.PI + (iuWrapped / segU) * (2.0 * Math.PI);
      const absU = Math.abs(u);
      const trapSlope = 0.016 * gauss(absU, 1.57, 0.58) * smoothstep(0.38, 0.90, t);
      const crewneckDip = -0.022 * gauss(u, 0.0, 0.34) * smoothstep(0.64, 0.98, t);
      const chestVolume = 0.016 * gauss(u, 0.0, 0.55) * smoothstep(0.10, 0.62, t) * (1.0 - 0.5 * t);

      positions[idx * 3] = rx * Math.sin(u);
      positions[idx * 3 + 1] = y + trapSlope + crewneckDip;
      positions[idx * 3 + 2] = rz * Math.cos(u) + chestVolume;
      idx += 1;
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = (iv + 1) * (segU + 1) + iu;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export function createTwinPortraitBust(
  name: string,
  accentColorHex: number,
  trackDisposable: <T extends { dispose: () => void }>(res: T) => T,
  trackOpacity: (mat: THREE.Material, baseOpacity: number) => void,
): TwinPortraitController {
  const group = new THREE.Group();
  group.name = name;

  // 1. Warm stylized character head & neck (matte sand/terracotta ceramic aesthetic)
  const headData = buildHeadGeometry();
  trackDisposable(headData.geometry);
  const headMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.02,
      transparent: true,
      opacity: 1.0,
    }),
  );
  trackOpacity(headMat, 1.0);
  const headMesh = new THREE.Mesh(headData.geometry, headMat);
  headMesh.name = `${name}_head`;
  headMesh.morphTargetInfluences = [0.0];
  group.add(headMesh);

  // Subtle lip warmth strip cleanly blended along relaxed closed mouth line
  const lipPts: THREE.Vector3[] = [];
  for (let i = -6; i <= 6; i++) {
    const u = (i / 6) * 0.19;
    const lipPt = evaluateHeadVertex(u, 0.376 - 0.002 * (1 - (i / 6) * (i / 6)), false);
    lipPts.push(new THREE.Vector3(lipPt.x, lipPt.y, lipPt.z + 0.0028));
  }
  const lipCurve = new THREE.CatmullRomCurve3(lipPts);
  const lipGeo = trackDisposable(new THREE.TubeGeometry(lipCurve, 14, 0.0036, 6, false));
  const lipMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0xa86f60,
      roughness: 0.78,
      metalness: 0.01,
      transparent: true,
      opacity: 0.84,
    }),
  );
  trackOpacity(lipMat, 0.84);
  const lipMesh = new THREE.Mesh(lipGeo, lipMat);
  lipMesh.name = `${name}_lipLine`;
  group.add(lipMesh);

  // 2. Proportional warm ears cleanly flush with temporal jaw surface
  const earGeo = trackDisposable(new THREE.SphereGeometry(0.024, 14, 12));
  const earMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0xd0a78d,
      roughness: 0.74,
      metalness: 0.02,
      transparent: true,
      opacity: 1.0,
    }),
  );
  trackOpacity(earMat, 1.0);

  for (const side of [-1, 1] as const) {
    const earAnchor = evaluateHeadVertex(side * Math.PI * 0.5, 0.54, false);
    const ear = new THREE.Mesh(earGeo, earMat);
    ear.name = `${name}_ear_${side < 0 ? "L" : "R"}`;
    ear.scale.set(0.45, 1.18, 0.72);
    ear.position.set(earAnchor.x + side * 0.004, earAnchor.y, earAnchor.z - 0.006);
    ear.rotation.y = side * -0.18;
    group.add(ear);
  }

  // 3. Calm stylized almond eyes integrated directly at evaluated surface depth
  // Proportional slate-espresso irises covered ~25% by soft upper eyelids so gaze feels calm & human
  const scleraGeo = trackDisposable(new THREE.SphereGeometry(0.023, 18, 14));
  const scleraMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0xeee4db,
      roughness: 0.58,
      metalness: 0.02,
      transparent: true,
      opacity: 1.0,
    }),
  );
  trackOpacity(scleraMat, 1.0);

  const irisGeo = trackDisposable(new THREE.SphereGeometry(0.0135, 16, 12));
  const irisMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0x3b3532,
      roughness: 0.48,
      metalness: 0.05,
      transparent: true,
      opacity: 1.0,
    }),
  );
  trackOpacity(irisMat, 1.0);

  const eyeHighlightGeo = trackDisposable(new THREE.SphereGeometry(0.0034, 8, 8));
  const eyeHighlightMat = trackDisposable(
    new THREE.MeshBasicMaterial({
      color: 0xfff8f0,
      transparent: true,
      opacity: 0.72,
    }),
  );
  trackOpacity(eyeHighlightMat, 0.72);

  const upperLidMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0x523f35,
      roughness: 0.68,
      metalness: 0.02,
      transparent: true,
      opacity: 0.94,
    }),
  );
  trackOpacity(upperLidMat, 0.94);

  const inwardGazeBias = name.includes("earth") ? 0.0022 : -0.0022;

  for (const side of [-1, 1] as const) {
    const centerPt = evaluateHeadVertex(side * 0.34, 0.585, false);
    const outerPt = evaluateHeadVertex(side * 0.49, 0.585, false);
    const innerPt = evaluateHeadVertex(side * 0.20, 0.585, false);

    // Calm almond sclera cushion
    const eyeCushion = new THREE.Mesh(scleraGeo, scleraMat);
    eyeCushion.name = `${name}_eye_${side < 0 ? "L" : "R"}`;
    eyeCushion.scale.set(1.20, 0.58, 0.40);
    eyeCushion.position.set(centerPt.x, centerPt.y, centerPt.z + 0.0030);
    eyeCushion.rotation.y = side * 0.22;

    // Proportional soft espresso iris tucked behind calm upper lid (never wide-eyed stare)
    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.name = `${name}_iris_${side < 0 ? "L" : "R"}`;
    iris.scale.set(1.06, 0.96, 0.38);
    iris.position.set(centerPt.x + inwardGazeBias, centerPt.y - 0.0012, centerPt.z + 0.0090);
    iris.rotation.y = side * 0.22;

    // Gentle pinprick specular catchlight
    const glint = new THREE.Mesh(eyeHighlightGeo, eyeHighlightMat);
    glint.name = `${name}_eyeGlint_${side < 0 ? "L" : "R"}`;
    glint.scale.setScalar(0.65);
    glint.position.set(centerPt.x + inwardGazeBias - 0.0032, centerPt.y + 0.0024, centerPt.z + 0.0136);

    // Gently arched calm upper eyelid (relaxed horizontal poise, resting flush over upper iris)
    const lidPts = [
      new THREE.Vector3(innerPt.x, innerPt.y + 0.0018, innerPt.z + 0.0085),
      new THREE.Vector3(centerPt.x, centerPt.y + 0.0082, centerPt.z + 0.0114),
      new THREE.Vector3(outerPt.x, outerPt.y + 0.0018, outerPt.z + 0.0082),
    ];
    const lidCurve = new THREE.CatmullRomCurve3(lidPts);
    const lidGeo = trackDisposable(new THREE.TubeGeometry(lidCurve, 12, 0.0040, 6, false));
    const upperLid = new THREE.Mesh(lidGeo, upperLidMat);
    upperLid.name = `${name}_lid_${side < 0 ? "L" : "R"}`;

    group.add(eyeCushion, iris, glint, upperLid);
  }

  // 4. Sculpted hair cap & natural arched eyebrows resting flush on evaluated brow plane
  const hairData = buildHairGeometry();
  trackDisposable(hairData.geometry);
  const hairMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
      metalness: 0.02,
      transparent: true,
      opacity: 1.0,
    }),
  );
  trackOpacity(hairMat, 1.0);
  const hairMesh = new THREE.Mesh(hairData.geometry, hairMat);
  hairMesh.name = `${name}_hair`;
  group.add(hairMesh);

  const browMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0x3b2c25,
      roughness: 0.82,
      metalness: 0.02,
      transparent: true,
      opacity: 1.0,
    }),
  );
  trackOpacity(browMat, 1.0);

  const makeBrow = (side: -1 | 1): THREE.Mesh => {
    const p0 = evaluateHeadVertex(side * 0.16, 0.635, false);
    const p1 = evaluateHeadVertex(side * 0.34, 0.644, false);
    const p2 = evaluateHeadVertex(side * 0.51, 0.633, false);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(p0.x, p0.y, p0.z + 0.0045),
      new THREE.Vector3(p1.x, p1.y, p1.z + 0.0052),
      new THREE.Vector3(p2.x, p2.y, p2.z + 0.0045),
    ]);
    const geo = trackDisposable(new THREE.TubeGeometry(curve, 12, 0.0052, 6, false));
    const mesh = new THREE.Mesh(geo, browMat);
    mesh.name = `${name}_${side < 0 ? "browL" : "browR"}`;
    return mesh;
  };
  const browLeftMesh = makeBrow(-1);
  const browRightMesh = makeBrow(1);
  group.add(browLeftMesh, browRightMesh);

  // 5. Muted slate-indigo crewneck technical jacket torso & restrained collar band (high contrast on #0e131e)
  const torsoGeo = trackDisposable(buildTorsoGeometry());
  const torsoMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0x3a4b63,
      roughness: 0.78,
      metalness: 0.08,
      transparent: true,
      opacity: 1.0,
    }),
  );
  trackOpacity(torsoMat, 1.0);
  const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
  torsoMesh.name = `${name}_torso`;
  group.add(torsoMesh);

  // Crisp bottom cap closing the sculpted torso silhouette cleanly
  const torsoBaseCapGeo = trackDisposable(new THREE.CircleGeometry(0.288, 44));
  torsoBaseCapGeo.rotateX(Math.PI * 0.5);
  const torsoBaseCapMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0x2b394c,
      roughness: 0.72,
      metalness: 0.14,
      transparent: true,
      opacity: 1.0,
    }),
  );
  trackOpacity(torsoBaseCapMat, 1.0);
  const torsoCap = new THREE.Mesh(torsoBaseCapGeo, torsoBaseCapMat);
  torsoCap.name = `${name}_torsoBase`;
  torsoCap.scale.set(1.0, 1.0, 0.51);
  torsoCap.position.set(0.0, -0.328, 0.0);
  group.add(torsoCap);

  // Tailored crewneck collar cuff with restrained cyan/lavender trim line (no glowing ring)
  const neckRibGeo = trackDisposable(new THREE.TorusGeometry(0.094, 0.011, 10, 32));
  neckRibGeo.rotateX(Math.PI * 0.5);
  const neckRibMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0x526784,
      roughness: 0.74,
      metalness: 0.06,
      transparent: true,
      opacity: 1.0,
    }),
  );
  trackOpacity(neckRibMat, 1.0);
  const neckRibMesh = new THREE.Mesh(neckRibGeo, neckRibMat);
  neckRibMesh.name = `${name}_collarRib`;
  neckRibMesh.position.set(0.0, -0.106, 0.008);
  neckRibMesh.scale.set(1.0, 1.0, 1.05);
  group.add(neckRibMesh);

  // Subtle woven identity piping along upper chest seam (muted cyan / lavender)
  const pipingGeo = trackDisposable(new THREE.TorusGeometry(0.101, 0.0036, 8, 36));
  pipingGeo.rotateX(Math.PI * 0.5);
  const pipingMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: accentColorHex,
      roughness: 0.52,
      metalness: 0.25,
      transparent: true,
      opacity: 0.78,
    }),
  );
  trackOpacity(pipingMat, 0.78);
  const accentCollarMesh = new THREE.Mesh(pipingGeo, pipingMat);
  accentCollarMesh.name = `${name}_collarAccent`;
  accentCollarMesh.position.set(0.0, -0.118, 0.010);
  accentCollarMesh.scale.set(1.0, 1.0, 1.06);
  group.add(accentCollarMesh);

  // Dignified warm color palettes (never sick grey skin)
  const youthHairColor = new THREE.Color(0x3b2c25);
  const silverHairColor = new THREE.Color(0xcbd1d9);
  const youthSkinColor = new THREE.Color(0xd8b197);
  const matureSkinBaseColor = new THREE.Color(0xcfa68c);
  const creaseWarmPatinaColor = new THREE.Color(0x9e7660);
  const tempColor = new THREE.Color();

  let currentAging = evaluateTwinAgingState(INITIAL_AGE_YEARS);
  let lastQuantized = -1;

  return {
    group,
    headMesh,
    hairMesh,
    browLeftMesh,
    browRightMesh,
    torsoMesh,
    accentCollarMesh,
    getAgingState() {
      return currentAging;
    },
    setAge(ageYears, _opacity = 1.0, force = false) {
      currentAging = evaluateTwinAgingState(ageYears);
      const q = Math.round(currentAging.normalizedAge * 400);
      if (!force && q === lastQuantized) return;
      lastQuantized = q;

      if (headMesh.morphTargetInfluences) {
        headMesh.morphTargetInfluences[0] = currentAging.morphInfluence;
      }

      // Warm, healthy skin progression + gentle warm taupe patina inside maturity creases
      const headColorAttr = headData.geometry.getAttribute("color") as THREE.BufferAttribute;
      const hArr = headColorAttr.array as Float32Array;
      const cf = currentAging.creaseFactor;
      for (let i = 0; i < headData.creaseWeights.length; i++) {
        tempColor.copy(youthSkinColor).lerp(matureSkinBaseColor, cf * 0.55);
        const w = headData.creaseWeights[i] * cf;
        if (w > 0.001) {
          tempColor.lerp(creaseWarmPatinaColor, clamp(w * 0.44, 0.0, 0.48));
        }
        hArr[i * 3] = tempColor.r;
        hArr[i * 3 + 1] = tempColor.g;
        hArr[i * 3 + 2] = tempColor.b;
      }
      headColorAttr.needsUpdate = true;

      earMat.color.copy(youthSkinColor).lerp(matureSkinBaseColor, cf * 0.55);

      // Temple-first hair silvering
      const hairColorAttr = hairData.geometry.getAttribute("color") as THREE.BufferAttribute;
      const hairArr = hairColorAttr.array as Float32Array;
      const sf = currentAging.silverFactor;
      for (let i = 0; i < hairData.greySensitivity.length; i++) {
        const g = clamp(sf * hairData.greySensitivity[i], 0.0, 1.0);
        tempColor.copy(youthHairColor).lerp(silverHairColor, g);
        hairArr[i * 3] = tempColor.r;
        hairArr[i * 3 + 1] = tempColor.g;
        hairArr[i * 3 + 2] = tempColor.b;
      }
      hairColorAttr.needsUpdate = true;

      browMat.color.copy(youthHairColor).lerp(silverHairColor, sf * 0.45);
    },
  };
}
