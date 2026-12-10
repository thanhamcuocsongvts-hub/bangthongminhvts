import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Swords,
  Shield,
  RotateCcw,
  Trophy,
  Users,
  Bot,
  Shuffle,
  Volume2,
  VolumeX,
  Music,
  UserCheck,
  Search,
  Check,
  X,
  Play,
  Zap,
  Flame,
  Clock,
  Sparkles,
  Crown,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ClassroomGroup, QuizQuestion } from '../types';
import { QuizRichContentRenderer } from './QuizRichContentRenderer';
import { MathFormulaRenderer } from './MathFormulaRenderer';
import { gameSounds } from '../utils/gameSoundEffects';
import arenaStageBg from '../assets/images/esports_arena_stage_1796431335681.jpg';
import crimsonDuelistImg from '../assets/images/fighter_crimson_duelist_1796431335340.jpg';
import azureDuelistImg from '../assets/images/fighter_azure_duelist_1796431336799.jpg';
import goldenValkyrieImg from '../assets/images/fighter_golden_valkyrie_1796642531625.jpg';
import violetArcanistImg from '../assets/images/fighter_violet_arcanist_1796642531828.jpg';
import emeraldBrawlerImg from '../assets/images/fighter_emerald_brawler_1796642531269.jpg';
import solarSamuraiImg from '../assets/images/fighter_solar_samurai_1796642531567.jpg';

export interface KnowledgeFighterGameProps {
  classroom?: ClassroomGroup | null;
  questions: QuizQuestion[];
  voiceEnabled?: boolean;
  readingQId?: string | null;
  onSpeakQuestion?: (q: QuizQuestion) => void;
  onCheerAnswer?: (isCorrect: boolean) => void;
  onAnnounceWinner?: (winnerName?: string) => void;
}

type MatchPhase = 'READY' | 'FIGHTING' | 'VICTORY';
type OpponentMode = 'pvp' | 'ai';

interface FloatingDamage {
  id: string;
  target: 'p1' | 'p2';
  amount: number;
  label?: string;
  isBlock?: boolean;
  isCrit?: boolean;
}

interface FighterStats {
  hp: number;
  maxHp: number;
  trailHp: number;
  combo: number;
  maxCombo: number;
  correctCount: number;
  wrongCount: number;
  damageDealt: number;
  shieldReady: boolean;
  stunnedUntil: number;
  lastHitAt: number;
  qCursor: number;
}

type CutoutBgMode = 'white' | 'black' | 'both_neutral';

interface FighterProfile {
  id: string;
  name: string;
  title: string;
  weapon: string;
  img: string;
  bgMode: CutoutBgMode;
  defaultFacing: 'right' | 'left';
  idleClass: 'kf-idle-stance' | 'kf-idle-stance-alt' | 'kf-idle-levitate';
  accentHex: string;
  glowShadow: string;
  auraBorderClass: string;
  auraBgClass: string;
  badgeClass: string;
}

const FIGHTER_ROSTER: FighterProfile[] = [
  {
    id: 'crimson_duelist',
    name: 'Hỏa Kiếm Sĩ',
    title: 'Kiếm Thánh Đỏ',
    weapon: 'Kiếm Quang Hỏa',
    img: crimsonDuelistImg,
    bgMode: 'white',
    defaultFacing: 'right',
    idleClass: 'kf-idle-stance',
    accentHex: '#f43f5e',
    glowShadow: 'drop-shadow-[0_14px_22px_rgba(244,63,94,0.48)]',
    auraBorderClass: 'border-rose-400/60',
    auraBgClass: 'from-rose-500/35 via-amber-500/20 to-transparent',
    badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
  },
  {
    id: 'azure_duelist',
    name: 'Băng Ảnh Ninja',
    title: 'Sát Thủ Lam',
    weapon: 'Song Đao Băng',
    img: azureDuelistImg,
    bgMode: 'black',
    defaultFacing: 'left',
    idleClass: 'kf-idle-stance-alt',
    accentHex: '#38bdf8',
    glowShadow: 'drop-shadow-[0_14px_22px_rgba(56,189,248,0.48)]',
    auraBorderClass: 'border-sky-400/60',
    auraBgClass: 'from-sky-500/35 via-cyan-400/20 to-transparent',
    badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
  },
  {
    id: 'golden_valkyrie',
    name: 'Thiên Thương Valkyrie',
    title: 'Chiến Thần Vàng',
    weapon: 'Trường Thương Ánh Sáng',
    img: goldenValkyrieImg,
    bgMode: 'white',
    defaultFacing: 'right',
    idleClass: 'kf-idle-levitate',
    accentHex: '#fbbf24',
    glowShadow: 'drop-shadow-[0_14px_22px_rgba(251,191,36,0.5)]',
    auraBorderClass: 'border-amber-400/60',
    auraBgClass: 'from-amber-400/35 via-yellow-300/20 to-transparent',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
  },
  {
    id: 'violet_arcanist',
    name: 'Huyền Pháp Sư',
    title: 'Chúa Tể Ma Thuật',
    weapon: 'Pháp Trượng Tử Tinh',
    img: violetArcanistImg,
    bgMode: 'both_neutral',
    defaultFacing: 'right',
    idleClass: 'kf-idle-levitate',
    accentHex: '#c084fc',
    glowShadow: 'drop-shadow-[0_14px_22px_rgba(192,132,252,0.5)]',
    auraBorderClass: 'border-purple-400/60',
    auraBgClass: 'from-purple-500/35 via-fuchsia-500/20 to-transparent',
    badgeClass: 'bg-purple-500/20 text-purple-200 border-purple-400/40',
  },
  {
    id: 'emerald_brawler',
    name: 'Phong Quyền Vương',
    title: 'Võ Sư Bão Táp',
    weapon: 'Găng Tay Thần Phong',
    img: emeraldBrawlerImg,
    bgMode: 'black',
    defaultFacing: 'right',
    idleClass: 'kf-idle-stance',
    accentHex: '#34d399',
    glowShadow: 'drop-shadow-[0_14px_22px_rgba(52,211,153,0.48)]',
    auraBorderClass: 'border-emerald-400/60',
    auraBgClass: 'from-emerald-500/35 via-teal-400/20 to-transparent',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
  },
  {
    id: 'solar_samurai',
    name: 'Thái Dương Võ Sĩ',
    title: 'Kiếm Khách Hoàng Kim',
    weapon: 'Thái Đao Mặt Trời',
    img: solarSamuraiImg,
    bgMode: 'black',
    defaultFacing: 'left',
    idleClass: 'kf-idle-stance-alt',
    accentHex: '#fb923c',
    glowShadow: 'drop-shadow-[0_14px_22px_rgba(251,146,60,0.5)]',
    auraBorderClass: 'border-orange-400/60',
    auraBgClass: 'from-orange-500/35 via-amber-400/20 to-transparent',
    badgeClass: 'bg-orange-500/20 text-orange-200 border-orange-400/40',
  },
];

interface ImpactEffectState {
  id: string;
  side: 'p1' | 'p2';
  type: 'hit' | 'crit' | 'block';
}

const AMBIENT_EMBERS = [
  { left: '8%', delay: '0s', dur: '3.2s', dx: '18px', side: 'left' },
  { left: '16%', delay: '1.1s', dur: '3.9s', dx: '-14px', side: 'left' },
  { left: '25%', delay: '0.5s', dur: '3.4s', dx: '22px', side: 'left' },
  { left: '34%', delay: '2.0s', dur: '4.1s', dx: '-10px', side: 'left' },
  { left: '42%', delay: '0.8s', dur: '3.7s', dx: '12px', side: 'left' },
  { left: '48%', delay: '1.7s', dur: '3.5s', dx: '-16px', side: 'left' },
  { left: '54%', delay: '0.4s', dur: '3.6s', dx: '16px', side: 'right' },
  { left: '62%', delay: '1.5s', dur: '4.0s', dx: '-18px', side: 'right' },
  { left: '70%', delay: '0.9s', dur: '3.3s', dx: '14px', side: 'right' },
  { left: '79%', delay: '2.2s', dur: '3.8s', dx: '-20px', side: 'right' },
  { left: '86%', delay: '0.2s', dur: '3.4s', dx: '12px', side: 'right' },
  { left: '93%', delay: '1.4s', dur: '3.9s', dx: '-14px', side: 'right' },
];

const DEFAULT_MAX_HP = 1000;
const DEFAULT_ROUND_TIME = 90;
const CUTOUT_CACHE = new Map<string, string>();

/**
 * Flood-fills solid outer white/black/neutral backdrop to transparent PNG data URL
 * so anime fighters stand cleanly on the esports arena stage without boxes.
 */
