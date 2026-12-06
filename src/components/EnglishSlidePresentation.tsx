import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Download,
  Eye,
  EyeOff,
  Languages,
  Layers,
  LayoutTemplate,
  Loader2,
  Maximize2,
  MessageSquareText,
  Mic,
  Minimize2,
  MonitorPlay,
  Palette,
  Play,
  Sparkles,
  Type,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  EnglishSlideVisualSpec,
  EnglishTeachingPackage,
  EnglishTeachingSlide,
} from '../types';
import { MathFormulaRenderer } from './MathFormulaRenderer';
import { BilingualMarkedText } from './BilingualMarkedText';
import { HighlightedEnglishSubtitle } from './HighlightedEnglishSubtitle';
import { findGlossaryExampleVi, splitTermSpokenParts } from '../data/subjectEnglishGlossary';
import { SpotlightTermItem, TermSpotlightModal } from './TermSpotlightModal';
import {
  normalizeEnglishPackageSubtitlesAI,
  packageNeedsSubtitleNormalization,
} from '../utils/englishTeachingService';
import { gameSounds } from '../utils/gameSoundEffects';
import {
  DelayedTermSpeechPhase,
  getSpeechSpeedMultiplier,
  setSpeechSpeedMultiplier,
  speakLevelAwareText,
  speakTermWithDelayedExample,
  speakText,
  stopAllSpeech,
  stripBilingualMarkers,
  unlockWebAudio,
  VOICE_TONE_PRESETS,
  VoiceTonePreset,
} from '../utils/aiSpeechService';
import {
  getSavedSlideTransition,
  getSavedSlideTransitionsEnabled,
  getSavedSlideTransitionSpeed,
  getSlideTransitionClass,
  getTransitionOption,
  saveSlideTransition,
  saveSlideTransitionsEnabled,
  saveSlideTransitionSpeed,
  SLIDE_TRANSITION_OPTIONS,
  SLIDE_TRANSITION_SPEED_OPTIONS,
  SlideDirection,
  SlideTransitionMode,
  SlideTransitionSpeed,
} from '../utils/slideTransitions';
import {
  getSavedStringPref,
  PRESENTATION_FONT_CHOICES,
  PRESENTATION_TEXT_COLOR_CHOICES,
  saveStringPref,
} from '../utils/presentationTypography';

function splitHeadingAndBody(
  rawText: string,
  index: number,
  fallbackPrefix: string
): { heading: string; body: string; hasExplicitHeading: boolean } {
  const cleaned = (rawText || '').trim();
  if (!cleaned) {
    return { heading: `${fallbackPrefix} ${index + 1}`, body: '', hasExplicitHeading: false };
  }
  let inMath = false;
  let splitIdx = -1;
  const maxScan = Math.min(cleaned.length, 95);
  for (let i = 0; i < maxScan; i++) {
    const ch = cleaned[i];
    if (ch === '$' && (i === 0 || cleaned[i - 1] !== '\\')) {
      inMath = !inMath;
      continue;
    }
    if (!inMath && (ch === ':' || ch === '：') && i >= 2) {
      const before = cleaned.slice(0, i).trim();
      const after = cleaned.slice(i + 1).trim();
      if (before.length >= 2 && after.length >= 2) {
        splitIdx = i;
        break;
      }
    }
  }
  if (splitIdx !== -1) {
    return {
      heading: cleaned.slice(0, splitIdx).trim(),
      body: cleaned.slice(splitIdx + 1).trim(),
      hasExplicitHeading: true,
    };
  }
  const plainWords = cleaned
    .replace(/\$[^$]+\$/g, ' ')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const preview =
    plainWords.length >= 2
      ? `${fallbackPrefix} ${index + 1} · ${plainWords.slice(0, 4).join(' ')}…`
      : `${fallbackPrefix} ${index + 1} · Nội dung trọng tâm`;
  return { heading: preview, body: cleaned, hasExplicitHeading: false };
}

