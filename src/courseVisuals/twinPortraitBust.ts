/**
 * Sculptural Anatomical Twin Portrait Bust & Continuous Aging Helper
 *
 * Local helper for src/courseVisuals/modernPhysicsTwins.ts.
 * Builds two identical museum-grade observatory portrait busts (warm archival
 * alabaster-ceramic bust on brushed dark-graphite plinth) driven by one shared
 * continuous aging function f(ageYears) for ageYears in [30, 50]:
 *   - Morph-target facial maturity creases (forehead furrows, glabella, crow's feet,
 *     nasolabial folds, tear troughs, and gentle lower-cheek maturity) on shared
 *     anatomical head topology.
 *   - Vertex-colored crease patina and realistic temple-first hair silvering
 *     (leaving crown darker at Age 46 while temples & top feather silver visibly at 50).
 *   - Zero per-frame geometry or material allocation; updates only on meaningful age delta.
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
  readonly pedestalRingMesh: THREE.Mesh;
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
 * Illustrative scaling amplifies late-40s -> 50 markers cleanly so the 4-year difference
 * (50 vs 46) reads visually with zero threshold pops.
 */
export function evaluateTwinAgingState(ageYears: number): TwinAgingState {
  const safeAge = Number.isFinite(ageYears)
    ? clamp(ageYears, INITIAL_AGE_YEARS, INITIAL_AGE_YEARS + MAX_AGE_SPAN_YEARS)
    : INITIAL_AGE_YEARS;
  const u = (safeAge - INITIAL_AGE_YEARS) / MAX_AGE_SPAN_YEARS; // 0 at 30, 0.80 at 46, 1.0 at 50
  // Smooth C1 monotonic curves with strong visual separation between Age 46 (u=0.8) and Age 50 (u=1.0)
  const creaseFactor = clamp(0.24 * u + 0.76 * Math.pow(u, 2.35), 0.0, 1.0);
  const silverFactor = clamp(0.14 * u + 0.86 * Math.pow(u, 3.05), 0.0, 1.0);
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
  readonly baseColors: Float32Array;
  readonly creaseWeights: Float32Array;
}

