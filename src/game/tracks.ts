import * as THREE from 'three';
import {
  createAsphaltTexture,
  createBuildingWindowTexture,
  createCheckeredTexture,
  createGantryBannerTexture,
  createGroundTexture,
  createKerbTexture,
  createSkyDomeTexture,
} from './textures';
import { LevelDefinition, MinimapPoint } from './types';

export interface TrackSample {
  t: number;
  point: THREE.Vector3;
  tangent: THREE.Vector3;
  left: THREE.Vector3;
  curvature: number;
}

export interface TrackProjection {
  t: number;
  index: number;
  point: THREE.Vector3;
  tangent: THREE.Vector3;
  left: THREE.Vector3;
  signedLateralOffset: number;
  distanceSq: number;
}

export interface BuiltTrack {
  definition: LevelDefinition;
  curve: THREE.CatmullRomCurve3;
  samples: TrackSample[];
  totalLength: number;
  minimapPoints: MinimapPoint[];
  group: THREE.Group;
  gantryLights: THREE.MeshStandardMaterial[];
  projectPoint: (x: number, z: number, hintIndex?: number) => TrackProjection;
  sampleAtT: (t: number, outPos: THREE.Vector3, outTan: THREE.Vector3, outLeft: THREE.Vector3) => void;
  dispose: () => void;
}

const _tmpV1 = new THREE.Vector3();

function computeTerrainBaseHeight(
  x: number,
  z: number,
  terrainStyle: LevelDefinition['terrainStyle'],
  seedPhase: number,
): number {
  const s1 = Math.sin(x * 0.011 + seedPhase) * Math.cos(z * 0.011 - seedPhase * 0.7);
  const s2 = Math.sin(x * 0.023 - seedPhase * 1.3) * Math.sin(z * 0.019 + seedPhase * 0.5);
  const radial = Math.hypot(x, z);
  const rimRise = Math.max(0, (radial - 255) * 0.14);

  if (terrainStyle === 'coastal') {
    const coastalSlope = Math.max(-5.2, Math.min(18, (x + 60) * 0.048));
    return coastalSlope + s1 * 5.8 + s2 * 2.2 + rimRise * 0.45 - 1.8;
  }
  if (terrainStyle === 'canyon') {
    const terrace = Math.round((s1 * 12 + s2 * 4) / 3.5) * 3.5;
    return Math.max(-2.5, terrace) + rimRise * 1.15 - 1.2;
  }
  if (terrainStyle === 'crater') {
    const rim = Math.max(0, (radial - 190) * 0.18);
    return s1 * 9 + s2 * 4.5 + rim - 3.0;
  }
  if (terrainStyle === 'flat') {
    return s1 * 2.4 + s2 * 1.1 + rimRise * 0.35 - 0.8;
  }
  // hills
  return s1 * 12.5 + s2 * 4.8 + rimRise * 1.35 - 1.4;
}