export const EnglishVisualDiagram: React.FC<{
  visual: EnglishSlideVisualSpec;
  darkSurface?: boolean;
  compact?: boolean;
  isLevel1?: boolean;
  highlightTerms?: string[];
}> = ({ visual, darkSurface = false, compact = false, isLevel1 = false, highlightTerms = [] }) => {
  const items = visual.items || [];
  const numericItems = items.filter((it) => typeof it.value === 'number' && !isNaN(it.value));
  const maxVal = numericItems.length > 0 ? Math.max(...numericItems.map((i) => Number(i.value) || 0), 1) : 1;

  const boxBg = darkSurface
    ? 'bg-slate-900/75 border-slate-700/80 text-slate-100'
    : 'bg-slate-50/90 border-slate-200 text-slate-900';

  const primaryCaption =
    isLevel1 && visual.captionVi ? visual.captionVi : visual.captionEn;
  const secondaryCaption =
    isLevel1 && visual.captionVi
      ? stripBilingualMarkers(visual.captionEn)
      : visual.captionVi;

  return (
    <div className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-3 ${boxBg}`}>
      <div className="space-y-0.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-500">
          {isLevel1 ? 'Hình minh họa · Visual Illustration' : 'Visual Illustration · Hình minh họa'}
        </div>
        <div className={`font-bold ${compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'}`}>
          <MathFormulaRenderer content={primaryCaption} />
        </div>
        {secondaryCaption && secondaryCaption.trim() !== primaryCaption.trim() && (
          <div className={`text-xs italic ${darkSurface ? 'text-slate-400' : 'text-slate-500'}`}>
            {isLevel1 ? (
              <HighlightedEnglishSubtitle
                content={secondaryCaption}
                highlightTerms={highlightTerms}
                darkSurface={darkSurface}
              />
            ) : (
              <MathFormulaRenderer content={secondaryCaption} />
            )}
          </div>
        )}
      </div>

      {/* Render based on visualType / numeric items */}
      {(visual.visualType === 'distribution_chart' || visual.visualType === 'bar_comparison') &&
      numericItems.length > 0 ? (
        <div className="pt-2">
          <div className="flex items-end justify-around gap-2 sm:gap-3 h-40 sm:h-48 px-2 pt-5 pb-2 border-b border-slate-300/60">
            {numericItems.map((item, idx) => {
              const val = Number(item.value) || 0;
              const pct = Math.max(10, Math.round((val / maxVal) * 100));
              const barPalette = [
                'from-emerald-500 to-teal-400',
                'from-sky-500 to-cyan-400',
                'from-indigo-500 to-violet-400',
                'from-amber-500 to-orange-400',
                'from-teal-500 to-emerald-400',
              ];
              return (
                <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full min-w-0 group">
                  <div className="text-[11px] sm:text-xs font-extrabold tabular-nums mb-1 text-emerald-500">
                    {item.note || val}
                  </div>
                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full max-w-[48px] rounded-t-xl bg-gradient-to-t ${
                      barPalette[idx % barPalette.length]
                    } shadow-sm transition-all duration-500`}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex items-start justify-around gap-2 sm:gap-3 px-2 pt-2">
            {numericItems.map((item, idx) => (
              <div
                key={idx}
                className={`flex-1 text-center text-[11px] sm:text-xs font-semibold truncate ${
                  darkSurface ? 'text-slate-300' : 'text-slate-700'
                }`}
                title={item.label}
              >
                {item.label}
              </div>
            ))}
          </div>
        </div>
      ) : visual.visualType === 'process_flow' && items.length > 0 ? (
        <div className="space-y-2.5 py-1">
          {items.map((item, idx) => (
            <div
              key={idx}
              className={`flex items-center gap-3 p-3 rounded-xl border ${
                darkSurface ? 'bg-slate-800/80 border-slate-700' : 'bg-white border-slate-200'
              }`}
            >
              <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                {idx + 1}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs sm:text-sm font-bold">
                  <MathFormulaRenderer content={item.label} />
                </div>
                {item.note && (
                  <div className={`text-xs ${darkSurface ? 'text-slate-300' : 'text-slate-600'}`}>
                    <MathFormulaRenderer content={item.note} />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3 py-1">
          {visual.highlightFormula && (
            <div
              className={`p-3.5 rounded-xl border text-center ${
                darkSurface
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <MathFormulaRenderer content={visual.highlightFormula} breakOnEquivalence />
            </div>
          )}
          {items.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl border ${
                    darkSurface ? 'bg-slate-800/80 border-slate-700' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold text-emerald-500">
                    <MathFormulaRenderer content={item.label} />
                  </div>
                  {(item.note || item.value !== undefined) && (
                    <div className={`text-xs mt-0.5 ${darkSurface ? 'text-slate-300' : 'text-slate-600'}`}>
                      <MathFormulaRenderer
                        content={item.note || String(item.value)}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface EnglishSlidePresentationProps {
  pkg: EnglishTeachingPackage;
  initialSlideIndex?: number;
  hasExternalSidePanel?: boolean;
  onClose: () => void;
  onExportPptx?: () => void;
  onPackageUpdated?: (nextPkg: EnglishTeachingPackage) => void;
}

const FONT_OPTIONS = PRESENTATION_FONT_CHOICES.filter((f) => f.id !== 'default');

type ThemeId = 'emerald_clil' | 'midnight_oxford' | 'swiss_clean' | 'warm_chalkboard';
const THEMES: Record<
  ThemeId,
  { name: string; stageBg: string; cardBg: string; darkSurface: boolean; accentText: string; badgeBg: string }
> = {
  emerald_clil: {
    name: 'CLIL Emerald Studio',
    stageBg: 'bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900',
    cardBg: 'bg-white text-slate-900 border-emerald-200',
    darkSurface: false,
    accentText: 'text-emerald-700',
    badgeBg: 'bg-emerald-600 text-white',
  },
  midnight_oxford: {
    name: 'Oxford Dark Board',
    stageBg: 'bg-slate-950',
    cardBg: 'bg-slate-900 text-slate-100 border-slate-700',
    darkSurface: true,
    accentText: 'text-sky-300',
    badgeBg: 'bg-sky-600 text-white',
  },
  swiss_clean: {
    name: 'Swiss Academic Light',
    stageBg: 'bg-slate-100',
    cardBg: 'bg-white text-slate-900 border-slate-200',
    darkSurface: false,
    accentText: 'text-indigo-700',
    badgeBg: 'bg-indigo-600 text-white',
  },
  warm_chalkboard: {
    name: 'Classic Chalkboard',
    stageBg: 'bg-[#0b251c]',
    cardBg: 'bg-[#103327] text-slate-100 border-emerald-700/50',
    darkSurface: true,
    accentText: 'text-amber-300',
    badgeBg: 'bg-amber-500 text-slate-950',
  },
};

export const EnglishSlidePresentation: React.FC<EnglishSlidePresentationProps> = ({
  pkg,
  initialSlideIndex = 0,
  hasExternalSidePanel = false,
  onClose,
  onExportPptx,
  onPackageUpdated,
}) => {
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const [displayPkg, setDisplayPkg] = useState<EnglishTeachingPackage>(pkg);
  const normalizedIdsRef = useRef<Set<string>>(new Set());
  const [isNormalizingSubtitles, setIsNormalizingSubtitles] = useState<boolean>(false);
  const [currentIdx, setCurrentIdx] = useState<number>(initialSlideIndex);
  const [fontScale, setFontScale] = useState<number>(1.35);
  const [fontId, setFontId] = useState<string>(() =>
    getSavedStringPref('smartboard_eng_slide_font', 'plus_jakarta')
  );
  const [textColor, setTextColor] = useState<string>(() =>
    getSavedStringPref('smartboard_eng_slide_text_color', '')
  );
  const [themeId, setThemeId] = useState<ThemeId>('emerald_clil');
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [showFontMenu, setShowFontMenu] = useState(false);
  const [showTransitionMenu, setShowTransitionMenu] = useState(false);
  const [showVoiceMenu, setShowVoiceMenu] = useState(false);

  const [showVietnameseNotes, setShowVietnameseNotes] = useState<boolean>(true);
  const [showTeacherScript, setShowTeacherScript] = useState<boolean>(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState<boolean>(
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  // Progressive disclosure: collapsed to Đề mục initially for every slide
  const [revealedMap, setRevealedMap] = useState<Record<number, Record<string, boolean>>>({});

  // Transitions & Sound
  const [transitionMode, setTransitionMode] = useState<SlideTransitionMode>(() =>
    getSavedSlideTransition('smartboard_english_slide_transition', 'fade')
  );
  const [transitionSpeed, setTransitionSpeed] = useState<SlideTransitionSpeed>(() =>
    getSavedSlideTransitionSpeed()
  );
  const [transitionsEnabled, setTransitionsEnabled] = useState<boolean>(() =>
    getSavedSlideTransitionsEnabled()
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [navDirection, setNavDirection] = useState<SlideDirection>('next');

  // Speech & Auto Greeting
  const [selectedPreset, setSelectedPreset] = useState<VoiceTonePreset>(VOICE_TONE_PRESETS[0]);
  const [speechSpeed, setSpeechSpeed] = useState<number>(() => getSpeechSpeedMultiplier());
  const [speechState, setSpeechState] = useState<
    'idle' | 'speaking_en' | 'speaking_vi' | 'greeting' | 'speaking_whole_slide'
  >('idle');
  const [speakingLineKey, setSpeakingLineKey] = useState<string | null>(null);
  const [delayedPhase, setDelayedPhase] = useState<DelayedTermSpeechPhase | null>(null);
  const [spotlightVocabIndex, setSpotlightVocabIndex] = useState<number | null>(null);
  const wholeSlideRunIdRef = useRef<number>(0);
  const [autoGreetingEnabled, setAutoGreetingEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('smartboard_eng_auto_greet');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const hasPlayedAutoGreetingRef = useRef<boolean>(false);

  const runSubtitleNormalization = useCallback(
    async (targetPkg: EnglishTeachingPackage) => {
      setIsNormalizingSubtitles(true);
      try {
        const updated = await normalizeEnglishPackageSubtitlesAI(targetPkg);
        setDisplayPkg(updated);
        onPackageUpdated?.(updated);
        if (!packageNeedsSubtitleNormalization(updated)) {
          normalizedIdsRef.current.add(updated.id);
        }
      } catch (_) {
        // Allow retry if the request failed or timed out
      } finally {
        setIsNormalizingSubtitles(false);
      }
    },
    [onPackageUpdated]
  );

  useEffect(() => {
    setDisplayPkg(pkg);
    if (packageNeedsSubtitleNormalization(pkg) && !normalizedIdsRef.current.has(pkg.id)) {
      runSubtitleNormalization(pkg);
    }
  }, [pkg, runSubtitleNormalization]);

  const teachingLevel = displayPkg.teachingLevel || 'level_2';
  const isLevel1 = teachingLevel === 'level_1';
  const suggestedTerms = useMemo(
    () => [
      ...(displayPkg.suggestedEnglishTerms || []),
      ...displayPkg.vocabulary.map((v) => v.term),
    ],
    [displayPkg.suggestedEnglishTerms, displayPkg.vocabulary]
  );

  const spotlightVocabItems: SpotlightTermItem[] = useMemo(
    () =>
      displayPkg.vocabulary.map((v, idx) => ({
        id: `slide_vocab_${idx}_${v.term}`,
        subjectLabel: displayPkg.subject || displayPkg.subjectEn,
        categoryLabel: v.partOfSpeech || 'Thuật ngữ trọng tâm',
        symbolOrNotation: v.mathNotation,
        termEn: v.term,
        ipa: v.ipa,
        vietnamese: v.vietnamese,
        exampleEn: v.exampleSentence,
        exampleVi: v.exampleSentenceVi || findGlossaryExampleVi(v.term, v.exampleSentence),
      })),
    [displayPkg.vocabulary, displayPkg.subject, displayPkg.subjectEn]
  );

  const totalSlides = 1 + displayPkg.slides.length; // Slide 0: Cover & Glossary, Slides 1..N: Lesson slides
  const clampedIdx = Math.max(0, Math.min(currentIdx, totalSlides - 1));
  const currentLessonSlide: EnglishTeachingSlide | null =
    clampedIdx === 0 ? null : displayPkg.slides[clampedIdx - 1] || null;

  const theme = THEMES[themeId];
  const fontCss = FONT_OPTIONS.find((f) => f.id === fontId)?.css || FONT_OPTIONS[0].css;

  const playAiGreeting = useCallback(() => {
    unlockWebAudio();
    wholeSlideRunIdRef.current += 1;
    const cleanTitleEn = stripBilingualMarkers(displayPkg.titleEn);
    const cleanTitleVi = stripBilingualMarkers(displayPkg.titleVi || cleanTitleEn);
    const greetingScript =
      teachingLevel === 'level_1'
        ? `[[EN:Hello everyone!]] Chào mừng các em đến với tiết học hôm nay! Chúng ta cùng tìm hiểu chủ đề ${cleanTitleVi}.`
        : teachingLevel === 'level_2'
        ? `Hello everyone! Welcome to our class today. Let us learn ${cleanTitleEn} together. Are you ready?`
        : `Good morning, class! Welcome to ${displayPkg.subjectEn}. Today we explore ${cleanTitleEn}. Let us think, discuss, and shine together!`;

    setSpeakingLineKey(null);
    setDelayedPhase(null);
    setSpeechState('greeting');
    speakLevelAwareText(greetingScript, teachingLevel, {
      preset: selectedPreset,
      suggestedEnglishTerms: suggestedTerms,
      speechRate: teachingLevel === 'level_2' ? 0.72 : teachingLevel === 'level_3' ? 0.80 : undefined,
      onEnd: () => setSpeechState('idle'),
      onError: () => setSpeechState('idle'),
    });
  }, [displayPkg.titleEn, displayPkg.titleVi, displayPkg.subjectEn, teachingLevel, selectedPreset, suggestedTerms]);

  const toggleSpeakLine = useCallback(
    (
      lineKey: string,
      rawText: string,
      useLevelAware: boolean = true,
      forceEnglish?: boolean
    ) => {
      unlockWebAudio();
      wholeSlideRunIdRef.current += 1;
      if (speakingLineKey === lineKey && speechState !== 'speaking_whole_slide') {
        stopAllSpeech();
        setSpeakingLineKey(null);
        setDelayedPhase(null);
        return;
      }
      setSpeechState('idle');
      setDelayedPhase(null);
      setSpeakingLineKey(lineKey);
      const targetRate = teachingLevel === 'level_2' ? 0.72 : 0.78;
      if (useLevelAware && forceEnglish === undefined) {
        speakLevelAwareText(rawText, teachingLevel, {
          preset: selectedPreset,
          suggestedEnglishTerms: suggestedTerms,
          speechRate: targetRate,
          onEnd: () => setSpeakingLineKey((prev) => (prev === lineKey ? null : prev)),
          onError: () => setSpeakingLineKey((prev) => (prev === lineKey ? null : prev)),
        });
      } else {
        const readAsEnglish = forceEnglish !== undefined ? forceEnglish : true;
        speakText(stripBilingualMarkers(rawText), {
          preset: selectedPreset,
          isEnglish: readAsEnglish,
          subject: readAsEnglish ? 'English' : undefined,
          speechRate: readAsEnglish ? targetRate : undefined,
          onEnd: () => setSpeakingLineKey((prev) => (prev === lineKey ? null : prev)),
          onError: () => setSpeakingLineKey((prev) => (prev === lineKey ? null : prev)),
        });
      }
    },
    [speakingLineKey, speechState, teachingLevel, selectedPreset, suggestedTerms]
  );

  const toggleSpeakVocabDelayed = useCallback(
    (lineKey: string, term: string, exampleSentence?: string) => {
      unlockWebAudio();
      wholeSlideRunIdRef.current += 1;
      if (speakingLineKey === lineKey && speechState !== 'speaking_whole_slide') {
        stopAllSpeech();
        setSpeakingLineKey(null);
        setDelayedPhase(null);
        return;
      }
      setSpeechState('idle');
      setSpeakingLineKey(lineKey);
      setDelayedPhase('term');
      const { termSpeech, exampleSpeech } = splitTermSpokenParts('', term, exampleSentence);
      speakTermWithDelayedExample(termSpeech, exampleSpeech, {
        preset: selectedPreset,
        pauseMs: 3000,
        onPhaseChange: (phase) => setDelayedPhase(phase),
        onEnd: () => {
          setSpeakingLineKey((prev) => (prev === lineKey ? null : prev));
          setDelayedPhase(null);
        },
        onError: () => {
          setSpeakingLineKey((prev) => (prev === lineKey ? null : prev));
          setDelayedPhase(null);
        },
      });
    },
    [speakingLineKey, speechState, selectedPreset]
  );

  useEffect(() => {
    const onFsChange = () => setIsNativeFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    let greetTimer: any = null;
    if (autoGreetingEnabled && !hasPlayedAutoGreetingRef.current) {
      hasPlayedAutoGreetingRef.current = true;
      greetTimer = setTimeout(() => {
        playAiGreeting();
      }, 260);
    }
    return () => {
      if (greetTimer) clearTimeout(greetTimer);
      wholeSlideRunIdRef.current += 1;
      document.removeEventListener('fullscreenchange', onFsChange);
      stopAllSpeech();
    };
  }, []);

  const handleExitPresentation = useCallback(() => {
    wholeSlideRunIdRef.current += 1;
    stopAllSpeech();
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch (_) {}
    onClose();
  }, [onClose]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await (stageContainerRef.current || document.documentElement).requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (_) {}
  }, []);

  const goToSlide = useCallback(
    (nextIndex: number) => {
      const target = Math.max(0, Math.min(nextIndex, totalSlides - 1));
      if (target === clampedIdx) return;
      wholeSlideRunIdRef.current += 1;
      stopAllSpeech();
      setSpeechState('idle');
      setSpeakingLineKey(null);
      setDelayedPhase(null);
      setNavDirection(target > clampedIdx ? 'next' : 'prev');
      setCurrentIdx(target);
      if (soundEnabled) gameSounds.playSlideTransition();
    },
    [clampedIdx, totalSlides, soundEnabled]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (spotlightVocabIndex !== null) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        goToSlide(clampedIdx + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goToSlide(clampedIdx - 1);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'Escape' && !document.fullscreenElement) {
        handleExitPresentation();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [clampedIdx, goToSlide, toggleFullscreen, handleExitPresentation, spotlightVocabIndex]);

  // Progressive disclosure keys for current slide (starts empty -> only Đề mục visible)
  const slideItemKeys = useMemo(() => {
    if (clampedIdx === 0) {
      const objList =
        isLevel1 && displayPkg.objectivesVi.length > 0
          ? displayPkg.objectivesVi
          : displayPkg.objectivesEn;
      return [
        ...objList.map((_, i) => `c_obj_${i}`),
        ...displayPkg.vocabulary.slice(0, 8).map((_, i) => `c_vocab_${i}`),
      ];
    }
    if (!currentLessonSlide) return [];
    const bulletCount = Math.max(
      currentLessonSlide.bulletPointsEn.length,
      isLevel1 ? currentLessonSlide.bulletPointsVi?.length || 0 : 0
    );
    const keys: string[] = Array.from(
      { length: bulletCount },
      (_, i) => `s_${currentLessonSlide.slideNumber}_b_${i}`
    );
    if (currentLessonSlide.keyFormulaLatex) {
      keys.push(`s_${currentLessonSlide.slideNumber}_formula`);
    }
    if (currentLessonSlide.visualSpec) {
      keys.push(`s_${currentLessonSlide.slideNumber}_visual`);
    }
    return keys;
  }, [clampedIdx, isLevel1, displayPkg.objectivesVi, displayPkg.objectivesEn, displayPkg.vocabulary, currentLessonSlide]);

  const currentSlideRevealed = revealedMap[clampedIdx] || {};
  const revealedCountOnSlide = slideItemKeys.filter((k) => currentSlideRevealed[k]).length;

  const isKeyRevealed = useCallback(
    (key: string) => Boolean(revealedMap[clampedIdx]?.[key]),
    [revealedMap, clampedIdx]
  );

  const toggleRevealKey = useCallback(
    (key: string) => {
      setRevealedMap((prev) => ({
        ...prev,
        [clampedIdx]: {
          ...(prev[clampedIdx] || {}),
          [key]: !prev[clampedIdx]?.[key],
        },
      }));
    },
    [clampedIdx]
  );

  const revealNextKey = useCallback(() => {
    const nextUnrevealed = slideItemKeys.find((k) => !revealedMap[clampedIdx]?.[k]);
    if (!nextUnrevealed) return;
    setRevealedMap((prev) => ({
      ...prev,
      [clampedIdx]: {
        ...(prev[clampedIdx] || {}),
        [nextUnrevealed]: true,
      },
    }));
  }, [slideItemKeys, revealedMap, clampedIdx]);

  const revealAllKeys = useCallback(() => {
    const allTrue: Record<string, boolean> = {};
    for (const k of slideItemKeys) allTrue[k] = true;
    setRevealedMap((prev) => ({ ...prev, [clampedIdx]: allTrue }));
  }, [slideItemKeys, clampedIdx]);

  const collapseAllKeys = useCallback(() => {
    setRevealedMap((prev) => ({ ...prev, [clampedIdx]: {} }));
  }, [clampedIdx]);

  const handleSpeakWholeSlide = useCallback(() => {
    unlockWebAudio();
    if (speechState === 'speaking_whole_slide' || speechState === 'speaking_en' || speechState === 'greeting') {
      wholeSlideRunIdRef.current += 1;
      stopAllSpeech();
      setSpeechState('idle');
      setSpeakingLineKey(null);
      return;
    }

    wholeSlideRunIdRef.current += 1;
    const runId = wholeSlideRunIdRef.current;

    type SpeechSegment = {
      key: string;
      text: string;
      useLevelAware: boolean;
      forceEnglish?: boolean;
    };
    const queue: SpeechSegment[] = [];

    if (clampedIdx === 0) {
      const coverTitle = isLevel1
        ? stripBilingualMarkers(displayPkg.titleVi || displayPkg.titleEn)
        : displayPkg.titleEn;
      if (coverTitle) {
        queue.push({ key: 'cover_title', text: coverTitle, useLevelAware: !isLevel1, forceEnglish: !isLevel1 });
      }
      const objs =
        isLevel1 && displayPkg.objectivesVi.length > 0
          ? displayPkg.objectivesVi
          : displayPkg.objectivesEn;
      objs.forEach((obj, i) => {
        const cleanObj = stripBilingualMarkers(obj);
        if (cleanObj) {
          queue.push({ key: `cover_obj_${i}`, text: cleanObj, useLevelAware: !isLevel1, forceEnglish: !isLevel1 });
        }
      });
      displayPkg.vocabulary.slice(0, 8).forEach((v, i) => {
        const vocabText = isLevel1
          ? `[[EN:${v.term}]]. ${v.vietnamese}`
          : `${v.term}. ${v.exampleSentence || v.vietnamese}`;
        queue.push({
          key: `cover_vocab_${i}`,
          text: vocabText,
          useLevelAware: isLevel1,
          forceEnglish: isLevel1 ? undefined : true,
        });
      });
    } else if (currentLessonSlide) {
      const slideNum = currentLessonSlide.slideNumber;
      const primaryTitle = isLevel1
        ? stripBilingualMarkers(currentLessonSlide.slideTitleVi || currentLessonSlide.slideTitleEn)
        : currentLessonSlide.slideTitleEn;
      if (primaryTitle) {
        queue.push({
          key: `slide_${slideNum}_title`,
          text: primaryTitle,
          useLevelAware: !isLevel1,
          forceEnglish: !isLevel1,
        });
      }
      const bulletCount = Math.max(
        currentLessonSlide.bulletPointsEn.length,
        isLevel1 ? currentLessonSlide.bulletPointsVi?.length || 0 : 0
      );
      for (let bi = 0; bi < bulletCount; bi++) {
        const rawText = isLevel1
          ? stripBilingualMarkers(currentLessonSlide.bulletPointsVi?.[bi] || currentLessonSlide.bulletPointsEn[bi] || '')
          : currentLessonSlide.bulletPointsEn[bi] || '';
        if (rawText) {
          queue.push({
            key: `slide_${slideNum}_b_${bi}`,
            text: rawText,
            useLevelAware: !isLevel1,
            forceEnglish: !isLevel1,
          });
        }
      }
      if (currentLessonSlide.keyFormulaLatex) {
        queue.push({
          key: `slide_${slideNum}_formula`,
          text: `${isLevel1 ? 'Công thức trọng tâm: ' : 'Key formula: '}${currentLessonSlide.keyFormulaLatex}`,
          useLevelAware: !isLevel1,
          forceEnglish: !isLevel1,
        });
      }
      if (currentLessonSlide.visualSpec) {
        const cap = isLevel1
          ? currentLessonSlide.visualSpec.captionVi || currentLessonSlide.visualSpec.captionEn
          : currentLessonSlide.visualSpec.captionEn;
        if (cap) {
          queue.push({
            key: `slide_${slideNum}_visual`,
            text: `${isLevel1 ? 'Hình minh họa: ' : 'Visual illustration: '}${stripBilingualMarkers(cap)}`,
            useLevelAware: !isLevel1,
            forceEnglish: !isLevel1,
          });
        }
      }
    }

    if (queue.length === 0) return;

    setDelayedPhase(null);
    setSpeechState('speaking_whole_slide');

    const playAt = (qIdx: number) => {
      if (wholeSlideRunIdRef.current !== runId || qIdx >= queue.length) {
        if (wholeSlideRunIdRef.current === runId) {
          setSpeechState('idle');
          setSpeakingLineKey(null);
        }
        return;
      }
      const seg = queue[qIdx];
      setSpeakingLineKey(seg.key);
      const targetRate = teachingLevel === 'level_2' ? 0.72 : 0.78;
      const advance = () => {
        if (wholeSlideRunIdRef.current !== runId) return;
        setTimeout(() => playAt(qIdx + 1), 250);
      };

      let ok = false;
      if (seg.useLevelAware) {
        ok = speakLevelAwareText(seg.text, isLevel1 ? 'level_1' : teachingLevel, {
          preset: selectedPreset,
          suggestedEnglishTerms: suggestedTerms,
          speechRate: targetRate,
          onEnd: advance,
          onError: advance,
        });
      } else {
        const readAsEnglish = seg.forceEnglish !== undefined ? seg.forceEnglish : true;
        ok = speakText(stripBilingualMarkers(seg.text), {
          preset: selectedPreset,
          isEnglish: readAsEnglish,
          subject: readAsEnglish ? 'English' : undefined,
          speechRate: readAsEnglish ? targetRate : undefined,
          onEnd: advance,
          onError: advance,
        });
      }
      if (!ok) advance();
    };

    playAt(0);
  }, [
    speechState,
    clampedIdx,
    isLevel1,
    displayPkg,
    currentLessonSlide,
    teachingLevel,
    selectedPreset,
    suggestedTerms,
  ]);

  const handleSpeakVietnameseNote = () => {
    unlockWebAudio();
    wholeSlideRunIdRef.current += 1;
    if (speechState === 'speaking_vi') {
      stopAllSpeech();
      setSpeechState('idle');
      return;
    }
    setSpeakingLineKey(null);
    const textToRead =
      clampedIdx === 0
        ? `${displayPkg.titleVi}. Mục tiêu bài học: ${displayPkg.objectivesVi.join('. ')}`
        : `Ghi chú Tiếng Việt: ${stripBilingualMarkers(currentLessonSlide?.vietnameseNotes || currentLessonSlide?.slideTitleVi || currentLessonSlide?.slideTitleEn || '')}`;

    setSpeechState('speaking_vi');
    speakText(textToRead, {
      preset: selectedPreset,
      isEnglish: false,
      onEnd: () => setSpeechState('idle'),
      onError: () => setSpeechState('idle'),
    });
  };

  const transitionAnimClass = getSlideTransitionClass(
    transitionMode,
    navDirection,
    transitionsEnabled
  );

  return (
    <div
      ref={stageContainerRef}
      className={`fixed inset-0 z-[70] flex flex-col ${theme.stageBg} ${
        hasExternalSidePanel ? 'lg:pr-[390px]' : ''
      } select-none overflow-hidden`}
      style={{ fontFamily: fontCss }}
    >
      {/* TOP CONTROL BAR */}
      <header className="px-3 sm:px-5 py-2.5 bg-slate-950/85 backdrop-blur-md border-b border-slate-800 text-white flex flex-wrap items-center justify-between gap-2 shrink-0 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-black tabular-nums shrink-0">
            {clampedIdx + 1} / {totalSlides}
          </span>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold text-white truncate max-w-[240px] sm:max-w-[380px]">
              {isLevel1
                ? stripBilingualMarkers(displayPkg.titleVi || displayPkg.titleEn)
                : stripBilingualMarkers(displayPkg.titleEn)}
            </div>
            <div className="text-[11px] text-emerald-300 truncate">
              {isLevel1 ? displayPkg.subject : displayPkg.subjectEn} · {displayPkg.grade} ·{' '}
              {teachingLevel === 'level_1'
                ? 'Mức 1 · Song ngữ hỗ trợ (20–30% EN • Phụ đề EN)'
                : teachingLevel === 'level_2'
                ? 'Mức 2 · Song ngữ kết hợp (50–70% EN • Đọc chậm)'
                : 'Mức 3 · Toàn phần EMI/CLIL (90–100% EN)'}
            </div>
          </div>
        </div>

        {/* Center/Right Tool Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* AI Greeting Replay */}
          <button
            type="button"
            onClick={() => {
              if (speechState === 'greeting') {
                stopAllSpeech();
                setSpeechState('idle');
              } else {
                playAiGreeting();
              }
            }}
            className={`min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1 border cursor-pointer transition-all whitespace-nowrap shrink-0 ${
              speechState === 'greeting'
                ? 'bg-amber-500 border-amber-400 text-slate-950'
                : 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-emerald-300'
            }`}
            title="Phát lại lời chào mở đầu bài giảng bằng giọng AI"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{speechState === 'greeting' ? 'Đang chào...' : 'Lời chào AI'}</span>
          </button>

          {/* Speak Whole Slide Sequentially */}
          <button
            type="button"
            onClick={handleSpeakWholeSlide}
            className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all whitespace-nowrap shrink-0 ${
              speechState === 'speaking_whole_slide' || speechState === 'speaking_en'
                ? 'bg-rose-600 text-white shadow-md'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
            title="Loa đọc tuần tự toàn bộ nội dung slide đang chiếu"
          >
            {speechState === 'speaking_whole_slide' || speechState === 'speaking_en' ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
            <span>
              {speechState === 'speaking_whole_slide' || speechState === 'speaking_en'
                ? 'Dừng đọc'
                : 'Đọc toàn slide'}
            </span>
          </button>

          {/* Speak Vietnamese Notes */}
          <button
            type="button"
            onClick={handleSpeakVietnameseNote}
            className={`min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-all whitespace-nowrap shrink-0 ${
              speechState === 'speaking_vi'
                ? 'bg-amber-500 border-amber-400 text-slate-950'
                : 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-amber-300'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>{speechState === 'speaking_vi' ? 'Dừng' : 'Đọc Ghi Chú VI'}</span>
          </button>

          {/* Toggle Subtitle Banner */}
          <button
            type="button"
            onClick={() => setShowVietnameseNotes((p) => !p)}
            className={`min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer whitespace-nowrap shrink-0 ${
              showVietnameseNotes
                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
            title={
              isLevel1
                ? 'Bật / tắt phụ đề Tiếng Anh in nghiêng bên dưới'
                : 'Bật / tắt khung ghi chú Tiếng Việt cho học sinh'
            }
          >
            {showVietnameseNotes ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isLevel1 ? 'Phụ đề EN' : 'Phụ đề VI'}</span>
          </button>

          {isLevel1 && (isNormalizingSubtitles || packageNeedsSubtitleNormalization(displayPkg)) && (
            <button
              type="button"
              disabled={isNormalizingSubtitles}
              onClick={() => runSubtitleNormalization(displayPkg)}
              className="min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-emerald-400/60 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-70"
              title="Chuẩn hóa toàn bộ phụ đề Mức 1 sang 100% Tiếng Anh"
            >
              {isNormalizingSubtitles ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Languages className="w-3.5 h-3.5" />
              )}
              <span>{isNormalizingSubtitles ? 'Đang dịch phụ đề EN...' : 'Dịch phụ đề 100% EN'}</span>
            </button>
          )}

          {/* Toggle Teacher Script */}
          <button
            type="button"
            onClick={() => setShowTeacherScript((p) => !p)}
            className={`min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer whitespace-nowrap shrink-0 ${
              showTeacherScript
                ? 'bg-indigo-600 border-indigo-400 text-white'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
            title="Hiện / ẩn lời giảng Tiếng Anh mẫu dành cho giáo viên"
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Script GV</span>
          </button>

          {/* Voice Settings Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowVoiceMenu((p) => !p);
                setShowThemeMenu(false);
                setShowFontMenu(false);
                setShowTransitionMenu(false);
              }}
              className="min-h-[36px] px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{selectedPreset.icon}</span>
              <ChevronDown className="w-3 h-3" />
            </button>
            {showVoiceMenu && (
              <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-2.5 z-50 space-y-2">
                <div className="text-xs font-bold uppercase text-slate-400 px-1">Giọng đọc AI & Tốc độ</div>
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {VOICE_TONE_PRESETS.slice(0, 5).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setSelectedPreset(preset);
                        setShowVoiceMenu(false);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-xl text-left text-xs flex items-center gap-2 cursor-pointer ${
                        selectedPreset.id === preset.id ? 'bg-emerald-600 text-white' : 'hover:bg-slate-800 text-slate-200'
                      }`}
                    >
                      <span>{preset.icon}</span>
                      <span className="truncate font-semibold">{preset.label}</span>
                    </button>
                  ))}
                </div>
                <div className="pt-2 border-t border-slate-800 px-1">
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                    <span>Tốc độ đọc AI</span>
                    <span className="font-bold text-emerald-300 tabular-nums">{speechSpeed.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.60"
                    max="1.20"
                    step="0.05"
                    value={speechSpeed}
                    onChange={(e) => setSpeechSpeed(setSpeechSpeedMultiplier(parseFloat(e.target.value)))}
                    className="w-full accent-emerald-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = !autoGreetingEnabled;
                    setAutoGreetingEnabled(next);
                    try {
                      localStorage.setItem('smartboard_eng_auto_greet', String(next));
                    } catch {}
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer ${
                    autoGreetingEnabled
                      ? 'bg-emerald-600/25 text-emerald-200 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  <span>Tự phát lời chào AI</span>
                  <span>{autoGreetingEnabled ? 'BẬT' : 'TẮT'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Transitions Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowTransitionMenu((p) => !p);
                setShowThemeMenu(false);
                setShowFontMenu(false);
                setShowVoiceMenu(false);
              }}
              className="min-h-[36px] px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-amber-300 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">
                {transitionsEnabled ? getTransitionOption(transitionMode).label : 'Tắt hiệu ứng'}
              </span>
            </button>
            {showTransitionMenu && (
              <div className="absolute right-0 top-full mt-2 w-60 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-2.5 z-50 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = !transitionsEnabled;
                    setTransitionsEnabled(next);
                    saveSlideTransitionsEnabled(next);
                  }}
                  className={`w-full px-3 py-1.5 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer ${
                    transitionsEnabled ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-500/40' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <span>Hiệu ứng chuyển trang</span>
                  <span>{transitionsEnabled ? 'BẬT' : 'TẮT'}</span>
                </button>
                <div className="space-y-1">
                  {SLIDE_TRANSITION_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setTransitionMode(opt.id);
                        saveSlideTransition('smartboard_english_slide_transition', opt.id);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-xl text-left text-xs font-semibold cursor-pointer ${
                        transitionMode === opt.id ? 'bg-emerald-600 text-white' : 'hover:bg-slate-800 text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="pt-1.5 border-t border-slate-800 flex items-center gap-1">
                  {SLIDE_TRANSITION_SPEED_OPTIONS.map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => {
                        setTransitionSpeed(sp.id);
                        saveSlideTransitionSpeed(sp.id);
                      }}
                      className={`flex-1 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        transitionSpeed === sp.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Theme Picker */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowThemeMenu((p) => !p);
                setShowFontMenu(false);
                setShowTransitionMenu(false);
                setShowVoiceMenu(false);
              }}
              className="min-h-[36px] px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              title="Đổi giao diện trình chiếu"
            >
              <LayoutTemplate className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden xl:inline">{theme.name}</span>
            </button>
            {showThemeMenu && (
              <div className="absolute right-0 top-full mt-2 w-52 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-2 z-50 space-y-1">
                {(Object.keys(THEMES) as ThemeId[]).map((tid) => (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => {
                      setThemeId(tid);
                      setShowThemeMenu(false);
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs font-bold cursor-pointer ${
                      themeId === tid ? 'bg-emerald-600 text-white' : 'hover:bg-slate-800 text-slate-200'
                    }`}
                  >
                    {THEMES[tid].name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Font Family + Size + Text Color */}
          <div className="relative flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-xl px-1.5 py-0.5">
            <button
              type="button"
              onClick={() => {
                setShowFontMenu((p) => !p);
                setShowThemeMenu(false);
                setShowTransitionMenu(false);
                setShowVoiceMenu(false);
              }}
              className="px-1.5 py-1 text-xs font-bold text-slate-200 hover:text-white flex items-center gap-1 cursor-pointer"
              title="Đổi kiểu chữ & màu chữ trình chiếu"
            >
              <Type className="w-3.5 h-3.5 text-sky-400" />
              {textColor && (
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white/80 shrink-0"
                  style={{ backgroundColor: textColor }}
                />
              )}
              <ChevronDown className="w-3 h-3 opacity-75" />
            </button>
            <button
              type="button"
              onClick={() => setFontScale((s) => Math.max(0.95, +(s - 0.1).toFixed(2)))}
              className="p-1 text-slate-300 hover:text-white cursor-pointer"
              title="Giảm cỡ chữ"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-bold text-slate-200 tabular-nums min-w-[40px] text-center">
              {Math.round(fontScale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setFontScale((s) => Math.min(2.2, +(s + 0.1).toFixed(2)))}
              className="p-1 text-slate-300 hover:text-white cursor-pointer"
              title="Tăng cỡ chữ"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>

            {showFontMenu && (
              <div className="absolute right-0 top-full mt-2 w-80 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-3 z-50 space-y-3 text-white">
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-amber-400" />
                    <span>Kiểu chữ &amp; Màu chữ trình chiếu</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowFontMenu(false)}
                    className="p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Text Color Picker */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                    <span>Màu chữ hiển thị:</span>
                    {textColor && (
                      <button
                        type="button"
                        onClick={() => {
                          setTextColor('');
                          saveStringPref('smartboard_eng_slide_text_color', '');
                        }}
                        className="text-amber-400 hover:underline cursor-pointer"
                      >
                        Mặc định
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {PRESENTATION_TEXT_COLOR_CHOICES.map((c) => {
                      const active = textColor === c.value;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setTextColor(c.value);
                            saveStringPref('smartboard_eng_slide_text_color', c.value);
                          }}
                          title={c.label}
                          className={`w-6 h-6 rounded-full border flex items-center justify-center cursor-pointer transition-transform ${
                            active ? 'ring-2 ring-amber-400 scale-110 border-white' : 'border-slate-600 hover:scale-105'
                          }`}
                          style={{ background: c.swatch }}
                        >
                          {active && (
                            <Check
                              className={`w-3 h-3 ${
                                c.value === '#ffffff' || c.value === '#fde047' || c.value === '#34d399' || c.value === '#38bdf8'
                                  ? 'text-slate-950'
                                  : 'text-white'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                    <label
                      className="w-6 h-6 rounded-full border border-slate-500 bg-gradient-to-tr from-rose-500 via-amber-400 to-sky-500 flex items-center justify-center cursor-pointer overflow-hidden"
                      title="Tự chọn màu chữ tùy ý"
                    >
                      <input
                        type="color"
                        value={textColor || (theme.darkSurface ? '#ffffff' : '#0f172a')}
                        onChange={(e) => {
                          setTextColor(e.target.value);
                          saveStringPref('smartboard_eng_slide_text_color', e.target.value);
                        }}
                        className="opacity-0 w-full h-full cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                {/* Font Family Picker */}
                <div className="pt-2 border-t border-slate-800 space-y-1 max-h-48 overflow-y-auto pr-1">
                  <div className="text-[11px] font-bold text-slate-300 mb-1">Kiểu font chữ:</div>
                  {FONT_OPTIONS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setFontId(f.id);
                        saveStringPref('smartboard_eng_slide_font', f.id);
                        setShowFontMenu(false);
                      }}
                      className={`w-full px-3 py-1.5 rounded-xl text-left text-xs font-semibold flex items-center justify-between cursor-pointer ${
                        fontId === f.id ? 'bg-sky-600 text-white' : 'hover:bg-slate-800 text-slate-200'
                      }`}
                      style={{ fontFamily: f.css }}
                    >
                      <span>{f.label}</span>
                      {fontId === f.id && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {onExportPptx && (
            <button
              type="button"
              onClick={onExportPptx}
              className="min-h-[36px] px-2.5 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              title="Xuất file PowerPoint (.pptx)"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Xuất PPTX</span>
            </button>
          )}

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="min-h-[36px] w-9 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
            title="Bật / tắt hiệu ứng âm thanh"
          >
            {soundEnabled ? <Sparkles className="w-3.5 h-3.5 text-emerald-400" /> : <X className="w-3.5 h-3.5 text-slate-500" />}
          </button>

          {/* Fullscreen */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="min-h-[36px] w-9 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
            title="Toàn màn hình (F)"
          >
            {isNativeFullscreen ? <Minimize2 className="w-4 h-4 text-amber-400" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Exit */}
          <button
            type="button"
            onClick={handleExitPresentation}
            className="min-h-[36px] px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Thoát</span>
          </button>
        </div>
      </header>

      {/* MAIN SLIDE CANVAS — Full-bleed edge-to-edge classroom projection */}
      <main className="flex-1 min-h-0 overflow-y-auto p-2 sm:p-3 flex flex-col">
        <div
          key={`slide-${clampedIdx}`}
          className={`w-full max-w-none min-h-full rounded-2xl border shadow-2xl px-6 py-5 sm:px-10 sm:py-7 flex flex-col justify-between gap-5 ${theme.cardBg} ${transitionAnimClass} presentation-font-scope ${
            textColor ? 'presentation-color-scope' : ''
          }`}
          style={{
            fontSize: `${Math.round(fontScale * 100)}%`,
            '--presentation-font-family': fontCss,
            ...(textColor ? ({ '--presentation-text-color': textColor } as React.CSSProperties) : {}),
          } as React.CSSProperties}
        >
          {clampedIdx === 0 ? (
            /* SLIDE 0: COVER & ACADEMIC GLOSSARY (PROGRESSIVE DISCLOSURE) */
            (() => {
              const coverPrimaryTitle = isLevel1
                ? stripBilingualMarkers(displayPkg.titleVi || displayPkg.titleEn)
                : displayPkg.titleEn;
              const coverSubTitle = isLevel1
                ? stripBilingualMarkers(displayPkg.titleEn)
                : displayPkg.titleVi;
              const objList =
                isLevel1 && displayPkg.objectivesVi.length > 0
                  ? displayPkg.objectivesVi
                  : displayPkg.objectivesEn;
              const borderDivider = theme.darkSurface ? 'border-slate-700/80' : 'border-slate-200';
              return (
                <div className="space-y-6 flex-1 flex flex-col justify-between">
                  <div className={`space-y-3 border-b pb-5 ${borderDivider}`}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className={`flex flex-wrap items-center gap-2 text-sm font-bold uppercase tracking-wider ${theme.accentText}`}>
                        <span>{isLevel1 ? displayPkg.subject : displayPkg.subjectEn}</span>
                        <span className="opacity-40">·</span>
                        <span>{displayPkg.grade}</span>
                        <span className="opacity-40">·</span>
                        <span className={theme.darkSurface ? 'text-slate-300' : 'text-slate-600'}>
                          {isLevel1
                            ? `Lớp ${displayPkg.className} (${displayPkg.studentCount} HS)`
                            : `Class ${displayPkg.className} (${displayPkg.studentCount} Students)`}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-xs font-bold tabular-nums px-2.5 py-1 rounded-lg border ${theme.darkSurface ? 'border-slate-700 bg-slate-800/70 text-slate-300' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
                          Đã mở {revealedCountOnSlide}/{slideItemKeys.length} mục
                        </span>
                        {revealedCountOnSlide < slideItemKeys.length && (
                          <button
                            type="button"
                            onClick={revealNextKey}
                            className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold border cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                              theme.darkSurface
                                ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-200 hover:bg-emerald-600/35'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                            }`}
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                            <span>Mở ý tiếp theo</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={revealedCountOnSlide === slideItemKeys.length ? collapseAllKeys : revealAllKeys}
                          className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold border cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                            theme.darkSurface
                              ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <ChevronsUpDown className="w-3.5 h-3.5" />
                          <span>{revealedCountOnSlide === slideItemKeys.length ? 'Chỉ hiện đề mục' : 'Mở tất cả'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleSpeakWholeSlide}
                          className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                            speechState === 'speaking_whole_slide'
                              ? 'bg-rose-600 text-white'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          }`}
                        >
                          {speechState === 'speaking_whole_slide' ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                          <span>{speechState === 'speaking_whole_slide' ? 'Dừng đọc' : 'Đọc toàn slide'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-start justify-between gap-4">
                      <h1 className="text-3xl sm:text-5xl font-black leading-tight tracking-tight flex-1">
                        {isLevel1 ? (
                          <MathFormulaRenderer content={coverPrimaryTitle} />
                        ) : (
                          <BilingualMarkedText content={coverPrimaryTitle} darkSurface={theme.darkSurface} />
                        )}
                      </h1>
                      <button
                        type="button"
                        onClick={() =>
                          toggleSpeakLine(
                            'cover_title',
                            coverPrimaryTitle,
                            !isLevel1,
                            !isLevel1
                          )
                        }
                        className={`min-h-[44px] min-w-[44px] p-2.5 rounded-2xl border shrink-0 flex items-center justify-center cursor-pointer transition-colors ${
                          speakingLineKey === 'cover_title'
                            ? 'bg-rose-600 border-rose-500 text-white shadow-md'
                            : 'bg-emerald-600/15 border-emerald-500/30 hover:bg-emerald-600 hover:text-white text-emerald-500'
                        }`}
                        title="Nghe AI đọc tiêu đề bài học"
                      >
                        {speakingLineKey === 'cover_title' ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                      </button>
                    </div>
                    {showVietnameseNotes &&
                      coverSubTitle &&
                      coverSubTitle.trim().toLowerCase() !== coverPrimaryTitle.trim().toLowerCase() && (
                        <div className="flex items-center gap-2">
                          <p className={`text-lg sm:text-2xl italic ${theme.darkSurface ? 'text-amber-300' : 'text-slate-600'}`}>
                            {isLevel1 ? (
                              <HighlightedEnglishSubtitle
                                content={coverSubTitle}
                                highlightTerms={suggestedTerms}
                                darkSurface={theme.darkSurface}
                              />
                            ) : (
                              <MathFormulaRenderer content={coverSubTitle} />
                            )}
                          </p>
                          {isLevel1 && (
                            <button
                              type="button"
                              onClick={() => toggleSpeakLine('cover_title_sub', coverSubTitle, false, true)}
                              className={`p-1.5 rounded-lg border shrink-0 cursor-pointer ${
                                speakingLineKey === 'cover_title_sub'
                                  ? 'bg-rose-600 border-rose-500 text-white'
                                  : 'border-emerald-500/30 text-emerald-500 hover:bg-emerald-600 hover:text-white'
                              }`}
                              title="Nghe phụ đề Tiếng Anh chậm"
                            >
                              {speakingLineKey === 'cover_title_sub' ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                            </button>
                          )}
                        </div>
                      )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
                    <div className="lg:col-span-5 space-y-3.5">
                      <div className={`text-sm font-extrabold uppercase tracking-wider ${theme.accentText}`}>
                        {isLevel1 ? 'Mục tiêu bài học · Learning Objectives' : 'Learning Objectives · Mục tiêu'}
                      </div>
                      <div className="space-y-3">
                        {objList.map((primaryRaw, idx) => {
                          const revealKey = `c_obj_${idx}`;
                          const revealed = isKeyRevealed(revealKey);
                          const objKey = `cover_obj_${idx}`;
                          const subObjKey = `cover_obj_sub_${idx}`;
                          const isObjSpeaking = speakingLineKey === objKey;
                          const isSubSpeaking = speakingLineKey === subObjKey;
                          const primaryObj = stripBilingualMarkers(primaryRaw);
                          const subObj = isLevel1
                            ? stripBilingualMarkers(displayPkg.objectivesEn[idx] || '')
                            : displayPkg.objectivesVi[idx] || '';
                          const { heading, body } = splitHeadingAndBody(primaryObj, idx, 'Mục tiêu');
                          return (
                            <div
                              key={idx}
                              onClick={() => toggleRevealKey(revealKey)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  toggleRevealKey(revealKey);
                                }
                              }}
                              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                                revealed
                                  ? theme.darkSurface
                                    ? 'bg-slate-800/80 border-emerald-500/45 shadow-md'
                                    : 'bg-white border-emerald-300 shadow-sm'
                                  : theme.darkSurface
                                  ? 'bg-slate-800/40 border-slate-700/80 hover:border-emerald-500/50'
                                  : 'bg-slate-50/90 border-slate-200 hover:border-emerald-300'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  <span
                                    className={`w-8 h-8 rounded-xl text-sm font-black flex items-center justify-center shrink-0 tabular-nums ${
                                      revealed
                                        ? 'bg-emerald-600 text-white'
                                        : theme.darkSurface
                                        ? 'bg-slate-700 text-emerald-300'
                                        : 'bg-emerald-100 text-emerald-800'
                                    }`}
                                  >
                                    0{idx + 1}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <div className="text-lg sm:text-xl font-extrabold leading-snug">
                                      <MathFormulaRenderer content={heading} />
                                    </div>
                                    {!revealed && (
                                      <div className={`text-xs font-semibold mt-0.5 ${theme.darkSurface ? 'text-slate-400' : 'text-slate-500'}`}>
                                        Bấm vào đề mục để xem nội dung mục tiêu
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {revealed && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleSpeakLine(objKey, primaryObj, !isLevel1, !isLevel1);
                                      }}
                                      className={`min-h-[40px] min-w-[40px] p-2 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                                        isObjSpeaking
                                          ? 'bg-rose-600 border-rose-500 text-white'
                                          : 'bg-emerald-600/15 border-emerald-500/30 hover:bg-emerald-600 hover:text-white text-emerald-500'
                                      }`}
                                      title="Nghe AI đọc dòng mục tiêu này"
                                    >
                                      {isObjSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                                    </button>
                                  )}
                                  <ChevronDown
                                    className={`w-5 h-5 transition-transform ${revealed ? 'rotate-180 text-emerald-500' : 'text-slate-400'}`}
                                  />
                                </div>
                              </div>

                              {revealed && (
                                <div className={`mt-3 pt-3 border-t space-y-2 ${borderDivider}`}>
                                  <div className="text-base sm:text-xl font-semibold leading-relaxed">
                                    {isLevel1 ? (
                                      <MathFormulaRenderer content={body || primaryObj} />
                                    ) : (
                                      <BilingualMarkedText content={body || primaryRaw} darkSurface={theme.darkSurface} />
                                    )}
                                  </div>
                                  {showVietnameseNotes &&
                                    subObj &&
                                    subObj.trim().toLowerCase() !== primaryObj.trim().toLowerCase() && (
                                      <div className="flex items-start gap-2">
                                        <div className={`text-sm sm:text-base italic leading-snug flex-1 ${theme.darkSurface ? 'text-amber-200/90' : 'text-slate-600'}`}>
                                          {isLevel1 ? (
                                            <HighlightedEnglishSubtitle
                                              content={subObj}
                                              highlightTerms={suggestedTerms}
                                              darkSurface={theme.darkSurface}
                                            />
                                          ) : (
                                            <MathFormulaRenderer content={subObj} />
                                          )}
                                        </div>
                                        {isLevel1 && (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              toggleSpeakLine(subObjKey, subObj, false, true);
                                            }}
                                            className={`p-1.5 rounded-lg border shrink-0 cursor-pointer ${
                                              isSubSpeaking
                                                ? 'bg-rose-600 border-rose-500 text-white'
                                                : 'border-emerald-500/30 text-emerald-500 hover:bg-emerald-600 hover:text-white'
                                            }`}
                                            title="Nghe phụ đề Tiếng Anh chậm"
                                          >
                                            {isSubSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                                          </button>
                                        )}
                                      </div>
                                    )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="lg:col-span-7 space-y-3.5">
                      <div className={`text-sm font-extrabold uppercase tracking-wider ${theme.accentText}`}>
                        Key Academic Vocabulary (Bấm thuật ngữ để mở nghĩa & ví dụ · Nghe AI: đọc từ 2 lần cách 2s → nghỉ 3s → Example chậm)
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {displayPkg.vocabulary.slice(0, 8).map((v, idx) => {
                          const revealKey = `c_vocab_${idx}`;
                          const revealed = isKeyRevealed(revealKey);
                          const vKey = `cover_vocab_${idx}`;
                          const isVocabSpeaking = speakingLineKey === vKey;
                          const exVi = v.exampleSentenceVi || findGlossaryExampleVi(v.term, v.exampleSentence);
                          const phaseLabel =
                            isVocabSpeaking && delayedPhase === 'repeat_waiting'
                              ? 'Nghỉ 2s'
                              : isVocabSpeaking && delayedPhase === 'term_repeat'
                              ? 'Lần 2'
                              : isVocabSpeaking && delayedPhase === 'waiting'
                              ? 'Nghỉ 3s'
                              : isVocabSpeaking && delayedPhase === 'example'
                              ? 'Example'
                              : isVocabSpeaking
                              ? 'Lần 1'
                              : 'Nghe AI';
                          return (
                            <div
                              key={idx}
                              onClick={() => toggleRevealKey(revealKey)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  toggleRevealKey(revealKey);
                                }
                              }}
                              className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                                isVocabSpeaking
                                  ? 'border-emerald-500 ring-2 ring-emerald-500/20 ' + (theme.darkSurface ? 'bg-slate-800/90' : 'bg-emerald-50/40')
                                  : revealed
                                  ? theme.darkSurface
                                    ? 'bg-slate-800/80 border-emerald-500/45 shadow-md'
                                    : 'bg-white border-emerald-300 shadow-sm'
                                  : theme.darkSurface
                                  ? 'bg-slate-800/50 border-slate-700 hover:border-emerald-500/50'
                                  : 'bg-slate-50 border-slate-200 hover:border-emerald-300'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2.5">
                                <div className="min-w-0 flex-1">
                                  <div className="font-extrabold text-lg sm:text-xl flex items-center gap-2 flex-wrap">
                                    <span>{v.term}</span>
                                    {v.mathNotation && (
                                      <span className="text-emerald-500 text-base">
                                        <MathFormulaRenderer content={v.mathNotation} />
                                      </span>
                                    )}
                                  </div>
                                  {!revealed && (
                                    <div className={`text-xs font-semibold mt-1 ${theme.darkSurface ? 'text-slate-400' : 'text-slate-500'}`}>
                                      Bấm để mở phiên âm, nghĩa & ví dụ
                                    </div>
                                  )}
                                </div>
                                <div className="flex flex-col gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleSpeakVocabDelayed(vKey, v.term, v.exampleSentence);
                                    }}
                                    className={`min-h-[36px] px-2.5 py-1 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                                      isVocabSpeaking
                                        ? 'bg-rose-600 border-rose-500 text-white'
                                        : 'bg-emerald-600/15 border-emerald-500/30 hover:bg-emerald-600 hover:text-white text-emerald-500'
                                    }`}
                                    title={`Nghe AI đọc "${v.term}" 2 lần (cách 2s), nghỉ 3s rồi đọc chậm Example`}
                                  >
                                    {isVocabSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                                    <span>{phaseLabel}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSpotlightVocabIndex(idx);
                                    }}
                                    className={`min-h-[34px] px-2.5 py-1 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                                      theme.darkSurface
                                        ? 'bg-slate-700/80 border-slate-600 text-indigo-200 hover:bg-indigo-600 hover:text-white'
                                        : 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                                    }`}
                                    title={`Trình chiếu phóng to "${v.term}" cho cả lớp`}
                                  >
                                    <MonitorPlay className="w-3.5 h-3.5" />
                                    <span>Trình chiếu</span>
                                  </button>
                                </div>
                              </div>

                              {revealed && (
                                <div className={`mt-2.5 pt-2.5 border-t space-y-1 ${borderDivider}`}>
                                  <div className="text-sm sm:text-base font-mono text-sky-500">{v.ipa}</div>
                                  {showVietnameseNotes && (
                                    <div className={`text-base sm:text-lg font-bold ${theme.darkSurface ? 'text-amber-300' : 'text-emerald-700'}`}>
                                      {v.vietnamese}
                                    </div>
                                  )}
                                  {v.exampleSentence && (
                                    <div className={`text-sm sm:text-base mt-1 leading-snug space-y-0.5 ${theme.darkSurface ? 'text-slate-300' : 'text-slate-700'}`}>
                                      <div>
                                        <span className={`font-bold mr-1 ${theme.accentText}`}>Ví dụ:</span>
                                        <MathFormulaRenderer content={v.exampleSentence} />
                                      </div>
                                      {showVietnameseNotes && exVi && (
                                        <div className={`italic text-xs sm:text-sm ${theme.darkSurface ? 'text-amber-200/90' : 'text-slate-500'}`}>
                                          <MathFormulaRenderer content={exVi} />
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()
          ) : currentLessonSlide ? (
            /* LESSON SLIDES 1..N (PROGRESSIVE DISCLOSURE: ĐỀ MỤC FIRST → CLICK TO REVEAL) */
            (() => {
              const primarySlideTitle = isLevel1
                ? stripBilingualMarkers(currentLessonSlide.slideTitleVi || currentLessonSlide.slideTitleEn)
                : currentLessonSlide.slideTitleEn;
              const subSlideTitle = isLevel1
                ? stripBilingualMarkers(currentLessonSlide.slideTitleEn)
                : currentLessonSlide.slideTitleVi;
              const bulletCount = Math.max(
                currentLessonSlide.bulletPointsEn.length,
                isLevel1 ? currentLessonSlide.bulletPointsVi?.length || 0 : 0
              );
              const borderDivider = theme.darkSurface ? 'border-slate-700/80' : 'border-slate-200';
              const formulaRevealKey = `s_${currentLessonSlide.slideNumber}_formula`;
              const visualRevealKey = `s_${currentLessonSlide.slideNumber}_visual`;
              const isFormulaRevealed = isKeyRevealed(formulaRevealKey);
              const isVisualRevealed = isKeyRevealed(visualRevealKey);

              return (
                <div className="space-y-5 flex-1 flex flex-col justify-between">
                  <div className={`flex flex-wrap items-start justify-between gap-4 border-b pb-4 ${borderDivider}`}>
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className={`flex flex-wrap items-center gap-2 text-sm font-extrabold uppercase tracking-wider ${theme.accentText}`}>
                        <span>Slide {currentLessonSlide.slideNumber}</span>
                        {currentLessonSlide.slideSubtitleEn && (
                          <>
                            <span className="opacity-40">·</span>
                            <span className={theme.darkSurface ? 'text-slate-300' : 'text-slate-600'}>
                              <MathFormulaRenderer content={currentLessonSlide.slideSubtitleEn} />
                            </span>
                          </>
                        )}
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0 flex-1">
                          <h2 className="text-3xl sm:text-5xl font-black leading-tight tracking-tight">
                            {isLevel1 ? (
                              <MathFormulaRenderer content={primarySlideTitle} />
                            ) : (
                              <BilingualMarkedText content={primarySlideTitle} darkSurface={theme.darkSurface} />
                            )}
                          </h2>
                          {showVietnameseNotes &&
                            subSlideTitle &&
                            subSlideTitle.trim().toLowerCase() !== primarySlideTitle.trim().toLowerCase() && (
                              <div className="flex items-center gap-2">
                                <p className={`text-lg sm:text-xl italic ${theme.darkSurface ? 'text-amber-300' : 'text-slate-600'}`}>
                                  {isLevel1 ? (
                                    <HighlightedEnglishSubtitle
                                      content={subSlideTitle}
                                      highlightTerms={suggestedTerms}
                                      darkSurface={theme.darkSurface}
                                    />
                                  ) : (
                                    <MathFormulaRenderer content={subSlideTitle} />
                                  )}
                                </p>
                                {isLevel1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      toggleSpeakLine(`slide_${currentLessonSlide.slideNumber}_title_sub`, subSlideTitle, false, true)
                                    }
                                    className={`p-1.5 rounded-lg border shrink-0 cursor-pointer ${
                                      speakingLineKey === `slide_${currentLessonSlide.slideNumber}_title_sub`
                                        ? 'bg-rose-600 border-rose-500 text-white'
                                        : 'border-emerald-500/30 text-emerald-500 hover:bg-emerald-600 hover:text-white'
                                    }`}
                                    title="Nghe phụ đề Tiếng Anh chậm"
                                  >
                                    {speakingLineKey === `slide_${currentLessonSlide.slideNumber}_title_sub` ? (
                                      <VolumeX className="w-4 h-4" />
                                    ) : (
                                      <Volume2 className="w-4 h-4" />
                                    )}
                                  </button>
                                )}
                              </div>
                            )}
                        </div>
                      </div>
                    </div>

                    {/* Slide-level Action Strip: Whole Slide Speaker + Progressive Disclosure Controls */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span className={`text-xs font-bold tabular-nums px-2.5 py-1.5 rounded-xl border ${theme.darkSurface ? 'border-slate-700 bg-slate-800/70 text-slate-300' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
                        Đã mở {revealedCountOnSlide}/{slideItemKeys.length} mục
                      </span>

                      {revealedCountOnSlide < slideItemKeys.length && (
                        <button
                          type="button"
                          onClick={revealNextKey}
                          className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                            theme.darkSurface
                              ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-200 hover:bg-emerald-600/35'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                          }`}
                        >
                          <ChevronRight className="w-4 h-4" />
                          <span>Mở ý tiếp theo</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={revealedCountOnSlide === slideItemKeys.length ? collapseAllKeys : revealAllKeys}
                        className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                          theme.darkSurface
                            ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <ChevronsUpDown className="w-4 h-4" />
                        <span>{revealedCountOnSlide === slideItemKeys.length ? 'Chỉ hiện đề mục' : 'Mở tất cả'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleSpeakWholeSlide}
                        className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm ${
                          speechState === 'speaking_whole_slide'
                            ? 'bg-rose-600 text-white'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                        title="Nghe AI đọc toàn bộ nội dung Slide này"
                      >
                        {speechState === 'speaking_whole_slide' ? (
                          <VolumeX className="w-4 h-4" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                        <span>{speechState === 'speaking_whole_slide' ? 'Dừng đọc' : 'Đọc toàn slide'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          toggleSpeakLine(
                            `slide_${currentLessonSlide.slideNumber}_title`,
                            primarySlideTitle,
                            !isLevel1,
                            !isLevel1
                          )
                        }
                        className={`min-h-[40px] min-w-[40px] p-2 rounded-xl border shrink-0 flex items-center justify-center cursor-pointer transition-colors ${
                          speakingLineKey === `slide_${currentLessonSlide.slideNumber}_title`
                            ? 'bg-rose-600 border-rose-500 text-white shadow-md'
                            : 'bg-emerald-600/15 border-emerald-500/30 hover:bg-emerald-600 hover:text-white text-emerald-500'
                        }`}
                        title="Nghe AI đọc tiêu đề slide này"
                      >
                        {speakingLineKey === `slide_${currentLessonSlide.slideNumber}_title` ? (
                          <VolumeX className="w-4 h-4" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch flex-1">
                    <div className={`${currentLessonSlide.visualSpec ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-4 flex flex-col justify-between`}>
                      <ul className="space-y-3.5">
                        {Array.from({ length: bulletCount }).map((_, bIdx) => {
                          const rawEn = currentLessonSlide.bulletPointsEn[bIdx] || '';
                          const rawVi = currentLessonSlide.bulletPointsVi?.[bIdx] || '';
                          const primaryLine = isLevel1
                            ? stripBilingualMarkers(rawVi || rawEn)
                            : rawEn;
                          const subtitleLine = isLevel1
                            ? stripBilingualMarkers(rawEn)
                            : rawVi;
                          const revealKey = `s_${currentLessonSlide.slideNumber}_b_${bIdx}`;
                          const revealed = isKeyRevealed(revealKey);
                          const bKey = `slide_${currentLessonSlide.slideNumber}_b_${bIdx}`;
                          const bSubKey = `slide_${currentLessonSlide.slideNumber}_bsub_${bIdx}`;
                          const isBulletSpeaking = speakingLineKey === bKey;
                          const isSubSpeaking = speakingLineKey === bSubKey;

                          const { heading, body } = splitHeadingAndBody(
                            primaryLine,
                            bIdx,
                            isLevel1 ? 'Đề mục' : 'Topic'
                          );
                          const { body: subBody } = splitHeadingAndBody(subtitleLine, bIdx, 'Topic');

                          return (
                            <li
                              key={bIdx}
                              onClick={() => toggleRevealKey(revealKey)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  toggleRevealKey(revealKey);
                                }
                              }}
                              className={`p-4 sm:p-5 rounded-2xl border cursor-pointer transition-all ${
                                isBulletSpeaking
                                  ? 'border-emerald-500 ring-2 ring-emerald-500/25 ' +
                                    (theme.darkSurface ? 'bg-slate-800/95' : 'bg-emerald-50/50')
                                  : revealed
                                  ? theme.darkSurface
                                    ? 'bg-slate-800/80 border-emerald-500/45 shadow-md'
                                    : 'bg-white border-emerald-300 shadow-sm'
                                  : theme.darkSurface
                                  ? 'bg-slate-800/45 border-slate-700/80 hover:border-emerald-500/50'
                                  : 'bg-slate-50/85 border-slate-200 hover:border-emerald-300'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                                  <span
                                    className={`w-9 h-9 rounded-xl text-sm sm:text-base font-black flex items-center justify-center shrink-0 tabular-nums ${
                                      revealed
                                        ? 'bg-emerald-600 text-white'
                                        : theme.darkSurface
                                        ? 'bg-slate-700 text-emerald-300'
                                        : 'bg-emerald-100 text-emerald-800'
                                    }`}
                                  >
                                    0{bIdx + 1}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <div className="text-lg sm:text-2xl font-extrabold tracking-tight leading-snug">
                                      {isLevel1 ? (
                                        <MathFormulaRenderer content={heading} />
                                      ) : (
                                        <BilingualMarkedText content={heading} darkSurface={theme.darkSurface} />
                                      )}
                                    </div>
                                    {!revealed && (
                                      <div className={`text-xs sm:text-sm font-semibold mt-0.5 ${theme.darkSurface ? 'text-slate-400' : 'text-slate-500'}`}>
                                        Bấm vào đề mục để hiển thị nội dung chi tiết
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  {revealed && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleSpeakLine(bKey, primaryLine, !isLevel1, !isLevel1);
                                      }}
                                      className={`min-h-[40px] min-w-[40px] p-2 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                                        isBulletSpeaking
                                          ? 'bg-rose-600 border-rose-500 text-white'
                                          : 'bg-emerald-600/15 border-emerald-500/30 hover:bg-emerald-600 hover:text-white text-emerald-500'
                                      }`}
                                      title={`Nghe AI đọc mục ${bIdx + 1}`}
                                    >
                                      {isBulletSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                                    </button>
                                  )}
                                  <ChevronDown
                                    className={`w-5 h-5 transition-transform ${
                                      revealed ? 'rotate-180 text-emerald-500' : 'text-slate-400'
                                    }`}
                                  />
                                </div>
                              </div>

                              {revealed && (
                                <div className={`mt-3.5 pt-3.5 border-t space-y-2 ${borderDivider}`}>
                                  <div className="text-lg sm:text-2xl leading-relaxed font-semibold">
                                    {isLevel1 ? (
                                      <MathFormulaRenderer content={body || primaryLine} />
                                    ) : (
                                      <BilingualMarkedText content={body || primaryLine} darkSurface={theme.darkSurface} />
                                    )}
                                  </div>
                                  {showVietnameseNotes &&
                                    subtitleLine &&
                                    subtitleLine.trim().toLowerCase() !== primaryLine.trim().toLowerCase() && (
                                      <div className="flex items-start gap-2 pt-1">
                                        <div className={`text-base sm:text-lg italic leading-snug flex-1 ${theme.darkSurface ? 'text-amber-300/95' : 'text-slate-600'}`}>
                                          {isLevel1 ? (
                                            <HighlightedEnglishSubtitle
                                              content={subBody || subtitleLine}
                                              highlightTerms={suggestedTerms}
                                              darkSurface={theme.darkSurface}
                                            />
                                          ) : (
                                            <MathFormulaRenderer content={subBody || subtitleLine} />
                                          )}
                                        </div>
                                        {isLevel1 && (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              toggleSpeakLine(bSubKey, subtitleLine, false, true);
                                            }}
                                            className={`p-1.5 rounded-lg border shrink-0 cursor-pointer mt-0.5 ${
                                              isSubSpeaking
                                                ? 'bg-rose-600 border-rose-500 text-white'
                                                : 'border-emerald-500/30 text-emerald-500 hover:bg-emerald-600 hover:text-white'
                                            }`}
                                            title="Nghe phụ đề Tiếng Anh chậm"
                                          >
                                            {isSubSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                                          </button>
                                        )}
                                      </div>
                                    )}
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ul>

                      {currentLessonSlide.keyFormulaLatex && (
                        <div
                          onClick={() => toggleRevealKey(formulaRevealKey)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              toggleRevealKey(formulaRevealKey);
                            }
                          }}
                          className={`p-4 sm:p-5 rounded-2xl border cursor-pointer transition-all ${
                            isFormulaRevealed
                              ? theme.darkSurface
                                ? 'bg-emerald-950/75 border-emerald-500/50 text-emerald-100 shadow-md'
                                : 'bg-emerald-50 border-emerald-300 text-emerald-950 shadow-sm'
                              : theme.darkSurface
                              ? 'bg-slate-800/45 border-slate-700/80 hover:border-emerald-500/50'
                              : 'bg-slate-50/85 border-slate-200 hover:border-emerald-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <span
                                className={`w-9 h-9 rounded-xl text-sm font-black flex items-center justify-center shrink-0 ${
                                  isFormulaRevealed
                                    ? 'bg-emerald-600 text-white'
                                    : theme.darkSurface
                                    ? 'bg-slate-700 text-emerald-300'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                ∑
                              </span>
                              <div>
                                <div className={`text-base sm:text-lg font-extrabold uppercase tracking-wider ${theme.accentText}`}>
                                  {isLevel1 ? 'Công thức trọng tâm · Key Formula' : 'Key Formula / Relationship'}
                                </div>
                                {!isFormulaRevealed && (
                                  <div className={`text-xs sm:text-sm font-semibold ${theme.darkSurface ? 'text-slate-400' : 'text-slate-500'}`}>
                                    Bấm để hiển thị công thức chuẩn SGK
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {isFormulaRevealed && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleSpeakLine(
                                      `slide_${currentLessonSlide.slideNumber}_formula`,
                                      currentLessonSlide.keyFormulaLatex || '',
                                      !isLevel1,
                                      !isLevel1
                                    );
                                  }}
                                  className={`min-h-[38px] min-w-[38px] p-2 rounded-xl border flex items-center justify-center cursor-pointer ${
                                    speakingLineKey === `slide_${currentLessonSlide.slideNumber}_formula`
                                      ? 'bg-rose-600 border-rose-500 text-white'
                                      : 'bg-emerald-600/15 border-emerald-500/30 hover:bg-emerald-600 hover:text-white text-emerald-500'
                                  }`}
                                  title="Nghe AI đọc công thức"
                                >
                                  {speakingLineKey === `slide_${currentLessonSlide.slideNumber}_formula` ? (
                                    <VolumeX className="w-4 h-4" />
                                  ) : (
                                    <Volume2 className="w-4 h-4" />
                                  )}
                                </button>
                              )}
                              <ChevronDown
                                className={`w-5 h-5 transition-transform ${isFormulaRevealed ? 'rotate-180 text-emerald-500' : 'text-slate-400'}`}
                              />
                            </div>
                          </div>

                          {isFormulaRevealed && (
                            <div className="mt-3 pt-3 border-t border-emerald-500/20 text-center text-2xl sm:text-3xl font-bold">
                              <MathFormulaRenderer content={currentLessonSlide.keyFormulaLatex} breakOnEquivalence />
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {currentLessonSlide.visualSpec && (
                      <div className="lg:col-span-5 flex flex-col">
                        {isVisualRevealed ? (
                          <div className="flex flex-col gap-2 h-full">
                            <div className="flex items-center justify-between px-1">
                              <span className={`text-xs font-extrabold uppercase tracking-wider ${theme.accentText}`}>
                                Hình minh họa trực quan
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleRevealKey(visualRevealKey)}
                                className={`text-xs font-bold px-2.5 py-1 rounded-lg border cursor-pointer ${
                                  theme.darkSurface
                                    ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                                }`}
                              >
                                Thu gọn
                              </button>
                            </div>
                            <EnglishVisualDiagram
                              visual={currentLessonSlide.visualSpec}
                              darkSurface={theme.darkSurface}
                              isLevel1={isLevel1}
                              highlightTerms={suggestedTerms}
                            />
                          </div>
                        ) : (
                          <div
                            onClick={() => toggleRevealKey(visualRevealKey)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                toggleRevealKey(visualRevealKey);
                              }
                            }}
                            className={`p-5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                              theme.darkSurface
                                ? 'bg-slate-800/45 border-slate-700/80 hover:border-emerald-500/50 text-slate-100'
                                : 'bg-slate-50/85 border-slate-200 hover:border-emerald-300 text-slate-900'
                            }`}
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <span
                                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                  theme.darkSurface ? 'bg-slate-700 text-emerald-300' : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                <Layers className="w-5 h-5" />
                              </span>
                              <div className="min-w-0">
                                <div className={`text-xs font-extrabold uppercase tracking-wider ${theme.accentText}`}>
                                  {isLevel1 ? 'Hình minh họa · Visual Illustration' : 'Visual Illustration'}
                                </div>
                                <div className="text-base sm:text-lg font-extrabold truncate">
                                  <MathFormulaRenderer
                                    content={
                                      isLevel1 && currentLessonSlide.visualSpec.captionVi
                                        ? currentLessonSlide.visualSpec.captionVi
                                        : currentLessonSlide.visualSpec.captionEn
                                    }
                                  />
                                </div>
                                <div className={`text-xs font-semibold mt-0.5 ${theme.darkSurface ? 'text-slate-400' : 'text-slate-500'}`}>
                                  Bấm để mở sơ đồ / biểu đồ minh họa
                                </div>
                              </div>
                            </div>
                            <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                          </div>
                        )}
                      </div>
                    )}
                  </div>

              {/* Teacher Script & Vietnamese Notes */}
              {(showTeacherScript || showVietnameseNotes) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  {showTeacherScript && currentLessonSlide.teacherScriptEn && (
                    <div
                      className={`p-4 rounded-2xl border text-sm sm:text-base ${
                        theme.darkSurface ? 'bg-indigo-950/60 border-indigo-500/40 text-indigo-100' : 'bg-indigo-50 border-indigo-200 text-indigo-950'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="font-bold text-indigo-500 uppercase text-xs">
                          Teacher Spoken Script
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            toggleSpeakLine(`slide_${currentLessonSlide.slideNumber}_script`, currentLessonSlide.teacherScriptEn, true)
                          }
                          className={`min-h-[36px] px-2.5 py-1 rounded-xl border text-xs font-bold flex items-center gap-1 cursor-pointer ${
                            speakingLineKey === `slide_${currentLessonSlide.slideNumber}_script`
                              ? 'bg-rose-600 border-rose-500 text-white'
                              : 'bg-indigo-600/15 border-indigo-500/30 text-indigo-400 hover:bg-indigo-600 hover:text-white'
                          }`}
                        >
                          {speakingLineKey === `slide_${currentLessonSlide.slideNumber}_script` ? (
                            <VolumeX className="w-3.5 h-3.5" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                          <span>Nghe</span>
                        </button>
                      </div>
                      <p className="leading-relaxed">
                        <BilingualMarkedText content={currentLessonSlide.teacherScriptEn} darkSurface={theme.darkSurface} />
                      </p>
                    </div>
                  )}

                  {showVietnameseNotes && currentLessonSlide.vietnameseNotes && (
                    <div
                      className={`p-4 rounded-2xl border text-sm sm:text-base ${
                        showTeacherScript ? '' : 'md:col-span-2'
                      } ${
                        theme.darkSurface ? 'bg-amber-950/50 border-amber-500/40 text-amber-100' : 'bg-amber-50 border-amber-200 text-amber-950'
                      }`}
                    >
                      <div className="font-bold text-amber-600 uppercase text-xs mb-1 flex items-center gap-1.5">
                        <Languages className="w-4 h-4" />
                        <span>Ghi chú Tiếng Việt hỗ trợ học sinh</span>
                      </div>
                      <p className="leading-relaxed">
                        <BilingualMarkedText content={currentLessonSlide.vietnameseNotes} darkSurface={theme.darkSurface} />
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
              );
            })()
          ) : null}
        </div>
      </main>

      {/* BOTTOM SLIDE NAVIGATOR STRIP */}
      <footer className="px-4 py-2.5 bg-slate-950/90 border-t border-slate-800 flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={() => goToSlide(clampedIdx - 1)}
          disabled={clampedIdx === 0}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous</span>
        </button>

        <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 max-w-full">
          <button
            type="button"
            onClick={() => goToSlide(0)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
              clampedIdx === 0 ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Cover & Vocab
          </button>
          {displayPkg.slides.map((s, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => goToSlide(idx + 1)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer ${
                clampedIdx === idx + 1 ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Slide {s.slideNumber}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => goToSlide(clampedIdx + 1)}
          disabled={clampedIdx >= totalSlides - 1}
          className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <span>Next Slide</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </footer>

      <TermSpotlightModal
        isOpen={spotlightVocabIndex !== null}
        items={spotlightVocabItems}
        initialIndex={spotlightVocabIndex ?? 0}
        onClose={() => setSpotlightVocabIndex(null)}
      />
    </div>
  );
};
