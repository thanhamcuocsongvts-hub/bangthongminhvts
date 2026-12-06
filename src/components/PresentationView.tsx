import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Columns,
  Sparkles,
  PlayCircle,
  HelpCircle,
  BookOpen,
  Layers,
  FileSpreadsheet,
  CheckCircle2,
  FileText,
  Presentation as PresentationIcon,
  Pen,
  UploadCloud, Cloud,
  FolderOpen,
  FileUp,
  Sigma,
  X,
  Loader2,
  FileCode,
  File,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  BookmarkPlus,
  Type,
  Palette,
  Minus,
  Plus,
  Check,
  Calculator,
} from 'lucide-react';
import { LessonDoc, SlideItem, TextScale, TeacherProfile } from '../types';
import { TouchWhiteboard } from './TouchWhiteboard';
import { MathFormulaRenderer } from './MathFormulaRenderer';
import { UniversalDocumentViewer } from './UniversalDocumentViewer';
import { TeacherFileManager } from './TeacherFileManager';
import { ScopeConstraintModal, ScopeActionType } from './ScopeConstraintModal';
import { parseUploadedFileToLesson } from '../utils/fileParser';
import { toggleCasioCalculator, useCasioGlobalState } from '../utils/casioEvents';
import {
  getSavedSlideTransition,
  getSavedSlideTransitionsEnabled,
  getSavedSlideTransitionSpeed,
  getSlideTransitionClass,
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
  PRESENTATION_FONT_CHOICES,
  PRESENTATION_TEXT_COLOR_CHOICES,
  getSavedStringPref,
  saveStringPref,
} from '../utils/presentationTypography';

interface PresentationViewProps {
  lesson: LessonDoc;
  allLessons?: LessonDoc[];
  textScale: TextScale;
  activeTeacher?: TeacherProfile | null;
  onSelectLesson?: (lesson: LessonDoc) => void;
  onAddLesson?: (lesson: LessonDoc) => void;
  onOpenTemporaryLesson?: (lesson: LessonDoc) => void;
  onSaveToLibrary?: (lesson: LessonDoc) => void;
  isSavedInLibrary?: boolean;
  onUpdateLesson?: (lesson: LessonDoc) => void;
  onLaunchQuiz: () => void;
  onAskAIAboutSlide: (slide: SlideItem) => void;
  onOpenExportModal: () => void;
  onClosePresentation?: () => void;
}

