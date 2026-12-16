import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Sparkles,
  Snowflake,
  Volume2,
  VolumeX,
  RotateCcw,
  Eye,
  EyeOff,
  SlidersHorizontal,
  Play,
  Flame,
  Maximize2,
  Minimize2,
  Music,
  X,
} from 'lucide-react';
import { ClassStudent } from '../types';

export type TreeThemeId = 'classic' | 'aurora' | 'gold' | 'pastel';
export type TreeEffectId = 'converge' | 'tiers' | 'twinkle' | 'orbit3d';
export type CarolId = 'jingle' | 'wish' | 'silent' | 'deck';

interface TreeThemeConfig {
  id: TreeThemeId;
  label: string;
  ribbonColor: number;
  bulbColors: number[];
  nameColors: string[];
  starColor: number;
}

const TREE_THEMES: Record<TreeThemeId, TreeThemeConfig> = {
  classic: {
    id: 'classic',
    label: 'Giáng Sinh Cổ Điển',
    ribbonColor: 0xfbbf24,
    bulbColors: [0xef4444, 0x22c55e, 0xfbbf24, 0x38bdf8, 0xf472b6],
    nameColors: ['#fde047', '#ffffff', '#67e8f9', '#86efac', '#fca5a5', '#fcd34d'],
    starColor: 0xfacc15,
  },
  aurora: {
    id: 'aurora',
    label: 'Bắc Cực Quang',
    ribbonColor: 0x38bdf8,
    bulbColors: [0x22d3ee, 0x34d399, 0xa78bfa, 0xf0abfc, 0x60a5fa],
    nameColors: ['#67e8f9', '#6ee7b7', '#c4b5fd', '#f5d0fe', '#ffffff'],
    starColor: 0x67e8f9,
  },
  gold: {
    id: 'gold',
    label: 'Vàng Kim',
    ribbonColor: 0xf59e0b,
    bulbColors: [0xfef08a, 0xfbbf24, 0xf59e0b, 0xffffff, 0xfde68a],
    nameColors: ['#fef08a', '#fde047', '#fcd34d', '#ffffff', '#fed7aa'],
    starColor: 0xfde047,
  },
  pastel: {
    id: 'pastel',
    label: 'Kẹo Ngọt Pastel',
    ribbonColor: 0xf472b6,
    bulbColors: [0xf9a8d4, 0xa5f3fc, 0xfde68a, 0xc4b5fd, 0x86efac],
    nameColors: ['#fbcfe8', '#a5f3fc', '#fde68a', '#ddd6fe', '#bbf7d0', '#ffffff'],
    starColor: 0xfde68a,
  },
};

const CAROL_MELODIES: Record<CarolId, { label: string; tempoMs: number; notes: [number, number][] }> = {
  jingle: {
    label: 'Jingle Bells',
    tempoMs: 210,
    notes: [
      [659.25, 1], [659.25, 1], [659.25, 2],
      [659.25, 1], [659.25, 1], [659.25, 2],
      [659.25, 1], [783.99, 1], [523.25, 1.5], [587.33, 0.5], [659.25, 3],
      [698.46, 1], [698.46, 1], [698.46, 1.5], [698.46, 0.5],
      [698.46, 1], [659.25, 1], [659.25, 1], [659.25, 0.5], [659.25, 0.5],
      [659.25, 1], [587.33, 1], [587.33, 1], [659.25, 1], [587.33, 2], [783.99, 2],
    ],
  },
  wish: {
    label: 'We Wish You',
    tempoMs: 240,
    notes: [
      [523.25, 1], [698.46, 1], [698.46, 0.5], [783.99, 0.5], [698.46, 0.5], [659.25, 0.5],
      [587.33, 1], [587.33, 1], [587.33, 1],
      [783.99, 1], [783.99, 0.5], [880.0, 0.5], [783.99, 0.5], [698.46, 0.5],
      [659.25, 1], [523.25, 1], [523.25, 1],
      [880.0, 1], [880.0, 0.5], [987.77, 0.5], [880.0, 0.5], [783.99, 0.5],
      [698.46, 1], [587.33, 1], [523.25, 0.5], [523.25, 0.5],
      [587.33, 1], [783.99, 1], [659.25, 1], [698.46, 2],
    ],
  },
  silent: {
    label: 'Silent Night',
    tempoMs: 310,
    notes: [
      [783.99, 1.5], [880.0, 0.5], [783.99, 1], [659.25, 3],
      [783.99, 1.5], [880.0, 0.5], [783.99, 1], [659.25, 3],
      [1174.66, 2], [1174.66, 1], [987.77, 3],
      [1046.5, 2], [1046.5, 1], [783.99, 3],
      [880.0, 2], [880.0, 1], [1046.5, 1.5], [987.77, 0.5], [880.0, 1],
      [783.99, 1.5], [880.0, 0.5], [783.99, 1], [659.25, 3],
    ],
  },
  deck: {
    label: 'Deck the Halls',
    tempoMs: 210,
    notes: [
      [783.99, 1.5], [698.46, 0.5], [659.25, 1], [587.33, 1],
      [523.25, 1], [587.33, 1], [659.25, 1], [523.25, 1],
      [587.33, 0.5], [659.25, 0.5], [698.46, 0.5], [587.33, 0.5], [659.25, 1.5], [587.33, 0.5],
      [523.25, 1], [493.88, 1], [523.25, 2],
    ],
  },
};

interface ChristmasTreeStudentGameProps {
  students: ClassStudent[];
  classNameLabel: string;
  mode: 'single' | 'group';
  groupSize: number;
  soundEnabled: boolean;
  fullScreen?: boolean;
  onPickResult: (result: { single?: ClassStudent; group?: ClassStudent[] }) => void;
  onPlaySound?: (freq?: number, duration?: number, type?: OscillatorType) => void;
  onPlayVictory?: () => void;
}

