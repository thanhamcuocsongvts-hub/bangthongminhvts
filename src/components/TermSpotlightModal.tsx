import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MathFormulaRenderer } from './MathFormulaRenderer';
import { findGlossaryExampleVi, splitTermSpokenParts } from '../data/subjectEnglishGlossary';
import {
  DelayedTermSpeechPhase,
  speakTermWithDelayedExample,
  stopAllSpeech,
  unlockWebAudio,
  VOICE_TONE_PRESETS,
} from '../utils/aiSpeechService';

export interface SpotlightTermItem {
  id: string;
  subjectLabel?: string;
  categoryLabel?: string;
  symbolOrNotation?: string;
  termEn: string;
  ipa?: string;
  vietnamese: string;
  exampleEn?: string;
  exampleVi?: string;
  spokenEnglish?: string;
}

interface TermSpotlightModalProps {
  isOpen: boolean;
  items: SpotlightTermItem[];
  initialIndex: number;
  onClose: () => void;
}

export const TermSpotlightModal: React.FC<TermSpotlightModalProps> = ({
  isOpen,
  items,
  initialIndex,
  onClose,
}) => {
  const [currentIndex, setCurrentIndex] = useState<number>(initialIndex);
  const [zoomScale, setZoomScale] = useState<number>(1.05);
  const [darkBoard, setDarkBoard] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [speechPhase, setSpeechPhase] = useState<DelayedTermSpeechPhase | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const stageRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(Math.max(0, Math.min(initialIndex, Math.max(0, items.length - 1))));
      setIsSpeaking(false);
      setSpeechPhase(null);
    } else {
      stopAllSpeech();
      setIsSpeaking(false);
      setSpeechPhase(null);
    }
  }, [isOpen, initialIndex, items.length]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const safeIdx = Math.max(0, Math.min(currentIndex, Math.max(0, items.length - 1)));
  const current = items[safeIdx];

  const handleToggleSpeak = useCallback(() => {
    if (!current) return;
    unlockWebAudio();
    if (isSpeaking) {
      stopAllSpeech();
      setIsSpeaking(false);
      setSpeechPhase(null);
      return;
    }
    const { termSpeech, exampleSpeech } = splitTermSpokenParts(
      current.spokenEnglish || '',
      current.termEn,
      current.exampleEn
    );
    setIsSpeaking(true);
    setSpeechPhase('term');
    speakTermWithDelayedExample(termSpeech, exampleSpeech, {
      preset: VOICE_TONE_PRESETS[0],
      pauseMs: 3000,
      onPhaseChange: (phase) => setSpeechPhase(phase),
      onEnd: () => {
        setIsSpeaking(false);
        setSpeechPhase(null);
      },
      onError: () => {
        setIsSpeaking(false);
        setSpeechPhase(null);
      },
    });
  }, [current, isSpeaking]);

  const goTo = useCallback(
    (nextIdx: number) => {
      if (items.length === 0) return;
      const bounded = Math.max(0, Math.min(nextIdx, items.length - 1));
      if (bounded === safeIdx) return;
      stopAllSpeech();
      setIsSpeaking(false);
      setSpeechPhase(null);
      setCurrentIndex(bounded);
    },
    [items.length, safeIdx]
  );

  const toggleNativeFs = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await (stageRef.current || document.documentElement).requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (_) {}
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        stopAllSpeech();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goTo(safeIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goTo(safeIdx - 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        handleToggleSpeak();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, safeIdx, goTo, handleToggleSpeak, onClose]);

  if (!isOpen || !current) return null;

  const phaseLabel =
    speechPhase === 'term'
      ? 'Bước 1/3 · Đang phát âm từ vựng'
      : speechPhase === 'waiting'
      ? 'Bước 2/3 · Nghỉ 3 giây (Học sinh lặp lại)'
      : speechPhase === 'example'
      ? 'Bước 3/3 · Example & Đọc chậm ví dụ'
      : null;

  return (
    <div
      ref={stageRef}
      className={`fixed inset-0 z-[120] flex flex-col select-none overflow-hidden ${
        darkBoard ? 'bg-slate-950 text-slate-100' : 'bg-slate-900/95 text-slate-900'
      }`}
      style={{ fontFamily: "'Plus Jakarta Sans', 'Be Vietnam Pro', sans-serif" }}
    >
      {/* TOP BAR */}
      <header className="px-4 sm:px-6 py-3 bg-slate-950/90 border-b border-slate-800 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-black text-emerald-400 tabular-nums whitespace-nowrap">
            {safeIdx + 1} / {items.length}
          </span>
          <span className="text-slate-600 hidden sm:inline">·</span>
          <div className="text-xs sm:text-sm font-semibold text-slate-300 truncate">
            {current.subjectLabel || 'Thuật ngữ Tiếng Anh'}
            {current.categoryLabel ? ` · ${current.categoryLabel}` : ''}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDarkBoard((d) => !d)}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            title="Chuyển nền sáng / nền bảng tối"
          >
            {darkBoard ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-sky-300" />}
            <span className="hidden sm:inline">{darkBoard ? 'Nền sáng' : 'Nền tối'}</span>
          </button>

          <div className="flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-xl px-2 py-1">
            <button
              type="button"
              onClick={() => setZoomScale((z) => Math.max(0.8, +(z - 0.1).toFixed(2)))}
              className="p-1 text-slate-300 hover:text-white cursor-pointer"
              title="Thu nhỏ chữ"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold tabular-nums min-w-[42px] text-center">
              {Math.round(zoomScale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoomScale((z) => Math.min(1.5, +(z + 0.1).toFixed(2)))}
              className="p-1 text-slate-300 hover:text-white cursor-pointer"
              title="Phóng to chữ"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={toggleNativeFs}
            className="min-h-[38px] w-9 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
            title="Toàn màn hình"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4 text-amber-300" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              stopAllSpeech();
              onClose();
            }}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            <span>Đóng</span>
          </button>
        </div>
      </header>

      {/* MAIN ZOOMED STAGE — Safe flex-col + mx-auto my-auto prevents any top clipping */}
      <main className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-8 flex flex-col">
        <div
          className={`w-full max-w-5xl mx-auto my-auto rounded-3xl border shadow-2xl p-6 sm:p-12 space-y-8 transition-colors ${
            darkBoard
              ? 'bg-slate-900 border-slate-700 text-slate-100'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
          style={{ fontSize: `${Math.round(zoomScale * 100)}%` }}
        >
          {/* Term Headline */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-b pb-6 border-slate-200/40">
            <div className="space-y-3 min-w-0 flex-1">
              {current.symbolOrNotation && (
                <div
                  className={`inline-block px-4 py-2 rounded-2xl border text-2xl sm:text-4xl font-black ${
                    darkBoard
                      ? 'bg-slate-800 border-slate-600 text-emerald-300'
                      : 'bg-slate-50 border-slate-200 text-indigo-800'
                  }`}
                >
                  <MathFormulaRenderer content={current.symbolOrNotation} />
                </div>
              )}

              <h2 className="text-4xl sm:text-6xl font-black tracking-tight leading-tight">
                {current.termEn}
              </h2>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                {current.ipa && (
                  <span className="text-xl sm:text-2xl font-mono text-sky-500 font-semibold">
                    {current.ipa}
                  </span>
                )}
                {current.ipa && <span className="text-slate-400">·</span>}
                <span
                  className={`text-2xl sm:text-3xl font-extrabold ${
                    darkBoard ? 'text-emerald-300' : 'text-emerald-700'
                  }`}
                >
                  {current.vietnamese}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleToggleSpeak}
              className={`min-h-[56px] px-6 py-3.5 rounded-2xl border text-base sm:text-lg font-black flex items-center justify-center gap-2.5 shrink-0 cursor-pointer transition-all shadow-sm ${
                isSpeaking
                  ? 'bg-rose-600 border-rose-500 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white'
              }`}
              title="Đọc từ → Nghỉ 3 giây → Nói Example → Đọc chậm ví dụ"
            >
              {isSpeaking ? <VolumeX className="w-6 h-6" /> : <Volume2 className="w-6 h-6" />}
              <span>{isSpeaking ? 'Dừng đọc' : 'Nghe AI (Từ · Nghỉ 3s · Ví dụ)'}</span>
            </button>
          </div>

          {/* Live 3-step Speech Guidance Bar */}
          {phaseLabel && (
            <div
              className={`px-5 py-3.5 rounded-2xl border text-base sm:text-lg font-bold flex flex-wrap items-center justify-between gap-3 ${
                speechPhase === 'waiting'
                  ? darkBoard
                    ? 'bg-amber-950/60 border-amber-500/50 text-amber-200'
                    : 'bg-amber-50 border-amber-300 text-amber-900'
                  : darkBoard
                  ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-900'
              }`}
            >
              <span>{phaseLabel}</span>
              <span className="text-xs sm:text-sm font-medium opacity-80">
                Từ vựng → Nghỉ 3s → Example → Đọc chậm ví dụ
              </span>
            </div>
          )}

          {/* Concrete Example Card */}
          {current.exampleEn && (() => {
            const resolvedExampleVi =
              current.exampleVi || findGlossaryExampleVi(current.termEn, current.exampleEn);
            return (
              <div
                className={`p-6 sm:p-8 rounded-2xl border space-y-3 ${
                  darkBoard
                    ? 'bg-slate-800/80 border-slate-700'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-indigo-500">
                  Example · Ví dụ minh họa
                </div>
                <div className="text-2xl sm:text-4xl font-bold leading-relaxed">
                  <MathFormulaRenderer content={current.exampleEn} />
                </div>
                {resolvedExampleVi && (
                  <div
                    className={`text-lg sm:text-2xl italic leading-relaxed pt-1 border-t ${
                      darkBoard
                        ? 'text-amber-300/95 border-slate-700/70'
                        : 'text-slate-600 border-slate-200/80'
                    }`}
                  >
                    <MathFormulaRenderer content={resolvedExampleVi} />
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </main>

      {/* BOTTOM NAVIGATION */}
      <footer className="px-4 sm:px-6 py-3 bg-slate-950/90 border-t border-slate-800 text-white flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={() => goTo(safeIdx - 1)}
          disabled={safeIdx === 0}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Từ trước</span>
        </button>

        <div className="text-xs sm:text-sm text-slate-400 hidden sm:block">
          Phím mũi tên ← / → để chuyển từ · Space để nghe · Esc để thoát
        </div>

        <button
          type="button"
          onClick={() => goTo(safeIdx + 1)}
          disabled={safeIdx >= items.length - 1}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <span>Từ tiếp theo</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
};
