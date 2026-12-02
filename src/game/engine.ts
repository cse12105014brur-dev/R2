import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RaceAudioEngine } from './audio';
import { CarRig, createCarRig } from './carMesh';
import { getLevel, LEVELS } from './levels';
import { createContactShadowTexture } from './textures';
import { buildTrackScene, BuiltTrack } from './tracks';
import {
  CameraMode,
  CAR_LIVERIES,
  ControlInputState,
  LevelRecord,
  MinimapPoint,
  RacePhase,
  RaceStanding,
  RaceTelemetry,
  RIVAL_CONFIGS,
} from './types';

interface RacerState {
  id: string;
  name: string;
  color: string;
  isPlayer: boolean;
  rig: CarRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  heading: number;
  speed: number;
  steerAngle: number;
  wheelSpin: number;
  bodyRoll: number;
  bodyPitch: number;
  driftSlip: number;
  hintIndex: number;
  splineT: number;
  lap: number;
  sectorMask: number;
  finished: boolean;
  finishTimeMs: number | null;
  aiLaneOffset: number;
  aiTargetLane: number;
  aiSkill: number;
  aiLaneTimer: number;
}

interface SmokeParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  size: number;
}

const MAX_SMOKE = 72;
const RECORDS_STORAGE_KEY = 'apex_gt_50_level_records_v1';

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _dummyObj = new THREE.Object3D();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function normalizeAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

export function loadAllLevelRecords(): Record<number, LevelRecord> {
  try {
    const raw = window.localStorage.getItem(RECORDS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, LevelRecord>;
    const out: Record<number, LevelRecord> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const n = Number(k);
      if (Number.isInteger(n) && n >= 1 && n <= LEVELS.length && v) {
        out[n] = {
          completed: Boolean(v.completed),
          bestPosition: typeof v.bestPosition === 'number' ? v.bestPosition : null,
          bestLapMs: typeof v.bestLapMs === 'number' ? v.bestLapMs : null,
        };
      }
    }
    return out;
  } catch {
    return {};
  }
}

function saveLevelRecord(levelNumber: number, update: Partial<LevelRecord>): Record<number, LevelRecord> {
  const all = loadAllLevelRecords();
  const prev: LevelRecord = all[levelNumber] ?? {
    completed: false,
    bestPosition: null,
    bestLapMs: null,
  };
  const merged: LevelRecord = {
    completed: prev.completed || Boolean(update.completed),
    bestPosition:
      update.bestPosition != null
        ? prev.bestPosition == null
          ? update.bestPosition
          : Math.min(prev.bestPosition, update.bestPosition)
        : prev.bestPosition,
    bestLapMs:
      update.bestLapMs != null
        ? prev.bestLapMs == null
          ? update.bestLapMs
          : Math.min(prev.bestLapMs, update.bestLapMs)
        : prev.bestLapMs,
  };
  all[levelNumber] = merged;
  try {
    window.localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore storage errors
  }
  return all;
}

export interface RacingEngineCallbacks {
  onTelemetry: (telemetry: RaceTelemetry) => void;
  onTrackLoaded: (points: MinimapPoint[], levelNumber: number) => void;
  onRecordsUpdated: (records: Record<number, LevelRecord>) => void;
  onContextLost: (lost: boolean) => void;
}

export class RacingEngine {
  private container: HTMLElement;
  private callbacks: RacingEngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRT: THREE.WebGLRenderTarget;
  private shadowTex: THREE.CanvasTexture;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  private track: BuiltTrack | null = null;
  private levelNumber = 1;
  private liveryIndex = 0;

  private racers: RacerState[] = [];
  private player!: RacerState;

  private smokeMesh: THREE.InstancedMesh;
  private smokePool: SmokeParticle[] = [];
  private smokeCursor = 0;
  private smokeEmitAccum = 0;

  private audio = new RaceAudioEngine();

  private controls: ControlInputState = {
    throttle: false,
    brake: false,
    left: false,
    right: false,
    drift: false,
    boost: false,
  };

  private phase: RacePhase = 'menu';
  private cameraMode: CameraMode = 'chase';
  private countdownTimer = 0;
  private lastCountdownInt = 4;
  private raceTimeMs = 0;
  private lapStartMs = 0;
  private bestLapMs: number | null = null;
  private lastLapMs: number | null = null;

  private nitro = 100;
  private isBoosting = false;
  private isDrifting = false;
  private offTrack = false;
  private wrongWay = false;
  private cameraShake = 0;
  private menuOrbitAngle = 0.65;
  private currentFov = 62;
  private currentRoll = 0;

  private disposed = false;
  private frameId = 0;
  private lastTimestamp = 0;
  private telemetryAccum = 0;

  constructor(container: HTMLElement, callbacks: RacingEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !this.isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);
    this.renderer = renderer;

    renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored, false);

    this.scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.25, 1400);

    this.hemiLight = new THREE.HemisphereLight(0x8cc2f0, 0x3b593f, 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff3d6, 2.35);
    this.sunLight.position.set(140, 180, 90);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 360;
    const d = 58;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
    this.rimLight.position.set(-120, 60, -110);
    this.scene.add(this.rimLight);

    this.shadowTex = createContactShadowTexture();

    const smokeGeo = new THREE.DodecahedronGeometry(0.45, 0);
    const smokeMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.42,
      roughness: 1.0,
      depthWrite: false,
    });
    this.smokeMesh = new THREE.InstancedMesh(smokeGeo, smokeMat, MAX_SMOKE);
    this.smokeMesh.frustumCulled = false;
    for (let i = 0; i < MAX_SMOKE; i++) {
      this.smokePool.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 1,
        maxAge: 1,
        size: 0.001,
      });
      _dummyObj.position.set(0, -100, 0);
      _dummyObj.scale.setScalar(0.001);
      _dummyObj.updateMatrix();
      this.smokeMesh.setMatrixAt(i, _dummyObj.matrix);
    }
    this.smokeMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.smokeMesh);

    this.buildRacers();
    this.loadLevel(1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    this.lastTimestamp = performance.now();
    this.tick();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private handleContextRestored = () => {
    this.callbacks.onContextLost(false);
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private buildRacers(): void {
    for (const r of this.racers) {
      this.scene.remove(r.rig.root);
      r.rig.dispose();
    }
    this.racers = [];

    const playerLivery = CAR_LIVERIES[this.liveryIndex] ?? CAR_LIVERIES[0];
    const playerRig = createCarRig(playerLivery.primaryHex, playerLivery.accentHex, this.shadowTex, this.isSoftwareGl);
    this.scene.add(playerRig.root);

    this.player = {
      id: 'player',
      name: 'You',
      color: playerLivery.swatch,
      isPlayer: true,
      rig: playerRig,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vz: 0,
      heading: 0,
      speed: 0,
      steerAngle: 0,
      wheelSpin: 0,
      bodyRoll: 0,
      bodyPitch: 0,
      driftSlip: 0,
      hintIndex: 0,
      splineT: 0,
      lap: 1,
      sectorMask: 0,
      finished: false,
      finishTimeMs: null,
      aiLaneOffset: 0,
      aiTargetLane: 0,
      aiSkill: 1,
      aiLaneTimer: 0,
    };
    this.racers.push(this.player);

    for (const rival of RIVAL_CONFIGS) {
      const rig = createCarRig(rival.primaryHex, rival.accentHex, this.shadowTex, this.isSoftwareGl);
      this.scene.add(rig.root);
      this.racers.push({
        id: rival.id,
        name: rival.name,
        color: rival.swatch,
        isPlayer: false,
        rig,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vz: 0,
        heading: 0,
        speed: 0,
        steerAngle: 0,
        wheelSpin: 0,
        bodyRoll: 0,
        bodyPitch: 0,
        driftSlip: 0,
        hintIndex: 0,
        splineT: 0,
        lap: 1,
        sectorMask: 0,
        finished: false,
        finishTimeMs: null,
        aiLaneOffset: 0,
        aiTargetLane: 0,
        aiSkill: rival.baseSkill,
        aiLaneTimer: 2 + Math.random() * 3,
      });
    }
  }

  public setPlayerLivery(index: number): void {
    const safeIdx = Math.max(0, Math.min(CAR_LIVERIES.length - 1, index));
    this.liveryIndex = safeIdx;
    const livery = CAR_LIVERIES[safeIdx];
    this.player.color = livery.swatch;
    this.player.rig.primaryMat.color.setHex(livery.primaryHex);
    this.player.rig.accentMat.color.setHex(livery.accentHex);
  }

  public loadLevel(levelNumber: number, autoStart = false): void {
    const def = getLevel(levelNumber);
    this.levelNumber = def.levelNumber;

    if (this.track) {
      this.scene.remove(this.track.group);
      this.track.dispose();
    }

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const built = buildTrackScene(def, maxAniso, this.isSoftwareGl);
    this.track = built;
    this.scene.add(built.group);

    this.scene.background = new THREE.Color(def.fogColor);
    this.scene.fog = new THREE.FogExp2(def.fogColor, def.fogDensity);

    this.sunLight.color.setHex(def.sunColor);
    this.sunLight.intensity = def.sunIntensity;
    this.hemiLight.color.setHex(def.hemiSky);
    this.hemiLight.groundColor.setHex(def.hemiGround);
    this.hemiLight.intensity = def.hemiIntensity;
    this.rimLight.color.setHex(def.isNight ? def.sunColor : 0x93c5fd);
    this.rimLight.intensity = def.isNight ? 0.72 : 0.55;

    // Scale rival AI pace smoothly with level difficulty
    this.racers.forEach((r, idx) => {
      if (!r.isPlayer) {
        const cfg = RIVAL_CONFIGS[idx - 1];
        r.aiSkill = (cfg?.baseSkill ?? 0.9) * def.aiDifficulty;
      }
    });

    const records = loadAllLevelRecords();
    this.bestLapMs = records[def.levelNumber]?.bestLapMs ?? null;

    if (autoStart) {
      this.audio.unlock();
      this.resetGrid('countdown');
    } else {
      this.resetGrid('menu');
    }

    this.callbacks.onTrackLoaded(built.minimapPoints, def.levelNumber);
    this.emitTelemetry();
  }

  public resetGrid(targetPhase: RacePhase): void {
    if (!this.track) return;
    const track = this.track;

    const gridSlots = [
      { tBack: 26, lat: -3.2 },
      { tBack: 18, lat: 3.2 },
      { tBack: 12, lat: -3.2 },
      { tBack: 6, lat: 3.2 },
    ];

    this.racers.forEach((r, idx) => {
      const slot = gridSlots[idx];
      const tStart = (((1 - slot.tBack / track.totalLength) % 1) + 1) % 1;
      track.sampleAtT(tStart, _vecA, _vecB, _vecC);

      r.x = _vecA.x + _vecC.x * slot.lat;
      r.y = _vecA.y + 0.02;
      r.z = _vecA.z + _vecC.z * slot.lat;
      r.vx = 0;
      r.vz = 0;
      r.speed = 0;
      r.heading = Math.atan2(_vecB.x, _vecB.z);
      r.steerAngle = 0;
      r.bodyRoll = 0;
      r.bodyPitch = 0;
      r.driftSlip = 0;
      r.splineT = tStart;
      r.hintIndex = Math.floor(tStart * track.samples.length) % track.samples.length;
      r.lap = 1;
      r.sectorMask = 0;
      r.finished = false;
      r.finishTimeMs = null;
      r.aiLaneOffset = slot.lat;
      r.aiTargetLane = slot.lat;
      r.aiLaneTimer = 1.8 + idx * 0.9;

      this.syncCarTransform(r, false, false);
    });

    this.phase = targetPhase;
    this.countdownTimer = targetPhase === 'countdown' ? 3.4 : 0;
    this.lastCountdownInt = 4;
    this.raceTimeMs = 0;
    this.lapStartMs = 0;
    this.lastLapMs = null;
    this.nitro = 100;
    this.isBoosting = false;
    this.isDrifting = false;
    this.offTrack = false;
    this.wrongWay = false;
    this.cameraShake = 0;
    this.updateGantryLights(-1);
    this.clearSmoke();

    const fwdX = Math.sin(this.player.heading);
    const fwdZ = Math.cos(this.player.heading);
    this.camera.position.set(this.player.x - fwdX * 8.5, this.player.y + 3.4, this.player.z - fwdZ * 8.5);
    this.camera.lookAt(this.player.x + fwdX * 8, this.player.y + 1.1, this.player.z + fwdZ * 8);
    this.emitTelemetry();
  }

  public startRace(): void {
    this.audio.unlock();
    this.resetGrid('countdown');
  }

  public togglePause(): void {
    if (this.phase === 'racing') {
      this.phase = 'paused';
      this.audio.updateDriving(false, 0, 0, 0, false);
      this.emitTelemetry();
    } else if (this.phase === 'paused') {
      this.phase = 'racing';
      this.lastTimestamp = performance.now();
      this.emitTelemetry();
    }
  }

  public returnToMenu(): void {
    this.resetGrid('menu');
    this.audio.updateDriving(false, 0, 0, 0, false);
  }

  public resetPlayerToTrack(): void {
    if (!this.track || (this.phase !== 'racing' && this.phase !== 'countdown')) return;
    const proj = this.track.projectPoint(this.player.x, this.player.z, this.player.hintIndex);
    this.player.x = proj.point.x;
    this.player.y = proj.point.y + 0.04;
    this.player.z = proj.point.z;
    this.player.heading = Math.atan2(proj.tangent.x, proj.tangent.z);
    this.player.vx = 0;
    this.player.vz = 0;
    this.player.speed = 0;
    this.player.driftSlip = 0;
    this.wrongWay = false;
  }

  public setControls(partial: Partial<ControlInputState>): void {
    Object.assign(this.controls, partial);
  }

  public cycleCameraMode(): CameraMode {
    const order: CameraMode[] = ['chase', 'far', 'hood'];
    const next = order[(order.indexOf(this.cameraMode) + 1) % order.length];
    this.cameraMode = next;
    return next;
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    return next;
  }

  private updateGantryLights(stage: number): void {
    if (!this.track) return;
    const lights = this.track.gantryLights;
    lights.forEach((mat, idx) => {
      if (stage === 0) {
        mat.color.setHex(0x22c55e);
        mat.emissive.setHex(0x22c55e);
        mat.emissiveIntensity = 2.6;
      } else if (stage >= 1 && stage <= 3) {
        const litCount = 4 - stage;
        if (idx < litCount) {
          mat.color.setHex(0xef4444);
          mat.emissive.setHex(0xef4444);
          mat.emissiveIntensity = 2.6;
        } else {
          mat.color.setHex(0x262626);
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      } else {
        mat.color.setHex(0x262626);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
    });
  }

  private clearSmoke(): void {
    for (let i = 0; i < MAX_SMOKE; i++) {
      this.smokePool[i].active = false;
      _dummyObj.position.set(0, -100, 0);
      _dummyObj.scale.setScalar(0.001);
      _dummyObj.updateMatrix();
      this.smokeMesh.setMatrixAt(i, _dummyObj.matrix);
    }
    this.smokeMesh.instanceMatrix.needsUpdate = true;
  }

  private spawnSmoke(x: number, y: number, z: number, vx: number, vz: number, size: number): void {
    const p = this.smokePool[this.smokeCursor];
    this.smokeCursor = (this.smokeCursor + 1) % MAX_SMOKE;
    p.active = true;
    p.x = x + (Math.random() - 0.5) * 0.25;
    p.y = y + 0.18;
    p.z = z + (Math.random() - 0.5) * 0.25;
    p.vx = vx * 0.15 + (Math.random() - 0.5) * 1.4;
    p.vy = 0.8 + Math.random() * 1.2;
    p.vz = vz * 0.15 + (Math.random() - 0.5) * 1.4;
    p.age = 0;
    p.maxAge = 0.45 + Math.random() * 0.35;
    p.size = size;
  }

  private updateSmoke(dt: number): void {
    let dirty = false;
    for (let i = 0; i < MAX_SMOKE; i++) {
      const p = this.smokePool[i];
      if (!p.active) continue;
      dirty = true;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        _dummyObj.position.set(0, -100, 0);
        _dummyObj.scale.setScalar(0.001);
        _dummyObj.updateMatrix();
        this.smokeMesh.setMatrixAt(i, _dummyObj.matrix);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const lifeRatio = p.age / p.maxAge;
      const scale = p.size * (0.45 + lifeRatio * 1.65) * (1 - lifeRatio * 0.55);
      _dummyObj.position.set(p.x, p.y, p.z);
      _dummyObj.rotation.set(lifeRatio * 2, lifeRatio * 3, 0);
      _dummyObj.scale.setScalar(Math.max(0.001, scale));
      _dummyObj.updateMatrix();
      this.smokeMesh.setMatrixAt(i, _dummyObj.matrix);
    }
    if (dirty) {
      this.smokeMesh.instanceMatrix.needsUpdate = true;
    }
  }

  private updatePlayerPhysics(dt: number): void {
    if (!this.track) return;
    const p = this.player;
    const track = this.track;
    const halfRoad = track.definition.roadWidth * 0.5;
    const maxOffset = halfRoad + 3.4;

    const fwdX = Math.sin(p.heading);
    const fwdZ = Math.cos(p.heading);
    const leftX = Math.cos(p.heading);
    const leftZ = -Math.sin(p.heading);

    let forwardVel = p.vx * fwdX + p.vz * fwdZ;
    let lateralVel = p.vx * leftX + p.vz * leftZ;

    const wantsBoost = this.controls.boost && this.nitro > 4 && forwardVel > 8 && !this.offTrack;
    this.isBoosting = wantsBoost;
    if (wantsBoost) {
      this.nitro = Math.max(0, this.nitro - 29 * dt);
    } else {
      const passiveRegen = this.isDrifting ? 18 : 4.2;
      this.nitro = Math.min(100, this.nitro + passiveRegen * dt);
    }

    const baseTopSpeed = this.offTrack ? 42 : 74.5;
    const topSpeed = wantsBoost ? 93.5 : baseTopSpeed;

    let targetPitch = 0;
    if (this.controls.throttle) {
      const speedFrac = THREE.MathUtils.clamp(forwardVel / topSpeed, 0, 1);
      const accelForce = (wantsBoost ? 46 : 33.0) * (1 - speedFrac * 0.62);
      forwardVel += accelForce * dt;
      targetPitch = wantsBoost ? -0.042 : -0.024;
    }
    if (this.controls.brake) {
      if (forwardVel > 1.5) {
        forwardVel -= 52 * dt;
        targetPitch = 0.045;
      } else {
        forwardVel = Math.max(-18, forwardVel - 16 * dt);
      }
    }

    const drag = this.offTrack ? 1.55 : 0.34;
    forwardVel -= forwardVel * drag * dt;
    if (!this.controls.throttle && !this.controls.brake && Math.abs(forwardVel) < 0.25) {
      forwardVel = 0;
    }
    forwardVel = THREE.MathUtils.clamp(forwardVel, -18, topSpeed);

    const steerInput = (this.controls.left ? 1 : 0) - (this.controls.right ? 1 : 0);
    const speedAbs = Math.abs(forwardVel);
    const speedNorm = THREE.MathUtils.clamp(speedAbs / 74, 0, 1);

    const driftActive = this.controls.drift && speedAbs > 18 && Math.abs(steerInput) > 0.1;
    this.isDrifting = driftActive || (Math.abs(lateralVel) > 6.5 && speedAbs > 22);

    const maxSteerVis = 0.44 * (1 - speedNorm * 0.42);
    p.steerAngle = THREE.MathUtils.damp(p.steerAngle, steerInput * maxSteerVis, 12, dt);

    const turnAuthority = driftActive ? 2.45 : THREE.MathUtils.lerp(2.35, 1.38, speedNorm);
    const reverseSign = forwardVel >= -0.2 ? 1 : -1;
    const minTurnSpeedFactor = THREE.MathUtils.clamp(speedAbs / 7.5, 0, 1);
    const yawRate = steerInput * turnAuthority * minTurnSpeedFactor * reverseSign;
    p.heading = normalizeAngle(p.heading + yawRate * dt);

    const nFwdX = Math.sin(p.heading);
    const nFwdZ = Math.cos(p.heading);
    const nLeftX = Math.cos(p.heading);
    const nLeftZ = -Math.sin(p.heading);

    // Slightly slipperier drift grip on snow biome for authentic feel!
    const snowGripFactor = track.definition.biome === 'snow' ? 0.78 : 1.0;
    const lateralGrip = (this.offTrack ? 4.2 : driftActive ? 2.15 : 8.6) * snowGripFactor;
    if (driftActive) {
      lateralVel -= steerInput * 11.5 * dt;
    }
    lateralVel = THREE.MathUtils.damp(lateralVel, 0, lateralGrip, dt);
    lateralVel = THREE.MathUtils.clamp(lateralVel, -24, 24);

    p.vx = nFwdX * forwardVel + nLeftX * lateralVel;
    p.vz = nFwdZ * forwardVel + nLeftZ * lateralVel;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.speed = forwardVel;
    p.driftSlip = Math.abs(lateralVel) / Math.max(12, speedAbs);

    const proj = track.projectPoint(p.x, p.z, p.hintIndex);
    p.hintIndex = proj.index;
    p.y = THREE.MathUtils.damp(p.y, proj.point.y + 0.02, 22, dt);

    const absLat = Math.abs(proj.signedLateralOffset);
    this.offTrack = absLat > halfRoad + 0.85;

    const alignDot = nFwdX * proj.tangent.x + nFwdZ * proj.tangent.z;
    this.wrongWay = alignDot < -0.35 && forwardVel > 6;

    if (absLat > maxOffset) {
      const sign = Math.sign(proj.signedLateralOffset);
      p.x = proj.point.x + proj.left.x * sign * maxOffset;
      p.z = proj.point.z + proj.left.z * sign * maxOffset;

      const vDotLeft = p.vx * proj.left.x + p.vz * proj.left.z;
      if (vDotLeft * sign > 0) {
        p.vx -= proj.left.x * vDotLeft * 1.2;
        p.vz -= proj.left.z * vDotLeft * 1.2;
        p.vx *= 0.84;
        p.vz *= 0.84;
        if (speedAbs > 14) {
          this.cameraShake = Math.min(0.45, speedAbs * 0.008);
          this.audio.playBump(Math.min(1, speedAbs / 60));
        }
      }
      const trackHeading = Math.atan2(proj.tangent.x, proj.tangent.z);
      const diff = normalizeAngle(trackHeading - p.heading);
      p.heading = normalizeAngle(p.heading + diff * 0.14);
    }

    const targetRoll = -steerInput * THREE.MathUtils.clamp(speedAbs / 55, 0, 1) * (driftActive ? 0.095 : 0.062);
    p.bodyRoll = THREE.MathUtils.damp(p.bodyRoll, targetRoll, 9, dt);
    p.bodyPitch = THREE.MathUtils.damp(p.bodyPitch, targetPitch, 9, dt);
    p.wheelSpin += (forwardVel / 0.37) * dt;

    if (this.isDrifting || (this.offTrack && speedAbs > 16)) {
      this.smokeEmitAccum += dt;
      if (this.smokeEmitAccum >= 0.028) {
        this.smokeEmitAccum = 0;
        const rearX = p.x - nFwdX * 1.45;
        const rearZ = p.z - nFwdZ * 1.45;
        this.spawnSmoke(rearX + nLeftX * 0.88, p.y, rearZ + nLeftZ * 0.88, -p.vx, -p.vz, this.offTrack ? 0.95 : 0.72);
        this.spawnSmoke(rearX - nLeftX * 0.88, p.y, rearZ - nLeftZ * 0.88, -p.vx, -p.vz, this.offTrack ? 0.95 : 0.72);
      }
    }

    this.updateLapProgress(p, proj.t);
    this.syncCarTransform(p, this.controls.brake && forwardVel > 2, this.isBoosting);
  }

  private updateAiRacer(r: RacerState, dt: number): void {
    if (!this.track) return;
    const track = this.track;
    const halfRoad = track.definition.roadWidth * 0.5;

    r.aiLaneTimer -= dt;
    if (r.aiLaneTimer <= 0) {
      r.aiLaneTimer = 2.4 + Math.random() * 3.5;
      r.aiTargetLane = (Math.random() - 0.5) * (halfRoad * 1.15);
    }
    r.aiLaneOffset = THREE.MathUtils.damp(r.aiLaneOffset, r.aiTargetLane, 1.4, dt);

    const lookAheadT = (r.splineT + 0.024) % 1;
    track.sampleAtT(lookAheadT, _vecA, _vecB, _vecC);
    const targetX = _vecA.x + _vecC.x * r.aiLaneOffset;
    const targetZ = _vecA.z + _vecC.z * r.aiLaneOffset;

    const desiredHeading = Math.atan2(targetX - r.x, targetZ - r.z);
    const headingErr = normalizeAngle(desiredHeading - r.heading);
    r.heading = normalizeAngle(r.heading + THREE.MathUtils.clamp(headingErr, -2.5 * dt, 2.5 * dt));
    r.steerAngle = THREE.MathUtils.damp(r.steerAngle, THREE.MathUtils.clamp(headingErr * 0.8, -0.35, 0.35), 10, dt);

    const sampleCount = track.samples.length;
    const aheadIdx = (r.hintIndex + 10) % sampleCount;
    const aheadCurv = Math.abs(track.samples[aheadIdx].curvature);
    const cornerFactor = THREE.MathUtils.clamp(1 - aheadCurv * 2.1, 0.52, 1.0);

    const playerProg = this.player.lap + this.player.splineT;
    const aiProg = r.lap + r.splineT;
    const deltaProg = playerProg - aiProg;
    const rubberBand = THREE.MathUtils.clamp(1 + deltaProg * 0.14, 0.89, 1.09);

    const targetSpeed = (r.finished ? 26 : 69.0 * r.aiSkill * rubberBand) * cornerFactor;
    const braking = r.speed > targetSpeed + 2.5;
    const accel = braking ? -32 : 24;
    r.speed = THREE.MathUtils.clamp(r.speed + accel * dt, 0, targetSpeed + 6);

    const fwdX = Math.sin(r.heading);
    const fwdZ = Math.cos(r.heading);
    r.vx = fwdX * r.speed;
    r.vz = fwdZ * r.speed;
    r.x += r.vx * dt;
    r.z += r.vz * dt;

    const proj = track.projectPoint(r.x, r.z, r.hintIndex);
    r.hintIndex = proj.index;
    r.y = THREE.MathUtils.damp(r.y, proj.point.y + 0.02, 20, dt);

    r.bodyRoll = THREE.MathUtils.damp(r.bodyRoll, -THREE.MathUtils.clamp(headingErr * 0.12, -0.07, 0.07), 8, dt);
    r.bodyPitch = THREE.MathUtils.damp(r.bodyPitch, braking ? 0.032 : -0.015, 8, dt);
    r.wheelSpin += (r.speed / 0.37) * dt;

    this.updateLapProgress(r, proj.t);
    this.syncCarTransform(r, braking, false);
  }

  private resolveCarCollisions(): void {
    const minDist = 2.65;
    const minDistSq = minDist * minDist;

    for (let i = 0; i < this.racers.length; i++) {
      for (let j = i + 1; j < this.racers.length; j++) {
        const a = this.racers[i];
        const b = this.racers[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dSq = dx * dx + dz * dz;
        if (dSq > 0.0001 && dSq < minDistSq) {
          const dist = Math.sqrt(dSq);
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = (minDist - dist) * 0.52;

          a.x -= nx * overlap;
          a.z -= nz * overlap;
          b.x += nx * overlap;
          b.z += nz * overlap;

          const rvx = b.vx - a.vx;
          const rvz = b.vz - a.vz;
          const relNormal = rvx * nx + rvz * nz;
          if (relNormal < 0) {
            const impulse = -relNormal * 0.55;
            a.vx -= nx * impulse;
            a.vz -= nz * impulse;
            b.vx += nx * impulse;
            b.vz += nz * impulse;

            if (a.isPlayer || b.isPlayer) {
              this.cameraShake = Math.min(0.4, Math.abs(relNormal) * 0.02);
              this.audio.playBump(Math.min(1, Math.abs(relNormal) / 25));
            }
          }
        }
      }
    }
  }

  private updateLapProgress(r: RacerState, newT: number): void {
    if (!this.track) return;
    const prevT = r.splineT;
    r.splineT = newT;

    if (newT > 0.2 && newT < 0.45) r.sectorMask |= 1;
    if (newT > 0.45 && newT < 0.72) r.sectorMask |= 2;
    if (newT > 0.72 && newT < 0.96) r.sectorMask |= 4;

    if (prevT > 0.85 && newT < 0.18 && r.sectorMask === 7) {
      r.sectorMask = 0;

      if (r.isPlayer && !r.finished) {
        const lapDuration = this.raceTimeMs - this.lapStartMs;
        this.lastLapMs = lapDuration;
        this.lapStartMs = this.raceTimeMs;

        if (this.bestLapMs === null || lapDuration < this.bestLapMs) {
          this.bestLapMs = lapDuration;
          const updated = saveLevelRecord(this.levelNumber, { bestLapMs: lapDuration });
          this.callbacks.onRecordsUpdated(updated);
        }
      }

      if (r.lap >= this.track.definition.laps) {
        if (!r.finished) {
          r.finished = true;
          r.finishTimeMs = this.raceTimeMs;
          if (r.isPlayer) {
            this.phase = 'finished';
            const standings = this.computeStandings();
            const pos = standings.find((s) => s.isPlayer)?.position ?? 1;
            const updated = saveLevelRecord(this.levelNumber, {
              completed: true,
              bestPosition: pos,
              bestLapMs: this.bestLapMs ?? undefined,
            });
            this.callbacks.onRecordsUpdated(updated);
            this.audio.playLapChime(true);
            this.audio.updateDriving(false, 0, 0, 0, false);
            this.emitTelemetry();
          }
        }
      } else {
        r.lap += 1;
        if (r.isPlayer) {
          this.audio.playLapChime(false);
        }
      }
    }
  }

  private syncCarTransform(r: RacerState, braking: boolean, boosting: boolean): void {
    r.rig.root.position.set(r.x, r.y, r.z);
    r.rig.root.rotation.y = r.heading;
    r.rig.bodyGroup.rotation.z = r.bodyRoll;
    r.rig.bodyGroup.rotation.x = r.bodyPitch;

    r.rig.frontWheelPivots[0].rotation.y = r.steerAngle;
    r.rig.frontWheelPivots[1].rotation.y = r.steerAngle;

    for (const w of r.rig.wheelMeshes) {
      w.rotation.x = r.wheelSpin;
    }

    r.rig.brakeLightMat.emissiveIntensity = braking ? 3.2 : 0.75;

    const flicker = 0.82 + Math.random() * 0.42;
    for (const flame of r.rig.nitroFlames) {
      flame.visible = boosting;
      if (boosting) {
        flame.scale.set(1, 1, flicker);
      }
    }
  }

  private computeGearAndRpm(speedKmh: number): { gear: number; rpmRatio: number } {
    if (this.player.speed < -0.6) {
      return { gear: 0, rpmRatio: Math.min(1, Math.abs(speedKmh) / 65) };
    }
    const thresholds = [0, 52, 98, 146, 196, 248, 345];
    let gear = 1;
    for (let g = 1; g <= 6; g++) {
      if (speedKmh >= thresholds[g - 1]) gear = g;
    }
    const low = thresholds[gear - 1];
    const high = thresholds[gear];
    const ratio = THREE.MathUtils.clamp((speedKmh - low) / Math.max(1, high - low), 0, 1);
    const rpmRatio = gear === 1 ? 0.18 + ratio * 0.82 : 0.34 + ratio * 0.66;
    return { gear, rpmRatio };
  }

  private computeStandings(): RaceStanding[] {
    const list: RaceStanding[] = this.racers.map((r) => {
      const adjustedT = r.lap === 1 && r.sectorMask === 0 && r.splineT > 0.8 ? r.splineT - 1 : r.splineT;
      const totalProgress = r.finished
        ? (this.track?.definition.laps ?? 2) + 2 - (r.finishTimeMs ?? 0) * 0.000001
        : r.lap + adjustedT;
      return {
        id: r.id,
        name: r.name,
        color: r.color,
        isPlayer: r.isPlayer,
        position: 1,
        totalProgress,
        finished: r.finished,
        finishTimeMs: r.finishTimeMs,
      };
    });

    list.sort((a, b) => b.totalProgress - a.totalProgress);
    list.forEach((s, idx) => {
      s.position = idx + 1;
    });
    return list;
  }

  private updateCamera(dt: number): void {
    const p = this.player;
    const fwdX = Math.sin(p.heading);
    const fwdZ = Math.cos(p.heading);

    if (this.track) {
      const [sx, sy, sz] = this.track.definition.sunPosition;
      this.sunLight.position.set(p.x + sx * 0.45, p.y + sy * 0.45, p.z + sz * 0.45);
      this.sunLight.target.position.set(p.x, p.y, p.z);
    }

    if (this.phase === 'menu' || this.phase === 'finished') {
      this.menuOrbitAngle += dt * 0.28;
      const radius = this.phase === 'finished' ? 8.2 : 7.4;
      const ox = p.x + Math.sin(p.heading + this.menuOrbitAngle) * radius;
      const oz = p.z + Math.cos(p.heading + this.menuOrbitAngle) * radius;
      const oy = p.y + 2.45;
      _camDesired.set(ox, oy, oz);
      this.camera.position.lerp(_camDesired, 1 - Math.exp(-3.5 * dt));
      _camTarget.set(p.x, p.y + 0.85, p.z);
      this.camera.lookAt(_camTarget);

      this.currentFov = THREE.MathUtils.damp(this.currentFov, 54, 4, dt);
      if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
        this.camera.fov = this.currentFov;
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    const speedRatio = THREE.MathUtils.clamp(Math.abs(p.speed) / 76, 0, 1.25);
    const targetFov = this.cameraMode === 'hood' ? 68 + speedRatio * 12 : 60 + speedRatio * 14 + (this.isBoosting ? 7 : 0);
    this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 6, dt);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    this.cameraShake = THREE.MathUtils.damp(this.cameraShake, 0, 9, dt);
    const shakeX = (Math.random() - 0.5) * this.cameraShake;
    const shakeY = (Math.random() - 0.5) * this.cameraShake;

    if (this.cameraMode === 'hood') {
      _camDesired.set(p.x + fwdX * 0.65 + shakeX * 0.4, p.y + 1.42 + shakeY * 0.4, p.z + fwdZ * 0.65);
      this.camera.position.copy(_camDesired);
      _camTarget.set(p.x + fwdX * 26, p.y + 1.25, p.z + fwdZ * 26);
      this.camera.lookAt(_camTarget);
    } else {
      const dist = this.cameraMode === 'far' ? 11.4 : 7.8 + speedRatio * 1.1;
      const height = this.cameraMode === 'far' ? 4.8 : 3.05 + speedRatio * 0.3;
      _camDesired.set(p.x - fwdX * dist + shakeX, p.y + height + shakeY, p.z - fwdZ * dist);

      const posLambda = this.cameraMode === 'far' ? 6.5 : 8.5;
      const factor = 1 - Math.exp(-posLambda * dt);
      this.camera.position.lerp(_camDesired, factor);

      _camTarget.set(p.x + fwdX * 9.5, p.y + 1.15, p.z + fwdZ * 9.5);
      this.camera.lookAt(_camTarget);

      const targetRoll = -p.steerAngle * 0.09 * speedRatio;
      this.currentRoll = THREE.MathUtils.damp(this.currentRoll, targetRoll, 7, dt);
      this.camera.rotation.z += this.currentRoll;
    }
  }

  private emitTelemetry(): void {
    const standings = this.computeStandings();
    const playerStanding = standings.find((s) => s.isPlayer);
    const speedKmh = Math.round(Math.abs(this.player.speed) * 3.6);
    const { gear, rpmRatio } = this.computeGearAndRpm(speedKmh);

    this.callbacks.onTelemetry({
      levelNumber: this.levelNumber,
      phase: this.phase,
      countdownValue: Math.max(0, Math.ceil(this.countdownTimer)),
      speedKmh,
      rpmRatio,
      gear,
      nitro: Math.round(this.nitro),
      isBoosting: this.isBoosting,
      isDrifting: this.isDrifting,
      offTrack: this.offTrack,
      wrongWay: this.wrongWay,
      lap: this.player.lap,
      totalLaps: this.track?.definition.laps ?? 2,
      position: playerStanding?.position ?? 1,
      totalRacers: this.racers.length,
      raceTimeMs: this.raceTimeMs,
      currentLapMs: Math.max(0, this.raceTimeMs - this.lapStartMs),
      bestLapMs: this.bestLapMs,
      lastLapMs: this.lastLapMs,
      standings,
      minimapRacers: this.racers.map((r) => ({
        id: r.id,
        x: r.x,
        z: r.z,
        heading: r.heading,
        color: r.color,
        isPlayer: r.isPlayer,
      })),
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
    this.lastTimestamp = now;

    if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      const ceilVal = Math.max(0, Math.ceil(this.countdownTimer));
      if (ceilVal < this.lastCountdownInt && ceilVal <= 3) {
        this.lastCountdownInt = ceilVal;
        this.updateGantryLights(ceilVal);
        this.audio.playCountdownTone(ceilVal === 0);
        this.emitTelemetry();
      }
      if (this.countdownTimer <= 0) {
        this.phase = 'racing';
        this.updateGantryLights(0);
        this.emitTelemetry();
      }
      this.audio.updateDriving(true, this.controls.throttle ? 0.55 : 0.14, 0, 0, false);
    } else if (this.phase === 'racing') {
      this.raceTimeMs += dt * 1000;
      this.updatePlayerPhysics(dt);
      for (const r of this.racers) {
        if (!r.isPlayer) this.updateAiRacer(r, dt);
      }
      this.resolveCarCollisions();

      const speedKmh = Math.abs(this.player.speed) * 3.6;
      const { rpmRatio } = this.computeGearAndRpm(speedKmh);
      this.audio.updateDriving(
        true,
        rpmRatio,
        Math.min(1, speedKmh / 270),
        this.isDrifting ? Math.min(1, this.player.driftSlip * 2.2) : 0,
        this.isBoosting,
      );
    } else if (this.phase === 'finished') {
      this.player.speed = THREE.MathUtils.damp(this.player.speed, 0, 2.2, dt);
      for (const r of this.racers) {
        if (!r.isPlayer) this.updateAiRacer(r, dt);
      }
    }

    this.updateSmoke(dt);
    this.updateCamera(dt);

    this.telemetryAccum += dt;
    if (this.telemetryAccum >= 0.05) {
      this.telemetryAccum = 0;
      this.emitTelemetry();
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.audio.dispose();
    if (this.track) this.track.dispose();
    for (const r of this.racers) r.rig.dispose();

    this.smokeMesh.geometry.dispose();
    (this.smokeMesh.material as THREE.Material).dispose();
    this.shadowTex.dispose();
    this.envRT.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
