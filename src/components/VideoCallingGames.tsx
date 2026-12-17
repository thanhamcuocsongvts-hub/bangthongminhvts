import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Shuffle,
  Check,
  X,
  Music,
} from 'lucide-react';
import { ClassStudent } from '../types';

import bgMusicalChairs from '../assets/images/bg_musical_chairs_1797407389649.jpg';
import bgUfoFarm from '../assets/images/bg_ufo_farm_1797407389890.jpg';
import bgScratchCard from '../assets/images/bg_scratch_card_1797407389009.jpg';
import bgSantaVillage from '../assets/images/bg_santa_village_1797407388531.jpg';
import bgSoldierMarch from '../assets/images/bg_soldier_march_1797407389220.jpg';
import bgTetPavilion from '../assets/images/bg_tet_pavilion_1797407389971.jpg';

export interface CallingGameProps {
  students: ClassStudent[];
  classNameLabel: string;
  mode: 'single' | 'group';
  groupSize: number;
  soundEnabled: boolean;
  onPickResult: (result: { single?: ClassStudent; group?: ClassStudent[] }) => void;
  onClearResult?: () => void;
  onPlaySound?: (freq?: number, duration?: number, type?: OscillatorType) => void;
  onPlayVictory?: () => void;
}

function pickRandomStudents(
  pool: ClassStudent[],
  mode: 'single' | 'group',
  groupSize: number,
  excludeIds: Set<string> = new Set()
): { primary: ClassStudent; group: ClassStudent[] } {
  const available = pool.filter((s) => !excludeIds.has(s.id));
  const source = available.length > 0 ? available : pool;
  const shuffled = [...source].sort(() => Math.random() - 0.5);
  if (mode === 'single') {
    const primary = shuffled[0];
    return { primary, group: [primary] };
  }
  const targetCount = Math.min(source.length, Math.max(1, groupSize));
  const group = shuffled.slice(0, targetCount);
  return { primary: group[0], group };
}

function getShortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return fullName.trim() || 'HS';
  return parts[parts.length - 1];
}

// Shared WebAudio cheerful melody player hook for Games 5, 7, 9, 10, 11
function useLoopMelody(
  active: boolean,
  soundEnabled: boolean,
  notes: [number, number][],
  tempoMs: number,
  wave: OscillatorType = 'triangle'
) {
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!active || !soundEnabled) return;

    let cancelled = false;
    let idx = 0;

    const step = () => {
      if (cancelled) return;
      try {
        if (!ctxRef.current || ctxRef.current.state === 'closed') {
          ctxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        const ctx = ctxRef.current;
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});

        const [freq, beats] = notes[idx % notes.length];
        if (freq > 0) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const dur = (beats * tempoMs) / 1000;
          osc.type = wave;
          osc.frequency.setValueAtTime(freq, ctx.currentTime);
          gain.gain.setValueAtTime(0.001, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + Math.max(0.08, dur * 0.88));
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime);
          osc.stop(ctx.currentTime + dur);
        }
        idx++;
        timerRef.current = window.setTimeout(step, beats * tempoMs);
      } catch {
        // Ignore audio blocks
      }
    };

    step();

    return () => {
      cancelled = true;
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [active, soundEnabled, tempoMs, wave, notes]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (ctxRef.current && ctxRef.current.state !== 'closed') {
        ctxRef.current.close().catch(() => {});
      }
    };
  }, []);
}

const SHIRT_PALETTE = [
  '#3b82f6', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6',
  '#06b6d4', '#f43f5e', '#84cc16', '#6366f1', '#14b8a6',
];
const HAIR_PALETTE = ['#1e293b', '#451a03', '#312e81', '#78350f'];