function buildRibbonGeometry(
  samples: TrackSample[],
  leftEdgeOffset: number,
  rightEdgeOffset: number,
  yOffset: number,
  uRepeats: number,
  vPerMeter: number,
  totalLength: number,
): THREE.BufferGeometry {
  const count = samples.length;
  const positions = new Float32Array((count + 1) * 2 * 3);
  const uvs = new Float32Array((count + 1) * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i <= count; i++) {
    const s = samples[i % count];
    const vCoord = (i / count) * totalLength * vPerMeter;

    const lx = s.point.x + s.left.x * leftEdgeOffset;
    const ly = s.point.y + yOffset;
    const lz = s.point.z + s.left.z * leftEdgeOffset;

    const rx = s.point.x + s.left.x * rightEdgeOffset;
    const ry = s.point.y + yOffset;
    const rz = s.point.z + s.left.z * rightEdgeOffset;

    const vi = i * 6;
    positions[vi] = lx;
    positions[vi + 1] = ly;
    positions[vi + 2] = lz;
    positions[vi + 3] = rx;
    positions[vi + 4] = ry;
    positions[vi + 5] = rz;

    const ui = i * 4;
    uvs[ui] = 0;
    uvs[ui + 1] = vCoord;
    uvs[ui + 2] = uRepeats;
    uvs[ui + 3] = vCoord;

    if (i < count) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildGuardrailGeometry(samples: TrackSample[], offset: number, height: number): THREE.BufferGeometry {
  const count = samples.length;
  const positions = new Float32Array((count + 1) * 2 * 3);
  const indices: number[] = [];

  for (let i = 0; i <= count; i++) {
    const s = samples[i % count];
    const bx = s.point.x + s.left.x * offset;
    const by = s.point.y + 0.12;
    const bz = s.point.z + s.left.z * offset;

    const vi = i * 6;
    positions[vi] = bx;
    positions[vi + 1] = by;
    positions[vi + 2] = bz;
    positions[vi + 3] = bx;
    positions[vi + 4] = by + height;
    positions[vi + 5] = bz;

    if (i < count) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildTrackScene(
  definition: LevelDefinition,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): BuiltTrack {
  const group = new THREE.Group();

  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];
  const disposablesTex: THREE.Texture[] = [];

  const ctrlVectors = definition.controlPoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const curve = new THREE.CatmullRomCurve3(ctrlVectors, true, 'catmullrom', 0.45);
  const totalLength = curve.getLength();

  const sampleCount = 360;
  const samples: TrackSample[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < sampleCount; i++) {
    const t = i / sampleCount;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const left = new THREE.Vector3().crossVectors(up, tangent).normalize();
    samples.push({ t, point, tangent, left, curvature: 0 });
  }

  for (let i = 0; i < sampleCount; i++) {
    const prev = samples[(i - 2 + sampleCount) % sampleCount];
    const next = samples[(i + 2) % sampleCount];
    const dot = THREE.MathUtils.clamp(prev.tangent.dot(next.tangent), -1, 1);
    const angle = Math.acos(dot);
    const crossY = prev.tangent.x * next.tangent.z - prev.tangent.z * next.tangent.x;
    samples[i].curvature = angle * (crossY >= 0 ? 1 : -1);
  }

  const minimapPoints: MinimapPoint[] = [];
  for (let i = 0; i < sampleCount; i += 3) {
    minimapPoints.push({ x: samples[i].point.x, z: samples[i].point.z });
  }

  const projectPoint = (x: number, z: number, hintIndex?: number): TrackProjection => {
    let bestIdx = 0;
    let bestDistSq = Infinity;

    if (hintIndex !== undefined && hintIndex >= 0) {
      const windowRadius = 26;
      for (let offset = -windowRadius; offset <= windowRadius; offset++) {
        const idx = (hintIndex + offset + sampleCount) % sampleCount;
        const p = samples[idx].point;
        const dx = x - p.x;
        const dz = z - p.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = idx;
        }
      }
      if (bestDistSq > 900) {
        for (let i = 0; i < sampleCount; i++) {
          const p = samples[i].point;
          const dx = x - p.x;
          const dz = z - p.z;
          const dSq = dx * dx + dz * dz;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestIdx = i;
          }
        }
      }
    } else {
      for (let i = 0; i < sampleCount; i++) {
        const p = samples[i].point;
        const dx = x - p.x;
        const dz = z - p.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = i;
        }
      }
    }

    const s = samples[bestIdx];
    const next = samples[(bestIdx + 1) % sampleCount];
    const segLen = s.point.distanceTo(next.point);
    const dx = x - s.point.x;
    const dz = z - s.point.z;
    const along = dx * s.tangent.x + dz * s.tangent.z;
    const frac = THREE.MathUtils.clamp(along / Math.max(segLen, 0.001), -0.5, 1.0);
    const refinedT = (((bestIdx + frac) / sampleCount) % 1 + 1) % 1;

    _tmpV1.copy(s.point).addScaledVector(s.tangent, along);
    const signedLateralOffset = (x - _tmpV1.x) * s.left.x + (z - _tmpV1.z) * s.left.z;

    return {
      t: refinedT,
      index: bestIdx,
      point: _tmpV1.clone(),
      tangent: s.tangent,
      left: s.left,
      signedLateralOffset,
      distanceSq: bestDistSq,
    };
  };

  const sampleAtT = (t: number, outPos: THREE.Vector3, outTan: THREE.Vector3, outLeft: THREE.Vector3) => {
    const wrapped = ((t % 1) + 1) % 1;
    const fIdx = wrapped * sampleCount;
    const i0 = Math.floor(fIdx) % sampleCount;
    const i1 = (i0 + 1) % sampleCount;
    const alpha = fIdx - Math.floor(fIdx);
    const s0 = samples[i0];
    const s1 = samples[i1];

    outPos.lerpVectors(s0.point, s1.point, alpha);
    outTan.lerpVectors(s0.tangent, s1.tangent, alpha).normalize();
    outLeft.lerpVectors(s0.left, s1.left, alpha).normalize();
  };

  // 1. Procedural Sky Dome with optional starfield
  const skyTex = createSkyDomeTexture(
    definition.skyTop,
    definition.skyMid,
    definition.skyHorizon,
    definition.hasStars,
  );
  disposablesTex.push(skyTex);
  const skyGeo = new THREE.SphereGeometry(980, 28, 18);
  disposablesGeo.push(skyGeo);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false });
  disposablesMat.push(skyMat);
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyMesh);

  // 2. Sculpted Undulating Terrain smoothly carved beneath the track ribbon
  const halfW = definition.roadWidth * 0.5;
  const seedPhase = definition.levelNumber * 1.17;
  const terrainGeo = new THREE.PlaneGeometry(1320, 1320, 108, 108);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);

    let minD2 = Infinity;
    let nearestY = 0;
    for (let j = 0; j < sampleCount; j += 2) {
      const sp = samples[j].point;
      const dx = vx - sp.x;
      const dz = vz - sp.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD2) {
        minD2 = d2;
        nearestY = sp.y;
      }
    }
    const dist = Math.sqrt(minD2);
    const baseY = computeTerrainBaseHeight(vx, vz, definition.terrainStyle, seedPhase);
    const roadBedY = nearestY - 0.16;
    const blend = THREE.MathUtils.smoothstep(dist, halfW + 4.5, halfW + 34);
    posAttr.setY(i, THREE.MathUtils.lerp(roadBedY, baseY, blend));
  }
  terrainGeo.computeVertexNormals();
  disposablesGeo.push(terrainGeo);

  const groundTex = createGroundTexture(definition.groundColor, definition.groundAccent, maxAnisotropy);
  disposablesTex.push(groundTex);
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: definition.biome === 'snow' ? 0.72 : 0.94,
    metalness: 0.03,
  });
  disposablesMat.push(groundMat);
  const terrainMesh = new THREE.Mesh(terrainGeo, groundMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Environment-specific Liquid / Lava / Ice Horizon Plane
  if (definition.liquidType !== 'none' && definition.waterLevel !== null) {
    const liqGeo = new THREE.PlaneGeometry(1500, 1500);
    liqGeo.rotateX(-Math.PI / 2);
    disposablesGeo.push(liqGeo);

    let liqMat: THREE.MeshStandardMaterial;
    if (definition.liquidType === 'lava') {
      liqMat = new THREE.MeshStandardMaterial({
        color: 0xb91c1c,
        emissive: 0xff4500,
        emissiveIntensity: 1.45,
        roughness: 0.45,
        metalness: 0.1,
      });
    } else if (definition.liquidType === 'ice') {
      liqMat = new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        roughness: 0.14,
        metalness: 0.62,
      });
    } else if (definition.liquidType === 'lagoon') {
      liqMat = new THREE.MeshStandardMaterial({
        color: 0x0d9488,
        roughness: 0.2,
        metalness: 0.5,
      });
    } else {
      liqMat = new THREE.MeshStandardMaterial({
        color: 0x0c4a6e,
        roughness: 0.22,
        metalness: 0.58,
      });
    }
    disposablesMat.push(liqMat);
    const liqMesh = new THREE.Mesh(liqGeo, liqMat);
    liqMesh.position.set(0, definition.waterLevel, 0);
    group.add(liqMesh);
  }

  // 3. Asphalt Road Ribbon tailored to level surface & lane color
  const roadGeo = buildRibbonGeometry(samples, halfW, -halfW, 0.02, 1, 0.075, totalLength);
  disposablesGeo.push(roadGeo);
  const asphaltTex = createAsphaltTexture(maxAnisotropy, definition.asphaltColor, definition.laneLineColor);
  disposablesTex.push(asphaltTex);
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughness: definition.isNight ? 0.58 : 0.84,
    metalness: definition.isNight ? 0.16 : 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  disposablesMat.push(roadMat);
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // 4. Environment-Themed Apex Kerbs
  const kerbTex = createKerbTexture(maxAnisotropy, definition.kerbPrimary, definition.kerbSecondary);
  disposablesTex.push(kerbTex);
  const kerbMat = new THREE.MeshStandardMaterial({
    map: kerbTex,
    roughness: 0.68,
    metalness: 0.05,
    emissive: definition.isNight ? new THREE.Color(definition.kerbPrimary) : new THREE.Color(0x000000),
    emissiveIntensity: definition.isNight ? 0.22 : 0,
  });
  disposablesMat.push(kerbMat);

  const kerbWidth = 1.35;
  const leftKerbGeo = buildRibbonGeometry(samples, halfW + kerbWidth, halfW - 0.05, 0.055, 1, 0.28, totalLength);
  const rightKerbGeo = buildRibbonGeometry(samples, -(halfW - 0.05), -(halfW + kerbWidth), 0.055, 1, 0.28, totalLength);
  disposablesGeo.push(leftKerbGeo, rightKerbGeo);

  const leftKerb = new THREE.Mesh(leftKerbGeo, kerbMat);
  leftKerb.receiveShadow = true;
  const rightKerb = new THREE.Mesh(rightKerbGeo, kerbMat);
  rightKerb.receiveShadow = true;
  group.add(leftKerb, rightKerb);

  // 5. Outer Armco Steel Guardrails
  const barrierOffset = halfW + 4.4;
  const railMat = new THREE.MeshStandardMaterial({
    color: definition.isNight ? 0x94a3b8 : 0xb8c2cc,
    metalness: 0.72,
    roughness: 0.34,
    side: THREE.DoubleSide,
  });
  disposablesMat.push(railMat);

  const leftRailGeo = buildGuardrailGeometry(samples, barrierOffset, 0.92);
  const rightRailGeo = buildGuardrailGeometry(samples, -barrierOffset, 0.92);
  disposablesGeo.push(leftRailGeo, rightRailGeo);

  group.add(new THREE.Mesh(leftRailGeo, railMat), new THREE.Mesh(rightRailGeo, railMat));

  const dummy = new THREE.Object3D();
  const postCount = Math.floor(sampleCount / 3) * 2;
  const postGeo = new THREE.BoxGeometry(0.18, 1.05, 0.18);
  disposablesGeo.push(postGeo);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.5 });
  disposablesMat.push(postMat);
  const postInst = new THREE.InstancedMesh(postGeo, postMat, postCount);
  let postIdx = 0;
  for (let i = 0; i < sampleCount; i += 3) {
    const s = samples[i];
    for (const side of [1, -1]) {
      dummy.position.set(
        s.point.x + s.left.x * (barrierOffset + side * 0.14),
        s.point.y + 0.48,
        s.point.z + s.left.z * (barrierOffset + side * 0.14),
      );
      dummy.rotation.set(0, Math.atan2(s.tangent.x, s.tangent.z), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postInst.setMatrixAt(postIdx++, dummy.matrix);
    }
  }
  postInst.instanceMatrix.needsUpdate = true;
  postInst.computeBoundingSphere();
  group.add(postInst);

  // Night & Cybercity Illuminated Trackside Light Poles for vivid circuit readability
  if (definition.isNight || definition.biome === 'cybercity') {
    const lampStep = 10;
    const lampCount = Math.floor(sampleCount / lampStep) * 2;
    const poleGeo = new THREE.CylinderGeometry(0.1, 0.14, 7.2, 6);
    poleGeo.translate(0, 3.6, 0);
    const bulbHeadGeo = new THREE.BoxGeometry(1.1, 0.24, 0.42);
    bulbHeadGeo.translate(0, 7.15, 0);
    disposablesGeo.push(poleGeo, bulbHeadGeo);

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 });
    const lampColor = new THREE.Color(definition.kerbPrimary);
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: lampColor,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });
    disposablesMat.push(poleMat, lampMat);

    const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, lampCount);
    const lampInst = new THREE.InstancedMesh(bulbHeadGeo, lampMat, lampCount);
    let li = 0;
    for (let i = 0; i < sampleCount; i += lampStep) {
      const s = samples[i];
      for (const side of [1, -1]) {
        const off = side * (barrierOffset + 0.8);
        dummy.position.set(s.point.x + s.left.x * off, s.point.y, s.point.z + s.left.z * off);
        dummy.rotation.set(0, Math.atan2(s.tangent.x, s.tangent.z), 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poleInst.setMatrixAt(li, dummy.matrix);
        lampInst.setMatrixAt(li, dummy.matrix);
        li++;
      }
    }
    poleInst.instanceMatrix.needsUpdate = true;
    lampInst.instanceMatrix.needsUpdate = true;
    poleInst.computeBoundingSphere();
    lampInst.computeBoundingSphere();
    group.add(poleInst, lampInst);
  }

  // 6. Start / Finish Line Strip + Gantry Arch displaying Level Number & Circuit Name
  const startSample = samples[0];
  const startHeading = Math.atan2(startSample.tangent.x, startSample.tangent.z);

  const startGroup = new THREE.Group();
  startGroup.position.copy(startSample.point);
  startGroup.rotation.y = startHeading;
  group.add(startGroup);

  const checkeredTex = createCheckeredTexture(maxAnisotropy);
  disposablesTex.push(checkeredTex);
  const startLineGeo = new THREE.PlaneGeometry(definition.roadWidth - 0.6, 2.8);
  startLineGeo.rotateX(-Math.PI / 2);
  disposablesGeo.push(startLineGeo);
  const startLineMat = new THREE.MeshStandardMaterial({
    map: checkeredTex,
    roughness: 0.75,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  disposablesMat.push(startLineMat);
  const startLine = new THREE.Mesh(startLineGeo, startLineMat);
  startLine.position.y = 0.045;
  startGroup.add(startLine);

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.3 });
  disposablesMat.push(steelMat);
  const pillarGeo = new THREE.BoxGeometry(0.95, 8.6, 0.95);
  disposablesGeo.push(pillarGeo);
  const spanHalf = halfW + 2.6;
  for (const sx of [-spanHalf, spanHalf]) {
    const pillar = new THREE.Mesh(pillarGeo, steelMat);
    pillar.position.set(sx, 4.3, 0);
    pillar.castShadow = !isSoftwareGl;
    startGroup.add(pillar);
  }

  const beamGeo = new THREE.BoxGeometry(spanHalf * 2 + 1.2, 2.35, 1.1);
  disposablesGeo.push(beamGeo);
  const bannerTex = createGantryBannerTexture(
    maxAnisotropy,
    definition.levelNumber,
    definition.name,
    definition.kerbPrimary,
  );
  disposablesTex.push(bannerTex);
  const bannerMat = new THREE.MeshStandardMaterial({
    map: bannerTex,
    roughness: 0.42,
    metalness: 0.25,
    emissive: definition.isNight ? new THREE.Color(0x222638) : new THREE.Color(0x000000),
  });
  disposablesMat.push(bannerMat);
  const beam = new THREE.Mesh(beamGeo, [steelMat, steelMat, steelMat, steelMat, bannerMat, bannerMat]);
  beam.position.set(0, 7.6, 0);
  beam.castShadow = !isSoftwareGl;
  startGroup.add(beam);

  const gantryLights: THREE.MeshStandardMaterial[] = [];
  const podBoxGeo = new THREE.BoxGeometry(0.75, 0.75, 0.45);
  const bulbGeo = new THREE.CircleGeometry(0.24, 16);
  disposablesGeo.push(podBoxGeo, bulbGeo);

  for (let i = 0; i < 3; i++) {
    const xPos = (i - 1) * 1.4;
    const pod = new THREE.Mesh(podBoxGeo, steelMat);
    pod.position.set(xPos, 6.05, -0.35);
    startGroup.add(pod);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0x262626,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.2,
    });
    disposablesMat.push(bulbMat);
    gantryLights.push(bulbMat);

    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(xPos, 6.05, -0.59);
    bulb.rotation.y = Math.PI;
    startGroup.add(bulb);
  }

  // Spectator Grandstand
  const standGroup = new THREE.Group();
  standGroup.position.set(-spanHalf - 7.8, 0, -14);
  startGroup.add(standGroup);

  const standBaseGeo = new THREE.BoxGeometry(7.2, 4.2, 34);
  const standRoofGeo = new THREE.BoxGeometry(8.6, 0.45, 35.5);
  const standAccentGeo = new THREE.BoxGeometry(0.4, 0.9, 34.2);
  disposablesGeo.push(standBaseGeo, standRoofGeo, standAccentGeo);

  const standMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72, metalness: 0.2 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.35 });
  const trimMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(definition.kerbPrimary), roughness: 0.45 });
  disposablesMat.push(standMat, roofMat, trimMat);

  const standBase = new THREE.Mesh(standBaseGeo, standMat);
  standBase.position.set(0, 2.1, 0);
  standBase.castShadow = !isSoftwareGl;
  standGroup.add(standBase);

  const standRoof = new THREE.Mesh(standRoofGeo, roofMat);
  standRoof.position.set(0.7, 7.2, 0);
  standRoof.rotation.z = -0.1;
  standGroup.add(standRoof);

  const standTrim = new THREE.Mesh(standAccentGeo, trimMat);
  standTrim.position.set(3.6, 4.4, 0);
  standGroup.add(standTrim);

  // 7. Instanced Corner Chevrons on high-curvature turns
  const chevronPositions: { pos: THREE.Vector3; rotY: number }[] = [];
  for (let i = 0; i < sampleCount; i += 4) {
    const s = samples[i];
    if (Math.abs(s.curvature) > 0.08) {
      const outerSign = s.curvature > 0 ? 1 : -1;
      const offset = outerSign * (barrierOffset + 1.15);
      chevronPositions.push({
        pos: new THREE.Vector3(s.point.x + s.left.x * offset, s.point.y + 1.15, s.point.z + s.left.z * offset),
        rotY: Math.atan2(s.tangent.x, s.tangent.z),
      });
    }
  }
  if (chevronPositions.length > 0) {
    const chevGeo = new THREE.BoxGeometry(0.18, 0.95, 1.55);
    disposablesGeo.push(chevGeo);
    const chevMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x92400e,
      emissiveIntensity: definition.isNight ? 1.1 : 0.35,
      roughness: 0.45,
    });
    disposablesMat.push(chevMat);
    const chevInst = new THREE.InstancedMesh(chevGeo, chevMat, chevronPositions.length);
    chevronPositions.forEach((c, idx) => {
      dummy.position.copy(c.pos);
      dummy.rotation.set(0, c.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      chevInst.setMatrixAt(idx, dummy.matrix);
    });
    chevInst.instanceMatrix.needsUpdate = true;
    chevInst.computeBoundingSphere();
    group.add(chevInst);
  }

  // 8. Biome-Specific Composite Instanced Environment Scenery (10 Distinct Biomes!)
  let seed = (definition.levelNumber * 7919 + 104729) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const propTransforms: { x: number; y: number; z: number; scale: number; hScale: number; rotY: number; tint: number }[] = [];
  const rockTransforms: { x: number; y: number; z: number; sx: number; sy: number; sz: number; rotY: number }[] = [];

  const maxProps = definition.biome === 'cybercity' ? 190 : 280;
  for (let attempt = 0; attempt < 960; attempt++) {
    const px = (rand() - 0.5) * 900;
    const pz = (rand() - 0.5) * 900;

    let minD2 = Infinity;
    for (let j = 0; j < sampleCount; j += 3) {
      const sp = samples[j].point;
      const dx = px - sp.x;
      const dz = pz - sp.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD2) minD2 = d2;
    }
    const minClear = halfW + (definition.biome === 'cybercity' ? 20 : 14);
    if (minD2 < minClear * minClear) continue;

    const py = computeTerrainBaseHeight(px, pz, definition.terrainStyle, seedPhase);
    if (definition.waterLevel !== null && py < definition.waterLevel + 0.7) continue;

    if (propTransforms.length < maxProps && rand() > 0.22) {
      propTransforms.push({
        x: px,
        y: py,
        z: pz,
        scale: 0.85 + rand() * 0.45,
        hScale: definition.biome === 'cybercity' ? 0.65 + rand() * 2.1 : 0.85 + rand() * 0.45,
        rotY: rand() * Math.PI * 2,
        tint: 0.84 + rand() * 0.32,
      });
    } else if (rockTransforms.length < 95) {
      const base = 1.6 + rand() * 4.0;
      rockTransforms.push({
        x: px,
        y: py,
        z: pz,
        sx: base * (0.8 + rand() * 0.7),
        sy: base * (0.55 + rand() * 0.85),
        sz: base * (0.8 + rand() * 0.7),
        rotY: rand() * Math.PI * 2,
      });
    }
  }

  if (propTransforms.length > 0) {
    const count = propTransforms.length;
    const biome = definition.biome;
    const colorTmp = new THREE.Color();

    let primaryGeo: THREE.BufferGeometry;
    let secondaryGeo: THREE.BufferGeometry;
    let tertiaryGeo: THREE.BufferGeometry;
    let primaryMat: THREE.MeshStandardMaterial;
    let secondaryMat: THREE.MeshStandardMaterial;
    let tertiaryMat: THREE.MeshStandardMaterial;

    if (biome === 'cybercity') {
      const winTex = createBuildingWindowTexture(definition.propSecondaryHex, maxAnisotropy);
      disposablesTex.push(winTex);
      primaryGeo = new THREE.BoxGeometry(9.5, 24, 9.5);
      primaryGeo.translate(0, 12, 0);
      secondaryGeo = new THREE.BoxGeometry(6.8, 5.5, 6.8);
      secondaryGeo.translate(0, 26.5, 0);
      tertiaryGeo = new THREE.BoxGeometry(9.8, 0.55, 9.8);
      tertiaryGeo.translate(0, 24.1, 0);

      primaryMat = new THREE.MeshStandardMaterial({
        map: winTex,
        emissiveMap: winTex,
        emissive: 0xffffff,
        emissiveIntensity: 0.85,
        roughness: 0.35,
        metalness: 0.65,
      });
      secondaryMat = new THREE.MeshStandardMaterial({
        color: definition.propPrimaryHex,
        roughness: 0.4,
        metalness: 0.7,
      });
      tertiaryMat = new THREE.MeshStandardMaterial({
        color: definition.propSecondaryHex,
        emissive: definition.propSecondaryHex,
        emissiveIntensity: 2.2,
        roughness: 0.2,
      });
    } else if (biome === 'sakura' || biome === 'autumn') {
      primaryGeo = new THREE.CylinderGeometry(0.28, 0.5, 4.2, 7);
      primaryGeo.translate(0, 2.0, 0);
      secondaryGeo = new THREE.DodecahedronGeometry(2.75, 1);
      secondaryGeo.scale(1.15, 0.78, 1.15);
      secondaryGeo.translate(0, 4.8, 0);
      tertiaryGeo = new THREE.DodecahedronGeometry(1.9, 1);
      tertiaryGeo.translate(0.9, 6.2, 0.4);

      primaryMat = new THREE.MeshStandardMaterial({ color: definition.propPrimaryHex, roughness: 0.92 });
      secondaryMat = new THREE.MeshStandardMaterial({
        color: definition.propSecondaryHex,
        roughness: 0.82,
        emissive: definition.isNight ? new THREE.Color(definition.propSecondaryHex) : new THREE.Color(0x000000),
        emissiveIntensity: definition.isNight ? 0.25 : 0,
      });
      tertiaryMat = secondaryMat;
    } else if (biome === 'savanna') {
      // Wide flat-topped African acacia canopy
      primaryGeo = new THREE.CylinderGeometry(0.22, 0.42, 4.8, 7);
      primaryGeo.translate(0, 2.3, 0);
      secondaryGeo = new THREE.CylinderGeometry(3.8, 1.4, 1.15, 9);
      secondaryGeo.translate(0, 5.0, 0);
      tertiaryGeo = new THREE.CylinderGeometry(2.4, 1.0, 0.85, 8);
      tertiaryGeo.translate(0.7, 5.75, -0.4);

      primaryMat = new THREE.MeshStandardMaterial({ color: definition.propPrimaryHex, roughness: 0.94 });
      secondaryMat = new THREE.MeshStandardMaterial({ color: definition.propSecondaryHex, roughness: 0.86 });
      tertiaryMat = secondaryMat;
    } else if (biome === 'volcanic') {
      // Hexagonal basalt spires + glowing lava magma vents
      primaryGeo = new THREE.CylinderGeometry(1.1, 2.1, 8.2, 6);
      primaryGeo.translate(0, 4.0, 0);
      secondaryGeo = new THREE.CylinderGeometry(0.55, 1.1, 4.8, 6);
      secondaryGeo.translate(1.4, 2.4, 0.6);
      tertiaryGeo = new THREE.ConeGeometry(0.85, 1.2, 6);
      tertiaryGeo.translate(0, 8.4, 0);

      primaryMat = new THREE.MeshStandardMaterial({ color: definition.propPrimaryHex, roughness: 0.88, metalness: 0.12 });
      secondaryMat = primaryMat;
      tertiaryMat = new THREE.MeshStandardMaterial({
        color: definition.propSecondaryHex,
        emissive: definition.propSecondaryHex,
        emissiveIntensity: 2.0,
        roughness: 0.3,
      });
    } else if (biome === 'crystals') {
      // Towering faceted luminous crystal prism clusters
      primaryGeo = new THREE.OctahedronGeometry(1.75, 0);
      primaryGeo.scale(0.68, 3.8, 0.68);
      primaryGeo.translate(0, 5.8, 0);
      secondaryGeo = new THREE.OctahedronGeometry(1.3, 0);
      secondaryGeo.scale(0.65, 2.6, 0.65);
      secondaryGeo.rotateZ(0.32);
      secondaryGeo.translate(1.3, 3.3, 0.4);
      tertiaryGeo = new THREE.OctahedronGeometry(1.0, 0);
      tertiaryGeo.scale(0.6, 2.1, 0.6);
      tertiaryGeo.rotateZ(-0.28);
      tertiaryGeo.translate(-1.1, 2.5, -0.5);

      primaryMat = new THREE.MeshStandardMaterial({
        color: definition.propPrimaryHex,
        emissive: definition.propSecondaryHex,
        emissiveIntensity: 0.65,
        metalness: 0.45,
        roughness: 0.16,
      });
      secondaryMat = new THREE.MeshStandardMaterial({
        color: definition.propSecondaryHex,
        emissive: definition.propSecondaryHex,
        emissiveIntensity: 0.95,
        metalness: 0.35,
        roughness: 0.14,
      });
      tertiaryMat = secondaryMat;
    } else if (biome === 'palm') {
      primaryGeo = new THREE.CylinderGeometry(0.22, 0.44, 6.2, 7);
      primaryGeo.translate(0, 3.0, 0);
      secondaryGeo = new THREE.ConeGeometry(3.2, 1.75, 7);
      secondaryGeo.translate(0, 6.3, 0);
      tertiaryGeo = new THREE.ConeGeometry(2.1, 1.35, 7);
      tertiaryGeo.translate(0, 7.2, 0);

      primaryMat = new THREE.MeshStandardMaterial({ color: definition.propPrimaryHex, roughness: 0.92 });
      secondaryMat = new THREE.MeshStandardMaterial({ color: definition.propSecondaryHex, roughness: 0.82 });
      tertiaryMat = secondaryMat;
    } else if (biome === 'mesa') {
      // Red-rock sandstone spires & desert cacti
      primaryGeo = new THREE.CylinderGeometry(1.4, 2.4, 6.8, 7);
      primaryGeo.translate(0, 3.2, 0);
      secondaryGeo = new THREE.CylinderGeometry(0.35, 0.4, 4.2, 7);
      secondaryGeo.translate(2.5, 2.0, 0);
      tertiaryGeo = new THREE.SphereGeometry(0.45, 7, 6);
      tertiaryGeo.translate(2.5, 4.1, 0);

      primaryMat = new THREE.MeshStandardMaterial({ color: definition.propPrimaryHex, roughness: 0.92 });
      secondaryMat = new THREE.MeshStandardMaterial({ color: definition.propSecondaryHex, roughness: 0.84 });
      tertiaryMat = secondaryMat;
    } else {
      // 'pine' and 'snow' layered mountain conifers
      primaryGeo = new THREE.CylinderGeometry(0.24, 0.44, 3.6, 7);
      primaryGeo.translate(0, 1.7, 0);
      secondaryGeo = new THREE.ConeGeometry(2.55, 5.6, 8);
      secondaryGeo.translate(0, 5.1, 0);
      tertiaryGeo = new THREE.ConeGeometry(1.85, 4.6, 8);
      tertiaryGeo.translate(0, 7.6, 0);

      primaryMat = new THREE.MeshStandardMaterial({ color: definition.propPrimaryHex, roughness: 0.92 });
      secondaryMat = new THREE.MeshStandardMaterial({
        color: definition.propSecondaryHex,
        roughness: biome === 'snow' ? 0.65 : 0.82,
      });
      tertiaryMat = secondaryMat;
    }

    disposablesGeo.push(primaryGeo, secondaryGeo, tertiaryGeo);
    disposablesMat.push(primaryMat);
    if (secondaryMat !== primaryMat) disposablesMat.push(secondaryMat);
    if (tertiaryMat !== primaryMat && tertiaryMat !== secondaryMat) disposablesMat.push(tertiaryMat);

    const inst1 = new THREE.InstancedMesh(primaryGeo, primaryMat, count);
    const inst2 = new THREE.InstancedMesh(secondaryGeo, secondaryMat, count);
    const inst3 = new THREE.InstancedMesh(tertiaryGeo, tertiaryMat, count);

    const baseSecondary = new THREE.Color(definition.propSecondaryHex);
    propTransforms.forEach((p, idx) => {
      dummy.position.set(p.x, p.y - 0.25, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      if (biome === 'cybercity') {
        dummy.scale.set(p.scale, p.hScale, p.scale);
      } else {
        dummy.scale.setScalar(p.scale);
      }
      dummy.updateMatrix();

      inst1.setMatrixAt(idx, dummy.matrix);
      inst2.setMatrixAt(idx, dummy.matrix);
      inst3.setMatrixAt(idx, dummy.matrix);

      if (biome !== 'cybercity') {
        colorTmp.copy(baseSecondary).multiplyScalar(p.tint);
        inst2.setColorAt(idx, colorTmp);
        if (biome !== 'volcanic') inst3.setColorAt(idx, colorTmp);
      }
    });

    inst1.instanceMatrix.needsUpdate = true;
    inst2.instanceMatrix.needsUpdate = true;
    inst3.instanceMatrix.needsUpdate = true;
    if (inst2.instanceColor) inst2.instanceColor.needsUpdate = true;
    if (inst3.instanceColor) inst3.instanceColor.needsUpdate = true;

    inst1.computeBoundingSphere();
    inst2.computeBoundingSphere();
    inst3.computeBoundingSphere();

    group.add(inst1, inst2, inst3);
  }

  // Instanced Biome-Tinted Rock Outcrops / Boulders
  if (rockTransforms.length > 0 && definition.biome !== 'cybercity') {
    const rockGeo = new THREE.DodecahedronGeometry(1.0, 0);
    disposablesGeo.push(rockGeo);
    const rockMat = new THREE.MeshStandardMaterial({
      color: definition.rockHex,
      roughness: definition.biome === 'snow' ? 0.55 : 0.9,
      metalness: definition.biome === 'crystals' ? 0.35 : 0.06,
    });
    disposablesMat.push(rockMat);

    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockTransforms.length);
    const colTmp = new THREE.Color();
    const baseRock = new THREE.Color(definition.rockHex);
    rockTransforms.forEach((r, idx) => {
      dummy.position.set(r.x, r.y + r.sy * 0.32, r.z);
      dummy.rotation.set(0.2, r.rotY, 0.15);
      dummy.scale.set(r.sx, r.sy, r.sz);
      dummy.updateMatrix();
      rockInst.setMatrixAt(idx, dummy.matrix);

      colTmp.copy(baseRock).multiplyScalar(0.84 + (idx % 5) * 0.07);
      rockInst.setColorAt(idx, colTmp);
    });
    rockInst.instanceMatrix.needsUpdate = true;
    if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
    rockInst.computeBoundingSphere();
    group.add(rockInst);
  }

  return {
    definition,
    curve,
    samples,
    totalLength,
    minimapPoints,
    group,
    gantryLights,
    projectPoint,
    sampleAtT,
    dispose: () => {
      for (const g of disposablesGeo) g.dispose();
      for (const m of disposablesMat) m.dispose();
      for (const t of disposablesTex) t.dispose();
    },
  };
}
