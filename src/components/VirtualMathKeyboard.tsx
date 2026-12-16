import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  TrendingUp,
  AlertCircle,
  Check,
  Delete,
  RotateCcw,
  Lock,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Plus,
} from 'lucide-react';
import { compileMathExpression, formatRhsWithCursorToLatex } from '../utils/mathExpressionParser';
import { GraphFunctionSeries } from '../types';
import katex from 'katex';

const MULTI_CURVE_COLORS = [
  '#38bdf8',
  '#facc15',
  '#fb7185',
  '#4ade80',
  '#c084fc',
  '#fb923c',
  '#ffffff',
];

interface VirtualMathKeyboardProps {
  initialFormula?: string;
  initialPrimaryColor?: string;
  initialExtraEquations?: GraphFunctionSeries[];
  initialActiveSeriesIndex?: number;
  isOpen: boolean;
  onClose: () => void;
  onApply: (formula: string) => void;
  onApplyMulti?: (
    primaryEquation: string,
    primaryColor: string,
    extraEquations: GraphFunctionSeries[]
  ) => void;
  isEditing?: boolean;
  titleOverride?: string;
  applyLabelOverride?: string;
}

type LhsPrefixOption = 'y' | 'f(x)' | 'x(t)' | 'v(t)' | 'a(t)';

/**
 * Splits a full equation string into locked LHS prefix (default 'y') and editable RHS expression.
 */
function splitFormulaPrefix(raw?: string): { prefix: LhsPrefixOption; rhs: string } {
  const s = (raw || '').trim();
  if (!s) return { prefix: 'y', rhs: '' };

  const m = s.match(/^([yufxvas]\s*(?:\([^)]*\))?)\s*=\s*(.*)$/i);
  if (m) {
    const rawPrefix = m[1].replace(/\s+/g, '').toLowerCase();
    const rhs = m[2].replace(/\s*([+\-*/])\s*/g, '$1').trim();
    if (rawPrefix === 'f(x)') return { prefix: 'f(x)', rhs };
    if (rawPrefix === 'x(t)' || (rawPrefix === 'x' && /\bt\b|cos|sin/i.test(rhs))) {
      return { prefix: 'x(t)', rhs };
    }
    if (rawPrefix === 'v(t)' || rawPrefix === 'v') return { prefix: 'v(t)', rhs };
    if (rawPrefix === 'a(t)' || rawPrefix === 'a') return { prefix: 'a(t)', rhs };
    return { prefix: 'y', rhs };
  }

  return {
    prefix: 'y',
    rhs: s.replace(/\s*([+\-*/])\s*/g, '$1').trim(),
  };
}

/**
 * Strips any accidental "y = ", "f(x) = " prefix if pasted or typed into the RHS input.
 */
function stripAccidentalLhsPrefix(rhsText: string): string {
  return rhsText.replace(/^\s*(?:y|f\s*\(\s*x\s*\)|x\s*\(\s*t\s*\)|v\s*\(\s*t\s*\)|a\s*\(\s*t\s*\))\s*=\s*/i, '');
}

/**
 * Detects what MathType structure the cursor is currently inside for contextual hints.
 */
function describeCursorSlot(rhs: string, pos: number): string {
  const before = rhs.slice(0, pos);
  const after = rhs.slice(pos);

  let openParenIdx = -1;
  let depth = 0;
  for (let i = before.length - 1; i >= 0; i--) {
    if (before[i] === ')') depth++;
    else if (before[i] === '(') {
      if (depth === 0) {
        openParenIdx = i;
        break;
      }
      depth--;
    }
  }

  if (openParenIdx !== -1) {
    const preToken = before.slice(Math.max(0, openParenIdx - 8), openParenIdx);
    if (/\^\s*$/.test(preToken)) return 'Đang nhập Số mũ (Bấm ▼ hoặc ► để về dòng chính)';
    if (/(?:√|sqrt)\s*$/i.test(preToken)) return 'Đang nhập Căn bậc 2 (Bấm Ô tiếp hoặc ► để thoát)';
    if (/(?:∛|cbrt)\s*$/i.test(preToken)) return 'Đang nhập Căn bậc 3 (Bấm Ô tiếp hoặc ► để thoát)';
    if (/\babs\s*$/i.test(preToken)) return 'Đang nhập Trị tuyệt đối |...|';
    if (/\b(?:sin|cos|tan|cot|ln|log10|log2|log|exp)\s*$/i.test(preToken)) {
      return 'Đang nhập đối số trong hàm (Bấm Ô tiếp để thoát ngoặc)';
    }

    if (openParenIdx > 0 && before.slice(0, openParenIdx).trimEnd().endsWith('/')) {
      return 'Đang nhập Mẫu số (Bấm ▲ lên Tử số hoặc Ô tiếp)';
    }

    let closeParenIdx = -1;
    let d2 = 1;
    for (let j = openParenIdx + 1; j < rhs.length; j++) {
      if (rhs[j] === '(') d2++;
      else if (rhs[j] === ')') {
        d2--;
        if (d2 === 0) {
          closeParenIdx = j;
          break;
        }
      }
    }
    if (closeParenIdx !== -1 && rhs.slice(closeParenIdx + 1).trimStart().startsWith('/')) {
      return 'Đang nhập Tử số (Bấm ▼ hoặc Ô tiếp xuống Mẫu số)';
    }
  }

  if (/\^[0-9a-zA-Z.]*$/.test(before) && !/[+\-*/()]/.test(before.slice(before.lastIndexOf('^')))) {
    return 'Đang nhập Số mũ (Bấm ► để về dòng chính)';
  }

  if (!rhs.trim()) {
    return 'Chạm phím Casio hoặc gõ công thức bên phải dấu =';
  }
  if (after.length === 0) {
    return 'Chạm trực tiếp vào công thức hoặc dùng phím tròn để di chuyển';
  }
  return 'Đang chỉnh sửa công thức (chạm vào vị trí bất kỳ để dời con trỏ)';
}

const EMPTY_EXTRA_EQUATIONS: GraphFunctionSeries[] = [];

let sharedCasioAudioCtx: AudioContext | null = null;
function playCasioKeyTick(kind: 'key' | 'nav' | 'action' = 'key') {
  try {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedCasioAudioCtx) {
      sharedCasioAudioCtx = new AudioCtx();
    }
    if (sharedCasioAudioCtx.state === 'suspended') {
      sharedCasioAudioCtx.resume().catch(() => {});
    }
    const now = sharedCasioAudioCtx.currentTime;
    const osc = sharedCasioAudioCtx.createOscillator();
    const gain = sharedCasioAudioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(kind === 'nav' ? 760 : kind === 'action' ? 620 : 940, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.018);
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
    osc.connect(gain);
    gain.connect(sharedCasioAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.022);
  } catch {
    // Audio feedback is purely optional
  }
}

