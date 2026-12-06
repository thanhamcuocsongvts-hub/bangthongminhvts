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
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ClassroomGroup, QuizQuestion } from '../types';
import { QuizRichContentRenderer } from './QuizRichContentRenderer';
import { MathFormulaRenderer } from './MathFormulaRenderer';
import { gameSounds } from '../utils/gameSoundEffects';
import arenaStageBg from '../assets/images/esports_arena_stage_1796431335681.jpg';
import crimsonDuelistImg from '../assets/images/fighter_crimson_duelist_1796431335340.jpg';
import azureDuelistImg from '../assets/images/fighter_azure_duelist_1796431336799.jpg';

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

const DEFAULT_MAX_HP = 1000;
const DEFAULT_ROUND_TIME = 90;

/**
 * Flood-fills solid outer white/black backdrop to transparent PNG data URL
 * so the two anime fighters stand cleanly on the esports arena stage without boxes.
 */
function useChromaCutoutSrc(src: string, bgMode: 'white' | 'black'): string {
  const [cutoutSrc, setCutoutSrc] = useState<string>(src);

  useEffect(() => {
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
          if (bgMode === 'white') {
            return r > 232 && g > 232 && b > 232 && Math.max(r, g, b) - Math.min(r, g, b) < 28;
          }
          return r < 24 && g < 24 && b < 24 && Math.max(r, g, b) - Math.min(r, g, b) < 22;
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
              if (bgMode === 'white' && r > 205 && g > 205 && b > 205) {
                data[i + 3] = Math.round(data[i + 3] * 0.35);
              } else if (bgMode === 'black' && r < 40 && g < 40 && b < 40) {
                data[i + 3] = Math.round(data[i + 3] * 0.35);
              }
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        const url = canvas.toDataURL('image/png');
        if (!cancelled) setCutoutSrc(url);
      } catch {
        // Safe fallback to original asset
      }
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src, bgMode]);

  return cutoutSrc;
}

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
  const p1SpriteSrc = useChromaCutoutSrc(crimsonDuelistImg, 'white');
  const p2SpriteSrc = useChromaCutoutSrc(azureDuelistImg, 'black');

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

      if (blocked) {
        gameSounds.playBlockShield();
        setBlockAnim(oppSide);
        setTimeout(() => {
          if (matchIdRef.current === matchEpoch) setBlockAnim(null);
        }, 480);
      } else {
        gameSounds.playSwordStrike(nextCombo);
      }

      setAttackerAnim(side);
      setHurtAnim(oppSide);
      setTimeout(() => {
        if (matchIdRef.current === matchEpoch) {
          setAttackerAnim(null);
          setHurtAnim(null);
        }
      }, 320);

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
            sub: `${side === 'p1' ? p1Name : p2Name} · TEMPEST STRIKE`,
            tone: side === 'p1' ? 'crimson' : 'azure',
          },
          850
        );
      }

      const newOppHp = Math.max(0, oppStats.hp - finalDmg);
      setMyStats((prev) => ({
        ...prev,
        combo: nextCombo,
        maxCombo: Math.max(prev.maxCombo, nextCombo),
        correctCount: prev.correctCount + 1,
        damageDealt: prev.damageDealt + finalDmg,
        // Answering 2 in a row charges defensive shield for next incoming strike
        shieldReady: nextCombo >= 2 ? true : prev.shieldReady,
      }));
      setOppStats((prev) => ({
        ...prev,
        hp: newOppHp,
        shieldReady: blocked ? false : prev.shieldReady,
        lastHitAt: now,
      }));

      if (newOppHp <= 0) {
        finishMatch(side, 'K.O.!');
        return;
      }

      setTimeout(() => {
        if (matchIdRef.current !== matchEpoch) return;
        setFeedback(null);
        setMyStats((prev) => ({ ...prev, qCursor: prev.qCursor + 1 }));
      }, 260);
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
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-3.5 animate-fade-in select-none">
      {/* Match Setup & Classroom Fighter Selector Strip */}
      <div className="px-3.5 py-2.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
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
      <div className="relative rounded-3xl overflow-hidden border border-slate-800 bg-[#0B0F17] shadow-2xl">
        {/* Arena Stage Backdrop */}
        <div className="relative w-full h-[270px] sm:h-[310px] overflow-hidden">
          <img
            src={arenaStageBg}
            alt="Sàn đấu đối kháng tri thức"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/85 via-slate-950/20 to-slate-950/90 pointer-events-none" />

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
                        p1Stats.combo >= pip ? 'bg-amber-400' : 'bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-slate-400">
                  {p1Stats.combo >= 3 ? 'MAX ĐÒN -220' : p1Stats.combo === 2 ? 'COMBO -150' : 'CƠ BẢN -100'}
                </span>
              </div>
            </div>

            {/* Center Timer & VS */}
            <div className="flex flex-col items-center shrink-0 px-2 sm:px-4 py-1 rounded-xl bg-slate-950/90 border border-slate-700">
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
                <span className="text-slate-400">
                  {p2Stats.combo >= 3 ? 'MAX ĐÒN -220' : p2Stats.combo === 2 ? 'COMBO -150' : 'CƠ BẢN -100'}
                </span>
                <div className="flex items-center gap-1">
                  {[3, 2, 1].map((pip) => (
                    <span
                      key={pip}
                      className={`w-6 h-1.5 rounded-sm transition-colors ${
                        p2Stats.combo >= pip ? 'bg-cyan-400' : 'bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Battle Stage Sprites + Center Callouts */}
          <div className="relative z-10 h-[185px] sm:h-[220px] px-4 sm:px-14 flex items-end justify-between pb-2">
            {/* P1 Fighter Sprite */}
            <div className="relative flex flex-col items-center">
              {/* Floating Damage Popups on P1 */}
              {damages
                .filter((d) => d.target === 'p1')
                .map((d) => (
                  <div
                    key={d.id}
                    className={`absolute -top-8 left-1/2 -translate-x-1/2 z-30 font-mono font-black pointer-events-none whitespace-nowrap animate-bounce ${
                      d.isBlock
                        ? 'text-sky-300 text-lg sm:text-xl'
                        : d.isCrit
                        ? 'text-amber-300 text-2xl sm:text-3xl'
                        : 'text-rose-400 text-xl sm:text-2xl'
                    }`}
                  >
                    {d.label ? `${d.label} ` : ''}-{d.amount}
                  </div>
                ))}

              {blockAnim === 'p1' && (
                <div className="absolute inset-0 rounded-full border-2 border-sky-400/90 bg-sky-400/15 animate-ping pointer-events-none" />
              )}

              <img
                src={p1SpriteSrc}
                alt={p1Name}
                referrerPolicy="no-referrer"
                className={`h-[155px] sm:h-[195px] w-auto object-contain select-none transition-transform duration-200 drop-shadow-[0_12px_18px_rgba(239,68,68,0.35)] ${
                  attackerAnim === 'p1'
                    ? 'translate-x-14 sm:translate-x-24 scale-110'
                    : hurtAnim === 'p1'
                    ? '-translate-x-5 brightness-150 saturate-150'
                    : p1Stunned
                    ? 'opacity-75 -rotate-3'
                    : 'translate-x-0'
                }`}
              />
              <div className="w-28 h-3 bg-rose-950/80 rounded-full blur-[2px] -mt-2" />
            </div>

            {/* Center Slash / Combo / Fight / KO Callout */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
              {attackerAnim && (
                <div
                  className={`w-44 sm:w-64 h-1.5 rounded-full blur-[1px] ${
                    attackerAnim === 'p1'
                      ? 'bg-gradient-to-r from-rose-500 via-amber-300 to-white rotate-[-14deg]'
                      : 'bg-gradient-to-l from-sky-500 via-cyan-300 to-white rotate-[14deg]'
                  }`}
                />
              )}

              {centerBanner && phase !== 'VICTORY' && (
                <div className="px-6 py-2.5 rounded-2xl bg-slate-950/90 border border-amber-400/60 text-center shadow-2xl">
                  <div
                    className={`font-black text-2xl sm:text-4xl tracking-tight ${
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
                  </div>
                </div>
              )}
            </div>

            {/* P2 Fighter Sprite */}
            <div className="relative flex flex-col items-center">
              {/* Floating Damage Popups on P2 */}
              {damages
                .filter((d) => d.target === 'p2')
                .map((d) => (
                  <div
                    key={d.id}
                    className={`absolute -top-8 left-1/2 -translate-x-1/2 z-30 font-mono font-black pointer-events-none whitespace-nowrap animate-bounce ${
                      d.isBlock
                        ? 'text-sky-300 text-lg sm:text-xl'
                        : d.isCrit
                        ? 'text-amber-300 text-2xl sm:text-3xl'
                        : 'text-rose-400 text-xl sm:text-2xl'
                    }`}
                  >
                    {d.label ? `${d.label} ` : ''}-{d.amount}
                  </div>
                ))}

              {blockAnim === 'p2' && (
                <div className="absolute inset-0 rounded-full border-2 border-sky-400/90 bg-sky-400/15 animate-ping pointer-events-none" />
              )}

              <img
                src={p2SpriteSrc}
                alt={p2Name}
                referrerPolicy="no-referrer"
                className={`h-[155px] sm:h-[195px] w-auto object-contain select-none transition-transform duration-200 drop-shadow-[0_12px_18px_rgba(14,165,233,0.35)] ${
                  attackerAnim === 'p2'
                    ? '-translate-x-14 sm:-translate-x-24 scale-110'
                    : hurtAnim === 'p2'
                    ? 'translate-x-5 brightness-150 saturate-150'
                    : p2Stunned
                    ? 'opacity-75 rotate-3'
                    : 'translate-x-0'
                }`}
              />
              <div className="w-28 h-3 bg-sky-950/80 rounded-full blur-[2px] -mt-2" />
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

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleStartFight}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Đấu Lại</span>
                  </button>
                  {studentList.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => handleRouletteSelectStudents('both', true)}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 font-bold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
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
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-200 border border-sky-500/40 font-bold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Chỉ Định Cặp Mới</span>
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
    </div>
  );
};