function evaluateHeadVertex(
  u: number,
  v: number,
  aged: boolean,
): { x: number; y: number; z: number; creaseWeight: number } {
  // u in [-PI, +PI], 0 = front (+Z); v in [0, 1], 0 = neck base (-0.07), 1 = crown (+0.53)
  const cosU = Math.cos(u);
  const sinU = Math.sin(u);
  const absU = Math.abs(u);
  const frontMask = smoothstep(1.65, 0.25, absU);

  const y = -0.07 + v * 0.60;

  // Monotonic classical silhouette: graceful neck -> smooth jaw taper -> full cheeks -> domed cranium
  const neckMask = 1.0 - smoothstep(0.16, 0.34, v);
  const ovalFactor = smoothstep(0.22, 0.66, v);
  let rx = 0.082 * neckMask + (1.0 - neckMask) * (0.114 + 0.044 * ovalFactor);
  let rz = 0.088 * neckMask + (1.0 - neckMask) * (0.140 + 0.044 * ovalFactor);

  // Smooth classical cranial dome taper (v > 0.71)
  if (v > 0.71) {
    const t = clamp((v - 0.71) / 0.29, 0.0, 1.0);
    const dome = Math.sqrt(Math.max(0.0, 1.0 - t * t));
    rx *= 0.16 + 0.84 * dome;
    rz *= 0.16 + 0.84 * dome;
  }

  // Smooth front chin projection vs receding throat (no horizontal neck pinch ring)
  let zShift = -0.014 * neckMask + 0.012 * (1.0 - neckMask);
  const jawTaper = smoothstep(0.19, 0.28, v) * (1.0 - smoothstep(0.38, 0.56, v));
  if (cosU > 0) {
    // Graceful egg-shaped chin taper toward front centerline
    rx *= 1.0 - 0.12 * jawTaper * Math.pow(cosU, 1.6);
    zShift += 0.010 * jawTaper * Math.pow(cosU, 1.4);
  }

  // Gentle occipital curve at back of skull
  if (cosU < 0) {
    rz += 0.014 * gauss(v, 0.62, 0.18) * Math.abs(cosU);
    rz -= 0.010 * gauss(v, 0.26, 0.12) * Math.abs(cosU);
  }

  let x = rx * sinU;
  let z = rz * cosU + zShift;

  // Serene facial relief oriented cleanly in Z rather than jutting laterally in X
  let featureDeltaZ = 0.0;
  let creaseWeight = 0.0;

  if (frontMask > 0.001) {
    // Gentle chin eminence & soft labiomental dimple
    featureDeltaZ += 0.013 * gauss(v, 0.268, 0.052) * gauss(u, 0.0, 0.26);
    featureDeltaZ -= 0.004 * gauss(v, 0.326, 0.026) * gauss(u, 0.0, 0.22);

    // Serene closed lips (soft pillowed plane, delicate mouth seam)
    const mouthSpan = gauss(u, 0.0, 0.20);
    featureDeltaZ += 0.009 * gauss(v, 0.358, 0.025) * mouthSpan;
    featureDeltaZ += 0.009 * gauss(v, 0.394, 0.024) * mouthSpan;
    featureDeltaZ -= 0.0032 * gauss(v, 0.376, 0.009) * gauss(u, 0.0, 0.16);
    featureDeltaZ -= 0.002 * gauss(v, 0.428, 0.024) * gauss(u, 0.0, 0.055);

    // Classical straight nasal bridge, tip & delicate nostrils
    const noseBridge =
      0.036 * gauss(u, 0.0, 0.105) * smoothstep(0.43, 0.51, v) * (1.0 - smoothstep(0.61, 0.69, v));
    const noseTip = 0.016 * gauss(v, 0.478, 0.036) * gauss(u, 0.0, 0.12);
    const nostrils = 0.007 * gauss(v, 0.464, 0.022) * gauss(absU, 0.15, 0.068);
    featureDeltaZ += noseBridge + noseTip + nostrils;

    // Smooth youthful mid-cheek fullness (front Z relief only, clean oval X silhouette)
    featureDeltaZ += 0.012 * gauss(v, 0.505, 0.092) * gauss(absU, 0.44, 0.30);

    // Gentle orbital sockets beneath calm supraorbital brow arch
    const eyeSocket = gauss(v, 0.600, 0.045) * gauss(absU, 0.33, 0.15);
    featureDeltaZ -= 0.018 * eyeSocket;

    const browArchV = 0.666 - 0.010 * Math.pow(absU / 0.62, 2.0);
    featureDeltaZ += 0.012 * gauss(v, browArchV, 0.032) * smoothstep(0.74, 0.16, absU);

    // Aging creases & maturity cues (Age 30 -> Age 50 morph target)
    const f1 = gauss(v, 0.722, 0.009) * smoothstep(0.54, 0.10, absU);
    const f2 = gauss(v, 0.758, 0.009) * smoothstep(0.48, 0.10, absU);
    const f3 = gauss(v, 0.794, 0.0085) * smoothstep(0.38, 0.10, absU);
    const foreheadCrease = f1 + f2 + 0.85 * f3;

    const glabella = gauss(v, 0.656, 0.028) * gauss(absU, 0.072, 0.028);

    const foldCenterU = 0.215 + ((0.49 - v) / 0.17) * 0.135;
    const nasolabial =
      gauss(absU, foldCenterU, 0.034) * smoothstep(0.32, 0.365, v) * (1.0 - smoothstep(0.47, 0.515, v));

    const crowsFeet =
      gauss(absU, 0.54, 0.058) *
      (gauss(v, 0.614, 0.010) + gauss(v, 0.586, 0.010));
    const underEye = gauss(v, 0.548, 0.022) * gauss(absU, 0.33, 0.13);

    const cheekMature = gauss(v, 0.420, 0.062) * gauss(absU, 0.44, 0.19);

    creaseWeight = clamp(
      0.88 * foreheadCrease + 0.92 * glabella + 0.96 * nasolabial + 0.82 * crowsFeet + 0.78 * underEye,
      0.0,
      1.0,
    );

    if (aged) {
      featureDeltaZ -= 0.0046 * foreheadCrease;
      featureDeltaZ -= 0.0042 * glabella;
      featureDeltaZ -= 0.0064 * nasolabial;
      featureDeltaZ -= 0.0038 * crowsFeet;
      featureDeltaZ -= 0.0048 * underEye;
      featureDeltaZ -= 0.0036 * cheekMature;
    }
  }

  z += featureDeltaZ * frontMask;

  return { x, y, z, creaseWeight };
}