// =====================================================================
// ARTICULATED CHIBI STUDENT CHARACTER (Running legs, waving arms, sitting, shocked)
// =====================================================================
const ChibiStudentAvatar: React.FC<{
  shirtColor: string;
  hairColor: string;
  isGirl?: boolean;
  runPhase?: number; // Pass continuous radian phase for 60fps running stride
  isCheering?: boolean;
  isSitting?: boolean;
  isShocked?: boolean;
  isWinter?: boolean;
  facingLeft?: boolean;
  sizeClass?: string;
}> = ({
  shirtColor,
  hairColor,
  isGirl = false,
  runPhase,
  isCheering = false,
  isSitting = false,
  isShocked = false,
  isWinter = false,
  facingLeft = false,
  sizeClass = 'w-12 h-14 sm:w-15 sm:h-18',
}) => {
  const isRunning = typeof runPhase === 'number';
  const swing = isRunning ? Math.sin(runPhase) : 0;
  const legLeftAngle = isRunning ? swing * 32 : isSitting ? -70 : 0;
  const legRightAngle = isRunning ? -swing * 32 : isSitting ? -70 : 0;
  const armLeftAngle = isRunning ? -swing * 34 : isCheering ? 132 : isShocked ? 115 : 14;
  const armRightAngle = isRunning ? swing * 34 : isCheering ? -132 : isShocked ? -115 : -14;
  const bobY = isRunning ? -Math.abs(Math.sin(runPhase)) * 3.5 : 0;

  return (
    <svg
      viewBox="0 0 68 82"
      className={`${sizeClass} drop-shadow-[0_4px_5px_rgba(0,0,0,0.42)] overflow-visible transition-transform duration-100`}
      style={{ transform: facingLeft ? 'scaleX(-1)' : undefined }}
    >
      {/* Ground Shadow */}
      {!isSitting && <ellipse cx="34" cy="76" rx="15" ry="4" fill="rgba(0,0,0,0.28)" />}

      <g transform={`translate(0, ${bobY})`}>
        {/* Left Leg */}
        <g transform={`rotate(${legLeftAngle} 27 56)`}>
          <rect x="23" y="55" width="7" height="14" rx="3.5" fill="#1e293b" stroke="#0f172a" strokeWidth="1.2" />
          <ellipse cx="26.5" cy="70" rx="5.2" ry="3.2" fill="#ef4444" stroke="#fff" strokeWidth="1" />
        </g>

        {/* Right Leg */}
        <g transform={`rotate(${legRightAngle} 41 56)`}>
          <rect x="38" y="55" width="7" height="14" rx="3.5" fill="#1e293b" stroke="#0f172a" strokeWidth="1.2" />
          <ellipse cx="41.5" cy="70" rx="5.2" ry="3.2" fill="#ef4444" stroke="#fff" strokeWidth="1" />
        </g>

        {/* Back/Left Arm */}
        <g transform={`rotate(${armLeftAngle} 20 40)`}>
          <path d="M20 40 L11 52" stroke="#fde68a" strokeWidth="6" strokeLinecap="round" />
          <circle cx="11" cy="52" r="3.4" fill="#fde68a" />
        </g>

        {/* Body / Shirt or Uniform */}
        {isGirl ? (
          <>
            <path d="M21 37 C21 32, 47 32, 47 37 L51 58 L17 58 Z" fill={shirtColor} stroke="#fff" strokeWidth="1.8" />
            <path d="M19 52 L49 52 L52 60 L16 60 Z" fill="#1e3a8a" stroke="#fff" strokeWidth="1.2" />
          </>
        ) : (
          <path d="M21 37 C21 32, 47 32, 47 37 L48 57 C48 59, 20 59, 20 57 Z" fill={shirtColor} stroke="#fff" strokeWidth="1.8" />
        )}

        {/* Winter Scarf or Red Pioneer Scarf */}
        {isWinter ? (
          <>
            <path d="M22 36 Q34 44 46 36 L47 43 Q34 48 21 43 Z" fill="#ef4444" stroke="#fff" strokeWidth="1.2" />
            <rect x="36" y="40" width="6" height="12" rx="2.5" fill="#dc2626" stroke="#fff" strokeWidth="1" />
          </>
        ) : (
          <polygon points="27,35 41,35 34,45" fill="#ef4444" stroke="#fff" strokeWidth="1" />
        )}

        {/* Right Arm */}
        <g transform={`rotate(${armRightAngle} 48 40)`}>
          <path d="M48 40 L57 52" stroke="#fde68a" strokeWidth="6" strokeLinecap="round" />
          <circle cx="57" cy="52" r="3.4" fill="#fde68a" />
        </g>

        {/* Head */}
        <circle cx="34" cy="22" r="15" fill="#fde68a" stroke="#fff" strokeWidth="1.8" />

        {/* Hair */}
        {isGirl ? (
          <>
            <path d="M18 22 C18 6, 50 6, 50 22 C46 14, 22 14, 18 22 Z" fill={hairColor} />
            <circle cx="16" cy="20" r="5.5" fill={hairColor} />
            <circle cx="52" cy="20" r="5.5" fill={hairColor} />
            <circle cx="18" cy="16" r="2.2" fill="#f43f5e" />
            <circle cx="50" cy="16" r="2.2" fill="#f43f5e" />
          </>
        ) : (
          <path d="M19 20 C19 6, 49 6, 49 20 C43 13, 25 13, 19 20 Z" fill={hairColor} />
        )}

        {/* Cozy Santa Winter Hat */}
        {isWinter && (
          <>
            <path d="M18 15 C21 2, 47 2, 50 15 Z" fill="#ef4444" stroke="#fff" strokeWidth="1.5" />
            <rect x="17" y="13" width="34" height="5.5" rx="2.7" fill="#ffffff" />
            <circle cx="34" cy="4" r="4.5" fill="#ffffff" />
          </>
        )}

        {/* Expressive Anime-Chibi Eyes & Catchlights */}
        <circle cx="28" cy="22" r={isShocked ? 3.2 : 2.6} fill="#0f172a" />
        <circle cx="40" cy="22" r={isShocked ? 3.2 : 2.6} fill="#0f172a" />
        <circle cx="27" cy="21" r="1" fill="#ffffff" />
        <circle cx="39" cy="21" r="1" fill="#ffffff" />

        {/* Rosy Cheeks */}
        <ellipse cx="23" cy="26" rx="2.8" ry="1.8" fill="#fca5a5" opacity="0.8" />
        <ellipse cx="45" cy="26" rx="2.8" ry="1.8" fill="#fca5a5" opacity="0.8" />

        {/* Mouth + Shock Sweat Drop */}
        {isShocked ? (
          <>
            <ellipse cx="34" cy="29" rx="3.8" ry="4.6" fill="#be123c" stroke="#fff" strokeWidth="1" />
            <path d="M52 10 Q56 15 52 19 Q48 15 52 10 Z" fill="#38bdf8" stroke="#fff" strokeWidth="1" />
          </>
        ) : (
          <path d="M29 27 Q34 32 39 27" stroke="#be123c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        )}
      </g>
    </svg>
  );
};

// =====================================================================
// GAME 5: CHIẾC GHẾ ÂM NHẠC (MUSICAL CHAIRS — VIDEO 00:03–00:10)
// =====================================================================
const MUSICAL_CHAIRS_MELODY: [number, number][] = [
  [523.25, 1], [659.25, 1], [783.99, 1], [659.25, 1],
  [587.33, 1], [698.46, 1], [880.0, 1], [783.99, 1],
  [1046.5, 1], [880.0, 1], [783.99, 1], [659.25, 1],
  [587.33, 1], [783.99, 1], [523.25, 2],
];

export const MusicalChairsGame: React.FC<CallingGameProps> = ({
  students,
  mode,
  groupSize,
  soundEnabled,
  onPickResult,
  onClearResult,
  onPlaySound,
  onPlayVictory,
}) => {
  const [stage, setStage] = useState<'idle' | 'playing' | 'scrambling' | 'stopped'>('idle');
  const [calledIds, setCalledIds] = useState<string[]>([]);
  const [ringStudents, setRingStudents] = useState<ClassStudent[]>([]);
  const [orbitAngle, setOrbitAngle] = useState<number>(0);
  const [scrambleProgress, setScrambleProgress] = useState<number>(0);
  const [unseatedStudent, setUnseatedStudent] = useState<ClassStudent | null>(null);
  const [winnerGroup, setWinnerGroup] = useState<ClassStudent[]>([]);
  const [musicMuted, setMusicMuted] = useState<boolean>(false);

  const rafRef = useRef<number | null>(null);
  const autoStopRef = useRef<number | null>(null);
  const scrambleRafRef = useRef<number | null>(null);
  const stopBtnRef = useRef<HTMLButtonElement | null>(null);
  const orbitAngleRef = useRef<number>(0);

  const buildRing = useCallback(
    (excludeList: string[] = calledIds) => {
      const remaining = students.filter((s) => !excludeList.includes(s.id));
      const source = remaining.length >= 2 ? remaining : students;
      const count = Math.min(Math.max(source.length, 2), 10);
      const picked = [...source].sort(() => Math.random() - 0.5).slice(0, count);
      setRingStudents(picked);
    },
    [students, calledIds]
  );

  useEffect(() => {
    buildRing([]);
    setCalledIds([]);
    setStage('idle');
    setUnseatedStudent(null);
    setWinnerGroup([]);
    setScrambleProgress(0);
  }, [students]);

  useLoopMelody(stage === 'playing' && !musicMuted, soundEnabled, MUSICAL_CHAIRS_MELODY, 165, 'triangle');

  const chairCount = Math.max(1, ringStudents.length - 1);

  const stopMusicAndPick = useCallback(() => {
    if (stage !== 'playing') return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (autoStopRef.current) window.clearTimeout(autoStopRef.current);
    if (scrambleRafRef.current) cancelAnimationFrame(scrambleRafRef.current);

    const pool = ringStudents.length > 0 ? ringStudents : students;
    const loser = pool[Math.floor(Math.random() * pool.length)];
    setUnseatedStudent(loser);
    setStage('scrambling');
    setScrambleProgress(0);

    if (soundEnabled && onPlaySound) {
      onPlaySound(280, 0.22, 'sawtooth');
    }

    const start = performance.now();
    const scrambleDuration = 620;

    const stepScramble = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / scrambleDuration));
      const eased = 1 - Math.pow(1 - t, 3);
      setScrambleProgress(eased);

      if (t < 1) {
        scrambleRafRef.current = requestAnimationFrame(stepScramble);
      } else {
        setStage('stopped');
        if (mode === 'single') {
          setWinnerGroup([loser]);
          setCalledIds((prev) => (prev.includes(loser.id) ? prev : [...prev, loser.id]));
          if (onPlayVictory) onPlayVictory();
          onPickResult({ single: loser });
        } else {
          const rest = students.filter((s) => s.id !== loser.id).sort(() => Math.random() - 0.5);
          const target = Math.min(students.length, Math.max(1, groupSize));
          const group = [loser, ...rest].slice(0, target);
          setWinnerGroup(group);
          setCalledIds((prev) => Array.from(new Set([...prev, ...group.map((g) => g.id)])));
          if (onPlayVictory) onPlayVictory();
          onPickResult({ group });
        }
      }
    };

    scrambleRafRef.current = requestAnimationFrame(stepScramble);
  }, [stage, ringStudents, students, mode, groupSize, soundEnabled, onPlaySound, onPlayVictory, onPickResult]);

  useEffect(() => {
    if (stage !== 'playing') {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    let last = performance.now();
    const animate = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const next = orbitAngleRef.current + dt * 1.9;
      orbitAngleRef.current = next;
      setOrbitAngle(next);
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [stage]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (scrambleRafRef.current) cancelAnimationFrame(scrambleRafRef.current);
      if (autoStopRef.current) window.clearTimeout(autoStopRef.current);
    };
  }, []);

  const handleStartRound = () => {
    onClearResult?.();
    if (autoStopRef.current) window.clearTimeout(autoStopRef.current);
    if (scrambleRafRef.current) cancelAnimationFrame(scrambleRafRef.current);
    const activePool = ringStudents.length >= 2 ? ringStudents : students.slice(0, Math.min(10, students.length));
    if (activePool.length === 0) return;
    setUnseatedStudent(null);
    setWinnerGroup([]);
    setScrambleProgress(0);
    setStage('playing');

    const autoDelay = 3800 + Math.random() * 2400;
    autoStopRef.current = window.setTimeout(() => {
      stopBtnRef.current?.click();
    }, autoDelay);
  };

  const handleNewTurn = (excludeWinnerId?: string) => {
    onClearResult?.();
    if (autoStopRef.current) window.clearTimeout(autoStopRef.current);
    if (scrambleRafRef.current) cancelAnimationFrame(scrambleRafRef.current);
    const nextExclude = excludeWinnerId && !calledIds.includes(excludeWinnerId)
      ? [...calledIds, excludeWinnerId]
      : calledIds;
    if (excludeWinnerId) setCalledIds(nextExclude);
    setStage('idle');
    setUnseatedStudent(null);
    setWinnerGroup([]);
    setScrambleProgress(0);
    buildRing(nextExclude);
  };

  const chairCoords = Array.from({ length: chairCount }).map((_, idx) => {
    const angle = (idx / chairCount) * Math.PI * 2 - Math.PI / 2;
    return {
      cx: 41 + Math.cos(angle) * 23,
      cy: 53 + Math.sin(angle) * 21,
    };
  });

  const seatedStudents = unseatedStudent
    ? ringStudents.filter((s) => s.id !== unseatedStudent.id)
    : [];

  return (
    <div className="relative w-full h-full min-h-[460px] md:min-h-0 overflow-y-auto md:overflow-hidden smooth-touch-scroll touch-pan-y bg-amber-100 select-none flex flex-col justify-between">
      <img
        src={bgMusicalChairs}
        alt="Sân trường chiếc ghế âm nhạc"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/25 pointer-events-none" />

      {/* Top Status Strip (Matches Video 00:04) */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 pt-3 text-xs font-bold text-white">
        <div className="bg-slate-950/75 border border-white/25 rounded-xl px-3 py-1.5 flex flex-wrap items-center gap-2 sm:gap-3 shadow-md">
          <span>Cả lớp: <strong className="text-amber-300">{students.length} bạn</strong></span>
          <span className="text-white/40">·</span>
          <span>Đã lên bảng: <strong className="text-emerald-300">{calledIds.length} bạn</strong></span>
          <span className="text-white/40">·</span>
          <span>Số ghế: <strong className="text-rose-300">{chairCount} ghế</strong></span>
        </div>

        <button
          type="button"
          onClick={() => setMusicMuted((v) => !v)}
          className="bg-slate-950/75 hover:bg-slate-900 border border-white/25 rounded-xl px-3 py-1.5 flex items-center gap-1.5 cursor-pointer shadow-md"
        >
          {musicMuted ? <VolumeX className="w-3.5 h-3.5 text-slate-400" /> : <Music className="w-3.5 h-3.5 text-amber-300" />}
          <span>{musicMuted ? 'Tắt nhạc' : 'Nhạc vui'}</span>
        </button>
      </div>

      {/* Main Courtyard Stage */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-3 sm:px-6">
        <div className="relative w-full max-w-5xl h-full min-h-[340px] flex items-center justify-center">
          {/* Ring of Bright Red Plastic Chairs */}
          {chairCoords.map((chair, idx) => (
            <div
              key={`chair-${idx}`}
              style={{ left: `${chair.cx}%`, top: `${chair.cy}%`, zIndex: Math.round(chair.cy) }}
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            >
              <svg viewBox="0 0 52 58" className="w-11 h-12 sm:w-14 sm:h-16 drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]">
                <rect x="11" y="4" width="30" height="22" rx="6" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2.2" />
                <rect x="15" y="9" width="22" height="10" rx="3" fill="#ef4444" />
                <rect x="8" y="26" width="36" height="9" rx="3.5" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2.2" />
                <rect x="11" y="35" width="4.5" height="19" rx="2" fill="#991b1b" />
                <rect x="36.5" y="35" width="4.5" height="19" rx="2" fill="#991b1b" />
              </svg>
            </div>
          ))}

          {/* Running / Scrambling / Seated Students */}
          {ringStudents.map((st, idx) => {
            const baseAngle = orbitAngle + (idx / ringStudents.length) * Math.PI * 2;
            const orbitX = 41 + Math.cos(baseAngle) * 35;
            const orbitY = 53 + Math.sin(baseAngle) * 33;
            // Derivative of cos is -sin -> when sin(baseAngle) > 0, moving left!
            const movingLeft = Math.sin(baseAngle) > 0;

            let renderX = orbitX;
            let renderY = orbitY;
            let isSitting = false;
            let isShocked = false;
            let runPhase: number | undefined = stage === 'playing' ? orbitAngle * 5.2 + idx * 1.4 : undefined;

            if ((stage === 'scrambling' || stage === 'stopped') && unseatedStudent) {
              if (st.id === unseatedStudent.id) {
                const targetX = 41;
                const targetY = 82;
                renderX = orbitX + (targetX - orbitX) * scrambleProgress;
                renderY = orbitY + (targetY - orbitY) * scrambleProgress;
                isShocked = stage === 'stopped' || scrambleProgress > 0.7;
                runPhase = stage === 'scrambling' ? orbitAngle * 6 + scrambleProgress * 18 + idx : undefined;
              } else {
                const seatIdx = seatedStudents.findIndex((s) => s.id === st.id);
                const chair = chairCoords[seatIdx % chairCoords.length];
                renderX = orbitX + (chair.cx - orbitX) * scrambleProgress;
                renderY = orbitY + (chair.cy - 6 - orbitY) * scrambleProgress;
                isSitting = stage === 'stopped' || scrambleProgress > 0.85;
                runPhase = stage === 'scrambling' && scrambleProgress < 0.85 ? scrambleProgress * 20 + idx : undefined;
              }
            }

            return (
              <div
                key={st.id}
                style={{
                  left: `${renderX}%`,
                  top: `${renderY}%`,
                  zIndex: isShocked ? 36 : Math.round(renderY) + (isSitting ? 4 : 0),
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
              >
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-black shadow-md mb-0.5 whitespace-nowrap border ${
                    isShocked
                      ? 'bg-rose-600 text-white border-white animate-bounce'
                      : 'bg-white/95 text-slate-900 border-amber-400'
                  }`}
                >
                  {isShocked ? `😮 ${st.name}` : getShortName(st.name)}
                </span>
                <ChibiStudentAvatar
                  shirtColor={SHIRT_PALETTE[idx % SHIRT_PALETTE.length]}
                  hairColor={HAIR_PALETTE[idx % HAIR_PALETTE.length]}
                  isGirl={idx % 2 === 1}
                  runPhase={runPhase}
                  isSitting={isSitting}
                  isShocked={isShocked}
                  facingLeft={stage === 'playing' ? movingLeft : false}
                />
              </div>
            );
          })}

          {/* Right Hero: Expressive Teacher in Turquoise Áo Dài + Boombox with Floating Notes */}
          <div className="hidden sm:flex absolute right-2 md:right-4 bottom-2 flex-col items-center z-20 pointer-events-none">
            {/* Floating musical notes when music plays */}
            {stage === 'playing' && (
              <div className="relative w-24 h-12 mb-1">
                <span className="absolute left-2 bottom-0 text-2xl vg-note-float">🎵</span>
                <span className="absolute left-10 bottom-0 text-2xl vg-note-float" style={{ animationDelay: '0.45s' }}>🎶</span>
                <span className="absolute left-16 bottom-0 text-xl vg-note-float" style={{ animationDelay: '0.9s' }}>♪</span>
              </div>
            )}

            <div className="flex items-end gap-2">
              {/* Retro Boombox Speaker */}
              <div
                className={`w-16 h-12 rounded-xl bg-slate-900 border-2 border-cyan-400 flex items-center justify-around p-1.5 shadow-xl ${
                  stage === 'playing' ? 'animate-bounce' : ''
                }`}
              >
                <div className="w-5 h-5 rounded-full bg-amber-400 border-2 border-slate-700 shadow-inner" />
                <div className="w-5 h-5 rounded-full bg-rose-400 border-2 border-slate-700 shadow-inner" />
              </div>

              {/* Expressive Teacher SVG */}
              <svg viewBox="0 0 96 155" className="w-28 h-44 md:w-32 md:h-48 drop-shadow-2xl vg-teacher-sway overflow-visible">
                <ellipse cx="48" cy="148" rx="26" ry="6" fill="rgba(0,0,0,0.3)" />
                {/* Turquoise Ao Dai & White Pants */}
                <path d="M32 108 L44 108 L44 144 L30 144 Z" fill="#f8fafc" />
                <path d="M52 108 L64 108 L66 144 L52 144 Z" fill="#f8fafc" />
                <path d="M29 60 C29 50, 67 50, 67 60 L74 134 L22 134 Z" fill="#0ea5e9" stroke="#ffffff" strokeWidth="2.2" />
                <path d="M35 60 L61 60 L56 96 L40 96 Z" fill="#0284c7" />
                {/* Waving & Pointing Arms */}
                <path
                  d={stage === 'playing' ? 'M29 64 L10 48' : 'M29 64 L15 80'}
                  stroke="#fde68a"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <path d="M67 64 L82 46" stroke="#fde68a" strokeWidth="7" strokeLinecap="round" />
                {/* Long Flowing Hair & Smiling Face */}
                <ellipse cx="48" cy="34" rx="21" ry="23" fill="#451a03" />
                <circle cx="48" cy="34" r="15" fill="#fde68a" stroke="#fff" strokeWidth="1.5" />
                <path d="M32 30 C34 15, 62 15, 64 30 C55 21, 41 21, 32 30 Z" fill="#451a03" />
                <circle cx="42.5" cy="33" r="2.3" fill="#0f172a" />
                <circle cx="53.5" cy="33" r="2.3" fill="#0f172a" />
                <circle cx="41.8" cy="32.2" r="0.8" fill="#ffffff" />
                <circle cx="52.8" cy="32.2" r="0.8" fill="#ffffff" />
                <ellipse cx="38" cy="37" rx="2.8" ry="1.8" fill="#fca5a5" opacity="0.7" />
                <ellipse cx="58" cy="37" rx="2.8" ry="1.8" fill="#fca5a5" opacity="0.7" />
                <path d="M43 40 Q48 45 53 40" stroke="#be123c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
              </svg>
            </div>
          </div>

          {/* Center Winner Modal Card (Matches Video 00:08) */}
          {stage === 'stopped' && unseatedStudent && (
            <div className="relative z-40 w-[92%] max-w-md bg-white/95 border-4 border-amber-400 rounded-3xl p-5 text-center shadow-2xl animate-in zoom-in-95 duration-200 space-y-3">
              <div className="text-xs font-black uppercase tracking-wider text-rose-600">
                😮 Ôi! Không còn ghế rồi!
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900">
                {winnerGroup.length > 1
                  ? winnerGroup.map((s) => s.name).join(' · ')
                  : unseatedStudent.name}
              </div>
              <div className="inline-block px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white font-black text-xs shadow">
                Mời em lên bảng nhé!
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleNewTurn(unseatedStudent.id)}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
                >
                  Cho bạn này nghỉ, chơi tiếp
                </button>
                <button
                  type="button"
                  onClick={() => handleNewTurn()}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-white font-black text-xs cursor-pointer flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Lượt mới</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStage('idle')}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs cursor-pointer flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Xong</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Control Bar (Matches Video 00:04–00:05) */}
      <div className="relative z-20 px-4 pb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="hidden md:flex items-center gap-2 bg-white/90 border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 shadow">
          <span className={`w-2.5 h-2.5 rounded-full ${stage === 'playing' ? 'bg-emerald-500 animate-ping' : 'bg-slate-400'}`} />
          <span>
            {stage === 'playing'
              ? 'Nhạc đang bật — Chạy vòng quanh ghế!'
              : 'Nhạc tắt — Bấm Bật nhạc để chơi'}
          </span>
        </div>

        <div className="flex items-center justify-center gap-3 mx-auto md:mx-0">
          <button
            ref={stopBtnRef}
            type="button"
            onClick={stage === 'playing' ? stopMusicAndPick : handleStartRound}
            disabled={stage === 'scrambling'}
            className={`px-6 py-2.5 rounded-2xl font-black text-sm flex items-center gap-2 shadow-xl cursor-pointer active:scale-95 transition-all border-2 border-white/50 ${
              stage === 'playing'
                ? 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white animate-pulse'
                : 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white'
            }`}
          >
            {stage === 'playing' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{stage === 'playing' ? 'Dừng nhạc!' : 'Bật nhạc'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNewTurn()}
            disabled={stage === 'scrambling'}
            className="px-5 py-2.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-white/25 text-white font-black text-sm flex items-center gap-2 shadow-xl cursor-pointer active:scale-95 transition-all"
          >
            <RotateCcw className="w-4 h-4 text-amber-300" />
            <span>Lượt mới</span>
          </button>
        </div>

        <div className="hidden md:block w-40" />
      </div>
    </div>
  );
};

// =====================================================================
// GAME 7: ĐĨA BAY GỌI TÊN (UFO ABDUCTING COWS — VIDEO 00:11–00:20)
// =====================================================================
const UFO_MELODY: [number, number][] = [
  [440, 1], [523.25, 1], [659.25, 1], [587.33, 1],
  [523.25, 1], [659.25, 1], [783.99, 2],
];

const CuteCowSvg: React.FC<{ spotVariant?: number; beamed?: boolean; swayTick?: number }> = ({
  spotVariant = 0,
  beamed = false,
  swayTick = 0,
}) => {
  const tailWag = Math.sin(swayTick * 5 + spotVariant) * 16;
  const bob = beamed ? 0 : Math.sin(swayTick * 2.5 + spotVariant * 1.3) * 2.2;
  return (
    <svg
      viewBox="0 0 88 76"
      className={`w-14 h-12 sm:w-18 sm:h-16 drop-shadow-lg transition-transform ${beamed ? 'scale-115' : ''}`}
      style={{ transform: `translateY(${bob}px)` }}
    >
      {/* Animated Wagging Tail */}
      <g transform={`rotate(${tailWag} 63 38)`}>
        <path d="M62 38 Q74 34 73 48" stroke="#1e293b" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <ellipse cx="73" cy="50" rx="3.2" ry="4.5" fill="#1e293b" />
      </g>
      {/* Legs */}
      <rect x="20" y="52" width="7" height="14" rx="3" fill="#f8fafc" stroke="#1e293b" strokeWidth="1.8" />
      <rect x="30" y="54" width="7" height="12" rx="3" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.8" />
      <rect x="46" y="54" width="7" height="12" rx="3" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.8" />
      <rect x="54" y="52" width="7" height="14" rx="3" fill="#f8fafc" stroke="#1e293b" strokeWidth="1.8" />
      {/* Body */}
      <ellipse cx="43" cy="42" rx="22" ry="16" fill="#ffffff" stroke="#1e293b" strokeWidth="2.2" />
      {spotVariant % 2 === 0 ? (
        <>
          <ellipse cx="37" cy="38" rx="7" ry="5" fill="#1e293b" />
          <ellipse cx="53" cy="45" rx="6" ry="4" fill="#1e293b" />
        </>
      ) : (
        <>
          <ellipse cx="49" cy="36" rx="8" ry="5" fill="#1e293b" />
          <ellipse cx="34" cy="46" rx="5" ry="4" fill="#1e293b" />
        </>
      )}
      {/* Head */}
      <ellipse cx="22" cy="29" rx="13.5" ry="12.5" fill="#ffffff" stroke="#1e293b" strokeWidth="2.2" />
      <ellipse cx="9" cy="24" rx="4.2" ry="2.6" fill="#fca5a5" stroke="#1e293b" strokeWidth="1.5" />
      <ellipse cx="35" cy="24" rx="4.2" ry="2.6" fill="#fca5a5" stroke="#1e293b" strokeWidth="1.5" />
      <path d="M14 17 Q13 10 17 15" stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <path d="M30 17 Q31 10 27 15" stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      {/* Snout */}
      <ellipse cx="22" cy="35" rx="9.5" ry="5.5" fill="#fbcfe8" stroke="#1e293b" strokeWidth="1.6" />
      <circle cx="19" cy="35" r="1.4" fill="#be185d" />
      <circle cx="25" cy="35" r="1.4" fill="#be185d" />
      {/* Eyes */}
      <circle cx="18" cy="26" r={beamed ? 2.8 : 2.1} fill="#0f172a" />
      <circle cx="26" cy="26" r={beamed ? 2.8 : 2.1} fill="#0f172a" />
      <circle cx="17.5" cy="25.2" r="0.8" fill="#ffffff" />
      <circle cx="25.5" cy="25.2" r="0.8" fill="#ffffff" />
      {/* Golden Bell */}
      <circle cx="26" cy="46" r="3.8" fill="#fbbf24" stroke="#92400e" strokeWidth="1.3" />
    </svg>
  );
};

export const UfoCowPickerGame: React.FC<CallingGameProps> = ({
  students,
  mode,
  groupSize,
  soundEnabled,
  onPickResult,
  onClearResult,
  onPlaySound,
  onPlayVictory,
}) => {
  const [herd, setHerd] = useState<ClassStudent[]>([]);
  const [calledIds, setCalledIds] = useState<string[]>([]);
  const [stage, setStage] = useState<'idle' | 'scanning' | 'beaming' | 'winner'>('idle');
  const [ufoPos, setUfoPos] = useState<{ x: number; y: number; tilt: number }>({ x: 50, y: 8, tilt: 0 });
  const [targetIndex, setTargetIndex] = useState<number | null>(null);
  const [cowLiftPx, setCowLiftPx] = useState<number>(0);
  const [swayTick, setSwayTick] = useState<number>(0);
  const [winnerStudent, setWinnerStudent] = useState<ClassStudent | null>(null);
  const [musicOn, setMusicOn] = useState<boolean>(false);

  const rafRef = useRef<number | null>(null);
  const idleRafRef = useRef<number | null>(null);

  const cowPositions = [
    { x: 13, y: 56 }, { x: 31, y: 53 }, { x: 50, y: 55 }, { x: 69, y: 53 }, { x: 87, y: 56 },
    { x: 20, y: 76 }, { x: 39, y: 77 }, { x: 60, y: 76 }, { x: 79, y: 77 }, { x: 9, y: 72 },
  ];

  const shuffleHerd = useCallback(
    (excludeList: string[] = calledIds) => {
      onClearResult?.();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      const remaining = students.filter((s) => !excludeList.includes(s.id));
      const source = remaining.length >= 2 ? remaining : students;
      const picked = [...source].sort(() => Math.random() - 0.5).slice(0, Math.min(10, source.length));
      setHerd(picked);
      setStage('idle');
      setTargetIndex(null);
      setWinnerStudent(null);
      setCowLiftPx(0);
      setUfoPos({ x: 50, y: 8, tilt: 0 });
    },
    [students, calledIds, onClearResult]
  );

  useEffect(() => {
    setCalledIds([]);
    shuffleHerd([]);
  }, [students]);

  useLoopMelody(musicOn, soundEnabled, UFO_MELODY, 210, 'sine');

  // Continuous gentle pasture cow sway & UFO hover
  useEffect(() => {
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      setSwayTick((t) => t + dt);
      idleRafRef.current = requestAnimationFrame(tick);
    };
    idleRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (idleRafRef.current) cancelAnimationFrame(idleRafRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleCallUfo = () => {
    if (stage === 'scanning' || stage === 'beaming' || herd.length === 0) return;
    onClearResult?.();
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    setTargetIndex(null);
    setWinnerStudent(null);
    setCowLiftPx(0);
    setStage('scanning');

    const chosenIdx = Math.floor(Math.random() * herd.length);
    const chosenPos = cowPositions[chosenIdx % cowPositions.length];
    const chosen = herd[chosenIdx];

    const startTime = performance.now();
    const scanDuration = 2400;
    const beamDuration = 1400;
    let lastBeepAt = 0;
    let beamStarted = false;

    const stepFlight = (now: number) => {
      const elapsed = Math.max(0, now - startTime);

      if (elapsed < scanDuration) {
        const t = elapsed / scanDuration;
        // Smooth figure-8 sweep across the meadow before homing in on target cow
        const sweepX = 50 + Math.sin(t * Math.PI * 3.2) * 34;
        const blend = t > 0.72 ? (t - 0.72) / 0.28 : 0;
        const smoothBlend = blend * blend * (3 - 2 * blend);
        const curX = sweepX * (1 - smoothBlend) + chosenPos.x * smoothBlend;
        const curY = 8 + Math.sin(t * Math.PI * 6) * 2.5;
        const tilt = Math.cos(t * Math.PI * 3.2) * 11 * (1 - smoothBlend);
        setUfoPos({ x: curX, y: curY, tilt });

        if (soundEnabled && onPlaySound && now - lastBeepAt > 240) {
          lastBeepAt = now;
          onPlaySound(420 + t * 280, 0.06, 'sine');
        }
        rafRef.current = requestAnimationFrame(stepFlight);
      } else if (elapsed < scanDuration + beamDuration) {
        if (!beamStarted) {
          beamStarted = true;
          setTargetIndex(chosenIdx);
          setStage('beaming');
          if (soundEnabled && onPlaySound) {
            onPlaySound(740, 0.48, 'triangle');
          }
        }
        const beamT = (elapsed - scanDuration) / beamDuration;
        const easedLift = 1 - Math.pow(1 - beamT, 2);
        setUfoPos({ x: chosenPos.x, y: 7 + Math.sin(beamT * 10) * 1.2, tilt: 0 });
        setCowLiftPx(easedLift * 105);
        rafRef.current = requestAnimationFrame(stepFlight);
      } else {
        setStage('winner');
        setWinnerStudent(chosen);
        setCalledIds((prev) => (prev.includes(chosen.id) ? prev : [...prev, chosen.id]));
        if (onPlayVictory) onPlayVictory();
        if (mode === 'single') {
          onPickResult({ single: chosen });
        } else {
          const others = students.filter((s) => s.id !== chosen.id).sort(() => Math.random() - 0.5);
          const group = [chosen, ...others].slice(0, Math.min(students.length, Math.max(1, groupSize)));
          onPickResult({ group });
        }
      }
    };

    rafRef.current = requestAnimationFrame(stepFlight);
  };

  return (
    <div className="relative w-full h-full min-h-[460px] md:min-h-0 overflow-y-auto md:overflow-hidden smooth-touch-scroll touch-pan-y bg-indigo-950 select-none flex flex-col justify-between">
      <img
        src={bgUfoFarm}
        alt="Nông trại đĩa bay gọi tên"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/25 via-transparent to-black/35 pointer-events-none" />

      {/* Top Info Bar (Matches Video 00:12) */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 pt-3 text-xs font-bold text-white">
        <div className="bg-slate-950/80 border border-cyan-400/40 rounded-xl px-3 py-1.5 flex flex-wrap items-center gap-2 sm:gap-3 shadow-md">
          <span>Cả lớp: <strong className="text-amber-300">{students.length} bạn</strong></span>
          <span className="text-white/40">·</span>
          <span>Đã lên bảng: <strong className="text-emerald-300">{calledIds.length} bạn</strong></span>
        </div>

        <button
          type="button"
          onClick={() => setMusicOn((v) => !v)}
          className="bg-slate-950/80 hover:bg-slate-900 border border-white/25 rounded-xl px-3 py-1.5 flex items-center gap-1.5 cursor-pointer shadow-md"
        >
          {musicOn ? <Volume2 className="w-3.5 h-3.5 text-cyan-300" /> : <Music className="w-3.5 h-3.5 text-slate-300" />}
          <span>{musicOn ? 'Đang phát nhạc' : 'Nhạc nền'}</span>
        </button>
      </div>

      {/* Main Pasture Stage */}
      <div className="relative z-10 flex-1 w-full min-h-[340px]">
        {/* Smooth 60fps Flying UFO */}
        <div
          style={{
            left: `${ufoPos.x}%`,
            top: `${ufoPos.y}%`,
            transform: `translate(-50%, 0) rotate(${ufoPos.tilt}deg)`,
          }}
          className="absolute z-30 flex flex-col items-center pointer-events-none"
        >
          {stage === 'beaming' && (
            <div className="px-2.5 py-0.5 mb-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black shadow-lg animate-bounce">
              Chọn bạn này!
            </div>
          )}

          <svg viewBox="0 0 150 82" className="w-36 sm:w-44 h-auto drop-shadow-[0_12px_24px_rgba(34,211,238,0.55)]">
            <path d="M46 34 C46 10, 104 10, 104 34 Z" fill="rgba(165,243,252,0.58)" stroke="#67e8f9" strokeWidth="2.8" />
            <circle cx="75" cy="24" r="10.5" fill="#4ade80" stroke="#166534" strokeWidth="1.5" />
            <circle cx="71" cy="22" r="2.2" fill="#0f172a" />
            <circle cx="79" cy="22" r="2.2" fill="#0f172a" />
            <path d="M71 28 Q75 31 79 28" stroke="#0f172a" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <ellipse cx="75" cy="39" rx="64" ry="15" fill="#64748b" stroke="#f8fafc" strokeWidth="2.6" />
            <ellipse cx="75" cy="35" rx="48" ry="8.5" fill="#94a3b8" />
            {[28, 50, 75, 100, 122].map((lx, idx) => (
              <circle
                key={lx}
                cx={lx}
                cy={idx === 2 ? 44 : 41}
                r="4.5"
                fill={(Math.floor(swayTick * 8) + idx) % 2 === 0 ? '#fde047' : '#22d3ee'}
              />
            ))}
          </svg>

          {/* Sweeping Searchlight during scanning OR Tractor Beam during abduction */}
          {stage === 'scanning' && (
            <div
              className="w-24 sm:w-32 h-[220px] sm:h-[260px] -mt-3 opacity-45"
              style={{
                background: 'linear-gradient(180deg, rgba(103,232,249,0.5) 0%, rgba(103,232,249,0) 100%)',
                clipPath: 'polygon(35% 0%, 65% 0%, 100% 100%, 0% 100%)',
              }}
            />
          )}

          {(stage === 'beaming' || stage === 'winner') && (
            <div
              className="w-32 sm:w-40 h-[250px] sm:h-[300px] -mt-3 opacity-85"
              style={{
                background: 'linear-gradient(180deg, rgba(34,211,238,0.75) 0%, rgba(16,185,129,0.35) 65%, rgba(16,185,129,0) 100%)',
                clipPath: 'polygon(28% 0%, 72% 0%, 100% 100%, 0% 100%)',
              }}
            />
          )}
        </div>

        {/* Herd of Animated Spotted Cows */}
        {herd.map((student, idx) => {
          const pos = cowPositions[idx % cowPositions.length];
          const isTarget = targetIndex === idx && (stage === 'beaming' || stage === 'winner');
          return (
            <div
              key={student.id}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                transform: isTarget
                  ? `translate(-50%, calc(-50% - ${cowLiftPx}px)) scale(1.18)`
                  : 'translate(-50%, -50%)',
                zIndex: isTarget ? 35 : Math.round(pos.y),
              }}
              className="absolute flex flex-col items-center pointer-events-none"
            >
              <span
                className={`px-2.5 py-0.5 rounded-lg text-[11px] sm:text-xs font-black shadow-md mb-0.5 whitespace-nowrap border ${
                  isTarget
                    ? 'bg-amber-400 text-slate-950 border-white animate-bounce'
                    : 'bg-white/95 text-slate-900 border-slate-300'
                }`}
              >
                {isTarget ? `✨ ${student.name}` : getShortName(student.name)}
              </span>
              <CuteCowSvg spotVariant={idx} beamed={isTarget} swayTick={swayTick} />
            </div>
          );
        })}

        {/* Crisp White Winner Card Matching Video 00:18 */}
        {stage === 'winner' && winnerStudent && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 w-[92%] max-w-md bg-white/95 border-4 border-cyan-400 rounded-3xl p-5 text-center text-slate-900 shadow-2xl animate-in zoom-in-95 space-y-3">
            <div className="text-xs font-black text-cyan-700 uppercase tracking-wider">
              🛸 Đĩa bay đã chọn
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900">
              {winnerStudent.name}
            </div>
            <div className="inline-block px-4 py-1.5 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-black text-xs shadow">
              Mời em trả lời câu hỏi nhé!
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => shuffleHerd(calledIds)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
              >
                Đổi đàn bò mới
              </button>
              <button
                type="button"
                onClick={handleCallUfo}
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-black text-xs cursor-pointer"
              >
                🛸 Gọi tiếp
              </button>
              <button
                type="button"
                onClick={() => {
                  setStage('idle');
                  setTargetIndex(null);
                  setCowLiftPx(0);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs cursor-pointer flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Xong</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      <div className="relative z-20 px-4 pb-3 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleCallUfo}
          disabled={stage === 'scanning' || stage === 'beaming'}
          className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-black text-sm flex items-center gap-2 shadow-xl cursor-pointer active:scale-95 disabled:opacity-60 transition-all border-2 border-white/40"
        >
          <span>🛸</span>
          <span>
            {stage === 'scanning'
              ? 'Đĩa bay đang quét...'
              : stage === 'beaming'
              ? 'Đang hút lên...'
              : 'Gọi đĩa bay'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => shuffleHerd(calledIds)}
          disabled={stage === 'scanning' || stage === 'beaming'}
          className="px-5 py-2.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-white/25 text-white font-black text-sm flex items-center gap-2 shadow-xl cursor-pointer active:scale-95 disabled:opacity-50 transition-all"
        >
          <Shuffle className="w-4 h-4 text-emerald-300" />
          <span>Đổi đàn bò</span>
        </button>
      </div>
    </div>
  );
};

// =====================================================================
// GAME 8: CÀO THẺ TRÚNG THƯỞNG (SCRATCH CARDS + SPARKLE PARTICLES — VIDEO 00:21–00:27)
// =====================================================================
const CARD_THEMES = [
  { num: 1, header: 'from-orange-500 to-amber-500', border: 'border-orange-400' },
  { num: 2, header: 'from-blue-600 to-cyan-500', border: 'border-blue-400' },
  { num: 3, header: 'from-rose-500 to-pink-500', border: 'border-rose-400' },
  { num: 4, header: 'from-violet-600 to-purple-500', border: 'border-violet-400' },
];

export const ScratchCardPickerGame: React.FC<CallingGameProps> = ({
  students,
  classNameLabel,
  mode,
  groupSize,
  soundEnabled,
  onPickResult,
  onClearResult,
  onPlaySound,
  onPlayVictory,
}) => {
  const [cardStudents, setCardStudents] = useState<ClassStudent[]>([]);
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [activeCardIdx, setActiveCardIdx] = useState<number | null>(null);
  const [revealed, setRevealed] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sparkleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<{ x: number; y: number; vx: number; vy: number; life: number; color: string }[]>([]);
  const sparkleRafRef = useRef<number | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const lastSoundAtRef = useRef<number>(0);

  const dealNewCards = useCallback(
    (excludeList: string[] = excludedIds) => {
      onClearResult?.();
      const available = students.filter((s) => !excludeList.includes(s.id));
      const source = available.length > 0 ? available : students;
      const shuffled = [...source].sort(() => Math.random() - 0.5);
      const assigned = [0, 1, 2, 3].map((i) => shuffled[i % shuffled.length]);
      setCardStudents(assigned);
      setActiveCardIdx(null);
      setRevealed(false);
    },
    [students, excludedIds, onClearResult]
  );

  useEffect(() => {
    setExcludedIds([]);
    dealNewCards([]);
  }, [students]);

  // Paint metallic silver scratch foil onto canvas when modal opens
  useEffect(() => {
    if (activeCardIdx === null || revealed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.globalCompositeOperation = 'source-over';
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#cbd5e1');
    grad.addColorStop(0.5, '#94a3b8');
    grad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 10;
    for (let x = -h; x < w + h; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();
    }

    ctx.fillStyle = '#1e293b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.fillText('✦ CÀO Ở ĐÂY ✦', w / 2, h / 2 - 12);
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillStyle = '#334155';
    ctx.fillText('Dùng tay hoặc chuột cào nhẹ lớp bạc', w / 2, h / 2 + 18);
  }, [activeCardIdx, revealed]);

  // Sparkle dust particle loop during active scratch modal
  useEffect(() => {
    if (activeCardIdx === null) {
      if (sparkleRafRef.current) cancelAnimationFrame(sparkleRafRef.current);
      return;
    }

    const tick = () => {
      const sCanvas = sparkleCanvasRef.current;
      if (sCanvas) {
        const ctx = sCanvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, sCanvas.width, sCanvas.height);
          const list = particlesRef.current;
          for (let i = list.length - 1; i >= 0; i--) {
            const p = list[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.14;
            p.life -= 0.035;
            if (p.life <= 0) {
              list.splice(i, 1);
            } else {
              ctx.globalAlpha = p.life;
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.globalAlpha = 1;
        }
      }
      sparkleRafRef.current = requestAnimationFrame(tick);
    };

    sparkleRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (sparkleRafRef.current) cancelAnimationFrame(sparkleRafRef.current);
    };
  }, [activeCardIdx]);

  const finishReveal = useCallback(
    (idx: number) => {
      if (revealed) return;
      setRevealed(true);
      const chosen = cardStudents[idx];
      if (!chosen) return;
      if (onPlayVictory) onPlayVictory();
      if (mode === 'single') {
        onPickResult({ single: chosen });
      } else {
        const others = students.filter((s) => s.id !== chosen.id).sort(() => Math.random() - 0.5);
        const group = [chosen, ...others].slice(0, Math.min(students.length, Math.max(1, groupSize)));
        onPickResult({ group });
      }
    },
    [revealed, cardStudents, mode, groupSize, students, onPlayVictory, onPickResult]
  );

  const scratchAtPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || revealed || activeCardIdx === null) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();

    // Spawn silver & gold scratch particles
    for (let i = 0; i < 4; i++) {
      particlesRef.current.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 4.5,
        vy: (Math.random() - 0.8) * 3.5,
        life: 1,
        color: i % 2 === 0 ? '#facc15' : '#e2e8f0',
      });
    }

    const now = performance.now();
    if (soundEnabled && onPlaySound && now - lastSoundAtRef.current > 85) {
      lastSoundAtRef.current = now;
      onPlaySound(620 + Math.random() * 200, 0.03, 'triangle');
    }

    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparentCount = 0;
    const step = 16;
    for (let i = 3; i < pixels.length; i += step) {
      if (pixels[i] < 128) transparentCount++;
    }
    const pct = transparentCount / (pixels.length / step);
    if (pct >= 0.36) {
      finishReveal(activeCardIdx);
    }
  };

  const selectedStudent = activeCardIdx !== null ? cardStudents[activeCardIdx] : null;
  const activeTheme = activeCardIdx !== null ? CARD_THEMES[activeCardIdx] : CARD_THEMES[0];

  return (
    <div className="relative w-full h-full overflow-y-auto md:overflow-hidden smooth-touch-scroll touch-pan-y bg-amber-50 select-none flex flex-col justify-between p-3 sm:p-4 gap-3">
      <img
        src={bgScratchCard}
        alt="Sân khấu cào thẻ trúng thưởng"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
      />

      {/* Top Title Banner (Matches Video 00:21) */}
      <div className="relative z-10 text-center pt-1 shrink-0">
        <div className="inline-block px-4 py-1 rounded-full bg-white/90 border border-amber-300 shadow-sm mb-1">
          <span className="text-base sm:text-xl font-black text-rose-700">
            ✨ Cào thẻ trúng thưởng
          </span>
        </div>
        <p className="text-xs font-bold text-slate-800">
          Gọi tên học sinh · Lớp: {classNameLabel} · Đã gọi: {excludedIds.length} · Còn: {Math.max(0, students.length - excludedIds.length)} bạn
        </p>
      </div>

      {/* Cheerful Teacher & Kids Framing the 4 Cards */}
      <div className="relative z-10 flex-1 flex items-center justify-center gap-3 py-1">
        <div className="hidden xl:flex flex-col items-center gap-2 vg-kid-cheer">
          <ChibiStudentAvatar shirtColor="#3b82f6" hairColor="#1e293b" isCheering={true} sizeClass="w-16 h-20" />
          <ChibiStudentAvatar shirtColor="#ec4899" hairColor="#451a03" isGirl={true} isCheering={true} sizeClass="w-16 h-20" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5 w-full max-w-4xl">
          {CARD_THEMES.map((theme, idx) => (
            <button
              key={theme.num}
              type="button"
              onClick={() => {
                onClearResult?.();
                setRevealed(false);
                setActiveCardIdx(idx);
                if (soundEnabled && onPlaySound) onPlaySound(660, 0.07, 'sine');
              }}
              className={`group rounded-3xl bg-white border-4 ${theme.border} shadow-xl hover:-translate-y-2 hover:rotate-1 hover:shadow-2xl active:scale-95 transition-all p-2 sm:p-2.5 flex flex-col justify-between min-h-[155px] sm:min-h-[225px] cursor-pointer touch-pan-y`}
            >
              <div className={`w-full py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r ${theme.header} text-white text-center shadow-sm`}>
                <div className="text-[10px] font-black tracking-wider opacity-90">THẺ CÀO</div>
                <div className="text-xl sm:text-2xl font-black leading-none">{theme.num}</div>
              </div>

              <div className="relative my-2 flex-1 rounded-2xl bg-gradient-to-br from-slate-300 via-slate-200 to-slate-300 border-2 border-dashed border-slate-400 flex flex-col items-center justify-center p-2 overflow-hidden group-hover:from-amber-100 group-hover:to-amber-50 transition-colors">
                <div className="absolute inset-y-0 w-10 bg-white/45 vg-shimmer-sweep pointer-events-none" />
                <span className="relative text-xs font-black text-slate-700 tracking-wide">✦ CÀO Ở ĐÂY ✦</span>
                <span className="relative text-[10px] font-bold text-slate-500 mt-1">Bấm để mở thẻ</span>
              </div>
            </button>
          ))}
        </div>

        <div className="hidden xl:flex flex-col items-center vg-teacher-sway">
          <svg viewBox="0 0 96 155" className="w-24 h-36 drop-shadow-xl">
            <ellipse cx="48" cy="148" rx="22" ry="5" fill="rgba(0,0,0,0.25)" />
            <path d="M29 60 C29 50, 67 50, 67 60 L72 136 L24 136 Z" fill="#f43f5e" stroke="#ffffff" strokeWidth="2" />
            <path d="M29 64 L12 46" stroke="#fde68a" strokeWidth="6" strokeLinecap="round" />
            <path d="M67 64 L82 48" stroke="#fde68a" strokeWidth="6" strokeLinecap="round" />
            <ellipse cx="48" cy="34" rx="20" ry="22" fill="#451a03" />
            <circle cx="48" cy="34" r="14.5" fill="#fde68a" />
            <path d="M33 30 C35 16, 61 16, 63 30 C54 22, 42 22, 33 30 Z" fill="#451a03" />
            <circle cx="43" cy="33" r="2.1" fill="#0f172a" />
            <circle cx="53" cy="33" r="2.1" fill="#0f172a" />
            <path d="M43 40 Q48 44 53 40" stroke="#be123c" strokeWidth="2" fill="none" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 pb-1 shrink-0">
        <button
          type="button"
          onClick={() => {
            onClearResult?.();
            setRevealed(false);
            setActiveCardIdx(Math.floor(Math.random() * 4));
            if (soundEnabled && onPlaySound) onPlaySound(700, 0.08, 'triangle');
          }}
          className="px-5 sm:px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white font-black text-xs sm:text-sm flex items-center gap-2 shadow-xl cursor-pointer active:scale-95 transition-all"
        >
          <Sparkles className="w-4 h-4" />
          <span>Chọn thẻ ngẫu nhiên</span>
        </button>

        <button
          type="button"
          onClick={() => dealNewCards(excludedIds)}
          className="px-5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs sm:text-sm flex items-center gap-2 shadow-xl cursor-pointer active:scale-95 transition-all"
        >
          <RotateCcw className="w-4 h-4 text-amber-300" />
          <span>Lượt mới</span>
        </button>
      </div>

      {/* Interactive Scratch Modal with Live Particle Burst (Matches Video 00:22-00:26) */}
      {activeCardIdx !== null && selectedStudent && (
        <div className="fixed inset-0 z-[10080] bg-slate-950/65 flex items-center justify-center p-4 animate-in fade-in duration-150 overflow-y-auto smooth-touch-scroll">
          <div className={`relative w-full max-w-md bg-white rounded-3xl border-4 ${activeTheme.border} p-5 shadow-2xl text-center space-y-4`}>
            <button
              type="button"
              onClick={() => {
                setActiveCardIdx(null);
                setRevealed(false);
              }}
              className="absolute top-3 right-3 p-1.5 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-600 cursor-pointer"
              aria-label="Đóng thẻ"
            >
              <X className="w-4 h-4" />
            </button>

            <div className={`inline-block px-4 py-1 rounded-full bg-gradient-to-r ${activeTheme.header} text-white font-black text-xs`}>
              THẺ CÀO SỐ {activeTheme.num}
            </div>

            <div className="relative w-full h-40 rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-50 to-yellow-100 flex flex-col items-center justify-center overflow-hidden shadow-inner">
              <div className="text-xs font-black text-amber-700 uppercase tracking-wider mb-1">
                🎉 Chúc mừng bạn
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 px-3">
                {selectedStudent.name}
              </div>

              {!revealed && (
                <canvas
                  ref={canvasRef}
                  width={380}
                  height={160}
                  onMouseDown={(e) => {
                    isDrawingRef.current = true;
                    scratchAtPoint(e.clientX, e.clientY);
                  }}
                  onMouseMove={(e) => {
                    if (isDrawingRef.current) scratchAtPoint(e.clientX, e.clientY);
                  }}
                  onMouseUp={() => {
                    isDrawingRef.current = false;
                  }}
                  onMouseLeave={() => {
                    isDrawingRef.current = false;
                  }}
                  onTouchStart={(e) => {
                    isDrawingRef.current = true;
                    if (e.touches[0]) scratchAtPoint(e.touches[0].clientX, e.touches[0].clientY);
                  }}
                  onTouchMove={(e) => {
                    if (e.touches[0]) scratchAtPoint(e.touches[0].clientX, e.touches[0].clientY);
                  }}
                  onTouchEnd={() => {
                    isDrawingRef.current = false;
                  }}
                  className="absolute inset-0 w-full h-full cursor-crosshair touch-none"
                />
              )}

              <canvas
                ref={sparkleCanvasRef}
                width={380}
                height={160}
                className="absolute inset-0 w-full h-full pointer-events-none"
              />
            </div>

            {revealed ? (
              <div className="space-y-3">
                <div className="text-sm font-black text-emerald-700">
                  Mời em lên bảng nhé!
                </div>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const nextExcluded = [...excludedIds, selectedStudent.id];
                      setExcludedIds(nextExcluded);
                      dealNewCards(nextExcluded);
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
                  >
                    Cho bạn này nghỉ, chơi tiếp
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCardIdx(null);
                      setRevealed(false);
                    }}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Xong</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => finishReveal(activeCardIdx)}
                className="px-4 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs cursor-pointer"
              >
                Mở nhanh lớp bạc
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// =====================================================================
// GAME 9: ÔNG GIÀ NOEL PHÁT QUÀ (SANTA GIFT DROP — VIDEO 00:28–00:36)
// =====================================================================
const SANTA_MELODY: [number, number][] = [
  [659.25, 1], [659.25, 1], [659.25, 2],
  [659.25, 1], [659.25, 1], [659.25, 2],
  [659.25, 1], [783.99, 1], [523.25, 1.5], [587.33, 0.5], [659.25, 3],
];

const SantaSleighSvg: React.FC<{ gallopTick: number }> = ({ gallopTick }) => {
  const hoofAngle = Math.sin(gallopTick * 12) * 24;
  return (
    <svg viewBox="0 0 210 86" className="w-52 sm:w-64 h-auto drop-shadow-[0_10px_18px_rgba(251,191,36,0.45)] overflow-visible">
      {/* Reins */}
      <line x1="92" y1="46" x2="144" y2="42" stroke="#fde047" strokeWidth="1.8" strokeDasharray="3 2" />
      <line x1="92" y1="50" x2="180" y2="42" stroke="#fde047" strokeWidth="1.8" strokeDasharray="3 2" />

      {/* Reindeer 2 (Back) */}
      <g transform="translate(122, 18)">
        <g transform={`rotate(${-hoofAngle} 14 28)`}>
          <rect x="10" y="28" width="4" height="14" rx="2" fill="#78350f" />
        </g>
        <g transform={`rotate(${hoofAngle} 28 28)`}>
          <rect x="26" y="28" width="4" height="14" rx="2" fill="#78350f" />
        </g>
        <ellipse cx="20" cy="24" rx="14" ry="8" fill="#b45309" stroke="#78350f" strokeWidth="1.5" />
        <circle cx="32" cy="14" r="7" fill="#b45309" />
        <path d="M30 8 L27 0 M34 8 L38 0" stroke="#78350f" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="39" cy="14" r="2.2" fill="#1e293b" />
      </g>

      {/* Reindeer 1 (Rudolph Lead) */}
      <g transform="translate(158, 16)">
        <g transform={`rotate(${hoofAngle} 14 28)`}>
          <rect x="10" y="28" width="4" height="14" rx="2" fill="#78350f" />
        </g>
        <g transform={`rotate(${-hoofAngle} 28 28)`}>
          <rect x="26" y="28" width="4" height="14" rx="2" fill="#78350f" />
        </g>
        <ellipse cx="20" cy="24" rx="14" ry="8" fill="#d97706" stroke="#78350f" strokeWidth="1.5" />
        <circle cx="32" cy="14" r="7" fill="#d97706" />
        <path d="M30 8 L27 0 M34 8 L38 0" stroke="#78350f" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="40" cy="14" r="3" fill="#ef4444" />
      </g>

      {/* Santa & Gift Sack in Red Gold Sleigh */}
      <g transform="translate(8, 10)">
        {/* Sack of Gifts */}
        <circle cx="28" cy="36" r="14" fill="#b91c1c" stroke="#fde047" strokeWidth="1.5" />
        <rect x="18" y="20" width="12" height="12" rx="2" fill="#22c55e" stroke="#fff" strokeWidth="1" />
        <rect x="30" y="22" width="11" height="10" rx="2" fill="#facc15" stroke="#fff" strokeWidth="1" />
        {/* Jolly Santa */}
        <circle cx="56" cy="34" r="11" fill="#dc2626" />
        <circle cx="56" cy="22" r="9.5" fill="#fde68a" />
        <path d="M46 18 C48 7, 64 7, 66 18 Z" fill="#dc2626" />
        <rect x="45" y="16" width="22" height="4" rx="2" fill="#fff" />
        <circle cx="66" cy="10" r="3" fill="#fff" />
        <path d="M48 25 Q56 38 64 25 Z" fill="#fff" />
        {/* Sleigh Hull */}
        <path d="M12 42 Q26 64 80 56 L84 36 Q66 44 12 42 Z" fill="#dc2626" stroke="#facc15" strokeWidth="2.5" />
        {/* Golden Runner */}
        <path d="M6 68 Q45 72 90 62 Q95 58 88 53" stroke="#facc15" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
};

export const SantaGiftsPickerGame: React.FC<CallingGameProps> = ({
  students,
  mode,
  groupSize,
  soundEnabled,
  onPickResult,
  onClearResult,
  onPlaySound,
  onPlayVictory,
}) => {
  const [lineup, setLineup] = useState<ClassStudent[]>([]);
  const [receivedIds, setReceivedIds] = useState<string[]>([]);
  const [stage, setStage] = useState<'idle' | 'flying' | 'dropping' | 'winner'>('idle');
  const [sleighPos, setSleighPos] = useState<{ x: number; y: number; flip: boolean }>({ x: 22, y: 12, flip: false });
  const [giftTargetIdx, setGiftTargetIdx] = useState<number | null>(null);
  const [giftDropProgress, setGiftDropProgress] = useState<number>(0);
  const [gallopTick, setGallopTick] = useState<number>(0);
  const [winnerStudent, setWinnerStudent] = useState<ClassStudent | null>(null);
  const [musicOn, setMusicOn] = useState<boolean>(false);

  const rafRef = useRef<number | null>(null);
  const idleRafRef = useRef<number | null>(null);

  const buildLineup = useCallback(
    (excludeList: string[] = receivedIds) => {
      onClearResult?.();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      const available = students.filter((s) => !excludeList.includes(s.id));
      const source = available.length > 0 ? available : students;
      const picked = [...source].sort(() => Math.random() - 0.5).slice(0, Math.min(10, source.length));
      setLineup(picked);
      setStage('idle');
      setGiftTargetIdx(null);
      setGiftDropProgress(0);
      setWinnerStudent(null);
      setSleighPos({ x: 22, y: 12, flip: false });
    },
    [students, receivedIds, onClearResult]
  );

  useEffect(() => {
    setReceivedIds([]);
    buildLineup([]);
  }, [students]);

  useLoopMelody(musicOn, soundEnabled, SANTA_MELODY, 200, 'triangle');

  useEffect(() => {
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      setGallopTick((t) => t + dt);
      idleRafRef.current = requestAnimationFrame(tick);
    };
    idleRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (idleRafRef.current) cancelAnimationFrame(idleRafRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleCallSanta = () => {
    if (stage === 'flying' || stage === 'dropping' || lineup.length === 0) return;
    onClearResult?.();
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setGiftTargetIdx(null);
    setGiftDropProgress(0);
    setWinnerStudent(null);
    setStage('flying');

    const chosenIdx = Math.floor(Math.random() * lineup.length);
    const chosen = lineup[chosenIdx];
    const colCount = Math.min(5, lineup.length);
    const colIdx = chosenIdx % colCount;
    const targetX = ((colIdx + 0.5) / colCount) * 72 + 8;

    const startTime = performance.now();
    const flyDur = 2100;
    const dropDur = 1100;
    let lastJingleAt = 0;
    let dropStarted = false;

    const step = (now: number) => {
      const elapsed = Math.max(0, now - startTime);
      if (elapsed < flyDur) {
        const t = elapsed / flyDur;
        const glideX = 50 + Math.sin(t * Math.PI * 2.4 - Math.PI / 2) * 34;
        const blend = t > 0.72 ? (t - 0.72) / 0.28 : 0;
        const smooth = blend * blend * (3 - 2 * blend);
        const curX = glideX * (1 - smooth) + targetX * smooth;
        const curY = 10 + Math.sin(t * Math.PI * 4.5) * 4;
        const flip = Math.cos(t * Math.PI * 2.4 - Math.PI / 2) < 0 && smooth < 0.7;
        setSleighPos({ x: curX, y: curY, flip });

        if (soundEnabled && onPlaySound && now - lastJingleAt > 260) {
          lastJingleAt = now;
          onPlaySound(660 + Math.sin(t * 10) * 140, 0.06, 'sine');
        }
        rafRef.current = requestAnimationFrame(step);
      } else if (elapsed < flyDur + dropDur) {
        if (!dropStarted) {
          dropStarted = true;
          setGiftTargetIdx(chosenIdx);
          setStage('dropping');
          if (soundEnabled && onPlaySound) {
            onPlaySound(880, 0.28, 'triangle');
          }
        }
        const dropT = (elapsed - flyDur) / dropDur;
        setGiftDropProgress(1 - Math.pow(1 - dropT, 2));
        setSleighPos({ x: targetX, y: 10, flip: false });
        rafRef.current = requestAnimationFrame(step);
      } else {
        setStage('winner');
        setWinnerStudent(chosen);
        setReceivedIds((prev) => (prev.includes(chosen.id) ? prev : [...prev, chosen.id]));
        if (onPlayVictory) onPlayVictory();
        if (mode === 'single') {
          onPickResult({ single: chosen });
        } else {
          const others = students.filter((s) => s.id !== chosen.id).sort(() => Math.random() - 0.5);
          const group = [chosen, ...others].slice(0, Math.min(students.length, Math.max(1, groupSize)));
          onPickResult({ group });
        }
      }
    };

    rafRef.current = requestAnimationFrame(step);
  };

  return (
    <div className="relative w-full h-full min-h-[460px] md:min-h-0 overflow-y-auto md:overflow-hidden smooth-touch-scroll touch-pan-y bg-slate-950 select-none flex flex-col justify-between">
      <img
        src={bgSantaVillage}
        alt="Sân trường Giáng sinh ông già Noel phát quà"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/30 via-transparent to-slate-950/45 pointer-events-none" />

      {/* Continuous Falling Snowstorm Layer */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {Array.from({ length: 24 }).map((_, i) => (
          <span
            key={i}
            style={{
              left: `${(i * 13 + 3) % 98}%`,
              top: '-5%',
              animationDelay: `${(i % 7) * 0.65}s`,
              animationDuration: `${4.2 + (i % 4) * 1.1}s`,
            }}
            className="absolute text-white/90 text-xs sm:text-base vg-snow-fall"
          >
            ❄
          </span>
        ))}
      </div>

      {/* Top Info */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 pt-3 text-xs font-bold text-white">
        <div className="bg-slate-950/80 border border-amber-300/40 rounded-xl px-3 py-1.5 flex flex-wrap items-center gap-2 sm:gap-3 shadow-md">
          <span>Cả lớp: <strong className="text-amber-300">{students.length} bạn</strong></span>
          <span className="text-white/40">·</span>
          <span>Đã nhận quà: <strong className="text-emerald-300">{receivedIds.length} bạn</strong></span>
        </div>

        <button
          type="button"
          onClick={() => setMusicOn((v) => !v)}
          className="bg-slate-950/80 hover:bg-slate-900 border border-white/25 rounded-xl px-3 py-1.5 flex items-center gap-1.5 cursor-pointer shadow-md"
        >
          {musicOn ? <Volume2 className="w-3.5 h-3.5 text-amber-300" /> : <Music className="w-3.5 h-3.5 text-slate-300" />}
          <span>{musicOn ? 'Tắt nhạc Noel' : 'Nhạc Noel'}</span>
        </button>
      </div>

      {/* Stage Area */}
      <div className="relative z-10 flex-1 flex flex-col justify-between py-2 px-2.5 sm:px-4">
        {/* Sky Lane for 60fps Santa Sleigh & Reindeer */}
        <div className="relative h-24 w-full">
          <div
            style={{
              left: `${sleighPos.x}%`,
              top: `${sleighPos.y}%`,
              transform: `translate(-50%, 0) scaleX(${sleighPos.flip ? -1 : 1})`,
            }}
            className="absolute pointer-events-none"
          >
            <SantaSleighSvg gallopTick={gallopTick} />
          </div>
        </div>

        {/* Courtyard Kids + Right Christmas Teacher */}
        <div className="relative w-full max-w-6xl mx-auto flex items-end justify-between gap-2 pb-2">
          <div className="flex-1 grid grid-cols-3 sm:grid-cols-5 gap-1.5 sm:gap-3 items-end">
            {lineup.map((st, idx) => {
              const isTarget = giftTargetIdx === idx && (stage === 'dropping' || stage === 'winner');
              const dropOffsetPx = stage === 'dropping' ? (1 - giftDropProgress) * -170 : 0;
              return (
                <div
                  key={st.id}
                  style={{ animationDelay: `${(idx % 5) * 0.14}s` }}
                  className={`relative flex flex-col items-center transition-transform duration-300 ${
                    isTarget ? 'scale-115 z-30' : 'vg-kid-cheer'
                  }`}
                >
                  {isTarget && (
                    <div
                      style={{ transform: `translateY(${dropOffsetPx}px)` }}
                      className="mb-1 text-3xl sm:text-4xl drop-shadow-[0_0_18px_rgba(250,204,21,0.95)]"
                    >
                      🎁
                    </div>
                  )}

                  <span
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-black shadow mb-0.5 whitespace-nowrap border ${
                      isTarget
                        ? 'bg-amber-400 text-slate-950 border-white'
                        : 'bg-white/95 text-slate-900 border-slate-300'
                    }`}
                  >
                    {getShortName(st.name)}
                  </span>

                  <ChibiStudentAvatar
                    shirtColor={SHIRT_PALETTE[idx % SHIRT_PALETTE.length]}
                    hairColor={HAIR_PALETTE[idx % HAIR_PALETTE.length]}
                    isGirl={idx % 2 === 1}
                    isWinter={true}
                    isCheering={true}
                  />
                </div>
              );
            })}
          </div>

          {/* Cheerful Teacher in Red Christmas Dress */}
          <div className="hidden md:flex flex-col items-center shrink-0 vg-teacher-sway pointer-events-none">
            <svg viewBox="0 0 96 155" className="w-24 h-38 md:w-28 md:h-44 drop-shadow-2xl">
              <ellipse cx="48" cy="148" rx="24" ry="5" fill="rgba(0,0,0,0.35)" />
              <path d="M27 60 C27 50, 69 50, 69 60 L78 138 L18 138 Z" fill="#dc2626" stroke="#ffffff" strokeWidth="2.5" />
              <rect x="18" y="132" width="60" height="8" rx="4" fill="#ffffff" />
              <path d="M27 64 L12 46" stroke="#fde68a" strokeWidth="6.5" strokeLinecap="round" />
              <path d="M69 64 L84 46" stroke="#fde68a" strokeWidth="6.5" strokeLinecap="round" />
              <ellipse cx="48" cy="34" rx="20" ry="22" fill="#451a03" />
              <circle cx="48" cy="34" r="14.5" fill="#fde68a" />
              <path d="M32 22 C35 6, 61 6, 64 22 Z" fill="#dc2626" />
              <rect x="31" y="20" width="34" height="5" rx="2.5" fill="#ffffff" />
              <circle cx="48" cy="7" r="4" fill="#ffffff" />
              <circle cx="43" cy="33" r="2.2" fill="#0f172a" />
              <circle cx="53" cy="33" r="2.2" fill="#0f172a" />
              <path d="M43 40 Q48 44 53 40" stroke="#be123c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        {/* Winner Card (Matches Video 00:35) */}
        {stage === 'winner' && winnerStudent && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 w-[92%] max-w-md bg-white/95 border-4 border-rose-500 rounded-3xl p-5 text-center shadow-2xl animate-in zoom-in-95 space-y-3">
            <div className="text-xs font-black text-rose-600 uppercase tracking-wider">
              🎁 Quà của
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900">
              {winnerStudent.name}
            </div>
            <div className="inline-block px-4 py-1.5 rounded-full bg-gradient-to-r from-rose-600 to-amber-500 text-white font-black text-xs shadow">
              Mời em lên bảng nhé!
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => buildLineup(receivedIds)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
              >
                Cho bạn này nghỉ, chơi tiếp
              </button>
              <button
                type="button"
                onClick={handleCallSanta}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs cursor-pointer"
              >
                🎅 Gọi tiếp
              </button>
              <button
                type="button"
                onClick={() => {
                  setStage('idle');
                  setWinnerStudent(null);
                  setGiftTargetIdx(null);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs cursor-pointer"
              >
                Xong ✓
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="relative z-20 px-4 pb-3 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleCallSanta}
          disabled={stage === 'flying' || stage === 'dropping'}
          className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-rose-600 via-red-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white font-black text-sm flex items-center gap-2 shadow-xl cursor-pointer active:scale-95 disabled:opacity-60 transition-all border-2 border-white/40"
        >
          <span>🎅</span>
          <span>
            {stage === 'flying'
              ? 'Tuần lộc đang bay...'
              : stage === 'dropping'
              ? 'Quà đang rơi...'
              : 'Gọi ông già Noel!'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => buildLineup(receivedIds)}
          disabled={stage === 'flying' || stage === 'dropping'}
          className="px-5 py-2.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-white/25 text-white font-black text-sm flex items-center gap-2 shadow-xl cursor-pointer active:scale-95 disabled:opacity-50 transition-all"
        >
          <Shuffle className="w-4 h-4 text-amber-300" />
          <span>Đổi các bạn</span>
        </button>
      </div>
    </div>
  );
};

// =====================================================================
// GAME 10: CHIẾN SĨ NHÍ HÀNH QUÂN (SOLDIER MARCH — VIDEO 00:38–00:46)
// =====================================================================
const MARCH_MELODY: [number, number][] = [
  [523.25, 1], [523.25, 0.5], [587.33, 0.5], [659.25, 1], [659.25, 1],
  [783.99, 1], [659.25, 1], [587.33, 1], [523.25, 1],
  [659.25, 1], [783.99, 1], [880.0, 1.5], [783.99, 0.5], [1046.5, 2],
];

const WEATHER_EVENTS = [
  { icon: '🪨', text: 'Đá lăn! Cẩn thận nào!' },
  { icon: '🌪️', text: 'Gió lớn! Bám chắc ba lô!' },
  { icon: '🌧️', text: 'Mưa rừng, đường trơn!' },
  { icon: '🚩', text: 'Cố lên! Đỉnh cờ ngay trước mặt!' },
];

const ChibiSoldierSvg: React.FC<{ stridePhase?: number; wobbling?: boolean }> = ({
  stridePhase,
  wobbling = false,
}) => {
  const running = typeof stridePhase === 'number';
  const swing = running ? Math.sin(stridePhase) : 0;
  const legA = running ? swing * 30 : 0;
  const legB = running ? -swing * 30 : 0;
  const bob = running ? -Math.abs(swing) * 3 : 0;
  const tilt = wobbling ? Math.sin((stridePhase || 0) * 1.8) * 10 : 0;

  return (
    <svg
      viewBox="0 0 60 68"
      className="w-10 h-12 sm:w-12 sm:h-14 drop-shadow-md overflow-visible"
      style={{ transform: `translateY(${bob}px) rotate(${tilt}deg)` }}
    >
      {/* Shadow */}
      <ellipse cx="30" cy="64" rx="13" ry="3.5" fill="rgba(0,0,0,0.28)" />
      {/* Backpack */}
      <rect x="8" y="29" width="12" height="19" rx="3.5" fill="#4d7c0f" stroke="#1a2e05" strokeWidth="1.6" />
      {/* Legs */}
      <g transform={`rotate(${legA} 24 49)`}>
        <rect x="20" y="48" width="7" height="13" rx="3" fill="#3f6212" stroke="#1a2e05" strokeWidth="1.2" />
      </g>
      <g transform={`rotate(${legB} 35 49)`}>
        <rect x="31" y="48" width="7" height="13" rx="3" fill="#3f6212" stroke="#1a2e05" strokeWidth="1.2" />
      </g>
      {/* Arm Back */}
      <g transform={`rotate(${-legA} 20 33)`}>
        <path d="M20 33 L13 43" stroke="#65a30d" strokeWidth="5" strokeLinecap="round" />
      </g>
      {/* Uniform Body */}
      <rect x="18" y="29" width="22" height="21" rx="4.5" fill="#65a30d" stroke="#1a2e05" strokeWidth="1.8" />
      {/* Arm Front */}
      <g transform={`rotate(${legA} 40 33)`}>
        <path d="M40 33 L47 43" stroke="#65a30d" strokeWidth="5" strokeLinecap="round" />
      </g>
      {/* Head */}
      <circle cx="30" cy="18" r="11" fill="#fde68a" stroke="#1a2e05" strokeWidth="1.5" />
      {/* Pith Helmet with Gold Star */}
      <path d="M16 15 C18 4, 42 4, 44 15 Z" fill="#4d7c0f" stroke="#1a2e05" strokeWidth="1.6" />
      <ellipse cx="30" cy="15" rx="16" ry="3.5" fill="#65a30d" stroke="#1a2e05" strokeWidth="1.4" />
      <circle cx="30" cy="10" r="2.7" fill="#facc15" />
      <circle cx="27" cy="18" r="1.8" fill="#0f172a" />
      <circle cx="34" cy="18" r="1.8" fill="#0f172a" />
      <path d="M27 23 Q30 25 33 23" stroke="#991b1b" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
};

export const SoldierMarchPickerGame: React.FC<CallingGameProps> = ({
  students,
  mode,
  groupSize,
  soundEnabled,
  onPickResult,
  onClearResult,
  onPlaySound,
  onPlayVictory,
}) => {
  const [rosterList, setRosterList] = useState<ClassStudent[]>([]);
  const [calledIds, setCalledIds] = useState<string[]>([]);
  const [stage, setStage] = useState<'idle' | 'countdown' | 'marching' | 'winner'>('idle');
  const [countdownVal, setCountdownVal] = useState<number>(3);
  const [raceSecondsLeft, setRaceSecondsLeft] = useState<number>(10);
  const [progressMap, setProgressMap] = useState<Record<string, number>>({});
  const [strideTick, setStrideTick] = useState<number>(0);
  const [weatherIdx, setWeatherIdx] = useState<number>(0);
  const [slowestStudent, setSlowestStudent] = useState<ClassStudent | null>(null);
  const [musicOn, setMusicOn] = useState<boolean>(false);

  const rafRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);

  const buildSquad = useCallback(
    (excludeList: string[] = calledIds) => {
      onClearResult?.();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (countdownTimerRef.current) window.clearTimeout(countdownTimerRef.current);

      const available = students.filter((s) => !excludeList.includes(s.id));
      const source = available.length >= 2 ? available : students;
      const picked = [...source].sort(() => Math.random() - 0.5).slice(0, Math.min(20, source.length));
      setRosterList(picked);
      const init: Record<string, number> = {};
      picked.forEach((s) => {
        init[s.id] = 0;
      });
      setProgressMap(init);
      setStage('idle');
      setRaceSecondsLeft(10);
      setWeatherIdx(0);
      setSlowestStudent(null);
    },
    [students, calledIds, onClearResult]
  );

  useEffect(() => {
    setCalledIds([]);
    buildSquad([]);
  }, [students]);

  useLoopMelody(stage === 'marching' && musicOn, soundEnabled, MARCH_MELODY, 180, 'triangle');

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (countdownTimerRef.current) window.clearTimeout(countdownTimerRef.current);
    };
  }, []);

  const visibleSoldiers = rosterList.slice(0, 12);

  const handleStartMarch = () => {
    if (stage === 'countdown' || stage === 'marching' || rosterList.length === 0) return;
    onClearResult?.();
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (countdownTimerRef.current) window.clearTimeout(countdownTimerRef.current);

    const init: Record<string, number> = {};
    rosterList.forEach((s) => {
      init[s.id] = 0;
    });
    setProgressMap(init);
    setSlowestStudent(null);
    setRaceSecondsLeft(10);
    setWeatherIdx(0);
    setCountdownVal(3);
    setStage('countdown');
    if (soundEnabled && onPlaySound) onPlaySound(520, 0.1, 'triangle');

    const stepCountdown = (val: number) => {
      if (val <= 1) {
        setStage('marching');
        setMusicOn(true);

        const raceList = rosterList.slice(0, 12);
        if (raceList.length === 0) {
          setStage('idle');
          return;
        }
        const loser = raceList[Math.floor(Math.random() * raceList.length)];
        const speedMap: Record<string, number> = {};
        raceList.forEach((s) => {
          speedMap[s.id] = s.id === loser.id ? 0.088 : 0.106 + Math.random() * 0.025;
        });

        let last = performance.now();
        const prog: Record<string, number> = { ...init };
        const startTime = performance.now();
        const totalRaceSec = 9.2;

        const tick = (now: number) => {
          const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
          last = now;
          const elapsedSec = Math.max(0, (now - startTime) / 1000);
          setStrideTick((t) => t + dt * 13);
          setRaceSecondsLeft(Math.max(1, Math.ceil(totalRaceSec - elapsedSec)));
          const nextWeatherIdx = Math.max(
            0,
            Math.min(WEATHER_EVENTS.length - 1, Math.floor((elapsedSec / totalRaceSec) * WEATHER_EVENTS.length))
          );
          setWeatherIdx(nextWeatherIdx);

          let finishedOthers = 0;
          raceList.forEach((s, idx) => {
            // Dynamic overtaking waves so everyone races passionately!
            const surge = 0.85 + Math.sin(elapsedSec * 3.1 + idx * 1.7) * 0.32;
            const slowLast = s.id === loser.id && elapsedSec > 4.5 ? 0.65 : 1;
            prog[s.id] = Math.min(1, prog[s.id] + dt * speedMap[s.id] * surge * slowLast);
            if (s.id !== loser.id && prog[s.id] >= 0.99) {
              finishedOthers++;
            }
          });

          setProgressMap({ ...prog });

          if ((finishedOthers >= Math.max(1, raceList.length - 1) && elapsedSec > 6.5) || elapsedSec >= totalRaceSec) {
            setStage('winner');
            setRaceSecondsLeft(0);
            setSlowestStudent(loser);
            setCalledIds((prev) => (prev.includes(loser.id) ? prev : [...prev, loser.id]));
            if (onPlayVictory) onPlayVictory();
            if (mode === 'single') {
              onPickResult({ single: loser });
            } else {
              const others = students.filter((s) => s.id !== loser.id).sort(() => Math.random() - 0.5);
              const group = [loser, ...others].slice(0, Math.min(students.length, Math.max(1, groupSize)));
              onPickResult({ group });
            }
            return;
          }

          rafRef.current = requestAnimationFrame(tick);
        };

        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      countdownTimerRef.current = window.setTimeout(() => {
        const next = val - 1;
        setCountdownVal(next);
        if (soundEnabled && onPlaySound) onPlaySound(620 + (4 - next) * 90, 0.1, 'triangle');
        stepCountdown(next);
      }, 720);
    };

    stepCountdown(3);
  };

  // Trail coordinates climbing bottom-left (12%, 82%) to hilltop flag (82%, 26%)
  const getTrailPosition = (t: number, laneOffset: number) => {
    const x = 12 + t * 70;
    const y = 83 - Math.pow(t, 1.05) * 57 + (laneOffset - 0.5) * 6.5;
    return { x, y };
  };

  const activeWeather = WEATHER_EVENTS[weatherIdx] ?? WEATHER_EVENTS[0];

  return (
    <div className="relative w-full h-full overflow-y-auto md:overflow-hidden smooth-touch-scroll touch-pan-y bg-sky-200 select-none flex flex-col md:flex-row">
      <img
        src={bgSoldierMarch}
        alt="Đường hành quân lên đỉnh cờ"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
      />

      {/* Real Animated Weather Overlays Matching Video 00:40–00:43 */}
      {stage === 'marching' && weatherIdx === 2 && (
        <div className="absolute inset-0 bg-slate-900/35 pointer-events-none z-10 transition-opacity duration-500" />
      )}

      {/* Left Roster Panel: 2-Column Compact Numbered Grid (Stacks cleanly on top on mobile) */}
      <div className="relative z-20 w-full md:w-56 h-36 md:h-full bg-white/95 border-b md:border-b-0 md:border-r border-emerald-200 p-2.5 flex flex-col justify-between shadow-xl shrink-0">
        <div className="min-h-0 flex flex-col flex-1">
          <div className="text-xs font-black text-emerald-800 pb-1.5 md:pb-2 border-b border-emerald-100 flex items-center justify-between gap-1.5">
            <span className="flex items-center gap-1.5">
              <span>🎖️</span>
              <span>Đội hình hành quân</span>
            </span>
            <span className="md:hidden text-[10px] font-bold text-slate-600">
              Còn {Math.max(0, students.length - calledIds.length)}/{students.length}
            </span>
          </div>
          <div className="mt-1.5 md:mt-2 grid grid-cols-3 md:grid-cols-2 gap-1 overflow-y-auto smooth-touch-scroll touch-pan-y pr-0.5">
            {rosterList.map((st, idx) => {
              const isSlowest = slowestStudent?.id === st.id;
              return (
                <div
                  key={st.id}
                  className={`px-1.5 py-1 rounded-md text-[10px] font-bold flex items-center gap-1 truncate ${
                    isSlowest ? 'bg-amber-400 text-slate-950 font-black' : 'bg-emerald-50 text-slate-800'
                  }`}
                >
                  <span className="w-4 h-4 rounded bg-emerald-600 text-white text-[9px] font-black flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="truncate">{getShortName(st.name)}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="hidden md:block pt-2 border-t border-emerald-100 text-[11px] font-bold text-slate-600">
          Còn {Math.max(0, students.length - calledIds.length)}/{students.length} bạn chưa gọi
        </div>
      </div>

      {/* Right Mountain Trail Arena */}
      <div className="relative z-10 flex-1 min-h-[360px] md:min-h-0 flex flex-col justify-between overflow-hidden">
        {/* Top Countdown Seconds + Weather Status */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 pt-3 z-20">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <div className="bg-amber-400 text-slate-950 rounded-xl px-3 py-1.5 text-xs font-black shadow-lg tabular-nums shrink-0">
              {stage === 'marching' ? `${raceSecondsLeft} giây` : '10 giây'}
            </div>
            <div className="bg-slate-950/85 border border-white/25 text-white rounded-xl px-3 py-1.5 text-xs font-black flex items-center gap-1.5 shadow-lg max-w-full">
              <span className="shrink-0">{stage === 'marching' ? activeWeather.icon : '🚩'}</span>
              <span className="truncate sm:whitespace-normal">
                {stage === 'marching'
                  ? activeWeather.text
                  : 'Cả lớp cùng hành quân — bạn về đích cuối lên bảng nhé!'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMusicOn((v) => !v)}
            className="bg-slate-950/85 hover:bg-slate-900 border border-white/25 text-white rounded-xl px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-lg shrink-0"
          >
            {musicOn ? <Volume2 className="w-3.5 h-3.5 text-amber-300" /> : <Music className="w-3.5 h-3.5 text-slate-300" />}
            <span className="hidden sm:inline">Nhạc hành quân</span>
          </button>
        </div>

        {/* Trail, Obstacles & Soldiers */}
        <div className="relative flex-1 w-full min-h-[240px]">
          {/* Weather 0: Rolling Boulders */}
          {stage === 'marching' && weatherIdx === 0 && (
            <div className="absolute inset-0 pointer-events-none z-25">
              {[0, 1, 2].map((b) => (
                <div
                  key={b}
                  style={{ left: `${36 + b * 20}%`, top: `${42 - b * 10}%`, animationDelay: `${b * 0.55}s` }}
                  className="absolute text-3xl sm:text-4xl vg-boulder-roll"
                >
                  🪨
                </div>
              ))}
            </div>
          )}

          {/* Weather 1: Spinning Swirling Tornadoes (Matches Video 00:41) */}
          {stage === 'marching' && weatherIdx === 1 && (
            <div className="absolute inset-0 pointer-events-none z-25">
              {[0, 1, 2].map((t) => (
                <svg
                  key={t}
                  viewBox="0 0 64 90"
                  style={{ left: `${30 + t * 18}%`, top: `${36 - t * 8}%`, animationDelay: `${t * 0.28}s` }}
                  className="absolute w-16 h-24 sm:w-20 sm:h-28 vg-tornado-spin opacity-85 drop-shadow-xl"
                >
                  <ellipse cx="32" cy="14" rx="26" ry="9" fill="#94a3b8" stroke="#475569" strokeWidth="2" />
                  <ellipse cx="32" cy="30" rx="20" ry="7" fill="#cbd5e1" stroke="#475569" strokeWidth="1.8" />
                  <ellipse cx="32" cy="46" rx="14" ry="5.5" fill="#94a3b8" stroke="#475569" strokeWidth="1.5" />
                  <ellipse cx="32" cy="61" rx="9" ry="4" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
                  <ellipse cx="32" cy="74" rx="4.5" ry="2.5" fill="#64748b" />
                </svg>
              ))}
            </div>
          )}

          {/* Weather 2: Diagonal Falling Rain Streaks (Matches Video 00:42) */}
          {stage === 'marching' && weatherIdx === 2 && (
            <div className="absolute inset-0 pointer-events-none z-25 overflow-hidden">
              {Array.from({ length: 28 }).map((_, r) => (
                <div
                  key={r}
                  style={{
                    left: `${(r * 11) % 100}%`,
                    top: '-10%',
                    animationDelay: `${(r % 5) * 0.14}s`,
                  }}
                  className="absolute w-0.5 h-8 bg-sky-200/80 rounded-full vg-rain-fall"
                />
              ))}
            </div>
          )}

          {/* Marching Chibi Soldiers */}
          {visibleSoldiers.map((st, idx) => {
            const prog = progressMap[st.id] ?? 0;
            const lane = (idx % 3) / 2;
            const pos = getTrailPosition(prog, lane);
            const activeRun = stage === 'marching' && prog < 0.99;
            return (
              <div
                key={st.id}
                style={{ left: `${pos.x}%`, top: `${pos.y}%`, zIndex: Math.round(pos.y) }}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
              >
                <span className="px-2 py-0.5 rounded-md bg-white/95 text-slate-900 text-[10px] sm:text-[11px] font-black shadow border border-emerald-500 mb-0.5 whitespace-nowrap">
                  {getShortName(st.name)}
                </span>
                <ChibiSoldierSvg
                  stridePhase={activeRun ? strideTick + idx * 1.1 : undefined}
                  wobbling={activeRun && (weatherIdx === 1 || weatherIdx === 2)}
                />
              </div>
            );
          })}

          {/* Dramatic 3-2-1 Countdown Overlay */}
          {stage === 'countdown' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/35 z-30 pointer-events-none">
              <div className="text-sm font-black text-amber-300 uppercase tracking-widest mb-1">
                CHUẨN BỊ XUẤT PHÁT
              </div>
              <div className="text-7xl sm:text-8xl font-black text-white drop-shadow-[0_6px_16px_rgba(0,0,0,0.8)] animate-ping">
                {countdownVal}
              </div>
            </div>
          )}

          {/* Winner Banner (Matches Video 00:45) */}
          {stage === 'winner' && slowestStudent && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 w-[90%] max-w-md bg-white/95 border-4 border-emerald-600 rounded-3xl p-5 text-center shadow-2xl animate-in zoom-in-95 space-y-2.5">
              <div className="text-xs font-black text-emerald-700 uppercase tracking-wider">
                🎖️ Mời chiến sĩ lên bảng!
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900">
                {slowestStudent.name}
              </div>
              <p className="text-xs font-bold text-slate-600">
                Bạn về đích cuối cùng nhận nhiệm vụ!
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => buildSquad(calledIds)}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs cursor-pointer shadow"
                >
                  Lượt tiếp theo →
                </button>
                <button
                  type="button"
                  onClick={() => setStage('idle')}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
                >
                  Xong
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Controls */}
        <div className="px-4 pb-3 flex items-center justify-center gap-3 z-20">
          <button
            type="button"
            onClick={handleStartMarch}
            disabled={stage === 'countdown' || stage === 'marching'}
            className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-black text-sm flex items-center gap-2 shadow-xl cursor-pointer active:scale-95 disabled:opacity-60 transition-all border-2 border-white/40"
          >
            <span>🎖️</span>
            <span>{stage === 'marching' ? 'Đang hành quân...' : 'Bắt đầu hành quân!'}</span>
          </button>

          <button
            type="button"
            onClick={() => buildSquad(calledIds)}
            disabled={stage === 'countdown' || stage === 'marching'}
            className="px-5 py-2.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-white/25 text-white font-black text-sm flex items-center gap-2 shadow-xl cursor-pointer active:scale-95 disabled:opacity-50 transition-all"
          >
            <Shuffle className="w-4 h-4 text-amber-300" />
            <span>Đổi đội hình</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// =====================================================================
// GAME 11: LẮC QUẺ ĐẦU XUÂN (TET FORTUNE SHAKE — VIDEO 00:47–00:56)
// =====================================================================
const TET_MELODY: [number, number][] = [
  [523.25, 1], [659.25, 1], [783.99, 1.5], [659.25, 0.5],
  [587.33, 1], [659.25, 1], [523.25, 2],
  [783.99, 1], [880.0, 1], [1046.5, 2],
  [880.0, 1], [783.99, 1], [659.25, 2],
];

const TET_COUPLETS = [
  (name: string) => ({
    line1: 'Ông đồ mài mực đầu năm',
    line2: `${name} ơi, nhớ siêng chăm học bài`,
  }),
  (name: string) => ({
    line1: 'Đầu xuân nắng ấm chan hòa',
    line2: `Mời ${name} lên bảng cả nhà vỗ tay`,
  }),
  (name: string) => ({
    line1: 'Mai vàng nở rộ trước sân',
    line2: `${name} học giỏi góp phần vui xuân`,
  }),
  (name: string) => ({
    line1: 'Đào hồng khoe sắc ngày xuân',
    line2: `Gọi tên ${name} đứng lên nhận quà`,
  }),
];

export const TetFortuneShakeGame: React.FC<CallingGameProps> = ({
  students,
  mode,
  groupSize,
  soundEnabled,
  onPickResult,
  onClearResult,
  onPlaySound,
  onPlayVictory,
}) => {
  const [stage, setStage] = useState<'idle' | 'shaking' | 'popping' | 'revealed'>('idle');
  const [calledIds, setCalledIds] = useState<string[]>([]);
  const [chosenStudent, setChosenStudent] = useState<ClassStudent | null>(null);
  const [coupletIdx, setCoupletIdx] = useState<number>(0);
  const [shakeFrame, setShakeFrame] = useState<number>(0);
  const [musicOn, setMusicOn] = useState<boolean>(false);

  const shakeTimerRef = useRef<number | null>(null);

  useLoopMelody(musicOn, soundEnabled, TET_MELODY, 210, 'triangle');

  useEffect(() => {
    setCalledIds([]);
    setChosenStudent(null);
    setStage('idle');
  }, [students]);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  const handleShakeFortune = useCallback(
    (extraExcludeId?: string) => {
      if (stage === 'shaking' || stage === 'popping' || students.length === 0) return;
      onClearResult?.();
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);

      const nextCalled =
        extraExcludeId && !calledIds.includes(extraExcludeId)
          ? [...calledIds, extraExcludeId]
          : calledIds;
      if (extraExcludeId) setCalledIds(nextCalled);

      setStage('shaking');
      setChosenStudent(null);

      let ticks = 0;
      const rattle = () => {
        ticks++;
        setShakeFrame(ticks);
        if (soundEnabled && onPlaySound) {
          onPlaySound(300 + (ticks % 3) * 140, 0.045, 'square');
        }
        if (ticks < 10) {
          shakeTimerRef.current = window.setTimeout(rattle, 120);
        } else {
          const excludeSet = new Set(nextCalled);
          const { primary, group } = pickRandomStudents(students, mode, groupSize, excludeSet);
          setChosenStudent(primary);
          setCoupletIdx(Math.floor(Math.random() * TET_COUPLETS.length));
          setStage('popping');
          if (soundEnabled && onPlaySound) {
            onPlaySound(880, 0.16, 'triangle');
          }

          shakeTimerRef.current = window.setTimeout(() => {
            setCalledIds((prev) => Array.from(new Set([...prev, ...group.map((g) => g.id)])));
            setStage('revealed');
            if (onPlayVictory) onPlayVictory();
            if (mode === 'single') {
              onPickResult({ single: primary });
            } else {
              onPickResult({ group });
            }
          }, 680);
        }
      };

      rattle();
    },
    [stage, students, calledIds, mode, groupSize, soundEnabled, onPlaySound, onPlayVictory, onPickResult, onClearResult]
  );

  const couplet = chosenStudent ? TET_COUPLETS[coupletIdx](getShortName(chosenStudent.name)) : null;
  const cylinderTilt = stage === 'shaking' ? (shakeFrame % 2 === 0 ? -16 : 16) : 0;

  return (
    <div className="relative w-full h-full overflow-y-auto md:overflow-hidden smooth-touch-scroll touch-pan-y bg-red-950 select-none flex flex-col justify-between gap-2">
      <img
        src={bgTetPavilion}
        alt="Gian nhà Tết lắc quẻ đầu xuân"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/25 pointer-events-none" />

      {/* Drifting Hoa Mai & Hoa Đào Spring Petals */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {Array.from({ length: 16 }).map((_, i) => (
          <span
            key={i}
            style={{
              left: `${(i * 17 + 4) % 96}%`,
              top: '-6%',
              animationDelay: `${(i % 6) * 0.8}s`,
              animationDuration: `${5.5 + (i % 3) * 1.3}s`,
            }}
            className="absolute text-sm sm:text-base vg-petal-fall"
          >
            {i % 2 === 0 ? '🌸' : '🌼'}
          </span>
        ))}
      </div>

      {/* Top Info */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 pt-3 text-xs font-bold text-white shrink-0">
        <div className="bg-red-950/85 border border-amber-300/40 rounded-xl px-3 py-1.5 shadow-md">
          🎋 Còn {Math.max(0, students.length - calledIds.length)} / {students.length} bạn chưa gọi
        </div>

        <button
          type="button"
          onClick={() => setMusicOn((v) => !v)}
          className="bg-red-950/85 hover:bg-red-900 border border-amber-300/40 rounded-xl px-3 py-1.5 flex items-center gap-1.5 cursor-pointer shadow-md"
        >
          {musicOn ? <Volume2 className="w-3.5 h-3.5 text-amber-300" /> : <Music className="w-3.5 h-3.5 text-amber-200" />}
          <span>{musicOn ? 'Đang phát nhạc Xuân' : 'Nhạc Xuân'}</span>
        </button>
      </div>

      {/* Main Tet Courtyard Stage */}
      <div className="relative z-10 flex-1 flex flex-col md:flex-row items-center justify-center md:justify-between gap-3 px-3 sm:px-10 py-2">
        {/* Left: Expressive Ông Đồ + Shaking Bamboo Cylinder + Popping Stick */}
        <div className="relative flex flex-col items-center">
          {/* Popping Golden Fortune Stick (00:49) */}
          {stage === 'popping' && (
            <div className="absolute -top-6 left-14 z-30 vg-stick-pop pointer-events-none">
              <div className="w-3 h-16 rounded-full bg-gradient-to-b from-red-600 via-amber-400 to-yellow-200 border-2 border-white shadow-[0_0_20px_rgba(250,204,21,0.95)]" />
            </div>
          )}

          <svg
            viewBox="0 0 120 165"
            className={`w-32 h-44 sm:w-44 sm:h-60 drop-shadow-2xl overflow-visible ${
              stage === 'shaking' ? '' : 'vg-teacher-sway'
            }`}
          >
            <ellipse cx="60" cy="156" rx="32" ry="6" fill="rgba(0,0,0,0.35)" />
            {/* Blue Traditional Robe */}
            <path d="M30 70 C30 58, 90 58, 90 70 L98 148 L22 148 Z" fill="#1d4ed8" stroke="#fef08a" strokeWidth="2.5" />
            <path d="M44 70 L76 70 L70 112 L50 112 Z" fill="#1e40af" />
            {/* Head & Khăn Đóng */}
            <circle cx="60" cy="42" r="18" fill="#fde68a" />
            <path d="M39 32 C39 17, 81 17, 81 32 Z" fill="#1e3a8a" stroke="#facc15" strokeWidth="2" />
            <rect x="38" y="29" width="44" height="6.5" rx="3" fill="#172554" />
            <path d="M50 40 Q53 37 56 40" stroke="#0f172a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M64 40 Q67 37 70 40" stroke="#0f172a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M48 50 Q60 72 72 50 Q60 58 48 50 Z" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
            {/* Shaking Fortune Cylinder & Sticks */}
            <g transform={`rotate(${cylinderTilt} 82 96)`}>
              <rect x="70" y="76" width="24" height="38" rx="5.5" fill="#dc2626" stroke="#facc15" strokeWidth="2.5" />
              <rect x="74" y={stage === 'shaking' && shakeFrame % 2 === 0 ? 52 : 59} width="4" height="20" rx="1" fill="#fde047" />
              <rect x="80" y={stage === 'shaking' && shakeFrame % 2 === 1 ? 49 : 55} width="4" height="23" rx="1" fill="#fef08a" />
              <rect x="86" y={stage === 'shaking' && shakeFrame % 2 === 0 ? 54 : 61} width="4" height="17" rx="1" fill="#fde047" />
            </g>
          </svg>
        </div>

        {/* Center Unrolling Calligraphy Scroll (Matches Video 00:50–00:55) */}
        <div className="flex-1 flex items-center justify-center px-2">
          {(stage === 'shaking' || stage === 'popping') && (
            <div className="bg-red-900/95 border-4 border-amber-400 rounded-3xl px-8 py-6 text-center text-amber-200 shadow-2xl animate-pulse">
              <div className="text-4xl mb-2">🎋</div>
              <div className="text-lg font-black">
                {stage === 'popping' ? '✨ Quẻ đầu xuân đã nhảy ra!' : 'Ông đồ đang lắc quẻ đầu xuân...'}
              </div>
            </div>
          )}

          {stage === 'revealed' && chosenStudent && couplet && (
            <div className="relative w-full max-w-md flex items-center vg-scroll-unroll">
              {/* Left Wooden Scroll Roller */}
              <div className="w-3.5 h-60 sm:h-68 rounded-full bg-gradient-to-b from-amber-700 via-amber-500 to-amber-800 border-2 border-amber-300 shadow-lg shrink-0" />

              {/* Inner Cream & Gold Scroll Canvas */}
              <div className="flex-1 bg-gradient-to-b from-amber-50 via-yellow-50 to-amber-100 border-y-[10px] border-amber-500 p-4 sm:p-5 text-center shadow-[0_22px_50px_rgba(0,0,0,0.58)]">
                <div className="border-2 border-red-700/45 rounded-2xl p-4 space-y-2.5 bg-white/40">
                  <p className="text-sm sm:text-base font-bold text-red-800 italic">
                    {couplet.line1}
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-slate-800">
                    {couplet.line2}
                  </p>

                  <div className="pt-1">
                    <span className="inline-block px-3.5 py-0.5 rounded-full bg-red-700 text-amber-200 text-[10px] font-black tracking-widest uppercase shadow">
                      QUẺ GỌI
                    </span>
                  </div>

                  <div className="text-3xl sm:text-4xl font-black text-red-700 drop-shadow-xs py-1">
                    {getShortName(chosenStudent.name)}
                  </div>
                  <div className="text-xs font-extrabold text-slate-600">
                    {chosenStudent.name}
                  </div>

                  <div className="flex items-center justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => handleShakeFortune()}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-black text-xs cursor-pointer shadow"
                    >
                      ✨ Tiếp tục
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShakeFortune(chosenStudent.id)}
                      className="px-4 py-2 rounded-xl bg-amber-200 hover:bg-amber-300 text-red-900 font-bold text-xs cursor-pointer"
                    >
                      Bạn vắng
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Wooden Scroll Roller */}
              <div className="w-3.5 h-60 sm:h-68 rounded-full bg-gradient-to-b from-amber-700 via-amber-500 to-amber-800 border-2 border-amber-300 shadow-lg shrink-0" />
            </div>
          )}
        </div>

        {/* Right: Cô Giáo Áo Dài Mint-Teal */}
        <div className="hidden sm:flex flex-col items-center vg-teacher-sway pointer-events-none">
          <svg viewBox="0 0 96 160" className="w-28 h-40 sm:w-36 sm:h-52 drop-shadow-2xl">
            <ellipse cx="48" cy="152" rx="24" ry="5" fill="rgba(0,0,0,0.35)" />
            <path d="M28 64 C28 54, 68 54, 68 64 L76 144 L20 144 Z" fill="#2dd4bf" stroke="#fef08a" strokeWidth="2.2" />
            <path d="M35 64 L61 64 L55 98 L41 98 Z" fill="#14b8a6" />
            <path d="M28 68 L14 52" stroke="#fde68a" strokeWidth="6.5" strokeLinecap="round" />
            <path d="M68 68 L80 54" stroke="#fde68a" strokeWidth="6.5" strokeLinecap="round" />
            <ellipse cx="48" cy="36" rx="20" ry="22" fill="#451a03" />
            <circle cx="48" cy="36" r="14.5" fill="#fde68a" />
            <path d="M33 33 C34 18, 62 18, 63 33 C55 24, 41 24, 33 33 Z" fill="#451a03" />
            <circle cx="43" cy="35" r="2.2" fill="#0f172a" />
            <circle cx="53" cy="35" r="2.2" fill="#0f172a" />
            <circle cx="42.4" cy="34.2" r="0.7" fill="#ffffff" />
            <circle cx="52.4" cy="34.2" r="0.7" fill="#ffffff" />
            <path d="M43 42 Q48 46 53 42" stroke="#be123c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="relative z-20 px-4 pb-3 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => handleShakeFortune()}
          disabled={stage === 'shaking' || stage === 'popping'}
          className="px-7 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-red-600 hover:from-amber-400 hover:to-red-500 text-white font-black text-sm flex items-center gap-2 shadow-xl cursor-pointer active:scale-95 disabled:opacity-60 transition-all border-2 border-amber-200"
        >
          <span>🎋</span>
          <span>{stage === 'shaking' || stage === 'popping' ? 'Đang lắc quẻ...' : 'Lắc quẻ'}</span>
        </button>

        {calledIds.length > 0 && (
          <button
            type="button"
            onClick={() => {
              onClearResult?.();
              setCalledIds([]);
              setChosenStudent(null);
              setStage('idle');
            }}
            className="px-4 py-2.5 rounded-2xl bg-red-950/90 hover:bg-red-900 border border-amber-300/40 text-amber-200 font-black text-xs flex items-center gap-1.5 shadow-xl cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Làm mới danh sách</span>
          </button>
        )}
      </div>
    </div>
  );
};
