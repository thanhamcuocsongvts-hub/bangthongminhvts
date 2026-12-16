import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  RotateCw,
  Shuffle,
  Sparkles,
  Maximize2,
  Minimize2,
  Gauge,
  Music,
  Volume2,
  SlidersHorizontal,
  Eye,
  EyeOff,
  X,
} from 'lucide-react';
import { ClassStudent } from '../types';

type RubikTrackId = 'arcade' | 'cheerful' | 'chill';

const RUBIK_MELODIES: Record<RubikTrackId, { label: string; tempoMs: number; notes: [number, number][] }> = {
  arcade: {
    label: 'Sôi động Game Show',
    tempoMs: 175,
    notes: [
      [523.25, 1], [659.25, 1], [783.99, 1], [1046.5, 1],
      [783.99, 0.5], [880.0, 0.5], [783.99, 1], [659.25, 1], [587.33, 1],
      [523.25, 1], [587.33, 1], [659.25, 1], [783.99, 1],
      [659.25, 1], [587.33, 1], [523.25, 2],
    ],
  },
  cheerful: {
    label: 'Vui tươi Lớp học',
    tempoMs: 205,
    notes: [
      [587.33, 1], [659.25, 1], [739.99, 1], [880.0, 1],
      [987.77, 1], [880.0, 1], [739.99, 1], [659.25, 1],
      [587.33, 1], [739.99, 1], [880.0, 1], [1174.66, 2],
      [987.77, 1], [880.0, 1], [739.99, 1], [587.33, 1],
    ],
  },
  chill: {
    label: 'Nhẹ nhàng Tập trung',
    tempoMs: 250,
    notes: [
      [523.25, 1.5], [659.25, 1.5], [783.99, 1.5], [659.25, 1.5],
      [440.0, 1.5], [523.25, 1.5], [659.25, 1.5], [523.25, 1.5],
      [392.0, 1.5], [493.88, 1.5], [587.33, 1.5], [783.99, 1.5],
    ],
  },
};

interface RubikCubeStudentGameProps {
  students: ClassStudent[];
  mode: 'single' | 'group';
  groupSize: number;
  soundEnabled: boolean;
  fullScreen?: boolean;
  onPickResult: (result: { single?: ClassStudent; group?: ClassStudent[] }) => void;
  onPlaySound?: (freq?: number, duration?: number, type?: OscillatorType) => void;
  onPlayVictory?: () => void;
}

interface FaceColorSpec {
  key: 'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz';
  bg: string;
  fg: string;
  normal: THREE.Vector3;
  rotEuler: THREE.Euler;
}

const RUBIK_FACES: FaceColorSpec[] = [
  { key: 'pz', bg: '#2563eb', fg: '#ffffff', normal: new THREE.Vector3(0, 0, 1), rotEuler: new THREE.Euler(0, 0, 0) }, // Blue front
  { key: 'nz', bg: '#16a34a', fg: '#ffffff', normal: new THREE.Vector3(0, 0, -1), rotEuler: new THREE.Euler(0, Math.PI, 0) }, // Green back
  { key: 'py', bg: '#facc15', fg: '#0f172a', normal: new THREE.Vector3(0, 1, 0), rotEuler: new THREE.Euler(-Math.PI / 2, 0, 0) }, // Yellow top
  { key: 'ny', bg: '#f8fafc', fg: '#0f172a', normal: new THREE.Vector3(0, -1, 0), rotEuler: new THREE.Euler(Math.PI / 2, 0, 0) }, // White bottom
  { key: 'px', bg: '#dc2626', fg: '#ffffff', normal: new THREE.Vector3(1, 0, 0), rotEuler: new THREE.Euler(0, Math.PI / 2, 0) }, // Red right
  { key: 'nx', bg: '#f97316', fg: '#ffffff', normal: new THREE.Vector3(-1, 0, 0), rotEuler: new THREE.Euler(0, -Math.PI / 2, 0) }, // Orange left
];

function formatRubikTileLines(fullName: string): string[] {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return [fullName.trim() || 'HS'];
  if (parts.length === 2) return [parts[0], parts[1]];
  // Keep last 2 words on main bold line + first initial or full short pair so text stays big & readable on 3x3 tiles
  if (parts.length === 3) {
    return [`${parts[0]} ${parts[1]}`, parts[2]];
  }
  return [`${parts[0]} ${parts[1]}`, parts.slice(2).join(' ')];
}