export const VirtualMathKeyboard: React.FC<VirtualMathKeyboardProps> = ({
  initialFormula = 'y = ',
  initialPrimaryColor = '#38bdf8',
  initialExtraEquations = EMPTY_EXTRA_EQUATIONS,
  initialActiveSeriesIndex = 0,
  isOpen,
  onClose,
  onApply,
  onApplyMulti,
  isEditing = false,
  titleOverride,
  applyLabelOverride,
}) => {
  const initialSplit = splitFormulaPrefix(initialFormula);
  const [lhsPrefix, setLhsPrefix] = useState<LhsPrefixOption>(initialSplit.prefix);
  const [rhsExpr, setRhsExpr] = useState<string>(initialSplit.rhs);
  const [cursorPos, setCursorPos] = useState<number>(initialSplit.rhs.length);
  const [activeTab, setActiveTab] = useState<'toan12' | 'vatly12'>('toan12');
  const [seriesList, setSeriesList] = useState<Array<{ id: string; equation: string; color: string }>>([
    { id: 'primary', equation: initialFormula, color: initialPrimaryColor || '#38bdf8' },
  ]);
  const [activeSeriesIdx, setActiveSeriesIdx] = useState<number>(0);
  const [pressedKeyId, setPressedKeyId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lcdFormulaRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef<boolean>(false);
  const lastInitKeyRef = useRef<string>('');
  const pointerHandledRef = useRef<boolean>(false);
  const pointerResetTimerRef = useRef<number | null>(null);
  const pressedKeyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pointerResetTimerRef.current !== null) {
        window.clearTimeout(pointerResetTimerRef.current);
      }
      if (pressedKeyTimerRef.current !== null) {
        window.clearTimeout(pressedKeyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }

    const safeExtras = initialExtraEquations || EMPTY_EXTRA_EQUATIONS;
    const initKey = JSON.stringify({
      initialFormula: initialFormula ?? 'y = ',
      initialPrimaryColor: initialPrimaryColor || '#38bdf8',
      safeExtras,
      initialActiveSeriesIndex,
    });

    if (wasOpenRef.current && lastInitKeyRef.current === initKey) {
      return;
    }
    wasOpenRef.current = true;
    lastInitKeyRef.current = initKey;

    const nextSeries: Array<{ id: string; equation: string; color: string }> = [
      { id: 'primary', equation: initialFormula || 'y = ', color: initialPrimaryColor || '#38bdf8' },
      ...safeExtras.map((eq, idx) => ({
        id: eq.id || `curve_${idx + 2}`,
        equation: eq.equation,
        color: eq.color || MULTI_CURVE_COLORS[(idx + 1) % MULTI_CURVE_COLORS.length],
      })),
    ];
    const clampedIdx = Math.max(0, Math.min(nextSeries.length - 1, initialActiveSeriesIndex));
    setSeriesList(nextSeries);
    setActiveSeriesIdx(clampedIdx);

    const targetEq = nextSeries[clampedIdx]?.equation || initialFormula;
    const split = splitFormulaPrefix(targetEq);
    setLhsPrefix(split.prefix);
    setRhsExpr(split.rhs);
    setCursorPos(split.rhs.length);
    if (split.prefix === 'x(t)' || split.prefix === 'v(t)' || split.prefix === 'a(t)') {
      setActiveTab('vatly12');
    } else {
      setActiveTab('toan12');
    }
    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus({ preventScroll: true });
        const len = split.rhs.length;
        try {
          inputRef.current.setSelectionRange(len, len);
        } catch (_) {}
      }
    });
  }, [isOpen, initialFormula, initialPrimaryColor, initialExtraEquations, initialActiveSeriesIndex]);

  const fullFormula = `${lhsPrefix} = ${rhsExpr}`;

  const parsed = useMemo(() => {
    return compileMathExpression(fullFormula);
  }, [fullFormula]);

  // Synchronous Live Casio Natural-V.P.A.M. KaTeX HTML (0ms lag on every tap/navigation)
  const katexHtml = useMemo(() => {
    try {
      const latexWithCursor = formatRhsWithCursorToLatex(rhsExpr, cursorPos, lhsPrefix);
      return katex.renderToString(latexWithCursor, {
        displayMode: true,
        throwOnError: false,
        strict: false,
        trust: (context) => context.command === '\\htmlData',
      });
    } catch {
      return null;
    }
  }, [rhsExpr, cursorPos, lhsPrefix]);

  const slotHint = useMemo(() => describeCursorSlot(rhsExpr, cursorPos), [rhsExpr, cursorPos]);

  const isTimeVariable = useMemo(() => {
    return (
      lhsPrefix === 'x(t)' ||
      lhsPrefix === 'v(t)' ||
      lhsPrefix === 'a(t)' ||
      /\bt\b/i.test(rhsExpr) ||
      activeTab === 'vatly12'
    );
  }, [lhsPrefix, rhsExpr, activeTab]);

  const currentPeriodT = useMemo(() => {
    const s = rhsExpr.toLowerCase().replace(/\s+/g, '');
    const trig = s.match(/(?:cos|sin)\s*\(\s*([^()]+)\s*\)/);
    if (!trig) return 1;
    const inside = trig[1];
    const match = inside.match(/([0-9.]*)\s*\*?\s*(?:π|pi)?\s*\*?\s*t/);
    if (!match) return 1;
    const hasPi = /π|pi/.test(match[0]);
    const num = match[1] === '' || match[1] === '+' ? 1 : parseFloat(match[1]) || 1;
    let omega = num * (hasPi ? Math.PI : 1);
    const div = inside.match(/(?:t|\))\s*\/\s*([0-9.]+)/);
    if (div && parseFloat(div[1]) > 0) {
      omega /= parseFloat(div[1]);
    }
    if (omega > 0) {
      const T = (2 * Math.PI) / omega;
      return Number(T.toFixed(2));
    }
    return 1;
  }, [rhsExpr]);

  const handleSetPeriodT = (newT: number) => {
    if (newT <= 0) return;
    const ratio = 2 / newT;
    let omegaTerm = '';
    if (Math.abs(ratio - 1) < 0.01) omegaTerm = 'π';
    else if (Math.abs(ratio - 2) < 0.01) omegaTerm = '2π';
    else if (Math.abs(ratio - 4) < 0.01) omegaTerm = '4π';
    else if (Math.abs(ratio - 0.5) < 0.01) omegaTerm = '0.5π';
    else if (Number.isInteger(ratio)) omegaTerm = `${ratio}π`;
    else omegaTerm = `${Number(ratio.toFixed(2))}π`;

    setLhsPrefix((p) => (p === 'y' || p === 'f(x)' ? 'x(t)' : p));
    setRhsExpr((prev) => {
      if (/(cos|sin)\s*\([^)]*t[^)]*\)/i.test(prev)) {
        return prev.replace(
          /(cos|sin)\s*\(\s*([0-9.]*)\s*\*?\s*(?:π|pi)?\s*\*?\s*t(\s*[+-]\s*[^)]*)?\s*\)/gi,
          (_match, fnName, _oldOmega, phase) => `${fnName}(${omegaTerm}t${phase || ''})`
        );
      }
      return `4cos(${omegaTerm}t)`;
    });
  };

  if (!isOpen) return null;

  const triggerKeyFeedback = (keyId?: string, soundKind: 'key' | 'nav' | 'action' = 'key') => {
    playCasioKeyTick(soundKind);
    if (!keyId) return;
    setPressedKeyId(keyId);
    if (pressedKeyTimerRef.current !== null) {
      window.clearTimeout(pressedKeyTimerRef.current);
    }
    pressedKeyTimerRef.current = window.setTimeout(() => {
      setPressedKeyId(null);
      pressedKeyTimerRef.current = null;
    }, 115);
  };

  const bindKeyPress = (action: () => void, keyId?: string, soundKind: 'key' | 'nav' | 'action' = 'key') => ({
    'data-pressed': keyId && pressedKeyId === keyId ? 'true' : undefined,
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      e.preventDefault();
      e.stopPropagation();
      pointerHandledRef.current = true;
      if (pointerResetTimerRef.current !== null) {
        window.clearTimeout(pointerResetTimerRef.current);
      }
      pointerResetTimerRef.current = window.setTimeout(() => {
        pointerHandledRef.current = false;
        pointerResetTimerRef.current = null;
      }, 400);
      triggerKeyFeedback(keyId, soundKind);
      action();
    },
    onClick: (e: React.MouseEvent<HTMLElement>) => {
      e.stopPropagation();
      if (pointerHandledRef.current) {
        pointerHandledRef.current = false;
        if (pointerResetTimerRef.current !== null) {
          window.clearTimeout(pointerResetTimerRef.current);
          pointerResetTimerRef.current = null;
        }
        return;
      }
      triggerKeyFeedback(keyId, soundKind);
      action();
    },
  });

  const getActiveSelection = () => {
    const input = inputRef.current;
    if (input && typeof document !== 'undefined' && document.activeElement === input && input.selectionStart !== null) {
      const start = Math.max(0, Math.min(rhsExpr.length, input.selectionStart));
      const end = Math.max(start, Math.min(rhsExpr.length, input.selectionEnd ?? start));
      return { start, end };
    }
    const safePos = Math.max(0, Math.min(rhsExpr.length, cursorPos));
    return { start: safePos, end: safePos };
  };

  const syncCursorFromInput = () => {
    const input = inputRef.current;
    if (input) {
      setCursorPos(Math.max(0, Math.min(rhsExpr.length, input.selectionStart ?? rhsExpr.length)));
    }
  };

  const syncActiveSeriesFormula = (nextLhs: LhsPrefixOption, nextRhs: string) => {
    const combined = `${nextLhs} = ${nextRhs}`;
    setSeriesList((prev) =>
      prev.map((item, idx) => (idx === activeSeriesIdx ? { ...item, equation: combined } : item))
    );
  };

  const applyRhsChange = (nextVal: string, nextCursorPos: number, overridePrefix?: LhsPrefixOption) => {
    const clampedPos = Math.max(0, Math.min(nextVal.length, nextCursorPos));
    setRhsExpr(nextVal);
    setCursorPos(clampedPos);
    syncActiveSeriesFormula(overridePrefix || lhsPrefix, nextVal);
    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus({ preventScroll: true });
        try {
          inputRef.current.setSelectionRange(clampedPos, clampedPos);
        } catch (_) {}
      }
    });
  };

  const handleSelectSeries = (nextIdx: number) => {
    if (nextIdx === activeSeriesIdx || nextIdx < 0 || nextIdx >= seriesList.length) return;
    const currentEq = `${lhsPrefix} = ${rhsExpr}`;
    const updatedList = seriesList.map((item, idx) =>
      idx === activeSeriesIdx ? { ...item, equation: currentEq } : item
    );
    setSeriesList(updatedList);
    setActiveSeriesIdx(nextIdx);
    const targetSplit = splitFormulaPrefix(updatedList[nextIdx].equation);
    setLhsPrefix(targetSplit.prefix);
    setRhsExpr(targetSplit.rhs);
    setCursorPos(targetSplit.rhs.length);
    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus({ preventScroll: true });
        try {
          inputRef.current.setSelectionRange(targetSplit.rhs.length, targetSplit.rhs.length);
        } catch (_) {}
      }
    });
  };

  const handleAddExtraSeries = () => {
    if (seriesList.length >= 6) return;
    const currentEq = `${lhsPrefix} = ${rhsExpr}`;
    const updatedList = seriesList.map((item, idx) =>
      idx === activeSeriesIdx ? { ...item, equation: currentEq } : item
    );
    const nextColor = MULTI_CURVE_COLORS[updatedList.length % MULTI_CURVE_COLORS.length];
    const defaultExtras = ['x+1', '-x+2', 'x^2', '2x-1', 'sin(x)'];
    const defaultRhs = defaultExtras[(updatedList.length - 1) % defaultExtras.length] || 'x+1';
    const newItem = {
      id: `curve_${Date.now()}_${updatedList.length}`,
      equation: `y = ${defaultRhs}`,
      color: nextColor,
    };
    const nextAll = [...updatedList, newItem];
    setSeriesList(nextAll);
    setActiveSeriesIdx(nextAll.length - 1);
    setLhsPrefix('y');
    setRhsExpr(defaultRhs);
    setCursorPos(defaultRhs.length);
    requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
  };

  const handleRemoveSeries = (idxToRemove: number) => {
    if (idxToRemove <= 0 || seriesList.length <= 1) return;
    const currentEq = `${lhsPrefix} = ${rhsExpr}`;
    const synced = seriesList.map((item, idx) =>
      idx === activeSeriesIdx ? { ...item, equation: currentEq } : item
    );
    const filtered = synced.filter((_, idx) => idx !== idxToRemove);
    const nextIdx = Math.max(0, Math.min(filtered.length - 1, activeSeriesIdx >= idxToRemove ? activeSeriesIdx - 1 : activeSeriesIdx));
    setSeriesList(filtered);
    setActiveSeriesIdx(nextIdx);
    const split = splitFormulaPrefix(filtered[nextIdx].equation);
    setLhsPrefix(split.prefix);
    setRhsExpr(split.rhs);
    setCursorPos(split.rhs.length);
  };

  const handleSetActiveCurveColor = (newColor: string) => {
    setSeriesList((prev) =>
      prev.map((item, idx) => (idx === activeSeriesIdx ? { ...item, color: newColor } : item))
    );
  };

  const handleSubmitFormula = () => {
    if (isApplyDisabled) return;
    const currentFull = `${lhsPrefix} = ${rhsExpr.trim()}`;
    if (onApplyMulti) {
      const synced = seriesList.map((item, idx) =>
        idx === activeSeriesIdx ? { ...item, equation: currentFull } : item
      );
      const primary = synced[0] || { equation: currentFull, color: initialPrimaryColor || '#38bdf8' };
      const extras: GraphFunctionSeries[] = synced
        .slice(1)
        .filter((s) => s.equation.replace(/^(y|f\(x\)|x\(t\)|v\(t\)|a\(t\))\s*=\s*/i, '').trim().length > 0)
        .map((s) => ({
          id: s.id,
          equation: s.equation.trim(),
          color: s.color,
          visible: true,
        }));
      onApplyMulti(primary.equation.trim(), primary.color, extras);
      return;
    }
    onApply(currentFull);
  };

  /**
   * Direct Click / Tap anywhere on the rendered Casio LCD formula to move cursor cleanly.
   */
  const handleLcdPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const container = lcdFormulaRef.current;
    if (!container) {
      inputRef.current?.focus({ preventScroll: true });
      return;
    }

    const katexHtmlEl = container.querySelector('.katex-html') as HTMLElement | null;
    const atomEls = Array.from(container.querySelectorAll<HTMLElement>('.katex-html [data-s]'));

    if (atomEls.length === 0) {
      applyRhsChange(rhsExpr, 0);
      return;
    }

    const x = e.clientX;
    const y = e.clientY;

    let hitEl: HTMLElement | null = null;
    let bestArea = Infinity;
    const validAtoms: Array<{ el: HTMLElement; rect: DOMRect }> = [];

    for (const el of atomEls) {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 && rect.height <= 0) continue;
      validAtoms.push({ el, rect });
      if (
        x >= rect.left - 3 &&
        x <= rect.right + 3 &&
        y >= rect.top - 4 &&
        y <= rect.bottom + 4
      ) {
        const area = rect.width * rect.height;
        if (area < bestArea) {
          bestArea = area;
          hitEl = el;
        }
      }
    }

    if (!hitEl && katexHtmlEl) {
      const htmlRect = katexHtmlEl.getBoundingClientRect();
      if (x > htmlRect.right + 8) {
        applyRhsChange(rhsExpr, rhsExpr.length);
        return;
      }
    }

    if (!hitEl && validAtoms.length > 0) {
      let minScore = Infinity;
      for (const { el, rect } of validAtoms) {
        const dx = x < rect.left ? rect.left - x : x > rect.right ? x - rect.right : 0;
        const dy = y < rect.top ? rect.top - y : y > rect.bottom ? y - rect.bottom : 0;
        const score = dx * dx + (dy * 2.4) * (dy * 2.4);
        if (score < minScore) {
          minScore = score;
          hitEl = el;
        }
      }
    }

    if (hitEl) {
      const s = Number(hitEl.dataset.s);
      const en = Number(hitEl.dataset.e);
      if (!Number.isNaN(s) && !Number.isNaN(en)) {
        if (s === en) {
          applyRhsChange(rhsExpr, s);
          return;
        }
        const rect = hitEl.getBoundingClientRect();
        const midX = (rect.left + rect.right) / 2;
        applyRhsChange(rhsExpr, x < midX ? s : en);
        return;
      }
    }

    applyRhsChange(rhsExpr, rhsExpr.length);
  };

  const insertSymbol = (sym: string, cursorOffset?: number) => {
    const { start, end } = getActiveSelection();
    const nextVal = rhsExpr.substring(0, start) + sym + rhsExpr.substring(end);
    const nextPos = cursorOffset !== undefined ? start + cursorOffset : start + sym.length;
    applyRhsChange(nextVal, nextPos);
  };

  const insertSmartPower = (powerStr: '^2' | '^3' | '^()') => {
    const { start, end } = getActiveSelection();
    const selected = rhsExpr.substring(start, end).trim();

    if (selected.length > 0 && powerStr === '^()') {
      const replacement = `(${selected})^()`;
      const nextVal = rhsExpr.substring(0, start) + replacement + rhsExpr.substring(end);
      applyRhsChange(nextVal, start + replacement.length - 1);
      return;
    }

    const before = rhsExpr.substring(0, start).trimEnd();
    const lastChar = before.slice(-1);
    const needsBaseVar = !before || ['+', '-', '*', '/', '(', '|'].includes(lastChar);
    const baseVar = lhsPrefix === 'x(t)' || lhsPrefix === 'v(t)' || lhsPrefix === 'a(t)' ? 't' : 'x';

    if (powerStr === '^()') {
      const token = needsBaseVar ? `${baseVar}^()` : '^()';
      const nextVal = rhsExpr.substring(0, start) + token + rhsExpr.substring(end);
      applyRhsChange(nextVal, start + token.length - 1);
    } else {
      const expDigits = powerStr.slice(1);
      const wrappedPow = `^(${expDigits})`;
      const token = needsBaseVar ? `${baseVar}${wrappedPow}` : wrappedPow;
      const nextVal = rhsExpr.substring(0, start) + token + rhsExpr.substring(end);
      applyRhsChange(nextVal, start + token.length);
    }
  };

  const insertTemplateWrapper = (fnName: string) => {
    const { start, end } = getActiveSelection();
    const selected = rhsExpr.substring(start, end).trim();

    if (selected.length > 0) {
      const replacement = `${fnName}(${selected})`;
      const nextVal = rhsExpr.substring(0, start) + replacement + rhsExpr.substring(end);
      applyRhsChange(nextVal, start + replacement.length);
    } else {
      const replacement = `${fnName}()`;
      const nextVal = rhsExpr.substring(0, start) + replacement + rhsExpr.substring(end);
      applyRhsChange(nextVal, start + fnName.length + 1);
    }
  };

  const handleInsertFractionMathType = () => {
    const { start, end } = getActiveSelection();
    const selected = rhsExpr.substring(start, end).trim();

    if (selected.length > 0) {
      const cleanSel = selected.startsWith('(') && selected.endsWith(')') ? selected.slice(1, -1) : selected;
      const replacement = `(${cleanSel})/()`;
      const nextVal = rhsExpr.substring(0, start) + replacement + rhsExpr.substring(end);
      applyRhsChange(nextVal, start + cleanSel.length + 4);
    } else {
      const replacement = '()/()';
      const nextVal = rhsExpr.substring(0, start) + replacement + rhsExpr.substring(end);
      applyRhsChange(nextVal, start + 1);
    }
  };

  const handleNextMathSlot = (reverse = false) => {
    const cur = getActiveSelection().start;

    if (!reverse) {
      const rest = rhsExpr.slice(cur);
      const fracBridge = rest.match(/^([^()]*)\)\s*\/\s*\(/);
      if (fracBridge) {
        applyRhsChange(rhsExpr, cur + fracBridge[0].length);
        return;
      }

      const closeIdx = rhsExpr.indexOf(')', cur);
      if (closeIdx !== -1) {
        applyRhsChange(rhsExpr, closeIdx + 1);
        return;
      }

      applyRhsChange(rhsExpr, rhsExpr.length);
    } else {
      const before = rhsExpr.slice(0, cur);
      const revBridge = before.match(/\)\s*\/\s*\(([^()]*)$/);
      if (revBridge && revBridge.index !== undefined) {
        applyRhsChange(rhsExpr, revBridge.index);
        return;
      }
      const openIdx = before.lastIndexOf('(');
      if (openIdx !== -1) {
        applyRhsChange(rhsExpr, openIdx + 1);
        return;
      }
      applyRhsChange(rhsExpr, 0);
    }
  };

  const handleMoveCursorLeft = () => {
    const cur = getActiveSelection().start;
    if (cur <= 0) {
      applyRhsChange(rhsExpr, 0);
      return;
    }

    const before = rhsExpr.slice(0, cur);
    if (before.endsWith(')/(')) {
      applyRhsChange(rhsExpr, cur - 3);
      return;
    }
    const tokenLeftMatch = before.match(/(arcsin|arccos|arctan|sin|cos|tan|cot|sqrt|cbrt|abs|log10|log2|log|ln|exp|√|∛|\^)\($/i);
    if (tokenLeftMatch) {
      applyRhsChange(rhsExpr, cur - tokenLeftMatch[0].length);
      return;
    }
    if (before.endsWith('^')) {
      applyRhsChange(rhsExpr, cur - 1);
      return;
    }

    let nextPos = cur - 1;
    while (nextPos > 0 && /[a-zA-Z]/.test(rhsExpr[nextPos - 1]) && /[a-zA-Z]/.test(rhsExpr[nextPos])) {
      nextPos--;
    }
    applyRhsChange(rhsExpr, Math.max(0, nextPos));
  };

  const tryExitInlineExponent = (cur: number): boolean => {
    const before = rhsExpr.slice(0, cur);
    const after = rhsExpr.slice(cur);
    const inlinePowMatch = before.match(/(\^)(-?[0-9a-zA-Zπ.]+)$/);
    if (inlinePowMatch && inlinePowMatch.index !== undefined) {
      // Only wrap/exit if cursor is at the end of the exponent token
      if (after.length === 0 || !/[0-9a-zA-Zπ.]/.test(after[0])) {
        const expText = inlinePowMatch[2];
        const prefixBeforePow = before.slice(0, inlinePowMatch.index);
        const wrapped = `${prefixBeforePow}^(${expText})`;
        const nextVal = `${wrapped}${after}`;
        applyRhsChange(nextVal, wrapped.length);
        return true;
      }
    }
    return false;
  };

  const handleMoveCursorRight = () => {
    const cur = getActiveSelection().end;

    // 1. If cursor is at the end of an inline unparenthesized exponent (e.g. x^2|), wrap as x^(2) and exit onto baseline x^(2)|
    if (tryExitInlineExponent(cur)) {
      return;
    }

    if (cur >= rhsExpr.length) {
      applyRhsChange(rhsExpr, rhsExpr.length);
      return;
    }

    const after = rhsExpr.slice(cur);
    if (after.startsWith(')/(')) {
      applyRhsChange(rhsExpr, cur + 3);
      return;
    }
    const tokenRightMatch = after.match(/^(arcsin|arccos|arctan|sin|cos|tan|cot|sqrt|cbrt|abs|log10|log2|log|ln|exp|√|∛|\^)\(/i);
    if (tokenRightMatch) {
      applyRhsChange(rhsExpr, cur + tokenRightMatch[0].length);
      return;
    }
    if (after.startsWith('^')) {
      applyRhsChange(rhsExpr, cur + 1);
      return;
    }

    let nextPos = cur + 1;
    while (nextPos < rhsExpr.length && /[a-zA-Z]/.test(rhsExpr[nextPos - 1]) && /[a-zA-Z]/.test(rhsExpr[nextPos])) {
      nextPos++;
    }
    if (nextPos < rhsExpr.length && rhsExpr[nextPos] === '(' && nextPos - cur > 1) {
      nextPos++;
    }
    applyRhsChange(rhsExpr, Math.min(rhsExpr.length, nextPos));
  };

  const handleMoveCursorUp = () => {
    const cur = getActiveSelection().start;
    const before = rhsExpr.slice(0, cur);

    const denMatch = before.match(/\)\s*\/\s*\(([^()]*)$/);
    if (denMatch && denMatch.index !== undefined) {
      applyRhsChange(rhsExpr, denMatch.index);
      return;
    }

    if (cur > 0 && rhsExpr[cur - 1] === ')') {
      let depth = 0;
      for (let i = cur - 1; i >= 0; i--) {
        if (rhsExpr[i] === ')') depth++;
        else if (rhsExpr[i] === '(') {
          depth--;
          if (depth === 0) {
            if (i > 0 && rhsExpr[i - 1] === '^') {
              applyRhsChange(rhsExpr, cur - 1);
              return;
            }
            break;
          }
        }
      }
    }

    const slashIdx = rhsExpr.lastIndexOf('/', cur);
    if (slashIdx !== -1) {
      const openParen = rhsExpr.lastIndexOf('(', slashIdx);
      const targetPos = openParen !== -1 ? openParen + 1 : Math.max(0, slashIdx - 1);
      applyRhsChange(rhsExpr, targetPos);
      return;
    }
    const forwardSlash = rhsExpr.indexOf('/', cur);
    if (forwardSlash !== -1) {
      const openParen = rhsExpr.lastIndexOf('(', forwardSlash);
      const targetPos = openParen !== -1 ? openParen + 1 : Math.max(0, forwardSlash - 1);
      applyRhsChange(rhsExpr, targetPos);
      return;
    }
    applyRhsChange(rhsExpr, 0);
  };

  const handleMoveCursorDown = () => {
    const cur = getActiveSelection().start;
    const before = rhsExpr.slice(0, cur);
    const rest = rhsExpr.slice(cur);

    if (tryExitInlineExponent(cur)) {
      return;
    }

    const openIdx = before.lastIndexOf('^(');
    if (openIdx !== -1) {
      let depth = 1;
      let closeIdx = -1;
      for (let i = openIdx + 2; i < rhsExpr.length; i++) {
        if (rhsExpr[i] === '(') depth++;
        else if (rhsExpr[i] === ')') {
          depth--;
          if (depth === 0) {
            closeIdx = i;
            break;
          }
        }
      }
      if (closeIdx !== -1 && cur <= closeIdx) {
        applyRhsChange(rhsExpr, closeIdx + 1);
        return;
      }
    }

    const fracBridge = rest.match(/^([^()]*)\)\s*\/\s*\(/);
    if (fracBridge) {
      applyRhsChange(rhsExpr, cur + fracBridge[0].length);
      return;
    }

    const slashIdx = rhsExpr.indexOf('/', cur);
    if (slashIdx !== -1) {
      const targetPos = slashIdx + (rhsExpr[slashIdx + 1] === '(' ? 2 : 1);
      applyRhsChange(rhsExpr, targetPos);
      return;
    }
    applyRhsChange(rhsExpr, rhsExpr.length);
  };

  const handleDeleteChar = () => {
    const { start, end } = getActiveSelection();

    if (start !== end) {
      const nextVal = rhsExpr.substring(0, start) + rhsExpr.substring(end);
      applyRhsChange(nextVal, start);
      return;
    }

    if (start <= 0) {
      applyRhsChange(rhsExpr, 0);
      return;
    }

    if (rhsExpr.slice(start - 1, start + 4) === '()/()') {
      const nextVal = rhsExpr.slice(0, start - 1) + rhsExpr.slice(start + 4);
      applyRhsChange(nextVal, start - 1);
      return;
    }
    const before = rhsExpr.slice(0, start);
    if (before.endsWith('()/()')) {
      const nextVal = rhsExpr.slice(0, start - 5) + rhsExpr.slice(start);
      applyRhsChange(nextVal, start - 5);
      return;
    }
    if (before.endsWith('^(') && rhsExpr[start] === ')') {
      const nextVal = rhsExpr.slice(0, start - 2) + rhsExpr.slice(start + 1);
      applyRhsChange(nextVal, start - 2);
      return;
    }
    const singlePowMatch = before.match(/\^\([0-9a-zA-Z]?\)$/);
    if (singlePowMatch) {
      const rmStart = start - singlePowMatch[0].length;
      const nextVal = rhsExpr.slice(0, rmStart) + rhsExpr.slice(start);
      applyRhsChange(nextVal, rmStart);
      return;
    }
    const fnOpenMatch = before.match(/(arcsin|arccos|arctan|sin|cos|tan|cot|sqrt|cbrt|abs|log10|log2|log|ln|exp|√|∛)\($/i);
    if (fnOpenMatch && rhsExpr[start] === ')') {
      const rmStart = start - fnOpenMatch[0].length;
      const nextVal = rhsExpr.slice(0, rmStart) + rhsExpr.slice(start + 1);
      applyRhsChange(nextVal, rmStart);
      return;
    }
    const fnEmptyAfterMatch = before.match(/(arcsin|arccos|arctan|sin|cos|tan|cot|sqrt|cbrt|abs|log10|log2|log|ln|exp|√|∛)\(\)$/i);
    if (fnEmptyAfterMatch) {
      const rmStart = start - fnEmptyAfterMatch[0].length;
      const nextVal = rhsExpr.slice(0, rmStart) + rhsExpr.slice(start);
      applyRhsChange(nextVal, rmStart);
      return;
    }

    const nextVal = rhsExpr.substring(0, start - 1) + rhsExpr.substring(start);
    applyRhsChange(nextVal, start - 1);
  };

  const handleClearRhsOnly = () => {
    applyRhsChange('', 0);
  };

  const toan12Presets: Array<{ label: string; prefix: LhsPrefixOption; rhs: string; preview: string }> = [
    { label: 'Bậc ba', prefix: 'y', rhs: '2x^3-3x+1', preview: '2x³-3x+1' },
    { label: 'Trùng phương', prefix: 'y', rhs: 'x^4-2x^2-1', preview: 'x⁴-2x²-1' },
    { label: 'Nhất biến', prefix: 'y', rhs: '(2x+1)/(x-1)', preview: '(2x+1)/(x-1)' },
    { label: 'Hữu tỉ 2/1', prefix: 'y', rhs: '(x^2-x+1)/(x-1)', preview: '(x²-x+1)/(x-1)' },
    { label: 'Trị tuyệt đối', prefix: 'y', rhs: 'abs(x^2-4)', preview: '|x²-4|' },
    { label: 'Căn bậc 2', prefix: 'y', rhs: '√(4-x^2)', preview: '√(4-x²)' },
  ];

  const vatly12Presets: Array<{ label: string; prefix: LhsPrefixOption; rhs: string; preview: string }> = [
    { label: 'Điều hòa', prefix: 'x(t)', rhs: '4cos(2πt)', preview: '4cos(2πt)' },
    { label: 'Lệch pha', prefix: 'x(t)', rhs: '4cos(2πt-π/3)', preview: '4cos(2πt-π/3)' },
    { label: 'Vận tốc v(t)', prefix: 'v(t)', rhs: '-8π*sin(2πt)', preview: '-8πsin(2πt)' },
    { label: 'Gia tốc a(t)', prefix: 'a(t)', rhs: '-16π^2*cos(2πt)', preview: '-16π²cos(2πt)' },
    { label: 'Tắt dần', prefix: 'x(t)', rhs: '4e^(-0.2t)cos(2πt)', preview: '4e⁻⁰·²ᵗcos(2πt)' },
    { label: 'Tổng hợp DĐ', prefix: 'x(t)', rhs: '3cos(2πt)+4sin(2πt)', preview: '3cos+4sin' },
  ];

  const isApplyDisabled = !rhsExpr.trim() || Boolean(parsed.error);

  // Shared Authentic Casio fx-580VN X Key Styles (3 strict tonal families + smooth tactile depression)
  const casioDarkKeyClass =
    'rounded-[9px] bg-gradient-to-b from-[#3d434f] via-[#282c36] to-[#1b1e25] hover:from-[#4b5260] hover:to-[#242831] text-white border-t border-x border-zinc-400/45 shadow-[0_3px_0_#090b0e,0_3px_6px_rgba(0,0,0,0.45)] active:translate-y-[2.5px] active:scale-[0.96] active:shadow-[0_1px_0_#090b0e] active:brightness-110 data-[pressed=true]:translate-y-[2.5px] data-[pressed=true]:scale-[0.96] data-[pressed=true]:shadow-[0_1px_0_#090b0e] data-[pressed=true]:brightness-115 transition-[transform,box-shadow,filter] duration-75 ease-out cursor-pointer select-none flex flex-col items-center justify-center touch-manipulation';

  const casioIvoryKeyClass =
    'rounded-[9px] bg-gradient-to-b from-[#ffffff] via-[#eef1f6] to-[#d6dbe4] hover:from-[#ffffff] hover:to-[#e2e7ef] text-zinc-950 border-t border-x border-white shadow-[0_3.5px_0_#6b7280,0_3px_6px_rgba(0,0,0,0.45)] active:translate-y-[2.5px] active:scale-[0.96] active:shadow-[0_1px_0_#6b7280] active:brightness-95 data-[pressed=true]:translate-y-[2.5px] data-[pressed=true]:scale-[0.96] data-[pressed=true]:shadow-[0_1px_0_#6b7280] data-[pressed=true]:bg-[#dbe4f0] transition-[transform,box-shadow,filter] duration-75 ease-out cursor-pointer select-none flex items-center justify-center touch-manipulation';

  const casioBlueKeyClass =
    'rounded-[9px] bg-gradient-to-b from-[#3d70a3] via-[#2a5682] to-[#1d3d5e] hover:from-[#4981b8] hover:to-[#244a72] text-white border-t border-x border-[#8abae6]/55 shadow-[0_3.5px_0_#0d1f33,0_3px_6px_rgba(0,0,0,0.45)] active:translate-y-[2.5px] active:scale-[0.96] active:shadow-[0_1px_0_#0d1f33] active:brightness-110 data-[pressed=true]:translate-y-[2.5px] data-[pressed=true]:scale-[0.96] data-[pressed=true]:shadow-[0_1px_0_#0d1f33] data-[pressed=true]:brightness-115 transition-[transform,box-shadow,filter] duration-75 ease-out cursor-pointer select-none flex items-center justify-center touch-manipulation';

  const lcdFormulaSizeClass =
    rhsExpr.length <= 14
      ? '[&_.katex]:text-[3.35rem] sm:[&_.katex]:text-[4rem] xl:[&_.katex]:text-[4.45rem]'
      : rhsExpr.length <= 26
        ? '[&_.katex]:text-[2.75rem] sm:[&_.katex]:text-[3.25rem] xl:[&_.katex]:text-[3.65rem]'
        : '[&_.katex]:text-[2.2rem] sm:[&_.katex]:text-[2.65rem] xl:[&_.katex]:text-[3rem]';

  return (
    <div className="fixed inset-0 z-[10080] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-3 select-none animate-in fade-in duration-100">
      {/* Authentic Casio fx-580VN X Metallic & Matte Graphite Chassis */}
      <div
        className="w-full max-w-[1140px] max-h-[96vh] overflow-y-auto lg:overflow-hidden rounded-[26px] p-[6px] shadow-[0_28px_70px_rgba(0,0,0,0.85)]"
        style={{
          background: 'linear-gradient(145deg, #c5cad2 0%, #6b7280 35%, #374151 75%, #1f242c 100%)',
        }}
      >
        <div
          className="rounded-[21px] p-3 sm:p-3.5 text-white flex flex-col gap-2.5"
          style={{
            backgroundColor: '#1a1c20',
            backgroundImage:
              'radial-gradient(#282c34 1px, transparent 1px), radial-gradient(#22252c 1px, #17191d 1px)',
            backgroundSize: '8px 8px',
            backgroundPosition: '0 0, 4px 4px',
          }}
        >
          {/* COMPACT CASIO HEADER BAR */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2 border-b border-zinc-700/70">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex flex-col leading-none shrink-0">
                <span className="text-white font-black tracking-[0.16em] text-sm sm:text-base">
                  CASIO
                </span>
                <span className="text-[10px] text-zinc-300 font-bold italic font-serif tracking-wider">
                  fx-580VN X
                </span>
              </div>
              <div className="h-6 w-[1px] bg-zinc-700 hidden sm:block" />
              <div className="min-w-0">
                <h3 className="font-bold text-xs sm:text-sm text-zinc-100 flex items-center gap-2 truncate">
                  <span>{titleOverride || 'Trình Soạn Thảo Hàm Số Trực Quan'}</span>
                  <span className="hidden md:inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-200 border border-zinc-600/70 font-mono font-semibold">
                    <Lock className="w-3 h-3 text-[#ffd644]" />
                    <span>{lhsPrefix} = mặc định</span>
                  </span>
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center bg-[#111317] p-0.5 rounded-lg border border-zinc-700 text-xs font-bold">
                {(['y', 'f(x)', 'x(t)', 'v(t)'] as LhsPrefixOption[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setLhsPrefix(opt);
                      syncActiveSeriesFormula(opt, rhsExpr);
                    }}
                    className={`px-2.5 py-1 rounded-md transition-all cursor-pointer font-serif ${
                      lhsPrefix === opt
                        ? 'bg-[#2a5682] text-white font-black shadow-sm border border-[#7fb0e0]/40'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                    title={`Đặt vế trái cố định là ${opt} =`}
                  >
                    {opt}=
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="min-w-[40px] min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white border-2 border-rose-300/85 shadow-[0_4px_14px_rgba(225,29,72,0.5)] transition-all cursor-pointer flex items-center justify-center gap-1.5 font-black text-xs active:scale-95 shrink-0"
                title="Đóng cửa sổ"
                aria-label="Đóng"
              >
                <X className="w-5 h-5 stroke-[2.75]" />
                <span>Đóng</span>
              </button>
            </div>
          </div>

          {/* 2-COLUMN WORKSPACE: COLUMN 1 (MULTI-CURVE BAR + ENLARGED LCD + PRESETS + CTA) | COLUMN 2 (SCIENTIFIC + MIDDLE CIRCULAR D-PAD + NUMPAD) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
            {/* LEFT COLUMN: ENLARGED LCD SCREEN + PRESETS + APPLY */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-2.5">
              {/* MULTI-CURVE MANAGEMENT BAR (WHEN PLOTTING MULTIPLE FUNCTIONS ON ONE COORDINATE AXES) */}
              {onApplyMulti && (
                <div className="rounded-xl p-2 bg-[#15171b] border border-zinc-700/80 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1 flex-wrap">
                      {seriesList.map((item, idx) => {
                        const isSelected = idx === activeSeriesIdx;
                        return (
                          <div
                            key={item.id}
                            className={`flex items-center rounded-lg border text-[11px] font-bold transition-all ${
                              isSelected
                                ? 'bg-[#2a5682] border-[#7fb0e0] text-white shadow-sm'
                                : 'bg-[#20242c] border-zinc-700 text-zinc-300 hover:text-white'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectSeries(idx)}
                              className="px-2 py-1 flex items-center gap-1.5 cursor-pointer"
                              title={`Chỉnh sửa đường cong (C${idx + 1})`}
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full border border-white/70 shrink-0"
                                style={{ backgroundColor: item.color }}
                              />
                              <span>y{idx + 1}</span>
                            </button>
                            {idx > 0 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveSeries(idx)}
                                className="pr-1.5 pl-0.5 py-1 text-zinc-400 hover:text-rose-400 cursor-pointer"
                                title="Xóa hàm này khỏi hệ trục"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                      {seriesList.length < 6 && (
                        <button
                          type="button"
                          onClick={handleAddExtraSeries}
                          className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-600 text-[11px] font-bold text-[#ffd644] flex items-center gap-1 cursor-pointer"
                          title="Vẽ thêm hàm số khác trên cùng 1 hệ trục tọa độ Oxy"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Thêm hàm</span>
                        </button>
                      )}
                    </div>

                    {/* Curve-only color swatches for active series */}
                    <div className="flex items-center gap-1" title="Chỉ đổi màu đường cong đồ thị đang chọn (giữ nguyên hệ trục)">
                      {MULTI_CURVE_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => handleSetActiveCurveColor(c)}
                          className={`w-4 h-4 rounded-full border transition-transform cursor-pointer ${
                            (seriesList[activeSeriesIdx]?.color || '#38bdf8') === c
                              ? 'border-white scale-125 ring-1 ring-[#ffd644]'
                              : 'border-white/30 hover:scale-110'
                          }`}
                          style={{ backgroundColor: c }}
                          aria-label={`Chọn màu đường đồ thị ${c}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 1. AUTHENTIC CASIO NATURAL-V.P.A.M. LCD SCREEN */}
              <div className="flex-1 flex flex-col rounded-2xl p-[5px] bg-[#101216] border border-zinc-700 shadow-[inset_0_3px_8px_rgba(0,0,0,0.85)]">
                <div
                  onPointerDown={handleLcdPointerDown}
                  className="flex-1 min-h-[250px] sm:min-h-[295px] rounded-[11px] px-3.5 py-2.5 flex flex-col justify-between border border-[#8f9d8b] shadow-[inset_0_3px_7px_rgba(0,0,0,0.3)] relative cursor-text overflow-hidden"
                  style={{
                    background: 'linear-gradient(180deg, #cad5c6 0%, #bfccb9 60%, #b4c1ae 100%)',
                  }}
                >
                  <input
                    ref={inputRef}
                    type="text"
                    inputMode="none"
                    value={rhsExpr}
                      onChange={(e) => {
                        const stripped = stripAccidentalLhsPrefix(e.target.value);
                        setRhsExpr(stripped);
                        syncActiveSeriesFormula(lhsPrefix, stripped);
                        requestAnimationFrame(syncCursorFromInput);
                      }}
                      onSelect={syncCursorFromInput}
                      onKeyUp={syncCursorFromInput}
                      onKeyDown={(e) => {
                        if (e.key === 'Tab') {
                          e.preventDefault();
                          handleNextMathSlot(e.shiftKey);
                        } else if (e.key === 'ArrowLeft') {
                          e.preventDefault();
                          handleMoveCursorLeft();
                        } else if (e.key === 'ArrowRight') {
                          e.preventDefault();
                          handleMoveCursorRight();
                        } else if (e.key === 'ArrowUp') {
                          e.preventDefault();
                          handleMoveCursorUp();
                        } else if (e.key === 'ArrowDown') {
                          e.preventDefault();
                          handleMoveCursorDown();
                        } else if (e.key === 'Enter' && !isApplyDisabled) {
                          e.preventDefault();
                          handleSubmitFormula();
                        }
                      }}
                    aria-label="Nhập biểu thức hàm số"
                    className="absolute top-1 left-1 w-1 h-1 opacity-0 pointer-events-none"
                  />

                  {/* Casio LCD Top Status Bar */}
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#141c14]/20 text-[10px] sm:text-[11px] text-[#141c14]"
                  >
                    <div className="flex items-center gap-1.5 font-mono font-bold shrink-0">
                      <span className="px-1 py-[1px] bg-[#141c14] text-[#c8d3c5] rounded-[2px]">
                        Math
                      </span>
                      <span className="px-1 py-[1px] border border-[#141c14]/60 rounded-[2px]">
                        √□
                      </span>
                      <span className="hidden sm:inline opacity-80">NATURAL-V.P.A.M.</span>
                    </div>
                    <span className="text-[#1e293b] font-semibold truncate text-right">
                      {slotHint}
                    </span>
                  </div>

                  {/* Interactive Tappable Formula Body */}
                  <div
                    ref={lcdFormulaRef}
                    className={`py-4 px-2 flex-1 flex items-center justify-center overflow-x-auto text-[#0d150e] [&_.katex-display]:my-0 [&_.katex-display]:py-0 ${lcdFormulaSizeClass} [&_.katex]:text-[#0d150e] select-none`}
                  >
                    {katexHtml ? (
                      <div
                        className="leading-tight cursor-pointer"
                        dangerouslySetInnerHTML={{ __html: katexHtml }}
                      />
                    ) : (
                      <span className="text-[3.35rem] sm:text-[4rem] font-serif text-[#0d150e]">
                        {lhsPrefix} = {rhsExpr || '□'}
                      </span>
                    )}
                  </div>

                  {/* Casio LCD Bottom Validation Bar */}
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#141c14]/20 text-[11px]"
                  >
                    <span className="text-[#1e293b] font-semibold flex items-center gap-1 truncate">
                      <Lock className="w-3 h-3 shrink-0" />
                      <span>{lhsPrefix} = cố định</span>
                    </span>

                    {!rhsExpr.trim() ? (
                      <span className="px-2 py-0.5 rounded bg-[#141c14]/15 text-[#141c14] font-bold">
                        Chờ nhập công thức
                      </span>
                    ) : parsed.error ? (
                      <span className="px-2 py-0.5 rounded bg-rose-700/15 text-rose-900 font-bold flex items-center gap-1 truncate max-w-[230px]">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{parsed.error}</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-emerald-900/15 text-emerald-950 font-bold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        <span>Sẵn sàng vẽ</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Optional Physics Period Strip */}
              {isTimeVariable && (
                <div className="px-2.5 py-1.5 rounded-xl bg-[#20232a] border border-zinc-700 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-zinc-300">Chu kỳ T:</span>
                  <div className="flex items-center gap-1">
                    {[0.5, 1, 2, 4].map((t) => (
                      <button
                        key={t}
                        type="button"
                        {...bindKeyPress(() => handleSetPeriodT(t))}
                        className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold transition-all cursor-pointer ${
                          Math.abs(currentPeriodT - t) < 0.05
                            ? 'bg-[#2a5682] text-white border border-[#7fb0e0]/60'
                            : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-600/60'
                        }`}
                      >
                        {t}s
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 2. COMPACT SGK PRESETS */}
              <div className="rounded-2xl p-2.5 bg-[#15171b] border border-zinc-700/75 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-zinc-300">
                    Mẫu hàm số SGK:
                  </span>
                  <div className="flex items-center bg-[#101216] p-0.5 rounded-lg border border-zinc-700 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setActiveTab('toan12')}
                      className={`px-2.5 py-0.5 rounded-md transition-all cursor-pointer ${
                        activeTab === 'toan12'
                          ? 'bg-[#2a5682] text-white font-black'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Toán 12
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('vatly12')}
                      className={`px-2.5 py-0.5 rounded-md transition-all cursor-pointer ${
                        activeTab === 'vatly12'
                          ? 'bg-[#2a5682] text-white font-black'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Vật Lý 12
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-1.5">
                  {(activeTab === 'toan12' ? toan12Presets : vatly12Presets).map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      {...bindKeyPress(() => {
                        setLhsPrefix(preset.prefix);
                        applyRhsChange(preset.rhs, preset.rhs.length, preset.prefix);
                      })}
                      className="px-2.5 py-1.5 rounded-lg bg-[#22252d] hover:bg-[#2c313b] border border-zinc-700 hover:border-zinc-400 text-left transition-colors active:scale-95 cursor-pointer"
                    >
                      <div className="text-[11px] font-bold text-[#ffd644] truncate">
                        {preset.label}
                      </div>
                      <div className="text-[11px] text-zinc-200 font-serif truncate">
                        {preset.prefix} = {preset.preview}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. PRIMARY ACTION FOOTER (ALWAYS VISIBLE IN COLUMN 1) */}
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold border border-rose-300/60 shadow-md flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
                >
                  <X className="w-4 h-4 stroke-[2.5]" />
                  <span>Đóng</span>
                </button>

                <button
                  type="button"
                  onClick={handleSubmitFormula}
                  disabled={isApplyDisabled}
                  className={`flex-1 px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    isApplyDisabled
                      ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-zinc-700'
                      : 'bg-gradient-to-b from-[#3d70a3] via-[#2a5682] to-[#1d3d5e] hover:from-[#4a83bc] hover:to-[#244c75] text-white border border-[#7fb0e0]/60 active:scale-[0.98]'
                  }`}
                >
                  <TrendingUp className="w-4 h-4" />
                  <span>
                    {applyLabelOverride ||
                      (isEditing ? 'Cập Nhật Đồ Thị' : 'Vẽ Đồ Thị Lên Bảng Xanh')}
                  </span>
                </button>
              </div>
            </div>

            {/* RIGHT COLUMN: AUTHENTIC CASIO fx-580VN X KEYPAD (SCIENTIFIC TOP | CIRCULAR D-PAD MIDDLE | NUMPAD BOTTOM) */}
            <div className="lg:col-span-7 rounded-2xl p-3 sm:p-3.5 bg-[#15171b] border border-zinc-700/80 flex flex-col justify-between gap-2">
              {/* SECTION A: CASIO SCIENTIFIC & MATHTYPE KEYS (Matte Dark Graphite Keys) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between px-0.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Phím Hàm Số &amp; Công Thức Casio
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    Bấm để chèn mẫu trực tiếp
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-1.5">
                  {/* Row 1: MathType Structures */}
                  <button
                    type="button"
                    {...bindKeyPress(handleInsertFractionMathType, 'frac')}
                    className={`${casioDarkKeyClass} min-h-[42px] py-1`}
                    title="Chèn phân số Tử / Mẫu"
                  >
                    <div className="flex flex-col items-center leading-none">
                      <span className="w-3.5 h-1.5 border border-white rounded-[2px] inline-block" />
                      <span className="w-4 h-[1.5px] bg-white my-[1.5px] inline-block" />
                      <span className="w-3.5 h-1.5 border border-white rounded-[2px] inline-block" />
                    </div>
                    <span className="text-[9.5px] text-[#ffd644] font-bold mt-0.5">Phân số</span>
                  </button>

                  <button
                    type="button"
                    {...bindKeyPress(() => insertSmartPower('^()'), 'pow')}
                    className={`${casioDarkKeyClass} min-h-[42px] py-1 font-serif`}
                    title="Số mũ tùy ý □^■"
                  >
                    <span className="text-sm font-bold leading-none">
                      □<sup className="text-[9.5px]">■</sup>
                    </span>
                    <span className="text-[9.5px] text-[#ffd644] font-sans font-bold mt-0.5">Số mũ</span>
                  </button>

                  <button
                    type="button"
                    {...bindKeyPress(() => insertSmartPower('^2'), 'sq')}
                    className={`${casioDarkKeyClass} min-h-[42px] py-1 font-serif`}
                    title="Bình phương x²"
                  >
                    <span className="text-sm font-bold italic leading-none">x²</span>
                    <span className="text-[9.5px] text-zinc-300 font-sans font-semibold mt-0.5">Bình phương</span>
                  </button>

                  <button
                    type="button"
                    {...bindKeyPress(() => insertSmartPower('^3'), 'cb')}
                    className={`${casioDarkKeyClass} min-h-[42px] py-1 font-serif`}
                    title="Lập phương x³"
                  >
                    <span className="text-sm font-bold italic leading-none">x³</span>
                    <span className="text-[9.5px] text-zinc-300 font-sans font-semibold mt-0.5">Lập phương</span>
                  </button>

                  <button
                    type="button"
                    {...bindKeyPress(() => insertTemplateWrapper('√'), 'sqrt')}
                    className={`${casioDarkKeyClass} min-h-[42px] py-1 font-serif`}
                    title="Căn bậc hai √(□)"
                  >
                    <span className="text-sm font-bold leading-none">&radic;□</span>
                    <span className="text-[9.5px] text-zinc-300 font-sans font-semibold mt-0.5">Căn bậc 2</span>
                  </button>

                  {/* Row 2: Roots, Abs, Exp, Log */}
                  <button
                    type="button"
                    {...bindKeyPress(() => insertTemplateWrapper('∛'), 'cbrt')}
                    className={`${casioDarkKeyClass} min-h-[42px] py-1 font-serif`}
                    title="Căn bậc ba ∛(□)"
                  >
                    <span className="text-sm font-bold leading-none">&#8731;□</span>
                    <span className="text-[9.5px] text-zinc-300 font-sans font-semibold mt-0.5">Căn bậc 3</span>
                  </button>

                  <button
                    type="button"
                    {...bindKeyPress(() => insertTemplateWrapper('abs'), 'abs')}
                    className={`${casioDarkKeyClass} min-h-[42px] py-1 font-serif`}
                    title="Giá trị tuyệt đối |□|"
                  >
                    <span className="text-sm font-bold leading-none">|□|</span>
                    <span className="text-[9.5px] text-zinc-300 font-sans font-semibold mt-0.5">Trị tuyệt đối</span>
                  </button>

                  <button
                    type="button"
                    {...bindKeyPress(() => insertSymbol('e^()', 3), 'exp')}
                    className={`${casioDarkKeyClass} min-h-[42px] py-1 font-serif`}
                    title="Hàm mũ e^□"
                  >
                    <span className="text-sm font-bold italic leading-none">
                      e<sup className="text-[9.5px]">□</sup>
                    </span>
                    <span className="text-[9.5px] text-zinc-300 font-sans font-semibold mt-0.5">Mũ e</span>
                  </button>

                  <button
                    type="button"
                    {...bindKeyPress(() => insertTemplateWrapper('ln'), 'ln')}
                    className={`${casioDarkKeyClass} min-h-[42px] py-1 font-serif`}
                    title="Logarit tự nhiên ln(□)"
                  >
                    <span className="text-sm font-bold leading-none">ln</span>
                    <span className="text-[9.5px] text-zinc-300 font-sans font-semibold mt-0.5">ln(□)</span>
                  </button>

                  <button
                    type="button"
                    {...bindKeyPress(() => insertTemplateWrapper('log10'), 'log10')}
                    className={`${casioDarkKeyClass} min-h-[42px] py-1 font-serif`}
                    title="Logarit thập phân log(□)"
                  >
                    <span className="text-sm font-bold leading-none">log</span>
                    <span className="text-[9.5px] text-zinc-300 font-sans font-semibold mt-0.5">log₁₀(□)</span>
                  </button>

                  {/* Row 3: Trig + Pi */}
                  {(['sin', 'cos', 'tan', 'cot'] as const).map((fn) => (
                    <button
                      key={fn}
                      type="button"
                      {...bindKeyPress(() => insertTemplateWrapper(fn), `fn_${fn}`)}
                      className={`${casioDarkKeyClass} min-h-[40px] font-serif text-base font-bold`}
                    >
                      <span>{fn}</span>
                    </button>
                  ))}

                  <button
                    type="button"
                    {...bindKeyPress(() => insertSymbol('π'), 'pi')}
                    className={`${casioDarkKeyClass} min-h-[40px] font-serif text-lg font-bold`}
                    title="Hằng số Pi (π)"
                  >
                    <span className="text-[#ffd644]">&pi;</span>
                  </button>

                  {/* Row 4: Variables x, t, e & Brackets */}
                  <button
                    type="button"
                    {...bindKeyPress(() => insertSymbol('x'), 'var_x')}
                    className={`${casioDarkKeyClass} min-h-[40px] font-serif italic text-xl font-black`}
                    title="Biến x"
                  >
                    <span className="text-[#ffd644]">x</span>
                  </button>

                  <button
                    type="button"
                    {...bindKeyPress(() => insertSymbol('t'), 'var_t')}
                    className={`${casioDarkKeyClass} min-h-[40px] font-serif italic text-xl font-bold`}
                    title="Biến thời gian t"
                  >
                    <span className="text-[#93c5fd]">t</span>
                  </button>

                  <button
                    type="button"
                    {...bindKeyPress(() => insertSymbol('e'), 'var_e')}
                    className={`${casioDarkKeyClass} min-h-[40px] font-serif italic text-lg font-bold`}
                    title="Hằng số Euler e"
                  >
                    <span>e</span>
                  </button>

                  <button
                    type="button"
                    {...bindKeyPress(() => insertSymbol('('), 'lparen')}
                    className={`${casioDarkKeyClass} min-h-[40px] font-mono text-lg font-bold`}
                    title="Mở ngoặc ("
                  >
                    (
                  </button>

                  <button
                    type="button"
                    {...bindKeyPress(() => insertSymbol(')'), 'rparen')}
                    className={`${casioDarkKeyClass} min-h-[40px] font-mono text-lg font-bold`}
                    title="Đóng ngoặc )"
                  >
                    )
                  </button>
                </div>
              </div>

              {/* SECTION B (MIDDLE RIGHT): AUTHENTIC CIRCULAR CASIO D-PAD & NAVIGATION DOCK */}
              <div className="rounded-xl px-3 py-2 bg-[#1c1f26] border border-zinc-700/80 flex items-center justify-between gap-2 sm:gap-4 shadow-inner">
                {/* Left Nav Cluster */}
                <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-1.5 flex-1">
                  <button
                    type="button"
                    {...bindKeyPress(() => applyRhsChange(rhsExpr, 0), 'nav_home', 'nav')}
                    className={`${casioDarkKeyClass} flex-1 min-h-[40px] px-2.5 text-xs font-bold flex-row gap-1`}
                    title="Đưa con trỏ về ngay sau dấu ="
                  >
                    <ChevronLeft className="w-3.5 h-3.5 text-zinc-300" />
                    <span>Về đầu</span>
                  </button>
                  <button
                    type="button"
                    {...bindKeyPress(() => handleNextMathSlot(true), 'nav_prev_slot', 'nav')}
                    className={`${casioDarkKeyClass} flex-1 min-h-[40px] px-2.5 text-xs font-bold flex-row gap-1`}
                    title="Quay lại ô / tử số trước"
                  >
                    <ChevronLeft className="w-3.5 h-3.5 text-[#ffd644]" />
                    <span>Ô trước</span>
                  </button>
                </div>

                {/* CENTER CIRCULAR CASIO D-PAD (ENLARGED 132px FOR EFFORTLESS TOUCH & CLICK) */}
                <div
                  className="relative w-[132px] h-[132px] rounded-full p-[4px] shrink-0 shadow-[0_6px_16px_rgba(0,0,0,0.8),inset_0_1px_2px_rgba(255,255,255,0.85)] border border-zinc-400"
                  style={{
                    background:
                      'radial-gradient(circle at 38% 28%, #f3f4f6 0%, #d1d5db 44%, #9ca3af 80%, #6b7280 100%)',
                  }}
                >
                  <div className="relative w-full h-full rounded-full border border-zinc-500/50 overflow-hidden bg-gradient-to-b from-[#e5e7eb] via-[#cbd5e1] to-[#94a3b8]">
                    {/* Subtle Casio Diagonal Quadrant Dividers */}
                    <div className="absolute inset-0 pointer-events-none">
                      <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-zinc-500/35 rotate-45" />
                      <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-zinc-500/35 -rotate-45" />
                    </div>

                    {/* UP ▲ */}
                    <button
                      type="button"
                      {...bindKeyPress(handleMoveCursorUp, 'dpad_up', 'nav')}
                      className="absolute top-0 left-1/2 -translate-x-1/2 w-[64px] h-[42px] z-10 flex items-start justify-center pt-2 text-zinc-900 hover:bg-sky-400/25 active:bg-sky-400/45 active:scale-95 data-[pressed=true]:bg-sky-400/45 data-[pressed=true]:scale-95 rounded-t-full cursor-pointer transition-all duration-75 touch-manipulation"
                      title="Lên Tử số hoặc vào Số mũ"
                    >
                      <span className="text-sm leading-none font-black">▲</span>
                    </button>

                    {/* DOWN ▼ */}
                    <button
                      type="button"
                      {...bindKeyPress(handleMoveCursorDown, 'dpad_down', 'nav')}
                      className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[64px] h-[42px] z-10 flex items-end justify-center pb-2 text-zinc-900 hover:bg-sky-400/25 active:bg-sky-400/45 active:scale-95 data-[pressed=true]:bg-sky-400/45 data-[pressed=true]:scale-95 rounded-b-full cursor-pointer transition-all duration-75 touch-manipulation"
                      title="Xuống Mẫu số hoặc thoát Số mũ"
                    >
                      <span className="text-sm leading-none font-black">▼</span>
                    </button>

                    {/* LEFT ◀ */}
                    <button
                      type="button"
                      {...bindKeyPress(handleMoveCursorLeft, 'dpad_left', 'nav')}
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-[42px] h-[64px] z-10 flex items-center justify-start pl-2 text-zinc-900 hover:bg-sky-400/25 active:bg-sky-400/45 active:scale-95 data-[pressed=true]:bg-sky-400/45 data-[pressed=true]:scale-95 rounded-l-full cursor-pointer transition-all duration-75 touch-manipulation"
                      title="Di chuyển con trỏ sang trái"
                    >
                      <span className="text-sm leading-none font-black">◀</span>
                    </button>

                    {/* RIGHT ▶ */}
                    <button
                      type="button"
                      {...bindKeyPress(handleMoveCursorRight, 'dpad_right', 'nav')}
                      className="absolute right-0 top-1/2 -translate-y-1/2 w-[42px] h-[64px] z-10 flex items-center justify-end pr-2 text-zinc-900 hover:bg-sky-400/25 active:bg-sky-400/45 active:scale-95 data-[pressed=true]:bg-sky-400/45 data-[pressed=true]:scale-95 rounded-r-full cursor-pointer transition-all duration-75 touch-manipulation"
                      title="Di chuyển con trỏ sang phải"
                    >
                      <span className="text-sm leading-none font-black">▶</span>
                    </button>

                    {/* CENTER RING BUTTON (Ô tiếp / Tab) */}
                    <button
                      type="button"
                      {...bindKeyPress(() => handleNextMathSlot(false), 'dpad_center', 'nav')}
                      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[46px] h-[46px] z-20 rounded-full bg-gradient-to-b from-[#3f4654] to-[#1e222a] hover:from-[#4b5364] hover:to-[#272c36] text-white border-2 border-zinc-400 shadow-[0_2px_6px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.25)] active:scale-92 data-[pressed=true]:scale-92 flex flex-col items-center justify-center cursor-pointer transition-all duration-75 touch-manipulation"
                      title="Chuyển nhanh sang ô / mẫu số tiếp theo (Tab)"
                    >
                      <span className="text-[9.5px] font-black leading-none text-[#ffd644]">TAB</span>
                      <span className="text-[8px] font-semibold leading-none mt-0.5 text-zinc-200">Ô tiếp</span>
                    </button>
                  </div>
                </div>

                {/* Right Nav Cluster */}
                <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-1.5 flex-1">
                  <button
                    type="button"
                    {...bindKeyPress(() => handleNextMathSlot(false), 'nav_next_slot', 'nav')}
                    className={`${casioDarkKeyClass} flex-1 min-h-[40px] px-2.5 text-xs font-bold flex-row gap-1`}
                    title="Nhảy sang ô tiếp theo hoặc ra khỏi ngoặc"
                  >
                    <span className="text-[#ffd644]">Ô tiếp</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#ffd644]" />
                  </button>
                  <button
                    type="button"
                    {...bindKeyPress(() => applyRhsChange(rhsExpr, rhsExpr.length), 'nav_end', 'nav')}
                    className={`${casioDarkKeyClass} flex-1 min-h-[40px] px-2.5 text-xs font-bold flex-row gap-1`}
                    title="Đưa con trỏ ra cuối công thức"
                  >
                    <span>Ra cuối</span>
                    <ChevronRight className="w-3.5 h-3.5 text-zinc-300" />
                  </button>
                </div>
              </div>

              {/* SECTION C: CLASSIC CASIO NUMERIC & ACTION PAD (Ivory White + Casio Steel Blue) */}
              <div className="grid grid-cols-5 gap-1.5 font-mono font-extrabold text-lg sm:text-xl">
                {/* Row 1: 7 8 9 DEL AC */}
                {['7', '8', '9'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    {...bindKeyPress(() => insertSymbol(d), `num_${d}`)}
                    className={`${casioIvoryKeyClass} min-h-[46px]`}
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  {...bindKeyPress(handleDeleteChar, 'act_del', 'action')}
                  className={`${casioBlueKeyClass} min-h-[46px] font-sans text-xs sm:text-sm font-black gap-1`}
                  title="Xóa 1 ký tự trong biểu thức (giữ nguyên y =)"
                >
                  <Delete className="w-4 h-4" />
                  <span>DEL</span>
                </button>
                <button
                  type="button"
                  {...bindKeyPress(handleClearRhsOnly, 'act_ac', 'action')}
                  className={`${casioBlueKeyClass} min-h-[46px] font-sans text-xs sm:text-sm font-black gap-1`}
                  title="Xóa toàn bộ công thức sau dấu = (giữ nguyên y =)"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>AC</span>
                </button>

                {/* Row 2: 4 5 6 × ÷ */}
                {['4', '5', '6'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    {...bindKeyPress(() => insertSymbol(d), `num_${d}`)}
                    className={`${casioIvoryKeyClass} min-h-[46px]`}
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  {...bindKeyPress(() => insertSymbol('*'), 'op_mul')}
                  className={`${casioIvoryKeyClass} min-h-[46px] text-2xl`}
                  title="Phép nhân *"
                >
                  &times;
                </button>
                <button
                  type="button"
                  {...bindKeyPress(() => insertSymbol('/'), 'op_div')}
                  className={`${casioIvoryKeyClass} min-h-[46px] text-2xl`}
                  title="Phép chia /"
                >
                  &divide;
                </button>

                {/* Row 3: 1 2 3 + − */}
                {['1', '2', '3'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    {...bindKeyPress(() => insertSymbol(d), `num_${d}`)}
                    className={`${casioIvoryKeyClass} min-h-[46px]`}
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  {...bindKeyPress(() => insertSymbol('+'), 'op_add')}
                  className={`${casioIvoryKeyClass} min-h-[46px] text-2xl`}
                  title="Phép cộng +"
                >
                  +
                </button>
                <button
                  type="button"
                  {...bindKeyPress(() => insertSymbol('-'), 'op_sub')}
                  className={`${casioIvoryKeyClass} min-h-[46px] text-2xl`}
                  title="Phép trừ -"
                >
                  &minus;
                </button>

                {/* Row 4: 0 . (−) Tab ↵ Vẽ */}
                <button
                  type="button"
                  {...bindKeyPress(() => insertSymbol('0'), 'num_0')}
                  className={`${casioIvoryKeyClass} min-h-[46px]`}
                >
                  0
                </button>
                <button
                  type="button"
                  {...bindKeyPress(() => insertSymbol('.'), 'num_dot')}
                  className={`${casioIvoryKeyClass} min-h-[46px] text-2xl`}
                  title="Dấu thập phân"
                >
                  .
                </button>
                <button
                  type="button"
                  {...bindKeyPress(() => insertSymbol('-'), 'num_neg')}
                  className={`${casioIvoryKeyClass} min-h-[46px] text-sm font-sans font-extrabold`}
                  title="Dấu âm (-)"
                >
                  (&minus;)
                </button>
                <button
                  type="button"
                  {...bindKeyPress(() => handleNextMathSlot(false), 'act_tab', 'nav')}
                  className={`${casioDarkKeyClass} min-h-[46px] font-sans text-xs font-black flex-row gap-1`}
                  title="Chuyển sang ô tiếp theo (Tab)"
                >
                  <span className="text-[#ffd644]">Tab</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#ffd644]" />
                </button>
                <button
                  type="button"
                  {...bindKeyPress(handleSubmitFormula, 'act_apply', 'action')}
                  disabled={isApplyDisabled}
                  className={`min-h-[46px] rounded-[9px] font-sans text-xs sm:text-sm font-black flex items-center justify-center gap-1 transition-all duration-75 select-none ${
                    isApplyDisabled
                      ? 'bg-zinc-800 text-zinc-500 border border-zinc-700 cursor-not-allowed'
                      : `${casioBlueKeyClass}`
                  }`}
                  title="Hoàn tất & Vẽ đồ thị lên bảng xanh"
                >
                  <Check className="w-4 h-4" />
                  <span>Vẽ</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