export const PresentationView: React.FC<PresentationViewProps> = ({
  lesson,
  allLessons = [],
  textScale,
  activeTeacher,
  onSelectLesson,
  onAddLesson,
  onOpenTemporaryLesson,
  onSaveToLibrary,
  isSavedInLibrary = false,
  onUpdateLesson,
  onLaunchQuiz,
  onAskAIAboutSlide,
  onOpenExportModal,
  onClosePresentation,
}) => {
  const [currentSlideIndex, setCurrentSlideIndex] = useState<number>(0);
  const [isSplitMode, setIsSplitMode] = useState<boolean>(false);
  const [isOverlayAnnotation, setIsOverlayAnnotation] = useState<boolean>(false);
  const [showThumbnails, setShowThumbnails] = useState<boolean>(false);
  const [whiteboardTheme, setWhiteboardTheme] = useState<'blackboard' | 'slate' | 'graph' | 'white'>('blackboard');
  const [presentationMode, setPresentationMode] = useState<'original' | 'slides'>('original');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isToolbarCollapsed, setIsToolbarCollapsed] = useState<boolean>(false);
  const casioState = useCasioGlobalState();

  // Slide Typography & PowerPoint Theme state (for Chiếu Slide mode)
  const [slideFontId, setSlideFontId] = useState<string>(() => {
    try {
      return localStorage.getItem('smartboard_doc_slide_font') || 'be_vietnam';
    } catch {
      return 'be_vietnam';
    }
  });
  const [slideFontSize, setSlideFontSize] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('smartboard_doc_slide_size'));
      if (Number.isFinite(saved) && saved >= 16 && saved <= 44) return saved;
      return 22;
    } catch {
      return 22;
    }
  });
  const [slideTextColor, setSlideTextColor] = useState<string>(() =>
    getSavedStringPref('smartboard_doc_slide_text_color', '')
  );
  const [showSlideColorMenu, setShowSlideColorMenu] = useState<boolean>(false);
  const [slideThemeId, setSlideThemeId] = useState<string>(() => {
    try {
      return localStorage.getItem('smartboard_doc_slide_theme') || 'swiss_white';
    } catch {
      return 'swiss_white';
    }
  });
  const [slideTransitionMode, setSlideTransitionMode] = useState<SlideTransitionMode>(() =>
    getSavedSlideTransition('smartboard_doc_slide_transition', 'slide')
  );
  const [slideTransitionSpeed, setSlideTransitionSpeed] = useState<SlideTransitionSpeed>(() =>
    getSavedSlideTransitionSpeed('smooth')
  );
  const [slideTransitionsEnabled, setSlideTransitionsEnabled] = useState<boolean>(() =>
    getSavedSlideTransitionsEnabled(true)
  );
  const [slideDirection, setSlideDirection] = useState<SlideDirection>('next');

  const DOC_SLIDE_FONTS = PRESENTATION_FONT_CHOICES.filter((f) => f.id !== 'default').map((f) => ({
    id: f.id,
    name: f.label,
    family: f.css,
  }));

  const DOC_SLIDE_THEMES: Record<string, {
    name: string;
    swatch: string;
    isDark: boolean;
    canvasStyle: React.CSSProperties;
    ribbonGradient: string;
    badgeClass: string;
    titleClass: string;
    subtitleClass: string;
    bodyClass: string;
    bulletDotClass: string;
    formulaCardClass: string;
    formulaTitleClass: string;
    takeawayCardClass: string;
    takeawayTitleClass: string;
    takeawayTextClass: string;
    footerClass: string;
  }> = {
    swiss_white: {
      name: 'Trắng Thụy Sĩ',
      swatch: 'linear-gradient(135deg, #ffffff 0%, #dbeafe 100%)',
      isDark: false,
      canvasStyle: {
        background: 'linear-gradient(155deg, #ffffff 0%, #f1f5f9 100%)',
      },
      ribbonGradient: 'linear-gradient(90deg, #1d4ed8 0%, #0ea5e9 100%)',
      badgeClass: 'bg-blue-50 border-blue-200 text-blue-800',
      titleClass: 'text-slate-900',
      subtitleClass: 'text-blue-700',
      bodyClass: 'text-slate-800',
      bulletDotClass: 'bg-blue-600',
      formulaCardClass: 'bg-amber-50/90 border-amber-300 text-amber-950',
      formulaTitleClass: 'text-amber-800',
      takeawayCardClass: 'bg-blue-50/90 border-blue-200 text-slate-900',
      takeawayTitleClass: 'text-blue-700',
      takeawayTextClass: 'text-slate-900',
      footerClass: 'border-slate-200 text-slate-500',
    },
    ivory_academic: {
      name: 'Giấy Ngà SGK',
      swatch: 'linear-gradient(135deg, #faf8f5 0%, #e7decb 100%)',
      isDark: false,
      canvasStyle: {
        background: 'linear-gradient(155deg, #fdfbf7 0%, #f3ece0 100%)',
      },
      ribbonGradient: 'linear-gradient(90deg, #0f5132 0%, #b45309 100%)',
      badgeClass: 'bg-[#e6f2ec] border-[#b7dcc9] text-[#0f5132]',
      titleClass: 'text-stone-900',
      subtitleClass: 'text-[#0f5132]',
      bodyClass: 'text-stone-800',
      bulletDotClass: 'bg-[#0f5132]',
      formulaCardClass: 'bg-amber-50/95 border-amber-300 text-stone-900',
      formulaTitleClass: 'text-amber-800',
      takeawayCardClass: 'bg-[#e6f2ec]/80 border-[#b7dcc9] text-stone-900',
      takeawayTitleClass: 'text-[#0f5132]',
      takeawayTextClass: 'text-stone-900',
      footerClass: 'border-[#dfd5c3] text-stone-600',
    },
    olympia_navy: {
      name: 'Olympia Hải Quân',
      swatch: 'linear-gradient(135deg, #090d16 0%, #1e293b 100%)',
      isDark: true,
      canvasStyle: {
        background: 'linear-gradient(135deg, #070b14 0%, #0f172a 55%, #1e293b 100%)',
      },
      ribbonGradient: 'linear-gradient(90deg, #f59e0b 0%, #38bdf8 100%)',
      badgeClass: 'bg-slate-800 border-amber-400/40 text-amber-300',
      titleClass: 'text-white',
      subtitleClass: 'text-amber-300',
      bodyClass: 'text-slate-100',
      bulletDotClass: 'bg-amber-400',
      formulaCardClass: 'bg-slate-800/90 border-amber-400/50 text-amber-100',
      formulaTitleClass: 'text-amber-300',
      takeawayCardClass: 'bg-emerald-950/80 border-emerald-400/40 text-emerald-50',
      takeawayTitleClass: 'text-emerald-300',
      takeawayTextClass: 'text-white',
      footerClass: 'border-slate-700 text-slate-400',
    },
    chalkboard_dark: {
      name: 'Bảng Phấn Xanh',
      swatch: 'linear-gradient(135deg, #06251b 0%, #14533c 100%)',
      isDark: true,
      canvasStyle: {
        background: 'linear-gradient(135deg, #06251b 0%, #0d3c2b 55%, #14533c 100%)',
      },
      ribbonGradient: 'linear-gradient(90deg, #fbbf24 0%, #34d399 100%)',
      badgeClass: 'bg-[#0e4431] border-emerald-300/40 text-amber-300',
      titleClass: 'text-white',
      subtitleClass: 'text-emerald-200',
      bodyClass: 'text-emerald-50',
      bulletDotClass: 'bg-amber-300',
      formulaCardClass: 'bg-[#093224]/95 border-amber-300/45 text-amber-100',
      formulaTitleClass: 'text-amber-300',
      takeawayCardClass: 'bg-[#093224]/95 border-emerald-300/40 text-emerald-50',
      takeawayTitleClass: 'text-emerald-300',
      takeawayTextClass: 'text-white',
      footerClass: 'border-emerald-400/25 text-emerald-200/80',
    },
  };

  const activeSlideFont =
    DOC_SLIDE_FONTS.find((f) => f.id === slideFontId) ||
    DOC_SLIDE_FONTS.find((f) => f.id === 'be_vietnam') ||
    DOC_SLIDE_FONTS[0];
  const activeSlideTheme = DOC_SLIDE_THEMES[slideThemeId] || DOC_SLIDE_THEMES.swiss_white;
  const hasCustomSlideTextColor = Boolean(slideTextColor && slideTextColor.trim().length > 0);

  const updateSlideFont = (id: string) => {
    setSlideFontId(id);
    try { localStorage.setItem('smartboard_doc_slide_font', id); } catch (_) {}
  };
  const updateSlideSize = (px: number) => {
    const clamped = Math.min(44, Math.max(16, Math.round(px)));
    setSlideFontSize(clamped);
    try { localStorage.setItem('smartboard_doc_slide_size', String(clamped)); } catch (_) {}
  };
  const updateSlideTextColor = (color: string) => {
    setSlideTextColor(color);
    saveStringPref('smartboard_doc_slide_text_color', color);
  };
  const updateSlideTheme = (id: string) => {
    setSlideThemeId(id);
    try { localStorage.setItem('smartboard_doc_slide_theme', id); } catch (_) {}
  };
  const updateSlideTransition = (mode: SlideTransitionMode) => {
    setSlideTransitionMode(mode);
    if (!slideTransitionsEnabled) {
      setSlideTransitionsEnabled(true);
      saveSlideTransitionsEnabled(true);
    }
    saveSlideTransition('smartboard_doc_slide_transition', mode);
  };
  const updateSlideTransitionSpeed = (speed: SlideTransitionSpeed) => {
    setSlideTransitionSpeed(speed);
    if (!slideTransitionsEnabled) {
      setSlideTransitionsEnabled(true);
      saveSlideTransitionsEnabled(true);
    }
    saveSlideTransitionSpeed(speed);
  };
  const toggleSlideTransitionsEnabled = () => {
    const next = !slideTransitionsEnabled;
    setSlideTransitionsEnabled(next);
    saveSlideTransitionsEnabled(next);
  };

  useEffect(() => {
    const syncSpeed = (e: Event) => {
      const next = (e as CustomEvent<SlideTransitionSpeed>).detail;
      if (next) setSlideTransitionSpeed(next);
    };
    const syncEnabled = (e: Event) => {
      const next = (e as CustomEvent<boolean>).detail;
      if (typeof next === 'boolean') setSlideTransitionsEnabled(next);
    };
    window.addEventListener('smartboard_slide_speed_changed', syncSpeed);
    window.addEventListener('smartboard_slide_enabled_changed', syncEnabled);
    return () => {
      window.removeEventListener('smartboard_slide_speed_changed', syncSpeed);
      window.removeEventListener('smartboard_slide_enabled_changed', syncEnabled);
    };
  }, []);

  // File Upload states
  const [isUploadingFile, setIsUploadingFile] = useState<boolean>(false);
  const [uploadToast, setUploadToast] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
  const [showDocPicker, setShowDocPicker] = useState<boolean>(false);
  const [showCloudStorageModal, setShowCloudStorageModal] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // AI Scope Constraint Modal states
  const [isScopeModalOpen, setIsScopeModalOpen] = useState<boolean>(false);
  const [scopeModalAction, setScopeModalAction] = useState<ScopeActionType>('slides');
  const [isAIProcessing, setIsAIProcessing] = useState<boolean>(false);

  // Extracted Formulas preview drawer/modal
  const [extractedFormulasData, setExtractedFormulasData] = useState<any | null>(null);

  const wasNativeFsRef = useRef<boolean>(false);

  // Đồng bộ App Header bar với chế độ Toàn màn hình của PresentationView
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('set-feature-fullscreen', { detail: { active: isFullscreen } }));
    return () => {
      if (isFullscreen) {
        window.dispatchEvent(new CustomEvent('set-feature-fullscreen', { detail: { active: false } }));
      }
    };
  }, [isFullscreen]);

  // Listen to browser native fullscreen change events
  useEffect(() => {
    const handleFsChange = () => {
      const hasFs = Boolean(document.fullscreenElement);
      if (hasFs) {
        wasNativeFsRef.current = true;
      } else if (wasNativeFsRef.current) {
        wasNativeFsRef.current = false;
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  // Keyboard shortcut support: 'B' or 'P' enables pen; 'Esc' closes overlay or exits fullscreen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }
      if (e.key === 'b' || e.key === 'B' || e.key === 'p' || e.key === 'P') {
        setIsOverlayAnnotation(true);
        if (isSplitMode) setIsSplitMode(false);
      } else if (e.key === 'Escape') {
        if (isOverlayAnnotation) {
          setIsOverlayAnnotation(false);
        } else if (isFullscreen) {
          wasNativeFsRef.current = false;
          setIsFullscreen(false);
          if (document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
          }
        }
      } else if (presentationMode === 'slides' && !isOverlayAnnotation) {
        if (e.key === 'ArrowRight' || e.key === 'PageDown') {
          e.preventDefault();
          setCurrentSlideIndex((prev) => {
            if (prev < (lesson.slides?.length || 0) - 1) {
              setSlideDirection('next');
              return prev + 1;
            }
            return prev;
          });
        } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
          e.preventDefault();
          setCurrentSlideIndex((prev) => {
            if (prev > 0) {
              setSlideDirection('prev');
              return prev - 1;
            }
            return prev;
          });
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOverlayAnnotation, isSplitMode, isFullscreen, presentationMode, lesson.slides]);

  const togglePresentationFullscreen = () => {
    const el = document.documentElement;
    const nextVal = !isFullscreen;
    setIsFullscreen(nextVal);
    if (nextVal) {
      if (el && !document.fullscreenElement && el.requestFullscreen) {
        el.requestFullscreen().catch(() => {});
      }
    } else {
      wasNativeFsRef.current = false;
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  };

  // Process uploaded document file
  const processUploadedFile = async (file: File) => {
    setIsUploadingFile(true);
    setUploadToast(`Đang nạp tệp "${file.name}" cho màn hình trình chiếu...`);
    try {
      const newDoc = await parseUploadedFileToLesson(file, activeTeacher?.name || lesson.author, activeTeacher?.id);
      if (onOpenTemporaryLesson) {
        onOpenTemporaryLesson(newDoc);
      } else {
        onAddLesson?.(newDoc);
        onSelectLesson?.(newDoc);
      }
      setCurrentSlideIndex(0);
      setPresentationMode(newDoc.slides && newDoc.slides.length > 0 ? 'slides' : 'original');
      setUploadToast(`Đã mở tệp trình chiếu "${newDoc.title}" (Chưa lưu vào Kho bài giảng. Bấm 'Lưu Vào Kho' nếu muốn lưu).`);
      setTimeout(() => setUploadToast(null), 4500);
    } catch (err: any) {
      console.error('Error parsing presentation file:', err);
      alert(`Không thể đọc tệp "${file.name}": ${err.message || 'Lỗi định dạng tệp'}`);
      setUploadToast(null);
    } finally {
      setIsUploadingFile(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processUploadedFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processUploadedFile(file);
    }
  };

  // AI Scope Constraint Handling: Create Slides or Extract Formulas
  const handleOpenScopeModal = (action: ScopeActionType) => {
    setScopeModalAction(action);
    setIsScopeModalOpen(true);
  };

  const handleScopeModalConfirm = async (scopeConstraint: string, count?: number) => {
    setIsAIProcessing(true);
    try {
      if (scopeModalAction === 'slides') {
        const slideCount = count || 5;
        const res = await fetch('/api/ai/doc-to-slides', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: lesson.title,
            content: lesson.rawText || lesson.title,
            scopeConstraint: scopeConstraint || undefined,
            slideCount,
          }),
        });

        if (!res.ok) {
          throw new Error('Lỗi máy chủ biên soạn slide AI');
        }

        const data = await res.json();
        if (data.slides && data.slides.length > 0) {
          const updatedDoc: LessonDoc = {
            ...lesson,
            slides: data.slides,
          };
          onUpdateLesson?.(updatedDoc);
          setCurrentSlideIndex(0);
          setPresentationMode('slides');
          setUploadToast(`Đã tạo thành công ${data.slides.length} slide bài giảng theo phạm vi yêu cầu!`);
          setTimeout(() => setUploadToast(null), 3500);
        } else {
          alert('AI không trích xuất được slide phù hợp. Vui lòng mở rộng phạm vi yêu cầu.');
        }
      } else if (scopeModalAction === 'formulas') {
        const res = await fetch('/api/ai/extract-specific', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            target: 'formulas',
            title: lesson.title,
            content: lesson.rawText || lesson.title,
            scopeConstraint: scopeConstraint || undefined,
          }),
        });

        if (!res.ok) {
          throw new Error('Lỗi máy chủ trích xuất công thức AI');
        }

        const data = await res.json();
        setExtractedFormulasData(data);
      }
      setIsScopeModalOpen(false);
    } catch (err: any) {
      console.error('AI Scope Action error:', err);
      alert('Không thể thực hiện tác vụ AI: ' + (err.message || 'Vui lòng thử lại sau'));
    } finally {
      setIsAIProcessing(false);
    }
  };

  const slides = lesson.slides || [];
  const currentSlide = slides[currentSlideIndex] || {
    id: 'empty',
    title: lesson.title,
    subtitle: `${lesson.subject} - ${lesson.grade}`,
    content: lesson.rawText || 'Chưa có nội dung slide.',
    keyTakeaway: 'Hãy chọn hoặc tải lên bài giảng để bắt đầu giảng dạy.',
  };

  const nextSlide = () => {
    if (currentSlideIndex < slides.length - 1) {
      setSlideDirection('next');
      setCurrentSlideIndex((prev) => prev + 1);
    }
  };

  const prevSlide = () => {
    if (currentSlideIndex > 0) {
      setSlideDirection('prev');
      setCurrentSlideIndex((prev) => prev - 1);
    }
  };

  // Font size scale multipliers for 75" TV
  const getScaleClasses = () => {
    switch (textScale) {
      case 'huge':
        return {
          title: 'text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-tight',
          subtitle: 'text-2xl md:text-3xl text-indigo-600 font-semibold',
          body: 'text-2xl md:text-3xl leading-relaxed text-slate-800 font-medium',
          formula: 'text-3xl md:text-4xl font-mono font-bold text-amber-800 py-3 px-6',
          takeaway: 'text-2xl md:text-3xl font-semibold text-slate-900',
        };
      case 'large':
        return {
          title: 'text-3xl md:text-4xl lg:text-5xl font-black tracking-tight leading-tight',
          subtitle: 'text-xl md:text-2xl text-indigo-600 font-semibold',
          body: 'text-xl md:text-2xl leading-relaxed text-slate-800 font-medium',
          formula: 'text-2xl md:text-3xl font-mono font-bold text-amber-800 py-2.5 px-5',
          takeaway: 'text-xl md:text-2xl font-semibold text-slate-900',
        };
      case 'normal':
      default:
        return {
          title: 'text-2xl md:text-3xl lg:text-4xl font-black tracking-tight leading-tight',
          subtitle: 'text-lg md:text-xl text-indigo-600 font-semibold',
          body: 'text-lg md:text-xl leading-relaxed text-slate-800',
          formula: 'text-xl md:text-2xl font-mono font-bold text-amber-800 py-2 px-4',
          takeaway: 'text-lg md:text-xl font-medium text-slate-900',
        };
    }
  };

  const scaleClasses = getScaleClasses();

  return (
    <div
      id="presentation-viewport"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`${
        isFullscreen
          ? casioState.isDocked
            ? 'relative w-full h-full rounded-none border-0'
            : 'fixed inset-0 z-[9990] w-screen h-dvh rounded-none border-0'
          : casioState.isDocked
          ? 'relative w-full h-full rounded-3xl border border-slate-800 shadow-2xl'
          : 'relative w-full h-[calc(100vh-100px)] rounded-3xl border border-slate-800 shadow-2xl'
      } flex flex-col bg-slate-950 overflow-hidden transition-all select-none`}
    >
      {/* Hidden File Input for Teacher Uploads */}
      {/* Floating expand button when collapsed */}
      {isToolbarCollapsed && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 z-50 p-1 flex items-center gap-1.5">
          <button
            onClick={() => setIsToolbarCollapsed(false)}
            className="px-4 py-1 rounded-b-xl bg-slate-900/90 border border-t-0 border-slate-700 text-slate-300 hover:text-white shadow-lg backdrop-blur-md flex items-center justify-center cursor-pointer transition-all hover:bg-slate-800"
            title="Hiện thanh công cụ (Toolbar)"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => toggleCasioCalculator('side_by_side')}
            className={`px-3 py-1 rounded-b-xl border border-t-0 shadow-lg backdrop-blur-md text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
              casioState.isOpen
                ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                : 'bg-slate-900/90 text-cyan-300 border-slate-700 hover:bg-slate-800'
            }`}
            title="Chèn / Tắt máy tính Casio 580"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>{casioState.isOpen ? 'Tắt 580' : 'Casio 580'}</span>
          </button>
        </div>
      )}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.txt,.md"
        onChange={handleFileInputChange}
      />

      {/* Top Slide Control Strip */}
      {!isToolbarCollapsed && (
      <div className="flex items-center justify-between px-4 md:px-6 py-2.5 bg-slate-900/95 border-b border-slate-800 z-30 flex-wrap gap-2 text-white">
        <div className="flex items-center gap-2 md:gap-3 flex-wrap">
          {/* Mode Switcher: Chiếu File Gốc vs Chiếu Slide */}
          <div className="flex items-center bg-slate-800 border border-slate-700 rounded-xl p-1 shadow-xs">
            <button
              onClick={() => setPresentationMode('original')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                presentationMode === 'original'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
              title="Chiếu nguyên bản tệp bài giảng gốc (Word, PDF, PowerPoint, Excel, Hình ảnh...)"
            >
              <FileText className="w-4 h-4" />
              <span>Chiếu File Gốc</span>
            </button>
            <button
              onClick={() => setPresentationMode('slides')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                presentationMode === 'slides'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
              title="Chiếu theo định dạng Slide tóm tắt"
            >
              <PresentationIcon className="w-4 h-4" />
              <span>Chiếu Slide ({slides.length || 1})</span>
            </button>
          </div>

          {/* Teacher Upload Button (Word, PPT, Excel, PDF) */}
          <button
            id="presentation-upload-file-btn"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploadingFile}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-700/30 transition-all cursor-pointer active:scale-95 border border-emerald-400/40"
            title="Tải tệp Word, PowerPoint, Excel, PDF hoặc Hình ảnh lên trình chiếu ngay (Chỉ xem trực tiếp, không tự động lưu)"
          >
            {isUploadingFile ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : (
              <UploadCloud className="w-4 h-4 text-emerald-200" />
            )}
            <span>Mở Tệp Từ Máy</span>
            <span className="hidden sm:inline-block text-[10px] uppercase font-mono px-1 py-0.2 bg-emerald-700/80 rounded">
              Word/PPT/Excel/PDF
            </span>
          </button>

          {/* Save to library button if viewing temporary file */}
          {onSaveToLibrary && lesson && (
            isSavedInLibrary ? (
              <span className="px-3 py-1.5 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-300 text-xs font-bold flex items-center gap-1.5 shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Đã Lưu Kho</span>
              </span>
            ) : (
              <button
                onClick={() => {
                  onSaveToLibrary(lesson);
                  setUploadToast(`Đã lưu "${lesson.title}" vào Kho Bài Giảng thành công!`);
                  setTimeout(() => setUploadToast(null), 3500);
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-700/30 transition-all cursor-pointer border border-emerald-400/40"
                title="Lưu tệp đang trình chiếu này vào Kho Bài Giảng"
              >
                <BookmarkPlus className="w-4 h-4 text-emerald-200" />
                <span>Lưu Vào Kho Bài Giảng</span>
              </button>
            )
          )}

          {/* Document Switcher Dropdown */}
          <button
            onClick={() => setShowCloudStorageModal(true)}
            className="px-3 py-1.5 rounded-xl border border-indigo-600/50 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-100 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-xs"
            title="Mở Kho Tài Liệu Giáo Viên (Firebase Cloud)"
          >
            <Cloud className="w-4 h-4 text-indigo-400" />
            <span className="hidden sm:inline">Kho Đám Mây</span>
          </button>
          
          {allLessons.length > 0 && (
            <div className="relative">
              <button
                onClick={() => setShowDocPicker(!showDocPicker)}
                className="px-3 py-1.5 rounded-xl border border-amber-600/50 bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-xs"
                title="Chọn tệp từ Kho bài giảng đã lưu"
              >
                <FolderOpen className="w-4 h-4 text-amber-400" />
                <span className="hidden sm:inline">Chọn Từ Kho:</span>
                <span className="max-w-[140px] truncate">{lesson.title}</span>
                <ChevronDown className="w-3.5 h-3.5 text-amber-400" />
              </button>
              {showDocPicker && (
                <div className="absolute top-full left-0 mt-1.5 w-72 max-h-80 overflow-y-auto bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-2 z-50 flex flex-col gap-1 custom-scrollbar">
                  <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-800">
                    Kho Bài Giảng Của Bạn ({allLessons.length})
                  </div>
                  {allLessons.map((l) => (
                    <button
                      key={l.id}
                      onClick={() => {
                        onSelectLesson?.(l);
                        setCurrentSlideIndex(0);
                        setShowDocPicker(false);
                      }}
                      className={`w-full p-2 rounded-xl text-left text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                        l.id === lesson.id
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <File className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                      <span className="truncate flex-1">{l.title}</span>
                      <span className="text-[10px] opacity-75 uppercase font-mono">{l.fileType}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Slide List Drawer Toggle */}
          {presentationMode === 'slides' && (
            <button
              id="toggle-thumbnails-btn"
              onClick={() => setShowThumbnails(!showThumbnails)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                showThumbnails
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700'
              }`}
            >
              <Layers className="w-4 h-4 text-indigo-400" />
              <span>Slide ({currentSlideIndex + 1}/{slides.length || 1})</span>
            </button>
          )}

          {/* AI Slide Generation with Scope Constraint */}
          <button
            id="ai-create-slides-scoped-btn"
            onClick={() => handleOpenScopeModal('slides')}
            disabled={isAIProcessing}
            className="px-2.5 py-1.5 rounded-xl bg-purple-900/60 hover:bg-purple-800 border border-purple-600/60 text-purple-200 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
            title="Dùng AI biên soạn bộ Slide tóm tắt theo giới hạn phạm vi kiến thức"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-300" />
            <span className="hidden md:inline">Tạo Slide Theo Phạm Vi</span>
          </button>
        </div>

        {/* View Mode Actions */}
        <div className="flex items-center gap-2">
          {/* Split Mode Toggle (Document/Slide + Touch Whiteboard side-by-side) */}
          <button
            id="toggle-split-screen-btn"
            onClick={() => {
              setIsSplitMode(!isSplitMode);
              if (isOverlayAnnotation) setIsOverlayAnnotation(false);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all border cursor-pointer ${
              isSplitMode
                ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                : 'bg-slate-800 border-slate-700 text-emerald-300 hover:bg-slate-700'
            }`}
            title="Chế độ song song: Nửa tài liệu chiếu, Nửa bảng viết lời giải"
          >
            <Columns className="w-4 h-4" />
            <span className="hidden lg:inline">{isSplitMode ? 'Tắt chia đôi bảng' : 'Bảng viết song song'}</span>
          </button>

          {/* Overlay Draw on Slide / Document Toggle (PEN) */}
          <button
            id="toggle-draw-overlay-btn"
            onClick={() => {
              setIsOverlayAnnotation(!isOverlayAnnotation);
              if (isSplitMode) setIsSplitMode(false);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all border cursor-pointer ${
              isOverlayAnnotation
                ? 'bg-amber-500 text-slate-950 border-amber-300 ring-2 ring-amber-300 shadow-md font-black'
                : 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700'
            }`}
            title="Bật/Tắt công cụ bút viết, vẽ phấn trực tiếp lên bài giảng (Phím tắt: B hoặc P)"
          >
            <Pen className="w-4 h-4 text-amber-400" />
            <span className="font-bold">{isOverlayAnnotation ? 'Đang Bật Bút Viết' : 'Bút Viết Lên File'}</span>
          </button>

          {/* Quick Formula Summary with Scope Constraint */}
          <button
            id="ai-formulas-scoped-btn"
            onClick={() => handleOpenScopeModal('formulas')}
            className="px-2.5 py-1.5 rounded-xl bg-indigo-900/60 hover:bg-indigo-800 border border-indigo-700/60 text-indigo-200 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer hidden xl:flex"
            title="Trích xuất tóm tắt công thức theo giới hạn phạm vi kiến thức"
          >
            <Sigma className="w-3.5 h-3.5 text-indigo-300" />
            <span>Tóm Tắt Công Thức</span>
          </button>

          {/* Ask AI about this slide */}
          <button
            id="ai-explain-slide-btn"
            onClick={() => onAskAIAboutSlide(currentSlide)}
            className="px-2.5 py-1.5 rounded-xl bg-purple-950 hover:bg-purple-900 border border-purple-800 text-purple-300 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer hidden sm:flex"
            title="Yêu cầu AI giải đáp hoặc mở rộng kiến thức tài liệu này"
          >
            <HelpCircle className="w-4 h-4 text-purple-400" />
            <span className="hidden xl:inline">Hỏi AI bài này</span>
          </button>

          {/* Quick Launch Quiz from this slide */}
          <button
            id="quick-launch-quiz-btn"
            onClick={onLaunchQuiz}
            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
            title="Cho học sinh làm trắc nghiệm tức thì"
          >
            <PlayCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Phát trắc nghiệm</span>
          </button>

          {/* Collapse Toolbar Button */}
          <button
            onClick={() => setIsToolbarCollapsed(true)}
            className="p-2 rounded-xl border border-slate-700 bg-slate-800 text-amber-400 hover:bg-slate-700 hover:text-amber-300 text-xs font-bold flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
            title="Thu gọn thanh công cụ lên trên"
          >
            <ChevronUp className="w-4 h-4 stroke-[2.5]" />
            <span className="hidden sm:inline">Ẩn Thanh Công Cụ</span>
          </button>

          {/* Casio 580 Toggle Button */}
          <button
            type="button"
            onClick={() => toggleCasioCalculator('side_by_side')}
            className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              casioState.isOpen
                ? 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-md ring-2 ring-cyan-300/60 font-black'
                : 'bg-slate-800 border-slate-700 text-cyan-300 hover:bg-slate-700 hover:text-white'
            }`}
            title="Chèn / Tắt máy tính Casio fx-580VN X song song khi trình chiếu"
          >
            <Calculator className="w-4 h-4" />
            <span className="hidden lg:inline">{casioState.isOpen ? 'Đang Chèn 580' : 'Máy tính 580'}</span>
          </button>

          {/* Fullscreen Toggle Button */}
          <button
            id="toggle-presentation-fullscreen-btn"
            onClick={togglePresentationFullscreen}
            className={`p-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              isFullscreen
                ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-md ring-2 ring-amber-300 font-black'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 hover:text-white'
            }`}
            title={isFullscreen ? 'Thoát toàn màn hình (Phím Esc)' : 'Phóng toàn màn hình 75 inch bài giảng'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 text-slate-950 stroke-[2.5]" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
            <span className="hidden xl:inline">{isFullscreen ? 'Thoát Toàn Màn Hình' : 'Toàn màn hình'}</span>
          </button>

          {/* Close Presentation Button */}
          {onClosePresentation && (
            <button
              onClick={onClosePresentation}
              className="p-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white border border-rose-400 font-bold flex items-center gap-1.5 shadow-md shadow-rose-500/20 transition-all cursor-pointer"
              title="Đóng tệp và trở về kho bài giảng"
            >
              <X className="w-4 h-4 stroke-[3]" />
              <span className="hidden xl:inline">Đóng Tệp</span>
            </button>
          )}
        </div>
      </div>

      )}
      {/* Upload & Progress Floating Toast */}
      {uploadToast && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-40 bg-slate-950/95 border-2 border-emerald-500/80 text-emerald-200 px-5 py-2.5 rounded-2xl shadow-2xl backdrop-blur-xl flex items-center gap-2.5 text-xs md:text-sm font-bold animate-fade-in">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
          <span>{uploadToast}</span>
        </div>
      )}

      {/* Drag & Drop Visual Overlay */}
      {isDraggingOver && (
        <div className="absolute inset-0 z-40 bg-indigo-950/90 border-4 border-dashed border-indigo-400 flex flex-col items-center justify-center gap-4 text-white p-6 backdrop-blur-md animate-fade-in">
          <UploadCloud className="w-16 h-16 text-indigo-400 animate-bounce" />
          <h2 className="text-2xl font-black text-center">Thả tệp vào đây để trình chiếu ngay</h2>
          <p className="text-sm text-indigo-200 text-center max-w-md">
            Hỗ trợ toàn bộ định dạng Word (.docx, .doc), PowerPoint (.pptx, .ppt), Excel (.xlsx, .xls), PDF và hình ảnh.
          </p>
        </div>
      )}

      {/* Main Presentation Body */}
      <div className="relative flex-1 w-full flex overflow-hidden">
        {/* Slide Thumbnail Drawer (Toggleable in Slides Mode) */}
        {presentationMode === 'slides' && showThumbnails && (
          <div className="w-72 bg-slate-900 border-r border-slate-800 p-4 overflow-y-auto flex flex-col gap-3 z-30 shrink-0 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Danh sách Slide</span>
              <span className="text-xs text-indigo-400 font-mono font-bold">{slides.length} slides</span>
            </div>
            {slides.map((s, idx) => (
              <button
                key={s.id || idx}
                onClick={() => {
                  setSlideDirection(idx < currentSlideIndex ? 'prev' : 'next');
                  setCurrentSlideIndex(idx);
                  setShowThumbnails(false);
                }}
                className={`p-3 rounded-xl text-left border transition-all cursor-pointer ${
                  currentSlideIndex === idx
                    ? 'bg-indigo-950/80 border-indigo-500 text-white ring-1 ring-indigo-400 shadow-md'
                    : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <div className="text-xs text-indigo-400 font-mono font-bold mb-1">Slide {idx + 1}</div>
                <div className="text-sm font-bold line-clamp-2 text-white">{s.title}</div>
                {s.subtitle && <div className="text-xs text-slate-400 truncate mt-1">{s.subtitle}</div>}
              </button>
            ))}
          </div>
        )}

        {/* Presentation Area (Single Screen OR Split Screen with Whiteboard) */}
        <div className={`flex-1 h-full flex ${isSplitMode ? 'flex-col md:flex-row' : ''} overflow-hidden`}>
          {/* Main Display: Original Document OR Slide Cards */}
          <div
            id="slide-render-card"
            className={`relative flex-1 h-full overflow-hidden flex flex-col bg-slate-950 ${
              isSplitMode ? 'md:w-1/2 border-r border-slate-800' : 'w-full'
            }`}
          >
            {presentationMode === 'original' ? (
              /* ORIGINAL FILE PRESENTATION MODE (Word, PDF, Excel, PowerPoint, Image, etc.) */
              <div className="relative w-full h-full p-1 bg-slate-950">
                <UniversalDocumentViewer
                  lesson={lesson}
                  onLaunchQuiz={onLaunchQuiz}
                  isAnnotating={isOverlayAnnotation}
                  onToggleAnnotating={() => setIsOverlayAnnotation((prev) => !prev)}
                  onFullscreenRequest={togglePresentationFullscreen}
                />
              </div>
            ) : (
              /* STRUCTURED SLIDE PRESENTATION MODE (POWERPOINT STYLE) */
              <div
                className={`relative w-full h-full overflow-y-auto flex flex-col justify-between transition-colors duration-300 presentation-font-scope ${
                  hasCustomSlideTextColor ? 'presentation-color-scope' : ''
                }`}
                style={{
                  ...activeSlideTheme.canvasStyle,
                  fontFamily: activeSlideFont.family,
                  '--presentation-font-family': activeSlideFont.family,
                  ...(hasCustomSlideTextColor ? { '--presentation-text-color': slideTextColor } : {}),
                } as React.CSSProperties}
              >
                {/* PowerPoint Master Top Ribbon */}
                <div
                  className="h-2 w-full shrink-0"
                  style={{ background: activeSlideTheme.ribbonGradient }}
                />

                <div className="p-6 md:p-10 lg:p-12 flex-1 flex flex-col justify-between gap-6">
                  {/* Slide Header + Quick Slide Style Bar */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div
                        data-preserve-color="true"
                        className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border font-mono text-xs md:text-sm font-bold tabular-nums ${activeSlideTheme.badgeClass}`}
                      >
                        <span>{lesson.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span>{lesson.grade}</span>
                        <span aria-hidden="true">·</span>
                        <span>Slide {currentSlideIndex + 1}/{slides.length || 1}</span>
                      </div>

                      {/* Inline Font / Size / Color / Theme Bar for Structured Slides */}
                      <div
                        data-preserve-color="true"
                        className={`flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-2xl border text-xs ${
                          activeSlideTheme.isDark
                            ? 'bg-black/25 border-white/15 text-white'
                            : 'bg-white/80 border-slate-200 text-slate-800 shadow-xs'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <Type className="w-3.5 h-3.5 opacity-75" />
                          <select
                            value={slideFontId}
                            onChange={(e) => updateSlideFont(e.target.value)}
                            className="bg-transparent font-bold outline-none cursor-pointer text-xs"
                            title="Chọn font chữ slide"
                          >
                            {DOC_SLIDE_FONTS.map((f) => (
                              <option key={f.id} value={f.id} className="text-slate-900 bg-white">
                                {f.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="h-4 w-px bg-current opacity-20" />

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => updateSlideSize(slideFontSize - 2)}
                            disabled={slideFontSize <= 16}
                            className="p-1 rounded-lg hover:bg-current/10 disabled:opacity-35 cursor-pointer"
                            title="Giảm cỡ chữ"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono font-black tabular-nums px-1">{slideFontSize}px</span>
                          <button
                            type="button"
                            onClick={() => updateSlideSize(slideFontSize + 2)}
                            disabled={slideFontSize >= 44}
                            className="p-1 rounded-lg hover:bg-current/10 disabled:opacity-35 cursor-pointer"
                            title="Tăng cỡ chữ"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="h-4 w-px bg-current opacity-20" />

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={toggleSlideTransitionsEnabled}
                            className={`px-2 py-0.5 rounded-lg border font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                              slideTransitionsEnabled
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                                : 'bg-slate-500/15 border-current/25 opacity-75'
                            }`}
                            title={slideTransitionsEnabled ? 'Bấm để tắt hiệu ứng chuyển slide' : 'Bấm để bật lại hiệu ứng chuyển slide'}
                          >
                            <Sparkles className={`w-3 h-3 ${slideTransitionsEnabled ? 'text-amber-500' : 'opacity-50'}`} />
                            <span>{slideTransitionsEnabled ? 'Hiệu ứng: Bật' : 'Hiệu ứng: Tắt'}</span>
                          </button>
                          {slideTransitionsEnabled && (
                            <>
                              <select
                                value={slideTransitionMode}
                                onChange={(e) => updateSlideTransition(e.target.value as SlideTransitionMode)}
                                className="bg-transparent font-bold outline-none cursor-pointer text-xs"
                                title="Chọn hiệu ứng chuyển slide (Fade / Trượt / Zoom / Nâng cảnh / Lật 3D)"
                              >
                                {SLIDE_TRANSITION_OPTIONS.map((opt) => (
                                  <option key={opt.id} value={opt.id} className="text-slate-900 bg-white">
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={slideTransitionSpeed}
                                onChange={(e) => updateSlideTransitionSpeed(e.target.value as SlideTransitionSpeed)}
                                className="bg-transparent font-semibold outline-none cursor-pointer text-xs opacity-90 border-l border-current/20 pl-1.5"
                                title="Tốc độ hiệu ứng chuyển slide"
                              >
                                {SLIDE_TRANSITION_SPEED_OPTIONS.map((sp) => (
                                  <option key={sp.id} value={sp.id} className="text-slate-900 bg-white">
                                    {sp.shortLabel}
                                  </option>
                                ))}
                              </select>
                            </>
                          )}
                        </div>

                        <div className="h-4 w-px bg-current opacity-20" />

                        <div className="flex items-center gap-1.5">
                          <Palette className="w-3.5 h-3.5 opacity-75" />
                          {Object.entries(DOC_SLIDE_THEMES).map(([id, theme]) => {
                            const active = slideThemeId === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => updateSlideTheme(id)}
                                title={theme.name}
                                className={`w-5 h-5 rounded-full border flex items-center justify-center transition-transform cursor-pointer ${
                                  active ? 'ring-2 ring-amber-400 scale-110 border-white' : 'border-black/20 hover:scale-105'
                                }`}
                                style={{ background: theme.swatch }}
                              >
                                {active && <Check className={`w-3 h-3 ${theme.isDark ? 'text-amber-300' : 'text-slate-900'}`} />}
                              </button>
                            );
                          })}
                        </div>

                        <div className="h-4 w-px bg-current opacity-20" />

                        {/* Text Color Picker */}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setShowSlideColorMenu((v) => !v)}
                            className={`px-2 py-1 rounded-lg border font-bold text-[11px] flex items-center gap-1.5 cursor-pointer transition-colors ${
                              hasCustomSlideTextColor
                                ? 'border-amber-400 bg-amber-400/20'
                                : 'border-current/20 hover:bg-current/10'
                            }`}
                            title="Chọn màu chữ trình chiếu"
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/60 shadow-xs shrink-0"
                              style={{
                                background: hasCustomSlideTextColor
                                  ? slideTextColor
                                  : 'linear-gradient(135deg, #0f172a 50%, #f8fafc 50%)',
                              }}
                            />
                            <span>Màu chữ</span>
                          </button>

                          {showSlideColorMenu && (
                            <div
                              data-preserve-color="true"
                              className="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-3 shadow-2xl z-50 space-y-2.5"
                            >
                              <div className="flex items-center justify-between pb-1.5 border-b border-slate-200 dark:border-slate-800">
                                <span className="text-[11px] font-black uppercase tracking-wider text-indigo-600 dark:text-amber-300">
                                  Màu Chữ Slide
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setShowSlideColorMenu(false)}
                                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                {PRESENTATION_TEXT_COLOR_CHOICES.map((preset) => {
                                  const isSelected = slideTextColor === preset.value;
                                  return (
                                    <button
                                      key={preset.id}
                                      type="button"
                                      onClick={() => updateSlideTextColor(preset.value)}
                                      title={preset.label}
                                      className={`w-7 h-7 rounded-full border flex items-center justify-center transition-transform cursor-pointer ${
                                        isSelected
                                          ? 'ring-2 ring-amber-400 scale-110 border-slate-900 dark:border-white'
                                          : 'border-slate-300 dark:border-slate-600 hover:scale-105'
                                      }`}
                                      style={{ background: preset.swatch }}
                                    >
                                      {isSelected && (
                                        <Check
                                          className={`w-3.5 h-3.5 ${
                                            preset.value === '#ffffff' || preset.value === '#fde047'
                                              ? 'text-slate-900'
                                              : 'text-white drop-shadow'
                                          }`}
                                        />
                                      )}
                                    </button>
                                  );
                                })}

                                <label
                                  className="w-7 h-7 rounded-full border border-dashed border-slate-400 flex items-center justify-center cursor-pointer overflow-hidden bg-gradient-to-tr from-rose-500 via-amber-400 to-sky-500"
                                  title="Tự chọn bảng màu tùy ý"
                                >
                                  <input
                                    type="color"
                                    value={hasCustomSlideTextColor ? slideTextColor : '#0f172a'}
                                    onChange={(e) => updateSlideTextColor(e.target.value)}
                                    className="opacity-0 w-full h-full cursor-pointer"
                                  />
                                </label>
                              </div>

                              <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-800 text-[11px]">
                                <span className="font-mono opacity-75">
                                  {hasCustomSlideTextColor ? slideTextColor : 'Mặc định theo mẫu'}
                                </span>
                                {hasCustomSlideTextColor && (
                                  <button
                                    type="button"
                                    onClick={() => updateSlideTextColor('')}
                                    className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-bold cursor-pointer"
                                  >
                                    Mặc định
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div
                      key={`${currentSlide.id || currentSlideIndex}_${slideTransitionMode}`}
                      className={`space-y-6 flex-1 flex flex-col justify-between ${getSlideTransitionClass(
                        slideTransitionMode,
                        slideDirection,
                        slideTransitionsEnabled
                      )}`}
                    >
                      <div className="space-y-3">
                        <h1
                          className={`font-black tracking-tight leading-tight ${activeSlideTheme.titleClass}`}
                          style={{ fontSize: `${Math.round(slideFontSize * 1.68)}px` }}
                        >
                          {currentSlide.title}
                        </h1>

                        {currentSlide.subtitle && (
                          <p
                            className={`font-semibold ${activeSlideTheme.subtitleClass}`}
                            style={{ fontSize: `${Math.round(slideFontSize * 1.1)}px` }}
                          >
                            {currentSlide.subtitle}
                          </p>
                        )}
                      </div>

                      {/* Main Content & Formula Display */}
                      <div className="space-y-6 flex-1">
                        {/* Formula Callout if exists */}
                        {currentSlide.formula && (
                          <div className={`p-5 rounded-2xl border-2 shadow-sm overflow-hidden ${activeSlideTheme.formulaCardClass}`}>
                            <div className={`text-xs uppercase font-black tracking-wider mb-1.5 ${activeSlideTheme.formulaTitleClass}`}>
                              Công thức / Định lý trọng tâm
                            </div>
                            <div
                              className="font-bold py-1"
                              style={{ fontSize: `${Math.round(slideFontSize * 1.15)}px` }}
                            >
                              <MathFormulaRenderer content={currentSlide.formula} isBlock={true} />
                            </div>
                          </div>
                        )}

                        {/* Formatted Content Paragraphs / Bullets */}
                        <div
                          className={`space-y-4 leading-relaxed ${activeSlideTheme.bodyClass}`}
                          style={{ fontSize: `${slideFontSize}px` }}
                        >
                          {currentSlide.content.split('\n').map((line, lIdx) => {
                            if (!line.trim()) return null;
                            const isBullet = line.trim().startsWith('•') || line.trim().startsWith('-');
                            const cleanLine = line.replace(/^[•\-]\s*/, '');
                            return (
                              <div key={lIdx} className={`flex items-start gap-3 ${isBullet ? 'pl-2' : ''}`}>
                                {isBullet && (
                                  <div className={`w-2.5 h-2.5 rounded-full mt-2.5 shrink-0 shadow-xs ${activeSlideTheme.bulletDotClass}`} />
                                )}
                                <div className="flex-1">
                                  <MathFormulaRenderer content={cleanLine} />
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Key Takeaway Banner */}
                        {currentSlide.keyTakeaway && (
                          <div className={`mt-6 p-5 rounded-2xl border shadow-xs flex items-start gap-4 ${activeSlideTheme.takeawayCardClass}`}>
                            <CheckCircle2 className="w-7 h-7 text-emerald-500 shrink-0 mt-0.5" />
                            <div>
                              <div className={`text-xs uppercase tracking-widest font-black mb-1 ${activeSlideTheme.takeawayTitleClass}`}>
                                Ghi nhớ cốt lõi
                              </div>
                              <div
                                className={`font-semibold leading-relaxed ${activeSlideTheme.takeawayTextClass}`}
                                style={{ fontSize: `${Math.max(16, Math.round(slideFontSize * 0.96))}px` }}
                              >
                                {currentSlide.keyTakeaway}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Slide Footer */}
                      <div className={`pt-5 mt-2 border-t flex items-center justify-between text-xs md:text-sm ${activeSlideTheme.footerClass}`}>
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-4 h-4 opacity-75" />
                          <span>Giáo viên: {lesson.author}</span>
                        </div>
                        <div className="font-mono opacity-75">
                          Tivi 75&quot; Chế độ Trình Chiếu Slide
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Split Mode: Live Touch Whiteboard on Right Side */}
          {isSplitMode && (
            <div className="flex-1 h-full md:w-1/2 p-2 bg-slate-900 border-l border-slate-800">
              <TouchWhiteboard
                id="split-side-whiteboard"
                backgroundTheme={whiteboardTheme}
                onBackgroundChange={setWhiteboardTheme}
              />
            </div>
          )}
        </div>
      </div>

      {/* Large Navigation Bar for Slides Mode */}
      {presentationMode === 'slides' && (
        <div className="px-6 py-3.5 bg-slate-900 border-t border-slate-800 flex items-center justify-between z-20 text-white">
          <button
            id="prev-slide-btn"
            onClick={prevSlide}
            disabled={currentSlideIndex === 0}
            className="px-6 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-lg flex items-center gap-3 disabled:opacity-30 disabled:pointer-events-none transition-all shadow-xs active:scale-95 cursor-pointer"
          >
            <ChevronLeft className="w-7 h-7 text-indigo-400" />
            <span>Slide Trước</span>
          </button>

          {/* Page progress dots */}
          <div className="flex items-center gap-2 max-w-md overflow-x-auto py-1 px-2 custom-scrollbar-none">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setSlideDirection(idx < currentSlideIndex ? 'prev' : 'next');
                  setCurrentSlideIndex(idx);
                }}
                className={`h-3.5 rounded-full transition-all cursor-pointer ${
                  currentSlideIndex === idx
                    ? 'w-10 bg-indigo-500 shadow-sm'
                    : 'w-3.5 bg-slate-700 hover:bg-slate-600'
                }`}
                title={`Chuyển tới Slide ${idx + 1}`}
              />
            ))}
          </div>

          <button
            id="next-slide-btn"
            onClick={nextSlide}
            disabled={currentSlideIndex >= slides.length - 1}
            className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-lg flex items-center gap-3 disabled:opacity-30 disabled:pointer-events-none transition-all shadow-md shadow-indigo-600/30 active:scale-95 cursor-pointer"
          >
            <span>Slide Tiếp Theo</span>
            <ChevronRight className="w-7 h-7 text-white" />
          </button>
        </div>
      )}

      {/* FLOATING PEN ACTION BUTTON (When drawing overlay is inactive) */}
      {!isOverlayAnnotation && !isSplitMode && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 pointer-events-auto flex items-center gap-3 animate-fade-in">
          <button
            id="floating-enable-pen-btn"
            onClick={() => setIsOverlayAnnotation(true)}
            className="px-5 py-3 rounded-full bg-slate-950/95 hover:bg-emerald-600 border-2 border-emerald-400 text-white font-black text-sm md:text-base flex items-center gap-2.5 shadow-2xl backdrop-blur-xl transition-all hover:scale-105 active:scale-95 cursor-pointer ring-4 ring-emerald-500/25"
            title="Bật bút viết, vẽ phấn, dạ quang đè lên bài giảng (Phím tắt: B hoặc P)"
          >
            <Pen className="w-5 h-5 text-emerald-400" />
            <span>Bật Bút Viết Lên Bài Giảng</span>
            <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-white/20 text-emerald-200">
              Phím B / P
            </span>
          </button>
        </div>
      )}

      {/* UNIFIED FULL-SCREEN TOUCH WHITEBOARD OVERLAY (Guaranteed to work in 100% Fullscreen on 75" TV) */}
      {isOverlayAnnotation && (
        <div className="absolute inset-0 z-50 pointer-events-none">
          <TouchWhiteboard
            id="presentation-unified-whiteboard"
            isOverlay={true}
            onCloseOverlay={() => setIsOverlayAnnotation(false)}
          />
        </div>
      )}

      {/* AI Scope Constraint Modal */}
      <ScopeConstraintModal
        isOpen={isScopeModalOpen}
        onClose={() => setIsScopeModalOpen(false)}
        actionType={scopeModalAction}
        documentTitle={lesson.title}
        subject={lesson.subject}
        onConfirm={handleScopeModalConfirm}
        isProcessing={isAIProcessing}
      />

      {/* Extracted Formulas Modal / Drawer */}
      {extractedFormulasData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-3xl max-h-[85vh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-scale-up">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/80">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-700">
                  <Sigma className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">Công Thức & Định Lý Đã Trích Xuất</h3>
                  <p className="text-xs text-slate-500">Giới hạn theo phạm vi kiến thức yêu cầu</p>
                </div>
              </div>
              <button
                onClick={() => setExtractedFormulasData(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {extractedFormulasData.formulas && extractedFormulasData.formulas.length > 0 ? (
                extractedFormulasData.formulas.map((item: any, idx: number) => (
                  <div key={idx} className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 shadow-xs">
                    <div className="text-xs font-black uppercase text-amber-800 mb-1">{item.name}</div>
                    <div className="text-lg font-mono text-slate-900 py-2">
                      <MathFormulaRenderer content={item.latex || item.formula} isBlock={true} />
                    </div>
                    {item.note && <div className="text-xs text-slate-600 mt-1 italic">💡 {item.note}</div>}
                  </div>
                ))
              ) : (
                <div className="p-4 text-center text-slate-500">
                  {extractedFormulasData.content || 'Đã trích xuất công thức theo yêu cầu.'}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                onClick={() => setExtractedFormulasData(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}


      {/* Cloud Storage Modal */}
      {showCloudStorageModal && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-4xl bg-slate-950 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden animate-fade-in relative">
            <button
              onClick={() => setShowCloudStorageModal(false)}
              className="absolute top-4 right-4 p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors z-10"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="p-2">
              <TeacherFileManager onSelectFile={(l) => {
                onSelectLesson?.(l);
                setCurrentSlideIndex(0);
                setShowCloudStorageModal(false);
              }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