function useChromaCutoutSrc(src: string, bgMode: CutoutBgMode): string {
  const cacheKey = `${src}::${bgMode}`;
  const [cutoutSrc, setCutoutSrc] = useState<string>(() => CUTOUT_CACHE.get(cacheKey) || src);

  useEffect(() => {
    const cached = CUTOUT_CACHE.get(cacheKey);
    if (cached) {
      setCutoutSrc(cached);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) return;

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;
        const visited = new Uint8Array(w * h);

        const isBgPixel = (idx: number): boolean => {
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const chroma = max - min;
          if (bgMode === 'white') {
            return min > 230 && chroma < 28;
          }
          if (bgMode === 'black') {
            return max < 26 && chroma < 22;
          }
          // both_neutral: remove both edge-connected white halos & flat dark/black edge blocks
          // while preserving rich saturated purples/violets
          return (min > 226 && chroma < 30) || (max < 36 && chroma < 16);
        };

        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const pushPixel = (px: number, py: number) => {
          const p = py * w + px;
          if (visited[p]) return;
          if (isBgPixel(p * 4)) {
            visited[p] = 1;
            queue[tail++] = p;
          }
        };

        for (let x = 0; x < w; x++) {
          pushPixel(x, 0);
          pushPixel(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          pushPixel(0, y);
          pushPixel(w - 1, y);
        }

        while (head < tail) {
          const p = queue[head++];
          const px = p % w;
          const py = (p / w) | 0;
          data[p * 4 + 3] = 0;

          if (px > 0) pushPixel(px - 1, py);
          if (px < w - 1) pushPixel(px + 1, py);
          if (py > 0) pushPixel(px, py - 1);
          if (py < h - 1) pushPixel(px, py + 1);
        }

        // Soften 1px fringe around transparent boundary
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const p = y * w + x;
            if (visited[p]) continue;
            const hasRemovedNeighbor =
              visited[p - 1] || visited[p + 1] || visited[p - w] || visited[p + w];
            if (hasRemovedNeighbor) {
              const i = p * 4;
              const r = data[i];
              const g = data[i + 1];
              const b = data[i + 2];
              const max = Math.max(r, g, b);
              const min = Math.min(r, g, b);
              if ((bgMode === 'white' || bgMode === 'both_neutral') && min > 202 && max - min < 32) {
                data[i + 3] = Math.round(data[i + 3] * 0.35);
              } else if ((bgMode === 'black' || bgMode === 'both_neutral') && max < 44 && max - min < 22) {
                data[i + 3] = Math.round(data[i + 3] * 0.35);
              }
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        const url = canvas.toDataURL('image/png');
        CUTOUT_CACHE.set(cacheKey, url);
        if (!cancelled) setCutoutSrc(url);
      } catch {
        // Safe fallback to original asset
      }
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src, bgMode, cacheKey]);

  return cutoutSrc;
}

const HeroCutoutImg: React.FC<{
  hero: FighterProfile;
  alt: string;
  className?: string;
}> = ({ hero, alt, className = '' }) => {
  const processedSrc = useChromaCutoutSrc(hero.img, hero.bgMode);
  return (
    <img
      src={processedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
    />
  );
};

const ArticulatedFighterRig: React.FC<{
  src: string;
  alt: string;
  hero: FighterProfile;
  facingFlip: boolean;
  isAttacking: boolean;
  isHurt: boolean;
  isStunned: boolean;
}> = ({ src, alt, hero, facingFlip, isAttacking, isHurt, isStunned }) => {
  const rigStateClass = isAttacking
    ? 'kf-rig-attacking'
    : isHurt
    ? 'kf-rig-hurt'
    : isStunned
    ? 'kf-rig-stunned'
    : hero.idleClass === 'kf-idle-levitate'
    ? 'kf-rig-levitate'
    : hero.idleClass === 'kf-idle-stance-alt'
    ? 'kf-rig-alt'
    : '';

  return (
    <div className={facingFlip ? '-scale-x-100' : ''}>
      <div className={`relative inline-block select-none ${rigStateClass}`}>
        {/* Invisible sizer keeps exact container aspect ratio across all 6 heroes */}
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          className="h-[155px] sm:h-[200px] w-auto opacity-0 pointer-events-none select-none"
        />

        {/* Dash speed afterimage ghost trail during attack rush */}
        {isAttacking && (
          <img
            src={src}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className={`kf-afterimage absolute inset-0 w-full h-full object-contain pointer-events-none select-none brightness-125 ${hero.glowShadow}`}
            style={{ '--kf-ghost-dx': '-58px' } as React.CSSProperties}
          />
        )}

        {/* Lower Body: Hips, Knees & Footwork Weight-Shift */}
        <img
          src={src}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className={`kf-rig-lower-slice absolute inset-0 w-full h-full object-contain pointer-events-none select-none ${hero.glowShadow}`}
        />

        {/* Upper Body: Torso, Arms, Shoulders & Weapon Slash Motion */}
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          className={`kf-rig-upper-slice absolute inset-0 w-full h-full object-contain pointer-events-none select-none ${hero.glowShadow}`}
        />
      </div>
    </div>
  );
};

function buildShuffledIndices(len: number, offset: number): number[] {
  const arr = Array.from({ length: len }, (_, i) => (i + offset) % len);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function createInitialStats(): FighterStats {
  return {
    hp: DEFAULT_MAX_HP,
    maxHp: DEFAULT_MAX_HP,
    trailHp: DEFAULT_MAX_HP,
    combo: 0,
    maxCombo: 0,
    correctCount: 0,
    wrongCount: 0,
    damageDealt: 0,
    shieldReady: false,
    stunnedUntil: 0,
    lastHitAt: 0,
    qCursor: 0,
  };
}

export const KnowledgeFighterGame: React.FC<KnowledgeFighterGameProps> = ({
  classroom,
  questions,
  readingQId,
  onSpeakQuestion,
  onAnnounceWinner,
}) => {
  const [p1HeroId, setP1HeroId] = useState<string>('crimson_duelist');
  const [p2HeroId, setP2HeroId] = useState<string>('azure_duelist');

  const p1Hero = useMemo(
    () => FIGHTER_ROSTER.find((h) => h.id === p1HeroId) || FIGHTER_ROSTER[0],
    [p1HeroId]
  );
  const p2Hero = useMemo(
    () => FIGHTER_ROSTER.find((h) => h.id === p2HeroId) || FIGHTER_ROSTER[1],
    [p2HeroId]
  );

  const p1SpriteSrc = useChromaCutoutSrc(p1Hero.img, p1Hero.bgMode);
  const p2SpriteSrc = useChromaCutoutSrc(p2Hero.img, p2Hero.bgMode);

  const safeQuestions = useMemo(
    () => (questions && questions.length > 0 ? questions : []),
    [questions]
  );

  const studentList = useMemo(
    () => (classroom?.students && classroom.students.length > 0 ? classroom.students : []),
    [classroom?.students]
  );

  const [phase, setPhase] = useState<MatchPhase>('READY');
  const [opponentMode, setOpponentMode] = useState<OpponentMode>('pvp');
  const [roundSeconds, setRoundSeconds] = useState<number>(DEFAULT_ROUND_TIME);
  const [timeLeft, setTimeLeft] = useState<number>(DEFAULT_ROUND_TIME);
  const [p1Name, setP1Name] = useState<string>('Học sinh 1 · Đỏ');
  const [p2Name, setP2Name] = useState<string>('Học sinh 2 · Lam');

  const [p1Stats, setP1Stats] = useState<FighterStats>(createInitialStats);
  const [p2Stats, setP2Stats] = useState<FighterStats>(createInitialStats);

  // Independent question order per player so P1 & P2 tackle distinct prompts simultaneously
  const [p1Order, setP1Order] = useState<number[]>(() =>
    buildShuffledIndices(Math.max(1, safeQuestions.length), 0)
  );
  const [p2Order, setP2Order] = useState<number[]>(() =>
    buildShuffledIndices(Math.max(1, safeQuestions.length), Math.floor(safeQuestions.length / 2))
  );

  const [p1Feedback, setP1Feedback] = useState<{ optKey: string; isCorrect: boolean } | null>(null);
  const [p2Feedback, setP2Feedback] = useState<{ optKey: string; isCorrect: boolean } | null>(null);
  const [attackerAnim, setAttackerAnim] = useState<'p1' | 'p2' | null>(null);
  const [hurtAnim, setHurtAnim] = useState<'p1' | 'p2' | null>(null);
  const [blockAnim, setBlockAnim] = useState<'p1' | 'p2' | null>(null);
  const [centerBanner, setCenterBanner] = useState<{
    title: string;
    sub?: string;
    tone: 'neutral' | 'crimson' | 'azure' | 'ko';
  } | null>(null);
  const [damages, setDamages] = useState<FloatingDamage[]>([]);
  const [winnerSide, setWinnerSide] = useState<'p1' | 'p2' | 'draw' | null>(null);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [bgmEnabled, setBgmEnabled] = useState<boolean>(true);
  const [playedStudents, setPlayedStudents] = useState<string[]>([]);
  const [prioritizeUnplayed, setPrioritizeUnplayed] = useState<boolean>(true);
  const [isSpinningStudents, setIsSpinningStudents] = useState<boolean>(false);
  const [showFighterModal, setShowFighterModal] = useState<boolean>(false);
  const [assignTarget, setAssignTarget] = useState<'p1' | 'p2'>('p1');
  const [studentSearchQuery, setStudentSearchQuery] = useState<string>('');
  const [showHeroModal, setShowHeroModal] = useState<boolean>(false);
  const [heroAssignTarget, setHeroAssignTarget] = useState<'p1' | 'p2'>('p1');
  const [shakeKey, setShakeKey] = useState<number>(0);
  const [impactEffect, setImpactEffect] = useState<ImpactEffectState | null>(null);

  const p1StatsRef = useRef(p1Stats);
  const p2StatsRef = useRef(p2Stats);
  const matchIdRef = useRef<number>(0);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rouletteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  p1StatsRef.current = p1Stats;
  p2StatsRef.current = p2Stats;

  // Auto-assign top 2 student names when classroom loads and names are default
  useEffect(() => {
    if (studentList.length >= 2) {
      setP1Name((prev) => (prev.startsWith('Học sinh 1') ? studentList[0].name : prev));
      setP2Name((prev) =>
        opponentMode === 'ai'
          ? 'Bot AI · Lam'
          : prev.startsWith('Học sinh 2') || prev === 'Bot AI · Lam'
          ? studentList[1].name
          : prev
      );
    } else if (opponentMode === 'ai') {
      setP2Name('Bot AI · Lam');
    }
  }, [studentList, opponentMode]);

  // Re-build question queues if questions array changes
  useEffect(() => {
    const len = Math.max(1, safeQuestions.length);
    setP1Order(buildShuffledIndices(len, 0));
    setP2Order(buildShuffledIndices(len, Math.floor(len / 2)));
  }, [safeQuestions]);

  // Stun cooldown tick
  useEffect(() => {
    if (phase !== 'FIGHTING') return;
    const timer = setInterval(() => {
      setNowTick(Date.now());
    }, 350);
    return () => clearInterval(timer);
  }, [phase]);

  // Notice timeLeft runs twice per second if decremented in 500ms tick — let's separate 1s timer cleanly!
  useEffect(() => {
    if (phase !== 'FIGHTING') return;
    setTimeLeft(roundSeconds);
    const secTimer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(secTimer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(secTimer);
  }, [phase, roundSeconds]);

  // Handle time-over victory resolution
  useEffect(() => {
    if (phase === 'FIGHTING' && timeLeft === 0) {
      const hp1 = p1StatsRef.current.hp;
      const hp2 = p2StatsRef.current.hp;
      const result: 'p1' | 'p2' | 'draw' = hp1 > hp2 ? 'p1' : hp2 > hp1 ? 'p2' : 'draw';
      finishMatch(result, 'HẾT GIỜ!');
    }
  }, [phase, timeLeft]);

  // Delayed trailing HP drain effect (authentic fighting game bar)
  useEffect(() => {
    const t = setTimeout(() => {
      setP1Stats((prev) => (prev.trailHp !== prev.hp ? { ...prev, trailHp: prev.hp } : prev));
      setP2Stats((prev) => (prev.trailHp !== prev.hp ? { ...prev, trailHp: prev.hp } : prev));
    }, 360);
    return () => clearTimeout(t);
  }, [p1Stats.hp, p2Stats.hp]);

  // Battle Background Music lifecycle (exciting esports loop during active combat)
  useEffect(() => {
    if (phase === 'FIGHTING' && bgmEnabled && !gameSounds.getMuted()) {
      gameSounds.startBattleMusic();
    } else {
      gameSounds.stopBattleMusic();
    }
  }, [phase, bgmEnabled]);

  // Global cleanup on component unmount
  useEffect(() => {
    return () => {
      gameSounds.stopBattleMusic();
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      if (rouletteTimerRef.current) clearTimeout(rouletteTimerRef.current);
    };
  }, []);

  // Reset played tracking if classroom roster changes
  useEffect(() => {
    setPlayedStudents([]);
  }, [classroom?.id]);

  const showTemporaryBanner = (
    banner: { title: string; sub?: string; tone: 'neutral' | 'crimson' | 'azure' | 'ko' },
    durationMs: number
  ) => {
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    setCenterBanner(banner);
    bannerTimerRef.current = setTimeout(() => {
      setCenterBanner(null);
      bannerTimerRef.current = null;
    }, durationMs);
  };

  const finishMatch = (winner: 'p1' | 'p2' | 'draw', bannerTitle: string = 'K.O.!') => {
    if (bannerTimerRef.current) {
      clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = null;
    }
    gameSounds.stopBattleMusic();
    setWinnerSide(winner);
    setPhase('VICTORY');
    setCenterBanner({ title: bannerTitle, sub: 'MATCH OVER', tone: 'ko' });
    gameSounds.playKOExplosion();

    const winName = winner === 'p1' ? p1Name : winner === 'p2' ? p2Name : 'Hòa nhau';
    if (winner !== 'draw') {
      onAnnounceWinner?.(winName);
      confetti({
        particleCount: 140,
        spread: 95,
        origin: { y: 0.55 },
      });
    }
  };

  const pushFloatingDamage = (item: Omit<FloatingDamage, 'id'>) => {
    const id = `dmg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setDamages((prev) => [...prev.slice(-6), { ...item, id }]);
    setTimeout(() => {
      setDamages((prev) => prev.filter((d) => d.id !== id));
    }, 900);
  };

  const recordMatchParticipants = (name1: string, name2: string) => {
    if (studentList.length === 0) return;
    const validNames = new Set(studentList.map((s) => s.name));
    setPlayedStudents((prev) => {
      const next = new Set(prev);
      if (validNames.has(name1)) next.add(name1);
      if (opponentMode === 'pvp' && validNames.has(name2)) next.add(name2);
      return Array.from(next);
    });
  };

  const handleStartFight = () => {
    if (isSpinningStudents && rouletteTimerRef.current) {
      clearTimeout(rouletteTimerRef.current);
      rouletteTimerRef.current = null;
      setIsSpinningStudents(false);
    }
    setShowFighterModal(false);
    setShowHeroModal(false);
    matchIdRef.current += 1;
    const len = Math.max(1, safeQuestions.length);
    setP1Stats(createInitialStats());
    setP2Stats(createInitialStats());
    setP1Order(buildShuffledIndices(len, 0));
    setP2Order(buildShuffledIndices(len, Math.floor(len / 2)));
    setP1Feedback(null);
    setP2Feedback(null);
    setAttackerAnim(null);
    setHurtAnim(null);
    setBlockAnim(null);
    setImpactEffect(null);
    setShakeKey(0);
    setWinnerSide(null);
    setDamages([]);
    setTimeLeft(roundSeconds);
    recordMatchParticipants(p1Name, p2Name);
    setPhase('FIGHTING');
    gameSounds.playFightStart();
    if (bgmEnabled && !gameSounds.getMuted()) {
      gameSounds.startBattleMusic();
    }
    showTemporaryBanner({ title: 'FIGHT!', sub: 'ĐỐI KHÁNG BẮT ĐẦU', tone: 'neutral' }, 1100);
  };

  const handleSelectHero = (heroId: string) => {
    if (heroAssignTarget === 'p1') {
      setP1HeroId(heroId);
      setHeroAssignTarget('p2');
    } else {
      setP2HeroId(heroId);
      setHeroAssignTarget('p1');
    }
    gameSounds.playCardFlip();
  };

  const handleRandomizeHeroes = () => {
    const shuffled = [...FIGHTER_ROSTER].sort(() => Math.random() - 0.5);
    if (shuffled.length >= 2) {
      setP1HeroId(shuffled[0].id);
      setP2HeroId(shuffled[1].id);
      gameSounds.playCorrectChime();
    }
  };

  const pickRandomCandidates = (count: 1 | 2, excludeNames: string[] = []): string[] => {
    if (studentList.length === 0) return [];
    const excludeSet = new Set(excludeNames);
    const playedSet = new Set(playedStudents);

    let pool = studentList.filter((s) => !excludeSet.has(s.name));
    if (pool.length < count) {
      pool = [...studentList];
    }

    if (prioritizeUnplayed) {
      const unplayedPool = pool.filter((s) => !playedSet.has(s.name));
      if (unplayedPool.length >= count) {
        pool = unplayedPool;
      } else if (unplayedPool.length > 0 && count === 2) {
        // Combine remaining unplayed with another distinct classmate
        const first = unplayedPool[Math.floor(Math.random() * unplayedPool.length)];
        const rest = pool.filter((s) => s.name !== first.name);
        const second = rest[Math.floor(Math.random() * rest.length)] || first;
        return [first.name, second.name];
      } else if (unplayedPool.length === 0 && studentList.length >= count) {
        // Full rotation finished — allow cycling fresh again
        setPlayedStudents([]);
      }
    }

    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, count).map((s) => s.name);
  };

  const handleRouletteSelectStudents = (target: 'both' | 'p1' | 'p2' = 'both', resetToReady = false) => {
    if (phase === 'FIGHTING' && !resetToReady) return;
    if (studentList.length === 0) return;

    if (resetToReady) {
      setPhase('READY');
      setWinnerSide(null);
      setP1Stats(createInitialStats());
      setP2Stats(createInitialStats());
    }

    if (rouletteTimerRef.current) {
      clearTimeout(rouletteTimerRef.current);
      rouletteTimerRef.current = null;
    }

    const effectiveTarget = opponentMode === 'ai' ? 'p1' : target;
    let finalP1 = p1Name;
    let finalP2 = p2Name;

    if (effectiveTarget === 'both' && studentList.length >= 2) {
      const [pick1, pick2] = pickRandomCandidates(2);
      finalP1 = pick1 || studentList[0].name;
      finalP2 = pick2 || studentList[1].name;
    } else if (effectiveTarget === 'p1') {
      const [pick1] = pickRandomCandidates(1, opponentMode === 'pvp' ? [p2Name] : []);
      finalP1 = pick1 || studentList[0].name;
    } else if (effectiveTarget === 'p2' && opponentMode === 'pvp') {
      const [pick2] = pickRandomCandidates(1, [p1Name]);
      finalP2 = pick2 || studentList[Math.min(1, studentList.length - 1)].name;
    }

    setIsSpinningStudents(true);
    const totalSteps = 12;
    let step = 0;

    const tickRoll = () => {
      step += 1;
      if (step < totalSteps) {
        const rand1 = studentList[Math.floor(Math.random() * studentList.length)].name;
        const rand2 = studentList[Math.floor(Math.random() * studentList.length)].name;
        if (effectiveTarget === 'both' || effectiveTarget === 'p1') setP1Name(rand1);
        if ((effectiveTarget === 'both' || effectiveTarget === 'p2') && opponentMode === 'pvp') {
          setP2Name(rand2 !== rand1 || studentList.length === 1 ? rand2 : studentList[0].name);
        }
        gameSounds.playWheelTick();
        const delay = 45 + step * 10;
        rouletteTimerRef.current = setTimeout(tickRoll, delay);
      } else {
        setP1Name(finalP1);
        if (opponentMode === 'pvp') {
          setP2Name(finalP2);
        }
        setIsSpinningStudents(false);
        rouletteTimerRef.current = null;
        gameSounds.playCorrectChime();
        showTemporaryBanner(
          {
            title: effectiveTarget === 'both' ? 'CẶP ĐẤU MỚI!' : 'ĐẤU THỦ MỚI!',
            sub: opponentMode === 'pvp' ? `${finalP1}  VS  ${finalP2}` : `${finalP1}  VS  Bot AI`,
            tone: 'neutral',
          },
          1500
        );
      }
    };

    tickRoll();
  };

  const handleAssignStudentManual = (studentName: string) => {
    if (opponentMode === 'ai') {
      setP1Name(studentName);
      gameSounds.playCardFlip();
      return;
    }

    if (assignTarget === 'p1') {
      if (p2Name === studentName && studentList.length >= 2) {
        // Swap cleanly if picking the same classmate already in P2
        setP2Name(p1Name);
      }
      setP1Name(studentName);
      setAssignTarget('p2');
    } else {
      if (p1Name === studentName && studentList.length >= 2) {
        setP1Name(p2Name);
      }
      setP2Name(studentName);
      setAssignTarget('p1');
    }
    gameSounds.playCardFlip();
  };

  const executePlayerAnswer = (side: 'p1' | 'p2', optKey: string) => {
    if (phase !== 'FIGHTING' || safeQuestions.length === 0) return;

    const myStats = side === 'p1' ? p1StatsRef.current : p2StatsRef.current;
    const oppStats = side === 'p1' ? p2StatsRef.current : p1StatsRef.current;
    const order = side === 'p1' ? p1Order : p2Order;
    const feedback = side === 'p1' ? p1Feedback : p2Feedback;

    const now = Date.now();
    if (feedback || now < myStats.stunnedUntil) return;

    const qIdx = order[myStats.qCursor % order.length] ?? 0;
    const currentQ = safeQuestions[qIdx % safeQuestions.length];
    if (!currentQ) return;

    const matchEpoch = matchIdRef.current;
    const isCorrect = optKey === currentQ.correctAnswer;
    const setFeedback = side === 'p1' ? setP1Feedback : setP2Feedback;
    const setMyStats = side === 'p1' ? setP1Stats : setP2Stats;
    const setOppStats = side === 'p1' ? setP2Stats : setP1Stats;
    const oppSide: 'p1' | 'p2' = side === 'p1' ? 'p2' : 'p1';

    setFeedback({ optKey, isCorrect });

    if (isCorrect) {
      const nextCombo = myStats.combo + 1;
      const baseDmg = nextCombo >= 3 ? 220 : nextCombo === 2 ? 150 : 100;
      const blocked = oppStats.shieldReady;
      const finalDmg = blocked ? Math.round(baseDmg * 0.5) : baseDmg;
      const isCrit = nextCombo >= 3 && !blocked;
      const newOppHp = Math.max(0, oppStats.hp - finalDmg);

      // Step 1 (0ms): Attacker dashes across the arena face-to-face with the opponent
      setAttackerAnim(side);

      // Commit my streak & shield immediately so rapid sequential answers stay responsive
      setMyStats((prev) => ({
        ...prev,
        combo: nextCombo,
        maxCombo: Math.max(prev.maxCombo, nextCombo),
        correctCount: prev.correctCount + 1,
        damageDealt: prev.damageDealt + finalDmg,
        // Answering 2 in a row charges defensive shield for next incoming strike
        shieldReady: nextCombo >= 2 ? true : prev.shieldReady,
      }));

      // Step 2 (145ms): Contact moment — strike impact, shockwave, knockback & damage popup
      setTimeout(() => {
        if (matchIdRef.current !== matchEpoch) return;

        if (blocked) {
          gameSounds.playBlockShield();
          setBlockAnim(oppSide);
          setTimeout(() => {
            if (matchIdRef.current === matchEpoch) setBlockAnim(null);
          }, 480);
        } else {
          gameSounds.playSwordStrike(nextCombo);
        }

        setHurtAnim(oppSide);
        setShakeKey((k) => k + 1);
        const vfxId = `vfx_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
        setImpactEffect({
          id: vfxId,
          side: oppSide,
          type: blocked ? 'block' : isCrit ? 'crit' : 'hit',
        });

        pushFloatingDamage({
          target: oppSide,
          amount: finalDmg,
          label: blocked ? 'BLOCK!' : isCrit ? `${nextCombo}-HIT CRIT!` : nextCombo >= 2 ? `${nextCombo}-HIT` : undefined,
          isBlock: blocked,
          isCrit,
        });

        if (blocked) {
          showTemporaryBanner(
            {
              title: 'BLOCK',
              sub: `${oppSide === 'p1' ? p1Name : p2Name} ĐỠ ĐÒN (-50%)`,
              tone: oppSide === 'p1' ? 'crimson' : 'azure',
            },
            850
          );
        } else if (nextCombo >= 2) {
          showTemporaryBanner(
            {
              title: nextCombo >= 3 ? `COMBO ${nextCombo}-HIT` : '2-HIT',
              sub: `${side === 'p1' ? p1Name : p2Name} · TẤN CÔNG LIÊN HOÀN`,
              tone: side === 'p1' ? 'crimson' : 'azure',
            },
            850
          );
        }

        setOppStats((prev) => ({
          ...prev,
          hp: Math.max(0, prev.hp - finalDmg),
          shieldReady: blocked ? false : prev.shieldReady,
          lastHitAt: now,
        }));

        setTimeout(() => {
          if (matchIdRef.current === matchEpoch) {
            setHurtAnim(null);
            setImpactEffect((prev) => (prev?.id === vfxId ? null : prev));
          }
        }, 380);

        if (newOppHp <= 0) {
          finishMatch(side, 'K.O.!');
        }
      }, 145);

      // Step 3 (470ms): Attacker leaps back smoothly to combat stance
      setTimeout(() => {
        if (matchIdRef.current === matchEpoch) {
          setAttackerAnim(null);
        }
      }, 470);

      setTimeout(() => {
        if (matchIdRef.current !== matchEpoch) return;
        setFeedback(null);
        if (newOppHp > 0) {
          setMyStats((prev) => ({ ...prev, qCursor: prev.qCursor + 1 }));
        }
      }, 320);
    } else {
      gameSounds.playWrongBuzz();
      setMyStats((prev) => ({
        ...prev,
        combo: 0,
        wrongCount: prev.wrongCount + 1,
        shieldReady: false,
        stunnedUntil: Date.now() + 1100,
      }));
      setTimeout(() => {
        if (matchIdRef.current !== matchEpoch) return;
        setFeedback(null);
        setMyStats((prev) => ({ ...prev, qCursor: prev.qCursor + 1 }));
      }, 650);
    }
  };

  // AI Bot automated opponent loop when opponentMode === 'ai'
  useEffect(() => {
    if (phase !== 'FIGHTING' || opponentMode !== 'ai' || safeQuestions.length === 0) return;

    const thinkDelay = 2200 + Math.random() * 1400;
    const timer = setTimeout(() => {
      const stats = p2StatsRef.current;
      const qIdx = p2Order[stats.qCursor % p2Order.length] ?? 0;
      const q = safeQuestions[qIdx % safeQuestions.length];
      if (!q || !q.options || q.options.length === 0) return;

      // Bot has ~72% accuracy so students feel challenged but can beat it with speed & streaks
      const hitsCorrect = Math.random() < 0.72;
      if (hitsCorrect) {
        executePlayerAnswer('p2', q.correctAnswer);
      } else {
        const wrongOpts = q.options.filter((o) => o.key !== q.correctAnswer);
        const pick = wrongOpts[Math.floor(Math.random() * wrongOpts.length)] || q.options[0];
        executePlayerAnswer('p2', pick.key);
      }
    }, thinkDelay);

    return () => clearTimeout(timer);
  }, [phase, opponentMode, p2Stats.qCursor, p2Order, safeQuestions]);

  // Reset stunned visual state after stun expires
  const p1Stunned = phase === 'FIGHTING' && nowTick < p1Stats.stunnedUntil;
  const p2Stunned = phase === 'FIGHTING' && nowTick < p2Stats.stunnedUntil;

  useEffect(() => {
    if (!p1Stunned && !p2Stunned) return;
    const t = setTimeout(() => setNowTick(Date.now()), 200);
    return () => clearTimeout(t);
  }, [p1Stunned, p2Stunned, nowTick]);

  const p1Question = safeQuestions[(p1Order[p1Stats.qCursor % p1Order.length] ?? 0) % Math.max(1, safeQuestions.length)];
  const p2Question = safeQuestions[(p2Order[p2Stats.qCursor % p2Order.length] ?? 0) % Math.max(1, safeQuestions.length)];

  const p1HpPct = Math.max(0, Math.min(100, (p1Stats.hp / p1Stats.maxHp) * 100));
  const p1TrailPct = Math.max(p1HpPct, Math.min(100, (p1Stats.trailHp / p1Stats.maxHp) * 100));
  const p2HpPct = Math.max(0, Math.min(100, (p2Stats.hp / p2Stats.maxHp) * 100));
  const p2TrailPct = Math.max(p2HpPct, Math.min(100, (p2Stats.trailHp / p2Stats.maxHp) * 100));

  const renderFighterPanel = (side: 'p1' | 'p2') => {
    const isP1 = side === 'p1';
    const stats = isP1 ? p1Stats : p2Stats;
    const q = isP1 ? p1Question : p2Question;
    const feedback = isP1 ? p1Feedback : p2Feedback;
    const stunned = isP1 ? p1Stunned : p2Stunned;
    const isBot = !isP1 && opponentMode === 'ai';
    const playerName = isP1 ? p1Name : p2Name;

    return (
      <div
        className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col gap-3 transition-colors ${
          isP1
            ? 'bg-slate-900/95 border-rose-500/35'
            : 'bg-slate-900/95 border-sky-500/35'
        }`}
      >
        {/* Panel Header */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`px-2 py-0.5 rounded-md font-mono font-black text-xs shrink-0 ${
                isP1 ? 'bg-rose-600 text-white' : 'bg-sky-600 text-white'
              }`}
            >
              {isP1 ? 'P1' : isBot ? 'BOT' : 'P2'}
            </span>
            <span className="font-bold text-sm text-white truncate">{playerName}</span>
          </div>

          <div className="flex items-center gap-2 text-xs shrink-0 tabular-nums font-mono">
            {stats.combo >= 2 && (
              <span
                className={`font-black flex items-center gap-1 ${
                  isP1 ? 'text-amber-300' : 'text-cyan-300'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                {stats.combo}x
              </span>
            )}
            {stats.shieldReady && (
              <span className="text-sky-300 font-bold flex items-center gap-1" title="Khiên đỡ đòn sẵn sàng (-50% sát thương nhận vào)">
                <Shield className="w-3.5 h-3.5" />
                Khiên
              </span>
            )}
            <span className="text-slate-400">
              Câu {(stats.qCursor % Math.max(1, safeQuestions.length)) + 1}/{safeQuestions.length}
            </span>
            {isP1 && q && onSpeakQuestion && (
              <button
                type="button"
                onClick={() => onSpeakQuestion(q)}
                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                  readingQId === q.id
                    ? 'bg-rose-600 border-rose-400 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                }`}
                title="Đọc câu hỏi"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Question Prompt */}
        {q ? (
          <>
            <div className="min-h-[72px] sm:min-h-[82px] flex items-center justify-between gap-2 px-1">
              <div className="text-sm sm:text-base font-bold text-white leading-snug w-full">
                <QuizRichContentRenderer
                  content={q.question}
                  imageUrl={q.imageUrl}
                  imageCaption={q.imageCaption}
                  diagramType={q.diagramType}
                  diagramData={q.diagramData}
                  textClassName="text-white"
                />
              </div>
            </div>

            {/* 4 Touch Answer Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 relative">
              {stunned && (
                <div className="absolute inset-0 z-10 rounded-xl bg-rose-950/80 backdrop-blur-[2px] border border-rose-500/60 flex items-center justify-center text-rose-200 font-black text-sm">
                  Choáng 1s — Đợi hồi chiêu...
                </div>
              )}

              {isBot && phase === 'FIGHTING' && (
                <div className="absolute top-1 right-1 z-10 text-[11px] font-mono text-sky-300 px-2 py-0.5 bg-slate-950/85 rounded-md border border-sky-500/30">
                  Bot đang giải...
                </div>
              )}

              {q.options.map((opt) => {
                const isChosen = feedback?.optKey === opt.key;
                const isRight = isChosen && feedback?.isCorrect;
                const isWrong = isChosen && !feedback?.isCorrect;

                return (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={phase !== 'FIGHTING' || isBot || Boolean(feedback) || stunned}
                    onClick={() => executePlayerAnswer(side, opt.key)}
                    className={`min-h-[50px] px-3 py-2.5 rounded-xl border text-left font-bold text-xs sm:text-sm flex items-center gap-2.5 transition-transform duration-150 ${
                      isRight
                        ? 'bg-emerald-600/35 border-emerald-400 text-emerald-100 scale-[0.98]'
                        : isWrong
                        ? 'bg-rose-600/35 border-rose-400 text-rose-100'
                        : phase === 'FIGHTING' && !isBot
                        ? isP1
                          ? 'bg-slate-800/95 hover:bg-rose-600/25 border-slate-700 hover:border-rose-400/70 text-slate-100 active:scale-95 cursor-pointer'
                          : 'bg-slate-800/95 hover:bg-sky-600/25 border-slate-700 hover:border-sky-400/70 text-slate-100 active:scale-95 cursor-pointer'
                        : 'bg-slate-800/60 border-slate-800 text-slate-400 cursor-default'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg font-mono font-black text-xs flex items-center justify-center shrink-0 ${
                        isRight
                          ? 'bg-emerald-500 text-white'
                          : isWrong
                          ? 'bg-rose-500 text-white'
                          : isP1
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                      }`}
                    >
                      {opt.key}
                    </span>
                    <span className="flex-1 leading-snug">
                      <MathFormulaRenderer content={opt.text} />
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="py-8 text-center text-slate-400 text-sm">
            Chưa có câu hỏi để thi đấu.
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-2.5 sm:gap-3 animate-fade-in select-none">
      {/* Match Setup & Classroom Fighter Selector Strip */}
      <div className="px-3 py-2 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Switch: 1v1 Dual Touch vs AI Bot */}
          <div className="flex items-center p-0.5 rounded-xl bg-slate-950 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setOpponentMode('pvp');
                if (studentList.length >= 2) {
                  setP2Name(studentList[1].name);
                } else {
                  setP2Name('Học sinh 2 · Lam');
                }
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                opponentMode === 'pvp'
                  ? 'bg-rose-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>1v1 Hai Học Sinh</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpponentMode('ai');
                setP2Name('Bot AI · Lam');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                opponentMode === 'ai'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Đấu Với Bot AI</span>
            </button>
          </div>

          {/* Fighter Selection Controls: Random Roulette & Manual Student Designation */}
          <div className="flex flex-wrap items-center gap-1.5">
            {studentList.length >= 2 && phase !== 'FIGHTING' && (
              <button
                type="button"
                disabled={isSpinningStudents}
                onClick={() => handleRouletteSelectStudents('both')}
                className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors disabled:opacity-60"
                title="Quay chọn ngẫu nhiên 2 học sinh lên bảng đối kháng"
              >
                <Shuffle className={`w-3.5 h-3.5 ${isSpinningStudents ? 'animate-spin' : ''}`} />
                <span>{isSpinningStudents ? 'Đang Quay...' : 'Quay Ngẫu Nhiên'}</span>
              </button>
            )}

            <button
              type="button"
              disabled={phase === 'FIGHTING'}
              onClick={() => {
                setAssignTarget('p1');
                setStudentSearchQuery('');
                setShowFighterModal(true);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors disabled:opacity-50"
              title="Mở bảng chọn học sinh theo chỉ định hoặc quay từng vị trí P1/P2"
            >
              <UserCheck className="w-3.5 h-3.5 text-sky-400" />
              <span>
                Chỉ Định HS{studentList.length > 0 ? ` (${studentList.length})` : ''}
              </span>
            </button>

            <button
              type="button"
              disabled={phase === 'FIGHTING'}
              onClick={() => {
                setHeroAssignTarget('p1');
                setShowHeroModal(true);
              }}
              className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600/30 to-amber-500/25 hover:from-purple-600/45 hover:to-amber-500/40 border border-purple-400/50 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors disabled:opacity-50"
              title="Đổi nhân vật chiến đấu (6 tướng anime)"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Đổi Nhân Vật</span>
            </button>
          </div>
        </div>

        {/* Time, BGM & Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setBgmEnabled((prev) => !prev)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              bgmEnabled
                ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300 hover:bg-emerald-600/30'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
            }`}
            title="Bật/tắt nhạc nền sôi động trong suốt trận đấu"
          >
            {bgmEnabled ? <Music className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>Nhạc Nền: {bgmEnabled ? 'BẬT' : 'TẮT'}</span>
          </button>

          <div className="flex items-center p-0.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
            <Clock className="w-3.5 h-3.5 text-slate-400 mx-1.5" />
            {[60, 90, 120].map((sec) => (
              <button
                key={sec}
                type="button"
                disabled={phase === 'FIGHTING'}
                onClick={() => {
                  setRoundSeconds(sec);
                  setTimeLeft(sec);
                }}
                className={`px-2 py-1 rounded-lg font-mono font-bold transition-colors cursor-pointer ${
                  roundSeconds === sec
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleStartFight}
            className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            {phase === 'FIGHTING' ? (
              <>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đấu Lại</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-slate-950" />
                <span>Bắt Đầu Trận</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Esports Arena Stage + Top HUD */}
      <div
        key={`arena-${shakeKey}`}
        className={`relative rounded-3xl overflow-hidden border border-slate-800 bg-[#0B0F17] shadow-2xl ${
          shakeKey > 0 ? 'kf-arena-shake' : ''
        }`}
      >
        {/* Arena Stage Backdrop + Animated Spotlights & Embers */}
        <div className="relative w-full h-[255px] sm:h-[290px] overflow-hidden">
          <img
            src={arenaStageBg}
            alt="Sàn đấu đối kháng tri thức"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/85 via-slate-950/15 to-slate-950/95 pointer-events-none" />

          {/* Sweeping Stadium Spotlights */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div
              className="kf-spotlight-sway absolute -top-10 left-[12%] w-40 sm:w-56 h-[380px] opacity-30"
              style={{
                background:
                  'linear-gradient(180deg, rgba(244,63,94,0.42) 0%, rgba(251,191,36,0.12) 45%, transparent 100%)',
                clipPath: 'polygon(35% 0%, 65% 0%, 100% 100%, 0% 100%)',
              }}
            />
            <div
              className="kf-spotlight-sway absolute -top-10 right-[12%] w-40 sm:w-56 h-[380px] opacity-30"
              style={{
                animationDelay: '-2.6s',
                background:
                  'linear-gradient(180deg, rgba(56,189,248,0.42) 0%, rgba(168,85,247,0.14) 45%, transparent 100%)',
                clipPath: 'polygon(35% 0%, 65% 0%, 100% 100%, 0% 100%)',
              }}
            />
          </div>

          {/* Rising Ambient Fire & Energy Embers */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none z-10">
            {AMBIENT_EMBERS.map((ember, idx) => (
              <span
                key={idx}
                className={`kf-ember-float absolute bottom-3 w-1.5 h-1.5 rounded-full ${
                  ember.side === 'left'
                    ? 'bg-amber-400 shadow-[0_0_8px_#fb923c]'
                    : 'bg-cyan-300 shadow-[0_0_8px_#38bdf8]'
                }`}
                style={
                  {
                    left: ember.left,
                    animationDelay: ember.delay,
                    '--kf-ember-dur': ember.dur,
                    '--kf-ember-dx': ember.dx,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          {/* Top Esports HUD: P1 HP | Timer | P2 HP */}
          <div className="relative z-20 px-3 sm:px-5 pt-3 flex items-start justify-between gap-2 sm:gap-4">
            {/* P1 Health & Charge */}
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-mono font-black text-[11px] shrink-0">
                    P1
                  </span>
                  <span className="font-black text-white truncate">{p1Name}</span>
                  <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-slate-950/75 border border-slate-700/80 text-[10px] font-bold text-amber-200 truncate">
                    {p1Hero.name}
                  </span>
                </div>
                <span className="font-mono font-black text-rose-200 tabular-nums shrink-0">
                  HP {p1Stats.hp}/{p1Stats.maxHp}
                </span>
              </div>
              <div className="h-4 sm:h-5 bg-slate-950/90 border border-rose-500/50 rounded-md overflow-hidden relative p-0.5">
                {/* Trailing damage bar */}
                <div
                  className="absolute inset-y-0.5 left-0.5 rounded-sm bg-amber-300/80 transition-all duration-300"
                  style={{ width: `calc(${p1TrailPct}% - 4px)` }}
                />
                {/* Actual HP bar */}
                <div
                  className="relative h-full rounded-sm bg-gradient-to-r from-rose-700 via-rose-500 to-amber-400 transition-all duration-150"
                  style={{ width: `${p1HpPct}%` }}
                />
              </div>
              {/* Ultimate / Streak pips */}
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-300">
                <div className="flex items-center gap-1">
                  {[1, 2, 3].map((pip) => (
                    <span
                      key={pip}
                      className={`w-6 h-1.5 rounded-sm transition-colors ${
                        p1Stats.combo >= pip ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]' : 'bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-slate-300">
                  {p1Stats.combo >= 3 ? 'MAX ĐÒN -220' : p1Stats.combo === 2 ? 'COMBO -150' : 'CƠ BẢN -100'}
                </span>
                {p1Stats.shieldReady && (
                  <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/50 text-sky-200 text-[10px] font-bold flex items-center gap-0.5">
                    <Shield className="w-2.5 h-2.5" /> KHIÊN
                  </span>
                )}
              </div>
            </div>

            {/* Center Timer & VS */}
            <div className="flex flex-col items-center shrink-0 px-2.5 sm:px-4 py-1 rounded-xl bg-slate-950/90 border border-slate-700 shadow-lg">
              <span className="font-mono font-black text-xl sm:text-2xl text-white tabular-nums leading-none">
                {timeLeft}
              </span>
              <span className="text-[10px] font-bold text-slate-400 tracking-wider mt-0.5">
                {phase === 'FIGHTING' ? 'VS' : phase === 'READY' ? 'SẴN SÀNG' : 'KẾT THÚC'}
              </span>
            </div>

            {/* P2 Health & Charge */}
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-black text-sky-200 tabular-nums shrink-0">
                  HP {p2Stats.hp}/{p2Stats.maxHp}
                </span>
                <div className="flex items-center gap-1.5 min-w-0 justify-end">
                  <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-slate-950/75 border border-slate-700/80 text-[10px] font-bold text-cyan-200 truncate">
                    {p2Hero.name}
                  </span>
                  <span className="font-black text-white truncate">{p2Name}</span>
                  <span className="px-1.5 py-0.5 rounded bg-sky-600 text-white font-mono font-black text-[11px] shrink-0">
                    {opponentMode === 'ai' ? 'AI' : 'P2'}
                  </span>
                </div>
              </div>
              <div className="h-4 sm:h-5 bg-slate-950/90 border border-sky-500/50 rounded-md overflow-hidden relative p-0.5 flex justify-end">
                {/* Trailing damage bar */}
                <div
                  className="absolute inset-y-0.5 right-0.5 rounded-sm bg-amber-300/80 transition-all duration-300"
                  style={{ width: `calc(${p2TrailPct}% - 4px)` }}
                />
                {/* Actual HP bar */}
                <div
                  className="relative h-full rounded-sm bg-gradient-to-l from-sky-700 via-sky-500 to-teal-300 transition-all duration-150"
                  style={{ width: `${p2HpPct}%` }}
                />
              </div>
              <div className="flex items-center justify-end gap-1.5 text-[11px] font-mono text-slate-300">
                {p2Stats.shieldReady && (
                  <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/50 text-sky-200 text-[10px] font-bold flex items-center gap-0.5">
                    <Shield className="w-2.5 h-2.5" /> KHIÊN
                  </span>
                )}
                <span className="text-slate-300">
                  {p2Stats.combo >= 3 ? 'MAX ĐÒN -220' : p2Stats.combo === 2 ? 'COMBO -150' : 'CƠ BẢN -100'}
                </span>
                <div className="flex items-center gap-1">
                  {[3, 2, 1].map((pip) => (
                    <span
                      key={pip}
                      className={`w-6 h-1.5 rounded-sm transition-colors ${
                        p2Stats.combo >= pip ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]' : 'bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Battle Stage Sprites + Dynamic Footwork Arena Floor + Center Callouts */}
          <div className="relative z-10 h-[180px] sm:h-[210px] w-full">
            {/* P1 Fighter Position & Footwork Track */}
            <div
              className={`absolute bottom-2 sm:bottom-3 transition-all duration-200 ease-out ${
                attackerAnim === 'p1'
                  ? 'left-[48%] sm:left-[56%] z-30'
                  : hurtAnim === 'p1'
                  ? 'left-[6%] sm:left-[18%] z-10'
                  : phase === 'FIGHTING'
                  ? 'left-[10%] sm:left-[22%] z-20'
                  : 'left-[4%] sm:left-[11%] z-20'
              }`}
            >
              <div
                className={`relative flex flex-col items-center ${
                  attackerAnim === 'p1' || hurtAnim === 'p1'
                    ? ''
                    : phase === 'FIGHTING'
                    ? 'kf-stage-track-p1'
                    : 'kf-stage-track-p1 kf-stage-track-ready'
                }`}
              >
                {/* Floating Damage Popups on P1 */}
                {damages
                  .filter((d) => d.target === 'p1')
                  .map((d) => (
                    <div
                      key={d.id}
                      className={`kf-damage-pop absolute -top-6 left-1/2 z-30 font-mono font-black pointer-events-none whitespace-nowrap drop-shadow-[0_4px_10px_rgba(0,0,0,0.95)] ${
                        d.isBlock
                          ? 'text-sky-300 text-lg sm:text-xl'
                          : d.isCrit
                          ? 'text-amber-300 text-2xl sm:text-4xl'
                          : 'text-rose-400 text-xl sm:text-3xl'
                      }`}
                    >
                      {d.label ? `${d.label} ` : ''}-{d.amount}
                    </div>
                  ))}

                {/* Super-Combo Blazing Back Aura (P1) */}
                {p1Stats.combo >= 2 && (
                  <div
                    className={`kf-energy-pulse absolute -inset-4 rounded-full blur-xl pointer-events-none bg-gradient-to-t ${
                      p1Stats.combo >= 3
                        ? 'from-amber-500/45 via-rose-500/35 to-transparent'
                        : 'from-rose-500/30 via-amber-400/20 to-transparent'
                    }`}
                  />
                )}

                {/* Active Persistent Hexagonal Defense Shield Barrier (P1) */}
                {p1Stats.shieldReady && (
                  <div className="absolute -inset-2 sm:-inset-3 rounded-full pointer-events-none z-20 flex items-center justify-center">
                    <div className="kf-aura-spin w-full h-full rounded-full border-2 border-dashed border-sky-400/80 shadow-[0_0_22px_rgba(56,189,248,0.45)]" />
                    <div className="kf-energy-pulse absolute inset-1.5 rounded-full border border-cyan-300/60 bg-sky-400/10" />
                  </div>
                )}

                {/* Block Flash Ripple */}
                {blockAnim === 'p1' && (
                  <div className="kf-shockwave absolute inset-0 rounded-full border-4 border-sky-300 bg-sky-400/25 pointer-events-none z-30" />
                )}

                {/* Impact Shockwave + Dual Slash Arcs when P1 is hit */}
                {impactEffect?.side === 'p1' && (
                  <div key={impactEffect.id} className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                    <div
                      className={`kf-shockwave absolute w-28 h-28 rounded-full border-4 ${
                        impactEffect.type === 'block'
                          ? 'border-sky-300'
                          : impactEffect.type === 'crit'
                          ? 'border-amber-300'
                          : 'border-rose-400'
                      }`}
                    />
                    <div
                      className={`kf-shockwave absolute w-20 h-20 rounded-full border-2 ${
                        impactEffect.type === 'block' ? 'border-cyan-200' : 'border-white'
                      }`}
                      style={{ animationDelay: '0.06s' }}
                    />
                    {impactEffect.type !== 'block' && (
                      <>
                        <div
                          className="kf-slash-sweep absolute w-40 sm:w-52 h-2 rounded-full bg-gradient-to-r from-transparent via-amber-200 to-white shadow-[0_0_16px_#fb923c]"
                          style={{ '--kf-slash-angle': '-24deg' } as React.CSSProperties}
                        />
                        <div
                          className="kf-slash-sweep absolute w-36 sm:w-48 h-1.5 rounded-full bg-gradient-to-r from-transparent via-rose-400 to-white shadow-[0_0_14px_#f43f5e]"
                          style={{ '--kf-slash-angle': '22deg', animationDelay: '0.05s' } as React.CSSProperties}
                        />
                      </>
                    )}
                  </div>
                )}

                {/* Stunned Dizzy Halo (P1) */}
                {p1Stunned && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-30 px-2 py-0.5 rounded-full bg-amber-500/90 text-slate-950 font-black text-[10px] tracking-wider flex items-center gap-1 animate-bounce shadow-lg">
                    <Zap className="w-3 h-3" /> CHOÁNG!
                  </div>
                )}

                {/* Articulated 2-Part Fighter Rig + Outer Strike/Hurt Motion */}
                <div
                  onClick={() => phase !== 'FIGHTING' && (setHeroAssignTarget('p1'), setShowHeroModal(true))}
                  title={phase !== 'FIGHTING' ? 'Bấm để đổi nhân vật P1' : undefined}
                  className={`relative z-10 transition-transform duration-150 ${
                    phase !== 'FIGHTING' ? 'cursor-pointer group' : ''
                  } ${
                    attackerAnim === 'p1'
                      ? 'scale-110'
                      : hurtAnim === 'p1'
                      ? '-translate-x-4 brightness-175 saturate-150'
                      : p1Stunned
                      ? 'opacity-80'
                      : ''
                  }`}
                >
                  <ArticulatedFighterRig
                    src={p1SpriteSrc}
                    alt={p1Name}
                    hero={p1Hero}
                    facingFlip={p1Hero.defaultFacing === 'left'}
                    isAttacking={attackerAnim === 'p1'}
                    isHurt={hurtAnim === 'p1'}
                    isStunned={p1Stunned}
                  />
                </div>

                {/* Rotating Arcane Ground Ring & Breathing Shadow (P1) */}
                <div className="relative -mt-3 flex items-center justify-center pointer-events-none">
                  <div
                    className={`kf-aura-spin w-32 sm:w-40 h-7 rounded-full border-2 border-dashed ${p1Hero.auraBorderClass} opacity-75`}
                    style={{ transform: 'rotateX(65deg)' }}
                  />
                  <div
                    className={`kf-shadow-breathe absolute w-28 sm:w-32 h-4 rounded-full blur-[3px] bg-gradient-to-r ${p1Hero.auraBgClass}`}
                  />
                </div>

                {phase !== 'FIGHTING' && (
                  <button
                    type="button"
                    onClick={() => {
                      setHeroAssignTarget('p1');
                      setShowHeroModal(true);
                    }}
                    className="mt-1 px-2.5 py-0.5 rounded-full bg-slate-950/85 hover:bg-slate-900 border border-rose-400/50 text-[10px] font-bold text-rose-200 flex items-center gap-1 cursor-pointer shadow-md z-20 whitespace-nowrap"
                  >
                    <Sparkles className="w-2.5 h-2.5 text-amber-300" />
                    <span>{p1Hero.name} · Đổi tướng</span>
                  </button>
                )}
              </div>
            </div>

            {/* Center Slash / Combo / Fight / KO Callout */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
              {attackerAnim && (
                <div
                  className={`kf-slash-sweep w-56 sm:w-80 h-2.5 rounded-full blur-[0.5px] ${
                    attackerAnim === 'p1'
                      ? 'bg-gradient-to-r from-rose-500 via-amber-300 to-white shadow-[0_0_24px_#fb923c]'
                      : 'bg-gradient-to-l from-sky-500 via-cyan-300 to-white shadow-[0_0_24px_#38bdf8]'
                  }`}
                  style={
                    {
                      '--kf-slash-angle': attackerAnim === 'p1' ? '-14deg' : '14deg',
                    } as React.CSSProperties
                  }
                />
              )}

              {centerBanner && phase !== 'VICTORY' && (
                <div
                  className={`px-5 py-2 rounded-2xl bg-slate-950/88 border border-amber-400/60 text-center shadow-2xl animate-scale-in ${
                    phase === 'FIGHTING' ? '-translate-y-12 sm:-translate-y-16' : ''
                  }`}
                >
                  <div
                    className={`font-black text-xl sm:text-3xl tracking-tight ${
                      centerBanner.tone === 'crimson'
                        ? 'text-rose-400'
                        : centerBanner.tone === 'azure'
                        ? 'text-sky-300'
                        : 'text-amber-300'
                    }`}
                  >
                    {centerBanner.title}
                  </div>
                  {centerBanner.sub && (
                    <div className="text-[11px] font-bold text-slate-300 mt-0.5">
                      {centerBanner.sub}
                    </div>
                  )}
                </div>
              )}

              {phase === 'READY' && !centerBanner && (
                <div className="pointer-events-auto flex flex-col items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleStartFight}
                    disabled={isSpinningStudents}
                    className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 via-amber-500 to-sky-600 hover:brightness-110 text-white font-black text-base sm:text-xl shadow-2xl border border-white/30 flex items-center gap-2.5 cursor-pointer transition-transform active:scale-95 disabled:opacity-60"
                  >
                    <Swords className="w-6 h-6" />
                    <span>FIGHT! Bắt Đầu Đối Kháng</span>
                  </button>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {studentList.length >= 2 && (
                      <button
                        type="button"
                        disabled={isSpinningStudents}
                        onClick={() => handleRouletteSelectStudents('both')}
                        className="px-3.5 py-1.5 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-amber-400/50 text-amber-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-lg"
                      >
                        <Shuffle className={`w-3.5 h-3.5 ${isSpinningStudents ? 'animate-spin' : ''}`} />
                        <span>{isSpinningStudents ? 'Đang Quay Tên...' : 'Quay Ngẫu Nhiên 2 HS'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setAssignTarget('p1');
                        setStudentSearchQuery('');
                        setShowFighterModal(true);
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-sky-400/50 text-sky-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-lg"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Chỉ Định Đấu Thủ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setHeroAssignTarget('p1');
                        setShowHeroModal(true);
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-purple-400/50 text-amber-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-lg"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>Đổi Nhân Vật</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* P2 Fighter Position & Footwork Track */}
            <div
              className={`absolute bottom-2 sm:bottom-3 transition-all duration-200 ease-out ${
                attackerAnim === 'p2'
                  ? 'right-[48%] sm:right-[56%] z-30'
                  : hurtAnim === 'p2'
                  ? 'right-[6%] sm:right-[18%] z-10'
                  : phase === 'FIGHTING'
                  ? 'right-[10%] sm:right-[22%] z-20'
                  : 'right-[4%] sm:right-[11%] z-20'
              }`}
            >
              <div
                className={`relative flex flex-col items-center ${
                  attackerAnim === 'p2' || hurtAnim === 'p2'
                    ? ''
                    : phase === 'FIGHTING'
                    ? 'kf-stage-track-p2'
                    : 'kf-stage-track-p2 kf-stage-track-ready'
                }`}
              >
                {/* Floating Damage Popups on P2 */}
                {damages
                  .filter((d) => d.target === 'p2')
                  .map((d) => (
                    <div
                      key={d.id}
                      className={`kf-damage-pop absolute -top-6 left-1/2 z-30 font-mono font-black pointer-events-none whitespace-nowrap drop-shadow-[0_4px_10px_rgba(0,0,0,0.95)] ${
                        d.isBlock
                          ? 'text-sky-300 text-lg sm:text-xl'
                          : d.isCrit
                          ? 'text-amber-300 text-2xl sm:text-4xl'
                          : 'text-rose-400 text-xl sm:text-3xl'
                      }`}
                    >
                      {d.label ? `${d.label} ` : ''}-{d.amount}
                    </div>
                  ))}

                {/* Super-Combo Blazing Back Aura (P2) */}
                {p2Stats.combo >= 2 && (
                  <div
                    className={`kf-energy-pulse absolute -inset-4 rounded-full blur-xl pointer-events-none bg-gradient-to-t ${
                      p2Stats.combo >= 3
                        ? 'from-cyan-400/45 via-sky-500/35 to-transparent'
                        : 'from-sky-500/30 via-cyan-400/20 to-transparent'
                    }`}
                  />
                )}

                {/* Active Persistent Hexagonal Defense Shield Barrier (P2) */}
                {p2Stats.shieldReady && (
                  <div className="absolute -inset-2 sm:-inset-3 rounded-full pointer-events-none z-20 flex items-center justify-center">
                    <div className="kf-aura-spin w-full h-full rounded-full border-2 border-dashed border-cyan-400/80 shadow-[0_0_22px_rgba(34,211,238,0.45)]" />
                    <div className="kf-energy-pulse absolute inset-1.5 rounded-full border border-sky-300/60 bg-cyan-400/10" />
                  </div>
                )}

                {/* Block Flash Ripple */}
                {blockAnim === 'p2' && (
                  <div className="kf-shockwave absolute inset-0 rounded-full border-4 border-sky-300 bg-sky-400/25 pointer-events-none z-30" />
                )}

                {/* Impact Shockwave + Dual Slash Arcs when P2 is hit */}
                {impactEffect?.side === 'p2' && (
                  <div key={impactEffect.id} className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                    <div
                      className={`kf-shockwave absolute w-28 h-28 rounded-full border-4 ${
                        impactEffect.type === 'block'
                          ? 'border-sky-300'
                          : impactEffect.type === 'crit'
                          ? 'border-amber-300'
                          : 'border-cyan-300'
                      }`}
                    />
                    <div
                      className={`kf-shockwave absolute w-20 h-20 rounded-full border-2 ${
                        impactEffect.type === 'block' ? 'border-cyan-200' : 'border-white'
                      }`}
                      style={{ animationDelay: '0.06s' }}
                    />
                    {impactEffect.type !== 'block' && (
                      <>
                        <div
                          className="kf-slash-sweep absolute w-40 sm:w-52 h-2 rounded-full bg-gradient-to-r from-transparent via-amber-200 to-white shadow-[0_0_16px_#fb923c]"
                          style={{ '--kf-slash-angle': '-22deg' } as React.CSSProperties}
                        />
                        <div
                          className="kf-slash-sweep absolute w-36 sm:w-48 h-1.5 rounded-full bg-gradient-to-r from-transparent via-cyan-300 to-white shadow-[0_0_14px_#38bdf8]"
                          style={{ '--kf-slash-angle': '24deg', animationDelay: '0.05s' } as React.CSSProperties}
                        />
                      </>
                    )}
                  </div>
                )}

                {/* Stunned Dizzy Halo (P2) */}
                {p2Stunned && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-30 px-2 py-0.5 rounded-full bg-amber-500/90 text-slate-950 font-black text-[10px] tracking-wider flex items-center gap-1 animate-bounce shadow-lg">
                    <Zap className="w-3 h-3" /> CHOÁNG!
                  </div>
                )}

                {/* Articulated 2-Part Fighter Rig + Outer Strike/Hurt Motion */}
                <div
                  onClick={() => phase !== 'FIGHTING' && (setHeroAssignTarget('p2'), setShowHeroModal(true))}
                  title={phase !== 'FIGHTING' ? 'Bấm để đổi nhân vật P2' : undefined}
                  className={`relative z-10 transition-transform duration-150 ${
                    phase !== 'FIGHTING' ? 'cursor-pointer group' : ''
                  } ${
                    attackerAnim === 'p2'
                      ? 'scale-110'
                      : hurtAnim === 'p2'
                      ? 'translate-x-4 brightness-175 saturate-150'
                      : p2Stunned
                      ? 'opacity-80'
                      : ''
                  }`}
                >
                  <ArticulatedFighterRig
                    src={p2SpriteSrc}
                    alt={p2Name}
                    hero={p2Hero}
                    facingFlip={p2Hero.defaultFacing === 'right'}
                    isAttacking={attackerAnim === 'p2'}
                    isHurt={hurtAnim === 'p2'}
                    isStunned={p2Stunned}
                  />
                </div>

                {/* Rotating Arcane Ground Ring & Breathing Shadow (P2) */}
                <div className="relative -mt-3 flex items-center justify-center pointer-events-none">
                  <div
                    className={`kf-aura-spin w-32 sm:w-40 h-7 rounded-full border-2 border-dashed ${p2Hero.auraBorderClass} opacity-75`}
                    style={{ transform: 'rotateX(65deg)' }}
                  />
                  <div
                    className={`kf-shadow-breathe absolute w-28 sm:w-32 h-4 rounded-full blur-[3px] bg-gradient-to-r ${p2Hero.auraBgClass}`}
                  />
                </div>

                {phase !== 'FIGHTING' && (
                  <button
                    type="button"
                    onClick={() => {
                      setHeroAssignTarget('p2');
                      setShowHeroModal(true);
                    }}
                    className="mt-1 px-2.5 py-0.5 rounded-full bg-slate-950/85 hover:bg-slate-900 border border-sky-400/50 text-[10px] font-bold text-sky-200 flex items-center gap-1 cursor-pointer shadow-md z-20 whitespace-nowrap"
                  >
                    <Sparkles className="w-2.5 h-2.5 text-cyan-300" />
                    <span>{p2Hero.name} · Đổi tướng</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Victory / K.O. Summary Overlay */}
          {phase === 'VICTORY' && (
            <div className="absolute inset-0 z-30 bg-slate-950/88 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-amber-400/60 p-5 text-center space-y-4 shadow-2xl">
                <div className="flex items-center justify-center gap-2 text-amber-400">
                  <Trophy className="w-7 h-7" />
                  <span className="font-mono font-black text-xs tracking-widest uppercase">
                    {centerBanner?.title || 'K.O.!'}
                  </span>
                </div>

                <div>
                  <h3 className="text-2xl sm:text-3xl font-black text-white">
                    {winnerSide === 'draw'
                      ? 'HÒA NHAU KỊCH TÍNH!'
                      : `${winnerSide === 'p1' ? p1Name : p2Name} CHIẾN THẮNG!`}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    {p1Name}: {p1Stats.correctCount} đúng · Combo {p1Stats.maxCombo}x
                    {' · '}
                    {p2Name}: {p2Stats.correctCount} đúng · Combo {p2Stats.maxCombo}x
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                  <div className="p-3 rounded-xl bg-slate-950 border border-rose-500/30">
                    <div className="font-bold text-rose-300 truncate">{p1Name}</div>
                    <div className="text-slate-300 font-mono mt-1">
                      HP còn: {p1Stats.hp} · Đúng:{' '}
                      {p1Stats.correctCount + p1Stats.wrongCount > 0
                        ? Math.round((p1Stats.correctCount / (p1Stats.correctCount + p1Stats.wrongCount)) * 100)
                        : 0}
                      %
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-sky-500/30">
                    <div className="font-bold text-sky-300 truncate">{p2Name}</div>
                    <div className="text-slate-300 font-mono mt-1">
                      HP còn: {p2Stats.hp} · Đúng:{' '}
                      {p2Stats.correctCount + p2Stats.wrongCount > 0
                        ? Math.round((p2Stats.correctCount / (p2Stats.correctCount + p2Stats.wrongCount)) * 100)
                        : 0}
                      %
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleStartFight}
                    className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Đấu Lại</span>
                  </button>
                  {studentList.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => handleRouletteSelectStudents('both', true)}
                      className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Shuffle className="w-4 h-4" />
                      <span>Quay Cặp Ngẫu Nhiên</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setPhase('READY');
                      setWinnerSide(null);
                      setP1Stats(createInitialStats());
                      setP2Stats(createInitialStats());
                      setAssignTarget('p1');
                      setStudentSearchQuery('');
                      setShowFighterModal(true);
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-200 border border-sky-500/40 font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Chỉ Định Cặp Mới</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhase('READY');
                      setWinnerSide(null);
                      setHeroAssignTarget('p1');
                      setShowHeroModal(true);
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-purple-600/25 hover:bg-purple-600/40 text-amber-200 border border-purple-400/50 font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Đổi Nhân Vật</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Split-Screen Simultaneous Answer Zones (P1 Left | P2 Right) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-stretch">
        {renderFighterPanel('p1')}
        {renderFighterPanel('p2')}
      </div>

      {/* Concise Combat Rules Strip */}
      <div className="px-3.5 py-2 rounded-xl bg-slate-900/70 border border-slate-800/80 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>
            Trả lời đúng ra đòn ngay: Hit 1 (-100) · Combo 2 (-150 &amp; bật Khiên) · Combo 3+ (-220 Chí mạng)
          </span>
        </span>
        <span className="font-mono text-slate-400">
          Sai: Choáng 1 giây · Nhạc nền sôi động tự phát khi vào trận
        </span>
      </div>

      {/* Fighter Selection Modal: Random Roulette OR Manual Designation */}
      {showFighterModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          onClick={() => setShowFighterModal(false)}
        >
          <div
            className="w-full max-w-4xl max-h-[90vh] rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3 bg-slate-950/60">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-black text-white truncate">
                    Chọn Đấu Thủ Lên Sàn
                  </h3>
                  <p className="text-xs text-slate-400 truncate">
                    Bấm quay ngẫu nhiên hoặc chạm vào ô P1 / P2 rồi chọn tên học sinh theo chỉ định
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowFighterModal(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
                title="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Active Slots (P1 Crimson | P2 Azure) */}
            <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950/30 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* P1 Slot */}
                <div
                  onClick={() => setAssignTarget('p1')}
                  className={`p-3 rounded-2xl border-2 transition-all cursor-pointer flex flex-col gap-2 ${
                    assignTarget === 'p1'
                      ? 'bg-rose-950/40 border-rose-500 shadow-lg shadow-rose-950/30'
                      : 'bg-slate-950/80 border-slate-800 hover:border-rose-500/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white font-mono font-black text-xs">
                        P1 · ĐỎ
                      </span>
                      {assignTarget === 'p1' && (
                        <span className="text-[11px] font-bold text-rose-300">
                          Đang chọn vị trí này
                        </span>
                      )}
                    </div>
                    {studentList.length > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRouletteSelectStudents('p1');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Shuffle className="w-3 h-3" />
                        <span>Ngẫu nhiên P1</span>
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={p1Name}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setP1Name(e.target.value)}
                    placeholder="Nhập hoặc chọn tên P1..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm font-black text-white outline-none focus:border-rose-400"
                  />
                </div>

                {/* P2 Slot */}
                <div
                  onClick={() => opponentMode === 'pvp' && setAssignTarget('p2')}
                  className={`p-3 rounded-2xl border-2 transition-all flex flex-col gap-2 ${
                    opponentMode === 'ai'
                      ? 'bg-slate-950/50 border-slate-800 opacity-75'
                      : assignTarget === 'p2'
                      ? 'bg-sky-950/40 border-sky-500 shadow-lg shadow-sky-950/30 cursor-pointer'
                      : 'bg-slate-950/80 border-slate-800 hover:border-sky-500/50 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-sky-600 text-white font-mono font-black text-xs">
                        {opponentMode === 'ai' ? 'BOT AI' : 'P2 · LAM'}
                      </span>
                      {opponentMode === 'pvp' && assignTarget === 'p2' && (
                        <span className="text-[11px] font-bold text-sky-300">
                          Đang chọn vị trí này
                        </span>
                      )}
                    </div>
                    {opponentMode === 'pvp' && studentList.length > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRouletteSelectStudents('p2');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Shuffle className="w-3 h-3" />
                        <span>Ngẫu nhiên P2</span>
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={p2Name}
                    disabled={opponentMode === 'ai'}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setP2Name(e.target.value)}
                    placeholder="Nhập hoặc chọn tên P2..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm font-black text-white outline-none focus:border-sky-400 disabled:text-slate-400"
                  />
                </div>
              </div>

              {/* Random Tools + Search Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {studentList.length >= 2 && (
                    <button
                      type="button"
                      disabled={isSpinningStudents}
                      onClick={() => handleRouletteSelectStudents('both')}
                      className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
                    >
                      <Shuffle className={`w-4 h-4 ${isSpinningStudents ? 'animate-spin' : ''}`} />
                      <span>Quay Ngẫu Nhiên Cả Cặp</span>
                    </button>
                  )}

                  {studentList.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setPrioritizeUnplayed((prev) => !prev)}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                        prioritizeUnplayed
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-slate-800 border-slate-700 text-slate-400'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>
                        Ưu tiên HS chưa thi ({Math.max(0, studentList.length - playedStudents.length)}/{studentList.length})
                      </span>
                    </button>
                  )}
                </div>

                {studentList.length > 0 && (
                  <div className="relative flex-1 min-w-[200px] max-w-xs">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={studentSearchQuery}
                      onChange={(e) => setStudentSearchQuery(e.target.value)}
                      placeholder="Tìm tên học sinh..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 outline-none focus:border-sky-400"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Classroom Student Grid for Touch Selection */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {studentList.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {studentList
                    .filter((st) =>
                      !studentSearchQuery.trim()
                        ? true
                        : st.name.toLowerCase().includes(studentSearchQuery.trim().toLowerCase())
                    )
                    .map((st, idx) => {
                      const isP1 = p1Name === st.name;
                      const isP2 = opponentMode === 'pvp' && p2Name === st.name;
                      const hasPlayed = playedStudents.includes(st.name);

                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => handleAssignStudentManual(st.name)}
                          className={`min-h-[48px] px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 active:scale-95 ${
                            isP1
                              ? 'bg-rose-600/25 border-rose-500 text-white'
                              : isP2
                              ? 'bg-sky-600/25 border-sky-500 text-white'
                              : hasPlayed
                              ? 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-600'
                              : 'bg-slate-800/80 border-slate-700 text-slate-100 hover:bg-slate-800 hover:border-amber-400/60'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">
                              <span className="font-mono text-slate-400 mr-1.5">{idx + 1}.</span>
                              {st.name}
                            </div>
                            {hasPlayed && !isP1 && !isP2 && (
                              <div className="text-[10px] text-slate-500 font-medium">Đã lên sàn</div>
                            )}
                          </div>
                          {isP1 && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-mono font-black text-[10px] shrink-0">
                              P1
                            </span>
                          )}
                          {isP2 && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-600 text-white font-mono font-black text-[10px] shrink-0">
                              P2
                            </span>
                          )}
                        </button>
                      );
                    })}
                </div>
              ) : (
                <div className="py-10 text-center space-y-2">
                  <p className="text-sm font-bold text-slate-300">
                    Lớp học hiện chưa có danh sách học sinh.
                  </p>
                  <p className="text-xs text-slate-400">
                    Bạn có thể nhập trực tiếp tên 2 đấu thủ ở 2 ô P1 / P2 phía trên, hoặc chọn lớp ở thanh trên.
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/70 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-400">
                Cặp đấu: <strong className="text-rose-300">{p1Name}</strong> vs{' '}
                <strong className="text-sky-300">{p2Name}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFighterModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
                >
                  Xong
                </button>
                <button
                  type="button"
                  onClick={handleStartFight}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Swords className="w-4 h-4" />
                  <span>Vào Trận Ngay</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hero Character Selection Modal (6 Anime Fighters) */}
      {showHeroModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/88 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          onClick={() => setShowHeroModal(false)}
        >
          <div
            className="w-full max-w-4xl max-h-[92vh] rounded-3xl bg-slate-900 border border-purple-500/40 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3 bg-slate-950/75">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500/25 to-amber-500/25 border border-purple-400/50 flex items-center justify-center text-amber-300 shrink-0">
                  <Crown className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-black text-white truncate">
                    Chọn Nhân Vật Đối Kháng
                  </h3>
                  <p className="text-xs text-slate-400 truncate">
                    Chọn ô P1 hoặc P2 rồi chạm vào nhân vật yêu thích — hỗ trợ 6 chiến binh chuyển động liên tục
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowHeroModal(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
                title="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Active Hero Slots + Randomizer */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-slate-950/40 flex flex-wrap items-center justify-between gap-3">
              <div className="grid grid-cols-2 gap-2.5 flex-1 min-w-[280px]">
                <button
                  type="button"
                  onClick={() => setHeroAssignTarget('p1')}
                  className={`px-3 py-2 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    heroAssignTarget === 'p1'
                      ? 'bg-rose-950/45 border-rose-500 shadow-lg shadow-rose-950/30'
                      : 'bg-slate-950/80 border-slate-800 hover:border-rose-500/50'
                  }`}
                >
                  <div className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center overflow-hidden shrink-0">
                    <HeroCutoutImg hero={p1Hero} alt={p1Hero.name} className={`${p1Hero.idleClass} h-10 w-auto object-contain`} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-mono font-black text-[10px]">
                        P1
                      </span>
                      {heroAssignTarget === 'p1' && (
                        <span className="text-[10px] font-bold text-rose-300">Đang chọn</span>
                      )}
                    </div>
                    <div className="text-xs font-black text-white truncate mt-0.5">{p1Hero.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{p1Name}</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setHeroAssignTarget('p2')}
                  className={`px-3 py-2 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    heroAssignTarget === 'p2'
                      ? 'bg-sky-950/45 border-sky-500 shadow-lg shadow-sky-950/30'
                      : 'bg-slate-950/80 border-slate-800 hover:border-sky-500/50'
                  }`}
                >
                  <div className="w-11 h-11 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center overflow-hidden shrink-0">
                    <div className="-scale-x-100">
                      <HeroCutoutImg hero={p2Hero} alt={p2Hero.name} className={`${p2Hero.idleClass} h-10 w-auto object-contain`} />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-sky-600 text-white font-mono font-black text-[10px]">
                        {opponentMode === 'ai' ? 'AI / P2' : 'P2'}
                      </span>
                      {heroAssignTarget === 'p2' && (
                        <span className="text-[10px] font-bold text-sky-300">Đang chọn</span>
                      )}
                    </div>
                    <div className="text-xs font-black text-white truncate mt-0.5">{p2Hero.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{p2Name}</div>
                  </div>
                </button>
              </div>

              <button
                type="button"
                onClick={handleRandomizeHeroes}
                className="px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Shuffle className="w-4 h-4" />
                <span>Đổi Ngẫu Nhiên 2 Tướng</span>
              </button>
            </div>

            {/* 6 Hero Cards Grid */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {FIGHTER_ROSTER.map((hero) => {
                  const isP1 = p1HeroId === hero.id;
                  const isP2 = p2HeroId === hero.id;
                  return (
                    <button
                      key={hero.id}
                      type="button"
                      onClick={() => handleSelectHero(hero.id)}
                      className={`relative rounded-2xl border-2 p-3 text-left transition-all cursor-pointer flex flex-col items-center gap-2 overflow-hidden group active:scale-[0.98] ${
                        isP1 && isP2
                          ? 'bg-gradient-to-b from-rose-950/50 via-slate-900 to-sky-950/50 border-amber-400 shadow-lg'
                          : isP1
                          ? 'bg-rose-950/35 border-rose-500 shadow-lg shadow-rose-950/30'
                          : isP2
                          ? 'bg-sky-950/35 border-sky-500 shadow-lg shadow-sky-950/30'
                          : 'bg-slate-950/75 border-slate-800 hover:border-slate-600 hover:bg-slate-900'
                      }`}
                    >
                      {/* Equipped Corner Badges */}
                      <div className="w-full flex items-center justify-between gap-1 min-h-[20px]">
                        <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold truncate ${hero.badgeClass}`}>
                          {hero.title}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {isP1 && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-mono font-black text-[10px]">
                              P1
                            </span>
                          )}
                          {isP2 && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-600 text-white font-mono font-black text-[10px]">
                              {opponentMode === 'ai' ? 'AI' : 'P2'}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Animated Cutout Sprite Preview */}
                      <div className="relative h-28 sm:h-32 w-full flex items-center justify-center">
                        <div
                          className={`kf-energy-pulse absolute inset-4 rounded-full blur-lg bg-gradient-to-t ${hero.auraBgClass}`}
                        />
                        <HeroCutoutImg
                          hero={hero}
                          alt={hero.name}
                          className={`${hero.idleClass} relative z-10 h-26 sm:h-30 w-auto object-contain ${hero.glowShadow}`}
                        />
                      </div>

                      <div className="w-full text-center space-y-0.5">
                        <div className="text-sm font-black text-white truncate">{hero.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">Vũ khí: {hero.weapon}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/75 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-400">
                Đội hình: <strong className="text-rose-300">{p1Hero.name}</strong> vs{' '}
                <strong className="text-sky-300">{p2Hero.name}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowHeroModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
                >
                  Xong
                </button>
                <button
                  type="button"
                  onClick={handleStartFight}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Swords className="w-4 h-4" />
                  <span>Vào Trận Ngay</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