function buildSculptedHeadGeometry(): HeadGeometryData {
  const segU = 96;
  const segV = 72;
  const vertCount = (segU + 1) * (segV + 1);

  const basePositions = new Float32Array(vertCount * 3);
  const agedPositions = new Float32Array(vertCount * 3);
  const baseColors = new Float32Array(vertCount * 3);
  const creaseWeights = new Float32Array(vertCount);
  const indices: number[] = [];

  // Warm museum mineral-alabaster tone
  const baseColor = new THREE.Color(0xcbc4bb);

  let idx = 0;
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    for (let iu = 0; iu <= segU; iu++) {
      // Snap periodic seam exactly at iu === segU so normals match cleanly at back of neck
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

      baseColors[idx * 3] = baseColor.r;
      baseColors[idx * 3 + 1] = baseColor.g;
      baseColors[idx * 3 + 2] = baseColor.b;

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

  const colorAttr = new THREE.BufferAttribute(new Float32Array(baseColors), 3);
  colorAttr.setUsage(THREE.DynamicDrawUsage);
  baseGeo.setAttribute("color", colorAttr);

  return { geometry: baseGeo, baseColors, creaseWeights };
}

interface HairGeometryData {
  readonly geometry: THREE.BufferGeometry;
  readonly greySensitivity: Float32Array;
}

function buildSculptedHairGeometry(): HairGeometryData {
  const segU = 72;
  const segV = 34;
  const vertCount = (segU + 1) * (segV + 1);
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const greySensitivity = new Float32Array(vertCount);
  const indices: number[] = [];

  const youthHair = new THREE.Color(0x28272c);

  let idx = 0;
  for (let iv = 0; iv <= segV; iv++) {
    const t = iv / segV; // 0 = hairline bevel, 1 = top crown
    for (let iu = 0; iu <= segU; iu++) {
      const iuWrapped = iu === segU ? 0 : iu;
      const u = -Math.PI + (iuWrapped / segU) * (2.0 * Math.PI);
      const absU = Math.abs(u);

      // Swept natural hairline: higher curved temples, gentle side part, tapered nape
      const templeArch = 0.22 * gauss(absU, 1.48, 0.34);
      const napeDip = 0.42 * smoothstep(1.80, 2.75, absU);
      const sidePartWave = 0.045 * gauss(u, -0.32, 0.28) - 0.015 * gauss(u, 0.28, 0.24);
      const vStart = clamp(0.815 - templeArch - napeDip + sidePartWave, 0.34, 0.86);

      const v = vStart + t * (1.0 - vStart);
      const headPt = evaluateHeadVertex(u, v, false);

      // Seamless bevel at t=0 so hair settles smoothly into scalp rather than floating like a helmet
      const bevelIn = -0.0025 * (1.0 - smoothstep(0.0, 0.10, t));
      const crest =
        smoothstep(0.06, 0.36, t) *
        (0.013 + 0.008 * smoothstep(0.22, 0.88, t) + 0.003 * Math.cos(u * 4.0 + t * 2.5));
      const volume = bevelIn + crest;

      const radLen = Math.hypot(headPt.x, headPt.z) || 1.0;
      const nx = headPt.x / radLen;
      const nz = headPt.z / radLen;
      const ny = smoothstep(0.68, 1.0, v) * 0.80;

      positions[idx * 3] = headPt.x + nx * volume;
      positions[idx * 3 + 1] = headPt.y + ny * volume;
      positions[idx * 3 + 2] = headPt.z + nz * volume;

      colors[idx * 3] = youthHair.r;
      colors[idx * 3 + 1] = youthHair.g;
      colors[idx * 3 + 2] = youthHair.b;

      // Realistic salt-and-pepper map:
      // Temples silver sharply (0.85..1.0), while crown stays noticeably darker at Age 46 (0.14..0.28)
      // and frosts naturally across top at Age 50.
      const templeZone = gauss(absU, 1.42, 0.48) * (1.0 - smoothstep(0.18, 0.66, t));
      const sideStreak = gauss(u, -0.34, 0.14) * (1.0 - smoothstep(0.25, 0.82, t));
      const crownBase = 0.10 + 0.16 * smoothstep(0.25, 0.92, t);
      greySensitivity[idx] = clamp(Math.max(crownBase, Math.max(templeZone, sideStreak * 0.72)), 0.10, 1.0);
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

function buildSculptedShouldersGeometry(): THREE.BufferGeometry {
  // Architectural classical-drape bust plinth shoulders (y in [-0.31, -0.05])
  const segU = 64;
  const segV = 28;
  const vertCount = (segU + 1) * (segV + 1);
  const positions = new Float32Array(vertCount * 3);
  const indices: number[] = [];

  let idx = 0;
  for (let iv = 0; iv <= segV; iv++) {
    const t = iv / segV;
    const y = -0.31 + t * 0.26;

    const shoulderProfile = 1.0 - smoothstep(0.28, 1.0, t);
    const rx = 0.084 + 0.168 * Math.pow(shoulderProfile, 0.68);
    const rz = 0.088 + 0.046 * Math.pow(shoulderProfile, 0.80);

    for (let iu = 0; iu <= segU; iu++) {
      const iuWrapped = iu === segU ? 0 : iu;
      const u = -Math.PI + (iuWrapped / segU) * (2.0 * Math.PI);
      const absU = Math.abs(u);
      const trapLift = 0.020 * gauss(absU, 1.57, 0.55) * smoothstep(0.32, 0.88, t);
      const collarDip = -0.024 * gauss(u, 0.0, 0.30) * smoothstep(0.60, 0.98, t);
      const chestCushion = 0.015 * gauss(u, 0.0, 0.52) * smoothstep(0.06, 0.55, t) * (1.0 - t);

      positions[idx * 3] = rx * Math.sin(u);
      positions[idx * 3 + 1] = y + trapLift + collarDip;
      positions[idx * 3 + 2] = rz * Math.cos(u) + chestCushion;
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

  // 1. Sculpted head & neck with continuous aging morph target & warm museum patina
  const headData = buildSculptedHeadGeometry();
  trackDisposable(headData.geometry);
  const headMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.48,
      metalness: 0.08,
      transparent: true,
      opacity: 1.0,
    }),
  );
  trackOpacity(headMat, 1.0);
  const headMesh = new THREE.Mesh(headData.geometry, headMat);
  headMesh.name = `${name}_head`;
  headMesh.morphTargetInfluences = [0.0];
  group.add(headMesh);

  // 2. Sculpted ears seamlessly tucked beside temporal curve
  const earGeo = trackDisposable(new THREE.TorusGeometry(0.025, 0.0095, 12, 22, Math.PI * 1.45));
  const earMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0xc1bab1,
      roughness: 0.50,
      metalness: 0.08,
      transparent: true,
      opacity: 1.0,
    }),
  );
  trackOpacity(earMat, 1.0);

  const earLeft = new THREE.Mesh(earGeo, earMat);
  earLeft.name = `${name}_earLeft`;
  earLeft.position.set(-0.148, 0.275, -0.012);
  earLeft.rotation.set(0.08, -Math.PI * 0.43, 0.22);

  const earRight = new THREE.Mesh(earGeo, earMat);
  earRight.name = `${name}_earRight`;
  earRight.position.set(0.148, 0.275, -0.012);
  earRight.rotation.set(0.08, Math.PI * 0.43, -0.22);
  group.add(earLeft, earRight);

  // 3. Calm sculpted eyes (alabaster orb + focused slate iris + bronze-patina upper lash shadow rim)
  const eyeBallGeo = trackDisposable(new THREE.SphereGeometry(0.020, 20, 14));
  const eyeStoneMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0xc2bbb2,
      roughness: 0.42,
      metalness: 0.08,
      transparent: true,
      opacity: 1.0,
    }),
  );
  trackOpacity(eyeStoneMat, 1.0);

  const irisGeo = trackDisposable(new THREE.CircleGeometry(0.009, 18));
  const irisMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0x454d58,
      roughness: 0.42,
      metalness: 0.18,
      transparent: true,
      opacity: 0.94,
    }),
  );
  trackOpacity(irisMat, 0.94);

  const upperLidGeo = trackDisposable(new THREE.TorusGeometry(0.0215, 0.0054, 10, 20, Math.PI));
  const upperLidMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0x6f6963,
      roughness: 0.55,
      metalness: 0.10,
      transparent: true,
      opacity: 0.92,
    }),
  );
  trackOpacity(upperLidMat, 0.92);
  const lowerLidGeo = trackDisposable(new THREE.TorusGeometry(0.021, 0.0040, 8, 18, Math.PI));
  lowerLidGeo.rotateZ(Math.PI);

  for (const side of [-1, 1] as const) {
    const ex = side * 0.052;
    const ey = 0.290;
    const ez = 0.156;

    const eyeOrb = new THREE.Mesh(eyeBallGeo, eyeStoneMat);
    eyeOrb.name = `${name}_eye_${side < 0 ? "L" : "R"}`;
    eyeOrb.scale.set(1.06, 0.72, 0.72);
    eyeOrb.position.set(ex, ey, ez);

    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.name = `${name}_iris_${side < 0 ? "L" : "R"}`;
    iris.position.set(ex, ey - 0.001, ez + 0.0165);
    iris.rotation.y = side * 0.18;

    const upperLid = new THREE.Mesh(upperLidGeo, upperLidMat);
    upperLid.name = `${name}_lid_${side < 0 ? "L" : "R"}`;
    upperLid.position.set(ex, ey + 0.0022, ez + 0.0062);
    upperLid.rotation.set(0.26, side * 0.18, side * 0.05);

    const lowerLid = new THREE.Mesh(lowerLidGeo, earMat);
    lowerLid.name = `${name}_lowerLid_${side < 0 ? "L" : "R"}`;
    lowerLid.position.set(ex, ey - 0.0018, ez + 0.004);
    lowerLid.rotation.set(-0.16, side * 0.18, side * 0.04);

    group.add(eyeOrb, iris, upperLid, lowerLid);
  }

  // 4. Sculpted hair cap + eyebrows (dynamic temple-first silvering)
  const hairData = buildSculptedHairGeometry();
  trackDisposable(hairData.geometry);
  const hairMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.68,
      metalness: 0.12,
      transparent: true,
      opacity: 1.0,
    }),
  );
  trackOpacity(hairMat, 1.0);
  const hairMesh = new THREE.Mesh(hairData.geometry, hairMat);
  hairMesh.name = `${name}_hair`;
  group.add(hairMesh);

  const browGeo = trackDisposable(new THREE.CapsuleGeometry(0.0055, 0.042, 6, 12));
  browGeo.rotateZ(Math.PI * 0.5);
  const browMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0x353439,
      roughness: 0.72,
      metalness: 0.12,
      transparent: true,
      opacity: 1.0,
    }),
  );
  trackOpacity(browMat, 1.0);

  const browLeftMesh = new THREE.Mesh(browGeo, browMat);
  browLeftMesh.name = `${name}_browL`;
  browLeftMesh.position.set(-0.054, 0.328, 0.189);
  browLeftMesh.rotation.set(0.08, 0.18, 0.06);

  const browRightMesh = new THREE.Mesh(browGeo, browMat);
  browRightMesh.name = `${name}_browR`;
  browRightMesh.position.set(0.054, 0.328, 0.189);
  browRightMesh.rotation.set(0.08, -0.18, -0.06);
  group.add(browLeftMesh, browRightMesh);

  // 5. Restrained museum draped shoulders & brushed dark plinth with subtle hairline trim
  const shouldersGeo = trackDisposable(buildSculptedShouldersGeometry());
  const shouldersMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0x202733,
      roughness: 0.68,
      metalness: 0.22,
      transparent: true,
      opacity: 1.0,
    }),
  );
  trackOpacity(shouldersMat, 1.0);
  const shouldersMesh = new THREE.Mesh(shouldersGeo, shouldersMat);
  shouldersMesh.name = `${name}_shoulders`;
  group.add(shouldersMesh);

  const collarGeo = trackDisposable(new THREE.TorusGeometry(0.094, 0.0065, 10, 32));
  collarGeo.rotateX(Math.PI * 0.5);
  const collarMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: accentColorHex,
      roughness: 0.44,
      metalness: 0.48,
      transparent: true,
      opacity: 0.62,
    }),
  );
  trackOpacity(collarMat, 0.62);
  const accentCollarMesh = new THREE.Mesh(collarGeo, collarMat);
  accentCollarMesh.name = `${name}_collarAccent`;
  accentCollarMesh.position.set(0.0, -0.058, 0.008);
  accentCollarMesh.scale.set(1.0, 1.0, 1.08);
  group.add(accentCollarMesh);

  const plinthGeo = trackDisposable(new THREE.CylinderGeometry(0.242, 0.258, 0.044, 44));
  const plinthMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0x161d28,
      roughness: 0.52,
      metalness: 0.44,
      transparent: true,
      opacity: 1.0,
    }),
  );
  trackOpacity(plinthMat, 1.0);
  const pedestalBase = new THREE.Mesh(plinthGeo, plinthMat);
  pedestalBase.name = `${name}_pedestalBase`;
  pedestalBase.position.set(0.0, -0.332, 0.0);
  group.add(pedestalBase);

  const ringGeo = trackDisposable(new THREE.TorusGeometry(0.245, 0.0045, 10, 48));
  ringGeo.rotateX(Math.PI * 0.5);
  const ringMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: accentColorHex,
      emissive: accentColorHex,
      emissiveIntensity: 0.22,
      roughness: 0.35,
      metalness: 0.45,
      transparent: true,
      opacity: 0.62,
    }),
  );
  trackOpacity(ringMat, 0.62);
  const pedestalRingMesh = new THREE.Mesh(ringGeo, ringMat);
  pedestalRingMesh.name = `${name}_pedestalRing`;
  pedestalRingMesh.position.set(0.0, -0.309, 0.0);
  group.add(pedestalRingMesh);

  const youthHairColor = new THREE.Color(0x1f2127);
  const silverHairColor = new THREE.Color(0xd2dbe5);
  const youthSkinColor = new THREE.Color(0xcbc4bb);
  const agedSkinBaseColor = new THREE.Color(0xbcb5ad);
  const creaseShadowColor = new THREE.Color(0x6d6864);
  const tempColor = new THREE.Color();

  let currentAging = evaluateTwinAgingState(INITIAL_AGE_YEARS);
  let lastQuantized = -1;

  return {
    group,
    headMesh,
    hairMesh,
    browLeftMesh,
    browRightMesh,
    pedestalRingMesh,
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

      // Skin maturity tone + subtle crease patina
      const headColorAttr = headData.geometry.getAttribute("color") as THREE.BufferAttribute;
      const hArr = headColorAttr.array as Float32Array;
      const cf = currentAging.creaseFactor;
      for (let i = 0; i < headData.creaseWeights.length; i++) {
        tempColor.copy(youthSkinColor).lerp(agedSkinBaseColor, cf * 0.65);
        const w = headData.creaseWeights[i] * cf;
        if (w > 0.001) {
          tempColor.lerp(creaseShadowColor, clamp(w * 0.56, 0.0, 0.64));
        }
        hArr[i * 3] = tempColor.r;
        hArr[i * 3 + 1] = tempColor.g;
        hArr[i * 3 + 2] = tempColor.b;
      }
      headColorAttr.needsUpdate = true;

      // Also tone ears & eyelids subtly with overall skin warmth
      earMat.color.copy(youthSkinColor).lerp(agedSkinBaseColor, cf * 0.65);
      eyeStoneMat.color.setHex(0xb9b2aa).lerp(agedSkinBaseColor, cf * 0.45);

      // Temple-first hair silvering: Age 46 retains darker crown with emerging silvered temples;
      // Age 50 shows distinctly brighter silvered temples + frosted salt-and-pepper crown.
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

      browMat.color.setHex(0x353439).lerp(silverHairColor, sf * 0.46);
    },
  };
}