function makeStickerTexture(
  studentName: string,
  bgHex: string,
  fgHex: string,
  highlighted: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 256);

  // Rounded glossy sticker tile
  const pad = 10;
  const r = 28;
  ctx.fillStyle = highlighted ? '#fef08a' : bgHex;
  ctx.beginPath();
  ctx.roundRect(pad, pad, 256 - pad * 2, 256 - pad * 2, r);
  ctx.fill();

  // Subtle top glossy highlight band
  const gloss = ctx.createLinearGradient(0, pad, 0, 140);
  gloss.addColorStop(0, 'rgba(255,255,255,0.34)');
  gloss.addColorStop(1, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = gloss;
  ctx.beginPath();
  ctx.roundRect(pad + 4, pad + 4, 256 - (pad + 4) * 2, 110, r - 6);
  ctx.fill();

  // Inner border glow when highlighted
  ctx.lineWidth = highlighted ? 12 : 4;
  ctx.strokeStyle = highlighted ? '#f59e0b' : 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.roundRect(pad + 3, pad + 3, 256 - (pad + 3) * 2, 256 - (pad + 3) * 2, r - 2);
  ctx.stroke();

  // Student Name centered boldly (matching b20e4ce5.mp4)
  const lines = formatRubikTileLines(studentName);
  const textColor = highlighted ? '#0f172a' : fgHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;

  if (!highlighted && fgHex === '#ffffff') {
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 6;
  }

  if (lines.length === 1) {
    const fontSize = lines[0].length > 9 ? 42 : 52;
    ctx.font = `900 ${fontSize}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    ctx.fillText(lines[0], 128, 130, 206);
  } else {
    ctx.font = '800 32px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(lines[0], 128, 98, 208);
    const secondSize = lines[1].length > 9 ? 36 : 44;
    ctx.font = `900 ${secondSize}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    ctx.fillText(lines[1], 128, 152, 208);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSpotlightTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
  grad.addColorStop(0, 'rgba(96, 165, 250, 0.55)');
  grad.addColorStop(0.5, 'rgba(37, 99, 235, 0.22)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface StickerRef {
  mesh: THREE.Mesh;
  material: THREE.MeshPhysicalMaterial;
  normalTex: THREE.CanvasTexture;
  hlTex: THREE.CanvasTexture;
  student: ClassStudent;
  cubie: THREE.Group;
  localNormal: THREE.Vector3;
  baseZOffset: number;
}

interface TurnMove {
  axis: 'x' | 'y' | 'z';
  layer: -1 | 0 | 1;
  dir: 1 | -1;
}

export const RubikCubeStudentGame: React.FC<RubikCubeStudentGameProps> = ({
  students,
  mode,
  groupSize,
  soundEnabled,
  fullScreen = false,
  onPickResult,
  onPlaySound,
  onPlayVictory,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [stage, setStage] = useState<'idle' | 'spinning' | 'aligning' | 'scanning' | 'winner'>('idle');
  const [speedMode, setSpeedMode] = useState<'normal' | 'fast'>('normal');
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(false);
  const [trackId, setTrackId] = useState<RubikTrackId>('arcade');
  const [showMoreControls, setShowMoreControls] = useState<boolean>(false);
  const [hideControls, setHideControls] = useState<boolean>(false);
  const [statusLabel, setStatusLabel] = useState<string>('Sẵn sàng xoay Rubik 3D chọn học sinh');

  const musicCtxRef = useRef<AudioContext | null>(null);
  const musicTimerRef = useRef<number | null>(null);

  const stageRef = useRef(stage);
  stageRef.current = stage;

  const speedRef = useRef(speedMode);
  speedRef.current = speedMode;

  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;

  const modeRef = useRef(mode);
  modeRef.current = mode;

  const groupSizeRef = useRef(groupSize);
  groupSizeRef.current = groupSize;

  const onPickResultRef = useRef(onPickResult);
  onPickResultRef.current = onPickResult;

  const onPlaySoundRef = useRef(onPlaySound);
  onPlaySoundRef.current = onPlaySound;

  const onPlayVictoryRef = useRef(onPlayVictory);
  onPlayVictoryRef.current = onPlayVictory;

  const startSpinActionRef = useRef<(() => void) | null>(null);
  const quickShuffleActionRef = useRef<(() => void) | null>(null);

  // Synthesized procedural background music loop
  useEffect(() => {
    if (musicTimerRef.current) {
      window.clearTimeout(musicTimerRef.current);
      musicTimerRef.current = null;
    }
    if (!musicEnabled || !soundEnabled) return;

    let cancelled = false;
    let noteIndex = 0;
    const track = RUBIK_MELODIES[trackId];

    const playNext = () => {
      if (cancelled) return;
      try {
        if (!musicCtxRef.current || musicCtxRef.current.state === 'closed') {
          musicCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        const ctx = musicCtxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        const [freq, beats] = track.notes[noteIndex % track.notes.length];
        const durationSec = (beats * track.tempoMs) / 1000;

        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        overtone.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        overtone.frequency.setValueAtTime(freq * 2, ctx.currentTime);

        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.065, ctx.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + Math.max(0.1, durationSec * 0.9));

        osc.connect(gain);
        overtone.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime);
        overtone.start(ctx.currentTime);
        osc.stop(ctx.currentTime + durationSec);
        overtone.stop(ctx.currentTime + durationSec);

        noteIndex++;
        musicTimerRef.current = window.setTimeout(playNext, beats * track.tempoMs);
      } catch {
        // Ignore audio errors when blocked
      }
    };

    playNext();

    return () => {
      cancelled = true;
      if (musicTimerRef.current) {
        window.clearTimeout(musicTimerRef.current);
        musicTimerRef.current = null;
      }
    };
  }, [musicEnabled, trackId, soundEnabled]);

  useEffect(() => {
    return () => {
      if (musicTimerRef.current) window.clearTimeout(musicTimerRef.current);
      if (musicCtxRef.current && musicCtxRef.current.state !== 'closed') {
        musicCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b2265);
    scene.fog = new THREE.FogExp2(0x0b2265, 0.032);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    const defaultCamPos = new THREE.Vector3(0, 0.25, 6.75);
    const zoomCamPos = new THREE.Vector3(0, 0, 4.75);
    camera.position.copy(defaultCamPos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 4.0;
    controls.maxDistance = 10.5;

    // 3-Point Studio Lighting matching glowing classroom TV look
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.3);
    keyLight.position.set(5, 7, 8);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x60a5fa, 1.1);
    fillLight.position.set(-6, -3, 5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.2);
    rimLight.position.set(0, 6, -7);
    scene.add(rimLight);

    const disposableGeometries: THREE.BufferGeometry[] = [];
    const disposableMaterials: THREE.Material[] = [];
    const disposableTextures: THREE.Texture[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposableGeometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposableMaterials.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      disposableTextures.push(t);
      return t;
    };

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Backdrop spotlight halo behind Rubik's cube (matching TV screen in video)
    const haloTex = trackTex(makeSpotlightTexture());
    const backdropHalo = new THREE.Sprite(
      trackMat(
        new THREE.SpriteMaterial({
          map: haloTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    backdropHalo.scale.set(9.5, 9.5, 1);
    backdropHalo.position.set(0, 0, -4.2);
    scene.add(backdropHalo);

    // Master Cube Root
    const cubeRoot = new THREE.Group();
    cubeRoot.rotation.set(0.38, -0.58, 0.08);
    scene.add(cubeRoot);

    const turnPivot = new THREE.Group();
    cubeRoot.add(turnPivot);

    // Build 27 rounded cubies + 54 named glossy stickers
    const cubieSpacing = 1.035;
    const cubieGeo = trackGeo(new RoundedBoxGeometry(0.97, 0.97, 0.97, 3, 0.08));
    const coreMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.34,
        metalness: 0.12,
      })
    );
    const stickerGeo = trackGeo(new THREE.PlaneGeometry(0.84, 0.84));

    const pool = students.length > 0 ? students : [
      { id: 'r1', code: 'HS01', name: 'Thảo', bonusPoints: 0, isCalled: false },
      { id: 'r2', code: 'HS02', name: 'Uyên', bonusPoints: 0, isCalled: false },
      { id: 'r3', code: 'HS03', name: 'Minh Anh', bonusPoints: 0, isCalled: false },
    ];

    const cubies: THREE.Group[] = [];
    const stickers: StickerRef[] = [];
    let stickerIndex = 0;

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          const cubie = new THREE.Group();
          cubie.position.set(x * cubieSpacing, y * cubieSpacing, z * cubieSpacing);
          cubie.userData.grid = new THREE.Vector3(x, y, z);

          const bodyMesh = new THREE.Mesh(cubieGeo, coreMat);
          cubie.add(bodyMesh);

          // Add outward-facing sticker planes with student names
          const faceConditions: [boolean, FaceColorSpec][] = [
            [z === 1, RUBIK_FACES[0]],
            [z === -1, RUBIK_FACES[1]],
            [y === 1, RUBIK_FACES[2]],
            [y === -1, RUBIK_FACES[3]],
            [x === 1, RUBIK_FACES[4]],
            [x === -1, RUBIK_FACES[5]],
          ];

          for (const [isOuter, face] of faceConditions) {
            if (!isOuter) continue;
            const student = pool[stickerIndex % pool.length];
            stickerIndex++;

            const normalTex = trackTex(makeStickerTexture(student.name, face.bg, face.fg, false));
            normalTex.anisotropy = maxAnisotropy;
            const hlTex = trackTex(makeStickerTexture(student.name, face.bg, face.fg, true));
            hlTex.anisotropy = maxAnisotropy;

            const stickerMat = trackMat(
              new THREE.MeshPhysicalMaterial({
                map: normalTex,
                roughness: 0.18,
                metalness: 0.04,
                clearcoat: 0.9,
                clearcoatRoughness: 0.12,
                emissive: new THREE.Color(0x000000),
                emissiveIntensity: 0,
              })
            );

            const stickerMesh = new THREE.Mesh(stickerGeo, stickerMat);
            const offsetDist = 0.488;
            stickerMesh.position.copy(face.normal).multiplyScalar(offsetDist);
            stickerMesh.rotation.copy(face.rotEuler);
            cubie.add(stickerMesh);

            stickers.push({
              mesh: stickerMesh,
              material: stickerMat,
              normalTex,
              hlTex,
              student,
              cubie,
              localNormal: face.normal.clone(),
              baseZOffset: offsetDist,
            });
          }

          cubeRoot.add(cubie);
          cubies.push(cubie);
        }
      }
    }

    // Helper: snap cubie integer grid coords and orthogonal rotation after each 90° turn
    const _vWorld = new THREE.Vector3();
    const _qStep = new THREE.Quaternion();
    const _axisVec = new THREE.Vector3();

    const snapCubieToGrid = (cubie: THREE.Group) => {
      const gx = Math.round(cubie.position.x / cubieSpacing);
      const gy = Math.round(cubie.position.y / cubieSpacing);
      const gz = Math.round(cubie.position.z / cubieSpacing);
      cubie.position.set(gx * cubieSpacing, gy * cubieSpacing, gz * cubieSpacing);
      (cubie.userData.grid as THREE.Vector3).set(gx, gy, gz);

      // Snap quaternion matrix entries to {-1, 0, 1} to eliminate drift
      const m = new THREE.Matrix4().makeRotationFromQuaternion(cubie.quaternion);
      const e = m.elements;
      for (let i = 0; i < 16; i++) {
        if (i % 4 !== 3 && i < 12) {
          e[i] = Math.round(e[i]);
        }
      }
      cubie.quaternion.setFromRotationMatrix(m);
    };

    const setStickerHighlights = (highlightedMeshes: Set<THREE.Mesh>, activeScanMesh: THREE.Mesh | null) => {
      for (const s of stickers) {
        const isWinner = highlightedMeshes.has(s.mesh);
        const isScanning = s.mesh === activeScanMesh;
        if (isWinner || isScanning) {
          if (s.material.map !== s.hlTex) {
            s.material.map = s.hlTex;
            s.material.needsUpdate = true;
          }
          s.material.emissive.setHex(isWinner ? 0xf59e0b : 0xfacc15);
          s.material.emissiveIntensity = isWinner ? 0.45 : 0.35;
          const targetOffset = isWinner ? s.baseZOffset + 0.09 : s.baseZOffset + 0.04;
          s.mesh.position.copy(s.localNormal).multiplyScalar(targetOffset);
          s.mesh.scale.setScalar(isWinner ? 1.07 : 1.03);
        } else {
          if (s.material.map !== s.normalTex) {
            s.material.map = s.normalTex;
            s.material.needsUpdate = true;
          }
          s.material.emissive.setHex(0x000000);
          s.material.emissiveIntensity = 0;
          s.mesh.position.copy(s.localNormal).multiplyScalar(s.baseZOffset);
          s.mesh.scale.setScalar(1);
        }
      }
    };

    // Get the 9 stickers currently facing straight toward camera (+Z in world/root space)
    const getFrontFaceStickers = (): StickerRef[] => {
      cubeRoot.updateMatrixWorld(true);
      const normalMatrix = new THREE.Matrix3();
      const result: { s: StickerRef; x: number; y: number }[] = [];

      for (const s of stickers) {
        s.mesh.getWorldPosition(_vWorld);
        normalMatrix.getNormalMatrix(s.mesh.matrixWorld);
        const worldN = s.localNormal.clone().set(0, 0, 1).applyMatrix3(normalMatrix).normalize();
        if (worldN.z > 0.78) {
          result.push({ s, x: _vWorld.x, y: _vWorld.y });
        }
      }
      // Sort top-to-bottom, left-to-right (3x3 visual reading order)
      result.sort((a, b) => {
        if (Math.abs(b.y - a.y) > 0.35) return b.y - a.y;
        return a.x - b.x;
      });
      return result.map((item) => item.s);
    };

    // Runtime animation state machine inside the WebGL loop
    const animState = {
      moveQueue: [] as TurnMove[],
      currentMove: null as TurnMove | null,
      moveProgress: 0,
      moveDuration: 0.24,
      activeCubies: [] as THREE.Group[],
      targetCameraZ: defaultCamPos.z,
      targetRootEuler: new THREE.Euler(0.38, -0.58, 0.08),
      alignStartTime: 0,
      scanCandidates: [] as StickerRef[],
      scanStep: 0,
      scanNextAt: 0,
      winnerMeshes: new Set<THREE.Mesh>(),
      scanMesh: null as THREE.Mesh | null,
    };

    const beginNextMove = () => {
      if (animState.moveQueue.length === 0) {
        animState.currentMove = null;
        return false;
      }
      const next = animState.moveQueue.shift()!;
      animState.currentMove = next;
      animState.moveProgress = 0;
      animState.moveDuration = speedRef.current === 'fast' ? 0.14 : 0.23;

      turnPivot.rotation.set(0, 0, 0);
      animState.activeCubies = [];

      for (const c of cubies) {
        const g = c.userData.grid as THREE.Vector3;
        if (Math.round(g[next.axis]) === next.layer) {
          turnPivot.attach(c);
          animState.activeCubies.push(c);
        }
      }

      if (soundRef.current && onPlaySoundRef.current) {
        onPlaySoundRef.current(220 + Math.random() * 140, 0.045, 'triangle');
      }
      return true;
    };

    const finalizeCurrentMove = () => {
      if (!animState.currentMove) return;
      for (const c of animState.activeCubies) {
        cubeRoot.attach(c);
        snapCubieToGrid(c);
      }
      turnPivot.rotation.set(0, 0, 0);
      animState.activeCubies = [];
      animState.currentMove = null;
    };

    const generateRandomMoves = (count: number): TurnMove[] => {
      const axes: ('x' | 'y' | 'z')[] = ['x', 'y', 'z'];
      const layers: (-1 | 0 | 1)[] = [-1, 1, -1, 1, 0];
      const dirs: (1 | -1)[] = [1, -1];
      const moves: TurnMove[] = [];
      let prevAxis: string | null = null;
      for (let i = 0; i < count; i++) {
        let axis = axes[Math.floor(Math.random() * axes.length)];
        if (axis === prevAxis) {
          axis = axes[(axes.indexOf(axis) + 1) % axes.length];
        }
        prevAxis = axis;
        moves.push({
          axis,
          layer: layers[Math.floor(Math.random() * layers.length)],
          dir: dirs[Math.floor(Math.random() * dirs.length)],
        });
      }
      return moves;
    };

    // Action: Full Spin -> Scramble -> Align Front Face & Zoom -> Scan -> Reveal Winner (Matches b20e4ce5.mp4!)
    startSpinActionRef.current = () => {
      if (stageRef.current !== 'idle' && stageRef.current !== 'winner') return;
      finalizeCurrentMove();
      animState.winnerMeshes.clear();
      animState.scanMesh = null;
      setStickerHighlights(animState.winnerMeshes, null);

      const moveCount = speedRef.current === 'fast' ? 7 : 12;
      animState.moveQueue = generateRandomMoves(moveCount);
      animState.targetCameraZ = defaultCamPos.z;
      controls.enabled = false;
      setStage('spinning');
      setStatusLabel('Đang xoay & xáo trộn các khối Rubik 3D...');
      beginNextMove();
    };

    // Action: Quick shuffle without picking
    quickShuffleActionRef.current = () => {
      if (stageRef.current !== 'idle' && stageRef.current !== 'winner') return;
      finalizeCurrentMove();
      animState.winnerMeshes.clear();
      animState.scanMesh = null;
      setStickerHighlights(animState.winnerMeshes, null);
      animState.moveQueue = generateRandomMoves(6);
      animState.targetCameraZ = defaultCamPos.z;
      setStage('idle');
      setStatusLabel('Đã xáo trộn lại vị trí học sinh trên khối Rubik');
      beginNextMove();
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();
      const curStage = stageRef.current;

      // Advance active 90° slice turn
      if (animState.currentMove) {
        animState.moveProgress += delta / animState.moveDuration;
        const p = Math.min(animState.moveProgress, 1);
        // Smooth cubic ease-in-out
        const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        turnPivot.rotation[animState.currentMove.axis] =
          animState.currentMove.dir * (Math.PI / 2) * ease;

        if (p >= 1) {
          finalizeCurrentMove();
          const hasMore = beginNextMove();
          if (!hasMore && curStage === 'spinning') {
            // Compute nearest 90° snap orientation so a crisp 3x3 face aligns straight toward the camera (+Z)
            const snapRad = Math.PI / 2;
            const snapY = Math.round(cubeRoot.rotation.y / snapRad) * snapRad;
            const snapX = Math.round(cubeRoot.rotation.x / snapRad) * snapRad;
            animState.targetRootEuler.set(snapX, snapY, 0);
            animState.alignStartTime = performance.now();
            animState.targetCameraZ = zoomCamPos.z;
            setStage('aligning');
            setStatusLabel('Đang khóa mặt Rubik & phóng to ô tên...');
          }
        }
      }

      // Stage behavior
      if (curStage === 'idle') {
        if (!animState.currentMove) {
          cubeRoot.rotation.y += delta * 0.42;
          cubeRoot.rotation.x = 0.36 + Math.sin(elapsed * 0.9) * 0.1;
          cubeRoot.position.y = Math.sin(elapsed * 1.6) * 0.07;
        }
        camera.position.z = THREE.MathUtils.damp(camera.position.z, defaultCamPos.z, 5, delta);
      } else if (curStage === 'spinning') {
        // Energetic 3D tumble while scrambling slices (matches video 00:02 - 00:11)
        const spinMult = speedRef.current === 'fast' ? 2.5 : 1.75;
        cubeRoot.rotation.y += delta * spinMult;
        cubeRoot.rotation.x += delta * spinMult * 0.65;
        cubeRoot.position.y = Math.sin(elapsed * 5) * 0.09;
        camera.position.z = THREE.MathUtils.damp(camera.position.z, defaultCamPos.z, 5, delta);
      } else if (curStage === 'aligning') {
        // Smoothly damp cube face square to camera & zoom in prominently (matches video 00:12 - 00:13)
        cubeRoot.rotation.x = THREE.MathUtils.damp(cubeRoot.rotation.x, animState.targetRootEuler.x, 8.5, delta);
        cubeRoot.rotation.y = THREE.MathUtils.damp(cubeRoot.rotation.y, animState.targetRootEuler.y, 8.5, delta);
        cubeRoot.rotation.z = THREE.MathUtils.damp(cubeRoot.rotation.z, 0, 8.5, delta);
        cubeRoot.position.y = THREE.MathUtils.damp(cubeRoot.position.y, 0, 8.5, delta);

        camera.position.x = THREE.MathUtils.damp(camera.position.x, 0, 8, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, 0, 8, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, zoomCamPos.z, 7, delta);
        controls.target.set(0, 0, 0);

        const aligned =
          Math.abs(cubeRoot.rotation.x - animState.targetRootEuler.x) < 0.025 &&
          Math.abs(cubeRoot.rotation.y - animState.targetRootEuler.y) < 0.025 &&
          Math.abs(camera.position.z - zoomCamPos.z) < 0.08;

        if (aligned || performance.now() - animState.alignStartTime > 1050) {
          cubeRoot.rotation.copy(animState.targetRootEuler);
          camera.position.set(0, 0, zoomCamPos.z);

          const frontTiles = getFrontFaceStickers();
          animState.scanCandidates = frontTiles.length > 0 ? frontTiles : stickers.slice(0, 9);
          animState.scanStep = 0;
          animState.scanNextAt = performance.now();
          setStage('scanning');
          setStatusLabel('Đang quét tìm ô màu may mắn...');
        }
      } else if (curStage === 'scanning') {
        const now = performance.now();
        if (now >= animState.scanNextAt) {
          const candidates = animState.scanCandidates;
          animState.scanStep++;
          const pickedTile = candidates[Math.floor(Math.random() * candidates.length)];
          animState.scanMesh = pickedTile.mesh;
          setStickerHighlights(animState.winnerMeshes, animState.scanMesh);

          if (soundRef.current && onPlaySoundRef.current) {
            onPlaySoundRef.current(520 + animState.scanStep * 42, 0.055, 'sine');
          }

          if (animState.scanStep >= 11) {
            // Lock onto winning tile(s)!
            animState.scanMesh = null;
            animState.winnerMeshes.clear();

            if (modeRef.current === 'single') {
              const winTile = candidates[Math.floor(Math.random() * candidates.length)];
              animState.winnerMeshes.add(winTile.mesh);
              setStickerHighlights(animState.winnerMeshes, null);
              setStage('winner');
              setStatusLabel(`🎉 Đã chốt học sinh: ${winTile.student.name}`);
              controls.enabled = true;
              if (onPlayVictoryRef.current) onPlayVictoryRef.current();
              onPickResultRef.current({ single: winTile.student });
            } else {
              // Group mode: highlight unique students from visible face + pick full groupSize from pool
              const shuffledFace = [...candidates].sort(() => Math.random() - 0.5);
              const selectedStudents: ClassStudent[] = [];
              const seenIds = new Set<string>();

              for (const tile of shuffledFace) {
                if (selectedStudents.length >= groupSizeRef.current) break;
                if (!seenIds.has(tile.student.id)) {
                  seenIds.add(tile.student.id);
                  selectedStudents.push(tile.student);
                  animState.winnerMeshes.add(tile.mesh);
                }
              }
              // Fill remaining if groupSize exceeds visible unique tiles
              if (selectedStudents.length < Math.min(groupSizeRef.current, pool.length)) {
                const rest = [...pool].filter((s) => !seenIds.has(s.id)).sort(() => Math.random() - 0.5);
                for (const st of rest) {
                  if (selectedStudents.length >= Math.min(groupSizeRef.current, pool.length)) break;
                  seenIds.add(st.id);
                  selectedStudents.push(st);
                }
              }

              setStickerHighlights(animState.winnerMeshes, null);
              setStage('winner');
              setStatusLabel(`🎉 Đã chọn ${selectedStudents.length} học sinh trên khối Rubik!`);
              controls.enabled = true;
              if (onPlayVictoryRef.current) onPlayVictoryRef.current();
              onPickResultRef.current({ group: selectedStudents });
            }
          } else {
            animState.scanNextAt = now + (animState.scanStep > 7 ? 150 : 95);
          }
        }
      } else if (curStage === 'winner') {
        // Gentle celebratory hover while displaying winning tile(s) zoomed in
        cubeRoot.position.y = Math.sin(elapsed * 2.2) * 0.04;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 360);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      envTex.dispose();
      disposableGeometries.forEach((g) => g.dispose());
      disposableMaterials.forEach((m) => m.dispose());
      disposableTextures.forEach((t) => t.dispose());
      renderer.dispose();
      startSpinActionRef.current = null;
      quickShuffleActionRef.current = null;
    };
  }, [students]);

  const isBusy = stage === 'spinning' || stage === 'aligning' || stage === 'scanning';

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#0b2265] select-none transition-all ${
        isExpanded
          ? 'fixed inset-3 z-[10060] h-auto rounded-3xl border border-blue-400/35 shadow-2xl'
          : fullScreen
          ? 'h-full flex-1 rounded-none border-0'
          : 'h-[500px] sm:h-[580px] lg:h-[620px] rounded-3xl border border-blue-400/35 shadow-2xl'
      }`}
    >
      {/* Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Restore Dock Button when controls hidden */}
      {hideControls && (
        <button
          type="button"
          onClick={() => setHideControls(false)}
          className="absolute bottom-3 right-3 z-20 p-2.5 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-white/20 text-blue-200 shadow-xl cursor-pointer transition-all"
          title="Hiện thanh điều khiển"
        >
          <Eye className="w-4 h-4" />
        </button>
      )}

      {/* Expanded Drawer/Popover (Contains shuffle, speed, music track, fullscreen, hide HUD) */}
      {showMoreControls && !hideControls && (
        <div className="absolute bottom-[74px] left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-md bg-slate-950/95 border border-blue-400/40 rounded-2xl p-4 text-white shadow-2xl space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <span className="text-xs font-black text-blue-200 uppercase flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-300" />
              Mở rộng · Tùy chỉnh Rubik 3D
            </span>
            <button
              type="button"
              onClick={() => setShowMoreControls(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="text-xs">
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Giai điệu nhạc nền</label>
            <select
              value={trackId}
              onChange={(e) => {
                setTrackId(e.target.value as RubikTrackId);
                if (!musicEnabled) setMusicEnabled(true);
              }}
              className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-amber-400/40 text-amber-200 font-bold cursor-pointer focus:outline-none"
            >
              <option value="arcade" className="bg-slate-900">🎵 Sôi động Game Show</option>
              <option value="cheerful" className="bg-slate-900">🎶 Vui tươi Lớp học</option>
              <option value="chill" className="bg-slate-900">✨ Nhẹ nhàng Tập trung</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => quickShuffleActionRef.current?.()}
              disabled={isBusy}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-200 font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
            >
              <Shuffle className="w-3.5 h-3.5 text-cyan-300" />
              <span>Xáo ô tên</span>
            </button>

            <button
              type="button"
              onClick={() => setSpeedMode((v) => (v === 'normal' ? 'fast' : 'normal'))}
              disabled={isBusy}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-blue-400/35 text-blue-200 font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
            >
              <Gauge className="w-3.5 h-3.5 text-amber-300" />
              <span>Tốc độ: {speedMode === 'fast' ? 'Nhanh' : 'Vừa'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-blue-200 font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
            >
              {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{isExpanded ? 'Thu gọn' : 'Phóng to'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowMoreControls(false);
                setHideControls(true);
              }}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-amber-300 font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Ẩn nút</span>
            </button>
          </div>

          <div className="pt-2 border-t border-white/10 text-[11px] font-bold text-blue-200">
            {statusLabel}
          </div>
        </div>
      )}

      {/* Minimal Bottom Dock: Only Call Student, Music, and Expand */}
      {!hideControls && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-slate-950/92 border border-white/15 rounded-2xl px-2.5 py-1.5 shadow-2xl flex items-center justify-center gap-2 text-xs max-w-[95%]">
          <button
            type="button"
            onClick={() => startSpinActionRef.current?.()}
            disabled={isBusy}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-white font-black flex items-center gap-1.5 shadow-lg cursor-pointer active:scale-95 disabled:opacity-60 transition-all whitespace-nowrap"
          >
            {isBusy ? (
              <RotateCw className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Sparkles className="w-4 h-4 text-yellow-200 shrink-0" />
            )}
            <span>
              {stage === 'spinning'
                ? 'ĐANG XOAY...'
                : stage === 'aligning'
                ? 'ĐANG PHÓNG TO...'
                : stage === 'scanning'
                ? 'ĐANG CHỐT TÊN...'
                : 'GỌI HỌC SINH'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMusicEnabled((v) => !v)}
            className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer border transition-all whitespace-nowrap ${
              musicEnabled
                ? 'bg-amber-500 text-slate-950 border-amber-300 shadow'
                : 'bg-slate-800 hover:bg-slate-700 border-white/15 text-amber-200'
            }`}
            title={musicEnabled ? 'Tắt nhạc nền' : 'Bật nhạc nền'}
          >
            {musicEnabled ? <Volume2 className="w-4 h-4 shrink-0" /> : <Music className="w-4 h-4 shrink-0" />}
            <span>Nhạc</span>
          </button>

          <button
            type="button"
            onClick={() => setShowMoreControls((v) => !v)}
            className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer border transition-all whitespace-nowrap ${
              showMoreControls
                ? 'bg-indigo-600 text-white border-indigo-400'
                : 'bg-slate-800 hover:bg-slate-700 border-white/15 text-slate-200'
            }`}
            title="Mở rộng tùy chỉnh xáo ô, tốc độ, phóng to"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Mở rộng</span>
          </button>
        </div>
      )}
    </div>
  );
};