interface NameNode {
  student: ClassStudent;
  sprite: THREE.Sprite;
  material: THREE.SpriteMaterial;
  texture: THREE.CanvasTexture;
  halo: THREE.Sprite;
  haloMaterial: THREE.SpriteMaterial;
  targetPos: THREE.Vector3;
  scatterPos: THREE.Vector3;
  baseScale: THREE.Vector3;
  tierRatio: number;
  index: number;
}

interface FireworkParticle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  color: THREE.Color;
  life: number;
  maxLife: number;
}

function createStarShape(outerR = 0.58, innerR = 0.25, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  const step = Math.PI / points;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = i * step + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function makeRadialGlowTexture(innerRgba: string, midRgba: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.42, midRgba);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSnowflakeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(224,242,254,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNameBadgeTexture(
  name: string,
  color: string,
  highlighted: boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (highlighted) {
    ctx.save();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.94)';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    const padX = 24;
    const padY = 18;
    const r = 34;
    ctx.beginPath();
    ctx.roundRect(padX, padY, canvas.width - padX * 2, canvas.height - padY * 2, r);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = name.length > 18 ? 36 : name.length > 13 ? 42 : 48;
  ctx.font = `800 ${fontSize}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;

  if (highlighted) {
    ctx.fillStyle = '#0f172a';
    ctx.fillText(`★ ${name} ★`, canvas.width / 2, canvas.height / 2 + 2, canvas.width - 68);
  } else {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(7, 13, 30, 0.88)';
    ctx.strokeText(name, canvas.width / 2, canvas.height / 2 + 2, canvas.width - 36);
    ctx.fillStyle = color;
    ctx.fillText(name, canvas.width / 2, canvas.height / 2 + 2, canvas.width - 36);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeStarLabelTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 120;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(22, 20, canvas.width - 44, canvas.height - 40, 26);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef08a';
  const text = label.toUpperCase().startsWith('LỚP') ? label.toUpperCase() : `LỚP ${label.toUpperCase()}`;
  const fontSize = text.length > 12 ? 32 : 40;
  ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2, canvas.width - 68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSantaSleighTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 160);

  // Glowing golden silhouette trail + festive sleigh & reindeer emoji composition
  const grad = ctx.createLinearGradient(0, 80, 512, 80);
  grad.addColorStop(0, 'rgba(253, 224, 71, 0)');
  grad.addColorStop(0.55, 'rgba(253, 224, 71, 0.25)');
  grad.addColorStop(1, 'rgba(254, 240, 138, 0.55)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(240, 85, 210, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '68px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText('🛷🎅  🦌🦌✨', 270, 82);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const ChristmasTreeStudentGame: React.FC<ChristmasTreeStudentGameProps> = ({
  students,
  classNameLabel,
  mode,
  groupSize,
  soundEnabled,
  fullScreen = false,
  onPickResult,
  onPlaySound,
  onPlayVictory,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [themeId, setThemeId] = useState<TreeThemeId>('classic');
  const [effectId, setEffectId] = useState<TreeEffectId>('converge');
  const [snowEnabled, setSnowEnabled] = useState<boolean>(true);
  const [santaEnabled, setSantaEnabled] = useState<boolean>(true);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(false);
  const [carolId, setCarolId] = useState<CarolId>('jingle');
  const [hideControls, setHideControls] = useState<boolean>(false);
  const [showMoreControls, setShowMoreControls] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  const [customClassTitle, setCustomClassTitle] = useState<string>(classNameLabel || '5A1');
  const [customWish, setCustomWish] = useState<string>('Giáng Sinh An Lành - Chăm Ngoan Học Giỏi!');
  const [isPicking, setIsPicking] = useState<boolean>(false);
  const [highlightedIds, setHighlightedIds] = useState<string[]>([]);
  const [revealTrigger, setRevealTrigger] = useState<number>(1);
  const [fireworkTrigger, setFireworkTrigger] = useState<number>(0);

  // Keep synced with selected classroom
  useEffect(() => {
    setCustomClassTitle(classNameLabel || '12A1');
    setHighlightedIds([]);
  }, [classNameLabel]);

  // Mutable refs for Three.js animation loop (prevents rebuilding scene on UI state change)
  const stateRef = useRef({
    themeId,
    effectId,
    snowEnabled,
    santaEnabled,
    soundEnabled,
    highlightedIds,
    isPicking,
    revealStartTime: performance.now(),
  });
  stateRef.current.themeId = themeId;
  stateRef.current.effectId = effectId;
  stateRef.current.snowEnabled = snowEnabled;
  stateRef.current.santaEnabled = santaEnabled;
  stateRef.current.soundEnabled = soundEnabled;
  stateRef.current.highlightedIds = highlightedIds;
  stateRef.current.isPicking = isPicking;

  const fireworksActionRef = useRef<((count?: number) => void) | null>(null);
  const resetRevealActionRef = useRef<(() => void) | null>(null);
  const musicCtxRef = useRef<AudioContext | null>(null);
  const musicTimerRef = useRef<number | null>(null);
  const pickTimersRef = useRef<number[]>([]);

  const clearPickTimers = () => {
    pickTimersRef.current.forEach((t) => window.clearTimeout(t));
    pickTimersRef.current = [];
  };

  // Trigger fireworks cleanly when requested
  useEffect(() => {
    if (fireworkTrigger > 0 && fireworksActionRef.current) {
      fireworksActionRef.current(5);
    }
  }, [fireworkTrigger]);

  // Trigger reveal animation reset
  useEffect(() => {
    stateRef.current.revealStartTime = performance.now();
    if (resetRevealActionRef.current) {
      resetRevealActionRef.current();
    }
  }, [revealTrigger, effectId]);

  // Synthesized Christmas Carol player (100% procedural Web Audio API)
  useEffect(() => {
    if (musicTimerRef.current) {
      window.clearTimeout(musicTimerRef.current);
      musicTimerRef.current = null;
    }
    if (!musicEnabled || !soundEnabled) return;

    let cancelled = false;
    let noteIndex = 0;
    const carol = CAROL_MELODIES[carolId];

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
        const [freq, beats] = carol.notes[noteIndex % carol.notes.length];
        const durationSec = (beats * carol.tempoMs) / 1000;

        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        overtone.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        overtone.frequency.setValueAtTime(freq * 2, ctx.currentTime);

        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + Math.max(0.12, durationSec * 0.92));

        osc.connect(gain);
        overtone.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime);
        overtone.start(ctx.currentTime);
        osc.stop(ctx.currentTime + durationSec);
        overtone.stop(ctx.currentTime + durationSec);

        noteIndex++;
        musicTimerRef.current = window.setTimeout(playNext, beats * carol.tempoMs);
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
  }, [musicEnabled, carolId, soundEnabled]);

  useEffect(() => {
    return () => {
      clearPickTimers();
      if (musicTimerRef.current) window.clearTimeout(musicTimerRef.current);
      if (musicCtxRef.current && musicCtxRef.current.state !== 'closed') {
        musicCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Main Three.js 3D Christmas Tree Scene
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
    scene.background = new THREE.Color(0x070d1e);
    scene.fog = new THREE.FogExp2(0x070d1e, 0.02);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 140);
    camera.position.set(0, 0.75, 14.0);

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
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 6.2;
    controls.maxDistance = 21;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.target.set(0, 0.2, 0);

    // Warm/cool studio lighting
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(6, 12, 8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.0);
    rimLight.position.set(-7, 4, -8);
    scene.add(rimLight);

    const starPointLight = new THREE.PointLight(0xfacc15, 3.2, 14, 1.5);
    starPointLight.position.set(0, 4.3, 0);
    scene.add(starPointLight);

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

    // 1. Deep Starry Galaxy Sky Particles
    const starCount = 460;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const cTmp = new THREE.Color();
    for (let i = 0; i < starCount; i++) {
      const r = 18 + Math.random() * 28;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.72;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi) - 2;
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      cTmp.setHSL(0.1 + Math.random() * 0.5, 0.35, 0.75 + Math.random() * 0.25);
      starColors[i * 3] = cTmp.r;
      starColors[i * 3 + 1] = cTmp.g;
      starColors[i * 3 + 2] = cTmp.b;
    }
    const starGeo = trackGeo(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const snowCircleTex = trackTex(makeSnowflakeTexture());
    const bgStars = new THREE.Points(
      starGeo,
      trackMat(
        new THREE.PointsMaterial({
          size: 0.28,
          map: snowCircleTex,
          vertexColors: true,
          transparent: true,
          opacity: 0.88,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    scene.add(bgStars);

    // 2. Grounded Snowy Base Mound & Contact Shadow
    const groundGroup = new THREE.Group();
    const snowGroundGeo = trackGeo(new THREE.CylinderGeometry(5.6, 7.2, 0.45, 48));
    const snowGroundMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.85,
        metalness: 0.05,
      })
    );
    const snowGround = new THREE.Mesh(snowGroundGeo, snowGroundMat);
    snowGround.position.set(0, -3.72, 0);
    snowGround.receiveShadow = true;
    groundGroup.add(snowGround);

    const contactShadowTex = trackTex(makeRadialGlowTexture('rgba(2,6,23,0.65)', 'rgba(2,6,23,0.22)'));
    const shadowPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(6.8, 6.8)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          depthWrite: false,
        })
      )
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -3.48;
    groundGroup.add(shadowPlane);
    scene.add(groundGroup);

    // 3. Main Tree Group (Rotates cleanly as a unified 3D centerpiece)
    const treeGroup = new THREE.Group();
    scene.add(treeGroup);

    // Trunk grounded on snow mound
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.38, 1.3, 18));
    const trunkMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x78350f,
        roughness: 0.88,
        metalness: 0.05,
      })
    );
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(0, -2.85, 0);
    trunk.castShadow = true;
    treeGroup.add(trunk);

    // 8 Multi-part 3D Gift Boxes around the base (box + cross ribbon + bow)
    const giftColors = [0xef4444, 0x22c55e, 0x3b82f6, 0xec4899, 0x06b6d4, 0xa855f7, 0xf97316, 0x14b8a6];
    const boxBaseGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.54, 0.62));
    const ribbonHGeo = trackGeo(new THREE.BoxGeometry(0.65, 0.56, 0.12));
    const ribbonVGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.56, 0.65));
    const bowGeo = trackGeo(new THREE.TorusKnotGeometry(0.11, 0.032, 32, 8));
    const ribbonGoldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        roughness: 0.25,
        metalness: 0.78,
        emissive: 0x713f12,
        emissiveIntensity: 0.25,
      })
    );

    const giftBoxes: THREE.Group[] = [];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.35;
      const radius = 1.15 + (i % 2) * 0.45;
      const gift = new THREE.Group();
      const scale = 0.85 + (i % 3) * 0.14;
      const boxMesh = new THREE.Mesh(
        boxBaseGeo,
        trackMat(
          new THREE.MeshStandardMaterial({
            color: giftColors[i % giftColors.length],
            roughness: 0.38,
            metalness: 0.12,
          })
        )
      );
      boxMesh.castShadow = true;
      gift.add(boxMesh);

      const rib1 = new THREE.Mesh(ribbonHGeo, ribbonGoldMat);
      const rib2 = new THREE.Mesh(ribbonVGeo, ribbonGoldMat);
      const bow = new THREE.Mesh(bowGeo, ribbonGoldMat);
      bow.position.y = 0.31;
      gift.add(rib1, rib2, bow);

      gift.scale.setScalar(scale);
      gift.position.set(
        Math.cos(angle) * radius,
        -3.49 + (0.54 * scale) / 2,
        Math.sin(angle) * radius
      );
      gift.rotation.y = angle + 0.5;
      treeGroup.add(gift);
      giftBoxes.push(gift);
    }

    // 4. Helical Glowing Spiral Ribbon + Fairy Light Bulbs (TubeGeometry + InstancedMesh)
    const spiralPoints: THREE.Vector3[] = [];
    const spiralTurns = 6.2;
    const totalSpiralSamples = 180;
    const treeBottomY = -2.45;
    const treeTopY = 3.65;
    const treeMaxRadius = 3.35;

    for (let i = 0; i <= totalSpiralSamples; i++) {
      const t = i / totalSpiralSamples;
      const angle = t * spiralTurns * Math.PI * 2;
      const y = THREE.MathUtils.lerp(treeBottomY, treeTopY, t);
      const r = THREE.MathUtils.lerp(treeMaxRadius, 0.2, Math.pow(t, 0.92));
      spiralPoints.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    }

    const spiralCurve = new THREE.CatmullRomCurve3(spiralPoints);
    const ribbonGeo = trackGeo(new THREE.TubeGeometry(spiralCurve, 200, 0.035, 8, false));
    const activeTheme = TREE_THEMES[stateRef.current.themeId];
    const ribbonMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: activeTheme.ribbonColor,
        emissive: activeTheme.ribbonColor,
        emissiveIntensity: 1.45,
        roughness: 0.25,
        metalness: 0.7,
      })
    );
    const spiralRibbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    treeGroup.add(spiralRibbonMesh);

    // Twinkling Fairy-Light Bulbs along the Tree Cone (`InstancedMesh`)
    const bulbCount = 96;
    const bulbGeo = trackGeo(new THREE.SphereGeometry(0.068, 12, 12));
    const bulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 0.85,
        roughness: 0.2,
        metalness: 0.3,
      })
    );
    const bulbInstanced = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbCount);
    bulbInstanced.frustumCulled = false;
    const dummy = new THREE.Object3D();
    const bulbTList: number[] = [];
    const bulbBasePoints: THREE.Vector3[] = [];
    for (let i = 0; i < bulbCount; i++) {
      const t = (i + 0.5) / bulbCount;
      const pt = spiralCurve.getPointAt(t);
      const jitter = new THREE.Vector3(
        (Math.random() - 0.5) * 0.22,
        (Math.random() - 0.5) * 0.16,
        (Math.random() - 0.5) * 0.22
      );
      const pos = pt.clone().add(jitter);
      bulbBasePoints.push(pos);
      bulbTList.push(t);
      dummy.position.copy(pos);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      bulbInstanced.setMatrixAt(i, dummy.matrix);
      cTmp.setHex(activeTheme.bulbColors[i % activeTheme.bulbColors.length]);
      bulbInstanced.setColorAt(i, cTmp);
    }
    bulbInstanced.instanceMatrix.needsUpdate = true;
    if (bulbInstanced.instanceColor) bulbInstanced.instanceColor.needsUpdate = true;
    bulbInstanced.computeBoundingSphere();
    treeGroup.add(bulbInstanced);

    // 5. Golden 3D Top Star + Radiant Halo + Class Label Sprite
    const starGroup = new THREE.Group();
    starGroup.position.set(0, 4.22, 0);
    const starShape = createStarShape(0.72, 0.31, 5);
    const starExtrudeGeo = trackGeo(
      new THREE.ExtrudeGeometry(starShape, {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.04,
        bevelSegments: 2,
      })
    );
    starExtrudeGeo.center();
    const starMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: activeTheme.starColor,
        emissive: activeTheme.starColor,
        emissiveIntensity: 0.9,
        metalness: 0.88,
        roughness: 0.16,
      })
    );
    const starMesh = new THREE.Mesh(starExtrudeGeo, starMat);
    starGroup.add(starMesh);

    const starHaloTex = trackTex(makeRadialGlowTexture('rgba(254,240,138,0.95)', 'rgba(251,191,36,0.32)'));
    const starHaloMat = trackMat(
      new THREE.SpriteMaterial({
        map: starHaloTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const starHalo = new THREE.Sprite(starHaloMat);
    starHalo.scale.set(3.2, 3.2, 1);
    starGroup.add(starHalo);

    const starLabelTex = trackTex(makeStarLabelTexture(customClassTitle || '12A1'));
    starLabelTex.anisotropy = maxAnisotropy;
    const starLabelSprite = new THREE.Sprite(
      trackMat(new THREE.SpriteMaterial({ map: starLabelTex, transparent: true, depthTest: false }))
    );
    starLabelSprite.position.set(0, 0.02, 0.3);
    starLabelSprite.scale.set(1.75, 0.58, 1);
    starLabelSprite.renderOrder = 20;
    starGroup.add(starLabelSprite);
    treeGroup.add(starGroup);

    // 6. Student Name Sprites Arranged Along the Tree Cone
    const pool = students.length > 0 ? students : [
      { id: 's1', code: 'HS01', name: 'Nguyễn Minh Anh', bonusPoints: 0, isCalled: false },
      { id: 's2', code: 'HS02', name: 'Trần Gia Bảo', bonusPoints: 0, isCalled: false },
      { id: 's3', code: 'HS03', name: 'Lê Ngọc Diệp', bonusPoints: 0, isCalled: false },
    ];
    const haloGlowTex = trackTex(makeRadialGlowTexture('rgba(250,204,21,0.95)', 'rgba(251,146,60,0.28)'));
    const nameNodes: NameNode[] = [];
    const totalNames = pool.length;

    for (let i = 0; i < totalNames; i++) {
      const st = pool[i];
      // Golden-angle spiral placement from upper tree down to lower tiers
      const ratio = totalNames <= 1 ? 0.5 : i / (totalNames - 1);
      // t = 0.94 (top near star) down to 0.06 (bottom wide tier)
      const t = THREE.MathUtils.lerp(0.92, 0.06, ratio);
      const y = THREE.MathUtils.lerp(treeBottomY + 0.15, treeTopY - 0.15, t);
      const radius = THREE.MathUtils.lerp(treeMaxRadius + 0.18, 0.55, Math.pow(t, 0.88));
      const angle = i * 2.3999632 + (i % 3) * 0.18;

      const targetPos = new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      const scatterPos = new THREE.Vector3(
        Math.cos(angle) * (radius + 6 + Math.random() * 5),
        y + (Math.random() - 0.5) * 6,
        Math.sin(angle) * (radius + 6 + Math.random() * 5)
      );

      const color = activeTheme.nameColors[i % activeTheme.nameColors.length];
      const tex = trackTex(makeNameBadgeTexture(st.name, color, false));
      tex.anisotropy = maxAnisotropy;
      const mat = trackMat(
        new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          opacity: 1,
          depthWrite: false,
        })
      );
      const sprite = new THREE.Sprite(mat);
      const widthScale = THREE.MathUtils.lerp(1.55, 2.3, 1 - t * 0.45);
      const baseScale = new THREE.Vector3(widthScale, widthScale * 0.26, 1);
      sprite.scale.copy(baseScale);
      sprite.position.copy(targetPos);

      const haloMat = trackMat(
        new THREE.SpriteMaterial({
          map: haloGlowTex,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(widthScale * 1.4, widthScale * 0.65, 1);
      halo.position.copy(targetPos);

      treeGroup.add(halo);
      treeGroup.add(sprite);

      nameNodes.push({
        student: st,
        sprite,
        material: mat,
        texture: tex,
        halo,
        haloMaterial: haloMat,
        targetPos,
        scatterPos,
        baseScale,
        tierRatio: 1 - t, // 0 = top, 1 = bottom
        index: i,
      });
    }

    // 7. Falling 3D Snow Particles
    const snowCount = 280;
    const snowPositions = new Float32Array(snowCount * 3);
    const snowSpeeds = new Float32Array(snowCount);
    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 20;
      snowPositions[i * 3 + 1] = Math.random() * 12 - 3.5;
      snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 18;
      snowSpeeds[i] = 0.8 + Math.random() * 1.5;
    }
    const snowGeo = trackGeo(new THREE.BufferGeometry());
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
    const snowMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.22,
        map: snowCircleTex,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const snowPoints = new THREE.Points(snowGeo, snowMat);
    scene.add(snowPoints);

    // 8. Santa Sleigh Gliding Across Upper Sky
    const santaTex = trackTex(makeSantaSleighTexture());
    const santaSprite = new THREE.Sprite(
      trackMat(new THREE.SpriteMaterial({ map: santaTex, transparent: true, opacity: 0.92, depthWrite: false }))
    );
    santaSprite.scale.set(3.4, 1.05, 1);
    santaSprite.position.set(-14, 4.8, -5.5);
    scene.add(santaSprite);

    // 9. 3D Fireworks Particle System
    const maxFwParticles = 420;
    const fwPositions = new Float32Array(maxFwParticles * 3);
    const fwColors = new Float32Array(maxFwParticles * 3);
    const fwGeo = trackGeo(new THREE.BufferGeometry());
    fwGeo.setAttribute('position', new THREE.BufferAttribute(fwPositions, 3));
    fwGeo.setAttribute('color', new THREE.BufferAttribute(fwColors, 3));
    const fwMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.34,
        map: snowCircleTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const fwPoints = new THREE.Points(fwGeo, fwMat);
    fwPoints.frustumCulled = false;
    scene.add(fwPoints);

    const activeFireworks: FireworkParticle[] = [];
    const spawnFireworksBurst = (burstCount = 3) => {
      const palette = [0xfef08a, 0xf87171, 0x38bdf8, 0x4ade80, 0xf472b6, 0xa78bfa];
      for (let b = 0; b < burstCount; b++) {
        const origin = new THREE.Vector3(
          (Math.random() - 0.5) * 9.5,
          2.1 + Math.random() * 3.4,
          -2.5 + (Math.random() - 0.5) * 4
        );
        const burstColor = new THREE.Color(palette[Math.floor(Math.random() * palette.length)]);
        const perBurst = 46;
        for (let p = 0; p < perBurst; p++) {
          if (activeFireworks.length >= maxFwParticles) activeFireworks.shift();
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const speed = 2.0 + Math.random() * 3.4;
          activeFireworks.push({
            pos: origin.clone(),
            vel: new THREE.Vector3(
              Math.sin(phi) * Math.cos(theta) * speed,
              Math.cos(phi) * speed,
              Math.sin(phi) * Math.sin(theta) * speed
            ),
            color: burstColor.clone().offsetHSL((Math.random() - 0.5) * 0.08, 0, 0),
            life: 0,
            maxLife: 1.0 + Math.random() * 0.65,
          });
        }
      }
      if (stateRef.current.soundEnabled && onPlaySound) {
        onPlaySound(220 + Math.random() * 180, 0.14, 'triangle');
      }
    };

    fireworksActionRef.current = spawnFireworksBurst;

    // Reset reveal helper & texture updater when highlighted or theme changes
    let prevThemeId: TreeThemeId = stateRef.current.themeId;
    let prevHighlightedKey = '';

    const rebuildAllNameTextures = (tId: TreeThemeId, hlIds: string[]) => {
      const tCfg = TREE_THEMES[tId];
      ribbonMat.color.setHex(tCfg.ribbonColor);
      ribbonMat.emissive.setHex(tCfg.ribbonColor);
      starMat.color.setHex(tCfg.starColor);
      starMat.emissive.setHex(tCfg.starColor);

      for (let i = 0; i < bulbCount; i++) {
        cTmp.setHex(tCfg.bulbColors[i % tCfg.bulbColors.length]);
        bulbInstanced.setColorAt(i, cTmp);
      }
      if (bulbInstanced.instanceColor) bulbInstanced.instanceColor.needsUpdate = true;

      nameNodes.forEach((node) => {
        const isHl = hlIds.includes(node.student.id);
        const col = tCfg.nameColors[node.index % tCfg.nameColors.length];
        const newTex = makeNameBadgeTexture(node.student.name, col, isHl);
        newTex.anisotropy = maxAnisotropy;
        node.texture.dispose();
        node.texture = newTex;
        node.material.map = newTex;
        node.material.needsUpdate = true;
      });
    };

    resetRevealActionRef.current = () => {
      stateRef.current.revealStartTime = performance.now();
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    const _v = new THREE.Vector3();
    let frameId = 0;
    let santaX = -13;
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
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;

      // Sync theme or highlighted student badges cleanly without recreating WebGL
      const hlKey = st.highlightedIds.join(',');
      if (st.themeId !== prevThemeId || hlKey !== prevHighlightedKey) {
        prevThemeId = st.themeId;
        prevHighlightedKey = hlKey;
        rebuildAllNameTextures(st.themeId, st.highlightedIds);
      }

      // Smooth tree rotation (faster while picking, calm 360° shimmer normally)
      const spinSpeed = st.isPicking ? 1.85 : st.effectId === 'orbit3d' ? 0.55 : 0.3;
      treeGroup.rotation.y += delta * spinSpeed;

      // Star shimmer & pulse
      starMesh.rotation.y = Math.sin(elapsed * 1.4) * 0.22;
      const starPulse = 1 + Math.sin(elapsed * 3.2) * 0.06;
      starHalo.scale.set(3.1 * starPulse, 3.1 * starPulse, 1);
      starPointLight.intensity = 2.8 + Math.sin(elapsed * 4) * 0.6;

      // Twinkling bulbs along cone
      for (let i = 0; i < bulbCount; i++) {
        const s = 0.72 + Math.abs(Math.sin(elapsed * 3.5 + i * 0.75)) * 0.58;
        dummy.position.copy(bulbBasePoints[i]);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        bulbInstanced.setMatrixAt(i, dummy.matrix);
      }
      bulbInstanced.instanceMatrix.needsUpdate = true;

      // Animate student name sprites according to active EffectId
      const revealElapsed = Math.max(0, (performance.now() - st.revealStartTime) / 1000);
      for (let i = 0; i < nameNodes.length; i++) {
        const node = nameNodes[i];
        const isWinner = st.highlightedIds.includes(node.student.id);

        if (st.effectId === 'converge') {
          const prog = THREE.MathUtils.clamp((revealElapsed - i * 0.03) / 1.4, 0, 1);
          const ease = 1 - Math.pow(1 - prog, 3);
          node.sprite.position.lerpVectors(node.scatterPos, node.targetPos, ease);
          node.material.opacity = THREE.MathUtils.clamp(ease * 1.15, 0, 1);
        } else if (st.effectId === 'tiers') {
          const wave = THREE.MathUtils.clamp((revealElapsed * 0.65 - (1 - node.tierRatio)) * 2.4, 0, 1);
          node.sprite.position.copy(node.targetPos);
          node.sprite.position.y += Math.sin(elapsed * 1.5 + i) * 0.04;
          node.material.opacity = 0.15 + wave * 0.85;
        } else if (st.effectId === 'twinkle') {
          const prog = THREE.MathUtils.clamp((revealElapsed - i * 0.04) * 2.5, 0, 1);
          node.sprite.position.copy(node.targetPos);
          node.material.opacity = prog * (0.65 + 0.35 * Math.sin(elapsed * 4.5 + i * 1.1));
        } else {
          node.sprite.position.copy(node.targetPos);
          node.sprite.position.y += Math.sin(elapsed * 1.8 + i * 0.6) * 0.05;
          node.material.opacity = 1;
        }

        if (isWinner) {
          const boost = 1.42 + Math.sin(elapsed * 6) * 0.08;
          node.sprite.scale.copy(node.baseScale).multiplyScalar(boost);
          node.sprite.renderOrder = 30;
          node.halo.position.copy(node.sprite.position);
          node.haloMaterial.opacity = 0.85;
          node.material.opacity = 1;
        } else {
          // Subtle depth scale cue
          node.sprite.getWorldPosition(_v);
          const depthBoost = THREE.MathUtils.clamp(0.88 + (_v.z + 3.5) * 0.055, 0.72, 1.16);
          node.sprite.scale.copy(node.baseScale).multiplyScalar(depthBoost);
          node.sprite.renderOrder = 5;
          node.haloMaterial.opacity = 0;
        }
      }

      // Gift boxes subtle bounce if someone was picked
      for (let i = 0; i < giftBoxes.length; i++) {
        const g = giftBoxes[i];
        if (st.highlightedIds.length > 0) {
          g.rotation.y += delta * 0.6;
        }
      }

      // Falling snow update
      snowPoints.visible = st.snowEnabled;
      if (st.snowEnabled) {
        const arr = snowGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < snowCount; i++) {
          arr[i * 3 + 1] -= snowSpeeds[i] * delta;
          arr[i * 3] += Math.sin(elapsed + i) * 0.18 * delta;
          if (arr[i * 3 + 1] < -3.6) {
            arr[i * 3 + 1] = 8.2;
            arr[i * 3] = (Math.random() - 0.5) * 20;
          }
        }
        snowGeo.attributes.position.needsUpdate = true;
      }

      // Santa sleigh gliding smoothly across night sky
      santaSprite.visible = st.santaEnabled;
      if (st.santaEnabled) {
        santaX += delta * 2.45;
        if (santaX > 14) santaX = -14;
        santaSprite.position.set(santaX, 4.7 + Math.sin(elapsed * 2.2) * 0.25, -5.5);
      }

      // Fireworks particles physics
      for (let i = activeFireworks.length - 1; i >= 0; i--) {
        const fp = activeFireworks[i];
        fp.life += delta;
        if (fp.life >= fp.maxLife) {
          activeFireworks.splice(i, 1);
        } else {
          fp.vel.y -= 2.4 * delta;
          fp.vel.multiplyScalar(0.985);
          fp.pos.addScaledVector(fp.vel, delta);
        }
      }
      const fwPosArr = fwGeo.attributes.position.array as Float32Array;
      const fwColArr = fwGeo.attributes.color.array as Float32Array;
      for (let i = 0; i < maxFwParticles; i++) {
        if (i < activeFireworks.length) {
          const fp = activeFireworks[i];
          const fade = 1 - fp.life / fp.maxLife;
          fwPosArr[i * 3] = fp.pos.x;
          fwPosArr[i * 3 + 1] = fp.pos.y;
          fwPosArr[i * 3 + 2] = fp.pos.z;
          fwColArr[i * 3] = fp.color.r * fade;
          fwColArr[i * 3 + 1] = fp.color.g * fade;
          fwColArr[i * 3 + 2] = fp.color.b * fade;
        } else {
          fwPosArr[i * 3] = 0;
          fwPosArr[i * 3 + 1] = -999;
          fwPosArr[i * 3 + 2] = 0;
        }
      }
      fwGeo.attributes.position.needsUpdate = true;
      fwGeo.attributes.color.needsUpdate = true;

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
      fireworksActionRef.current = null;
      resetRevealActionRef.current = null;
    };
  }, [students, customClassTitle]);

  // Pick Random Student(s) on the 3D Christmas Tree
  const handlePickOnTree = useCallback(() => {
    if (isPicking || students.length === 0) return;
    clearPickTimers();
    setIsPicking(true);
    setHighlightedIds([]);

    if (fireworksActionRef.current) {
      fireworksActionRef.current(4);
    }

    // Brief festive spotlight scan before locking onto winner(s)
    let ticks = 0;
    const scanStep = () => {
      ticks++;
      const tempStudent = students[Math.floor(Math.random() * students.length)];
      setHighlightedIds([tempStudent.id]);
      if (soundEnabled && onPlaySound) {
        onPlaySound(540 + ticks * 55, 0.06, 'sine');
      }

      if (ticks < 10) {
        const t = window.setTimeout(scanStep, 130);
        pickTimersRef.current.push(t);
      } else {
        const finalTimer = window.setTimeout(() => {
          setIsPicking(false);
          if (mode === 'single') {
            const winner = students[Math.floor(Math.random() * students.length)];
            setHighlightedIds([winner.id]);
            if (fireworksActionRef.current) fireworksActionRef.current(6);
            if (onPlayVictory) onPlayVictory();
            onPickResult({ single: winner });
          } else {
            const shuffled = [...students].sort(() => Math.random() - 0.5);
            const targetCount = groupSize >= students.length ? students.length : Math.max(1, groupSize);
            const group = shuffled.slice(0, targetCount);
            setHighlightedIds(group.map((s) => s.id));
            if (fireworksActionRef.current) fireworksActionRef.current(6);
            if (onPlayVictory) onPlayVictory();
            onPickResult({ group });
          }
        }, 220);
        pickTimersRef.current.push(finalTimer);
      }
    };

    scanStep();
  }, [isPicking, students, mode, groupSize, soundEnabled, onPlaySound, onPlayVictory, onPickResult]);

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#070d1e] select-none transition-all ${
        isExpanded
          ? 'fixed inset-3 z-[10060] h-auto rounded-3xl border border-amber-400/30 shadow-2xl'
          : fullScreen
          ? 'h-full flex-1 rounded-none border-0'
          : 'h-[500px] sm:h-[580px] lg:h-[620px] rounded-3xl border border-amber-400/30 shadow-2xl'
      }`}
    >
      {/* Dedicated Isolated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Subtle Wish Caption (Only when controls hidden or tucked cleanly above compact dock) */}
      {customWish.trim() && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 z-10 pointer-events-none text-center px-4 transition-all ${
            hideControls ? 'bottom-4' : 'bottom-[68px]'
          }`}
        >
          <p className="text-xs sm:text-sm font-bold italic tracking-wide text-amber-100/90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] whitespace-nowrap">
            {customWish}
          </p>
        </div>
      )}

      {/* Restore Dock Button when user hides HUD for TV display */}
      {hideControls && (
        <button
          type="button"
          onClick={() => setHideControls(false)}
          className="absolute bottom-3 right-3 z-20 p-2.5 rounded-xl bg-slate-950/90 hover:bg-slate-800 border border-white/20 text-amber-300 shadow-xl cursor-pointer transition-all"
          title="Hiện thanh điều khiển"
        >
          <Eye className="w-4 h-4" />
        </button>
      )}

      {/* Expanded Drawer/Popover (Contains all secondary controls so full tree remains unobstructed) */}
      {showMoreControls && !hideControls && (
        <div className="absolute bottom-[74px] left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-md bg-slate-950/95 border border-amber-400/40 rounded-2xl p-4 text-white shadow-2xl space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <span className="text-xs font-black text-amber-300 uppercase flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Mở rộng · Tùy chỉnh cây thông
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

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">Bản nhạc Noel</label>
              <select
                value={carolId}
                onChange={(e) => {
                  setCarolId(e.target.value as CarolId);
                  if (!musicEnabled) setMusicEnabled(true);
                }}
                className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-amber-400/40 text-amber-200 font-bold cursor-pointer focus:outline-none"
              >
                <option value="jingle" className="bg-slate-900">🔔 Jingle Bells</option>
                <option value="wish" className="bg-slate-900">🎄 We Wish You</option>
                <option value="silent" className="bg-slate-900">🌙 Silent Night</option>
                <option value="deck" className="bg-slate-900">🎶 Deck the Halls</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">Chủ đề màu</label>
              <select
                value={themeId}
                onChange={(e) => setThemeId(e.target.value as TreeThemeId)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-amber-400/40 text-amber-200 font-bold cursor-pointer focus:outline-none"
              >
                <option value="classic">🎄 Giáng Sinh Cổ Điển</option>
                <option value="aurora">🌌 Bắc Cực Quang</option>
                <option value="gold">✨ Vàng Kim</option>
                <option value="pastel">🍬 Kẹo Ngọt Pastel</option>
              </select>
            </div>

            <div className="col-span-2">
              <label className="block text-[11px] font-bold text-slate-300 mb-1">Hiệu ứng tên học sinh</label>
              <select
                value={effectId}
                onChange={(e) => setEffectId(e.target.value as TreeEffectId)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900 border border-indigo-400/40 text-indigo-200 font-bold cursor-pointer focus:outline-none"
              >
                <option value="converge">✨ Tụ hội phép màu</option>
                <option value="tiers">🌲 Thắp sáng từng tầng</option>
                <option value="twinkle">⭐ Lấp lánh hiện hình</option>
                <option value="orbit3d">🔄 Xoay 3D lung linh</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setHighlightedIds([]);
                setRevealTrigger((v) => v + 1);
              }}
              className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center justify-center gap-1.5 cursor-pointer border border-white/10"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
              <span>Chạy lại</span>
            </button>

            <button
              type="button"
              onClick={() => setSnowEnabled((v) => !v)}
              className={`px-2.5 py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 cursor-pointer border transition-all ${
                snowEnabled
                  ? 'bg-sky-500/25 border-sky-400/60 text-sky-200'
                  : 'bg-slate-800 border-white/10 text-slate-400'
              }`}
            >
              <Snowflake className="w-3.5 h-3.5" />
              <span>Tuyết: {snowEnabled ? 'BẬT' : 'TẮT'}</span>
            </button>

            <button
              type="button"
              onClick={() => setFireworkTrigger((v) => v + 1)}
              className="px-2.5 py-2 rounded-xl bg-rose-500/25 hover:bg-rose-500/40 border border-rose-400/50 text-rose-200 font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
            >
              <Flame className="w-3.5 h-3.5 text-amber-300" />
              <span>Pháo hoa</span>
            </button>

            <button
              type="button"
              onClick={() => setSantaEnabled((v) => !v)}
              className={`px-2.5 py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 cursor-pointer border transition-all ${
                santaEnabled
                  ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200'
                  : 'bg-slate-800 border-white/10 text-slate-400'
              }`}
            >
              <span>🎅</span>
              <span>Ông già Noel</span>
            </button>

            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-200 font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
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
              className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-amber-300 font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Ẩn nút</span>
            </button>
          </div>

          <div className="space-y-2 pt-2 border-t border-white/10 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Tên lớp ngôi sao</label>
                <input
                  type="text"
                  value={customClassTitle}
                  onChange={(e) => setCustomClassTitle(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-amber-200 font-black focus:outline-none focus:border-amber-400"
                  placeholder="VD: 12A2"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">Lời chúc chân cây</label>
                <input
                  type="text"
                  value={customWish}
                  onChange={(e) => setCustomWish(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-semibold focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>
            <div className="text-[11px] text-emerald-300 font-bold">
              Đang nạp {students.length} học sinh • Kéo 360° hoặc cuộn để thu phóng cây thông.
            </div>
          </div>
        </div>
      )}

      {/* Minimal Bottom Dock: Only Call Student, Music, and Expand */}
      {!hideControls && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-slate-950/92 border border-white/15 rounded-2xl px-2.5 py-1.5 shadow-2xl flex items-center justify-center gap-2 text-xs max-w-[95%]">
          {/* Primary: Gọi học sinh */}
          <button
            type="button"
            onClick={handlePickOnTree}
            disabled={isPicking}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-white font-black flex items-center gap-1.5 shadow-lg cursor-pointer active:scale-95 disabled:opacity-60 transition-all whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-yellow-200 shrink-0" />
            <span>{isPicking ? 'ĐANG CHỌN TÊN...' : 'GỌI HỌC SINH'}</span>
          </button>

          {/* Nhạc Noel Toggle */}
          <button
            type="button"
            onClick={() => setMusicEnabled((v) => !v)}
            className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer border transition-all whitespace-nowrap ${
              musicEnabled
                ? 'bg-amber-500 text-slate-950 border-amber-300 shadow'
                : 'bg-slate-800 hover:bg-slate-700 border-white/15 text-amber-200'
            }`}
            title={musicEnabled ? 'Tắt nhạc Noel' : 'Bật nhạc Noel'}
          >
            {musicEnabled ? <Volume2 className="w-4 h-4 shrink-0" /> : <Music className="w-4 h-4 shrink-0" />}
            <span>Nhạc</span>
          </button>

          {/* Mở rộng */}
          <button
            type="button"
            onClick={() => setShowMoreControls((v) => !v)}
            className={`px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer border transition-all whitespace-nowrap ${
              showMoreControls
                ? 'bg-indigo-600 text-white border-indigo-400'
                : 'bg-slate-800 hover:bg-slate-700 border-white/15 text-slate-200'
            }`}
            title="Mở rộng tùy chỉnh hiệu ứng, màu sắc, tuyết, pháo hoa"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Mở rộng</span>
          </button>
        </div>
      )}
    </div>
  );
};
