import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  BookOpenCheck,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  FolderHeart,
  HelpCircle,
  Image as ImageIcon,
  Languages,
  LayoutGrid,
  Loader2,
  MessageSquareText,
  MonitorPlay,
  Play,
  Plus,
  Presentation,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  EnglishInteractiveExercise,
  EnglishRegistrationMeta,
  EnglishRegistrationRow,
  EnglishTeachingLevel,
  EnglishTeachingPackage,
  LessonDoc,
  QuizQuestion,
  SubjectType,
  TeacherProfile,
} from '../types';
import { getKnttLessonsForSubjectGrade, KNTT_CURRICULUM_2018 } from '../data/knttLessonsCatalog';
import {
  findGlossaryExampleVi,
  findRelevantSubjectTerms,
  getGlossaryCategoriesForSubject,
  getGlossaryForSubject,
  splitTermSpokenParts,
} from '../data/subjectEnglishGlossary';
import { MathFormulaRenderer } from './MathFormulaRenderer';
import { BilingualMarkedText } from './BilingualMarkedText';
import { HighlightedEnglishSubtitle } from './HighlightedEnglishSubtitle';
import { EnglishSlidePresentation, EnglishVisualDiagram } from './EnglishSlidePresentation';
import { SpotlightTermItem, TermSpotlightModal } from './TermSpotlightModal';
import {
  createSampleDispersionPackage,
  DEFAULT_DELIVERABLES_TEXT,
  DEFAULT_ORGANIZATION_TEXT,
  deleteEnglishPackage,
  generateEnglishTeachingPackageAI,
  generateMoreEnglishExercisesAI,
  loadLocalEnglishPackages,
  loadLocalRegistrationData,
  normalizeEnglishPackageSubtitlesAI,
  packageNeedsExerciseViTranslation,
  packageNeedsSubtitleNormalization,
  pullEnglishPackagesFromCloud,
  pullRegistrationDataFromCloud,
  saveEnglishPackage,
  saveRegistrationData,
  subscribeEnglishPackagesCloud,
} from '../utils/englishTeachingService';
import {
  exportBilingualWorksheetToDocx,
  exportEnglishLessonPlanToDocx,
  exportEnglishPresentationToPptx,
  exportInfographicToPdf,
  exportInfographicToPng,
  exportRegistrationToDocx,
  exportRegistrationToExcel,
} from '../utils/englishTeachingExports';
import { gameSounds } from '../utils/gameSoundEffects';
import {
  DelayedTermSpeechPhase,
  speakLevelAwareText,
  speakSimpleEnglishFeedback,
  speakTermWithDelayedExample,
  speakText,
  stopAllSpeech,
  stripBilingualMarkers,
  unlockWebAudio,
  VOICE_TONE_PRESETS,
} from '../utils/aiSpeechService';

interface EnglishTeachingHubProps {
  teacher: TeacherProfile | null;
  currentLesson?: LessonDoc | null;
  hasExternalSidePanel?: boolean;
  onSendExercisesToQuiz?: (questions: QuizQuestion[], title: string) => void;
  onOpenCasioCalculator?: () => void;
  onOpenGlossaryBank?: () => void;
}

type StudioSubTab = 'slides' | 'lesson_plan' | 'worksheet' | 'infographic' | 'exercises' | 'registry';

const SUBJECT_OPTIONS = [
  'Toán học',
  'Vật lý',
  'Hóa học',
  'Sinh học',
  'Khoa học tự nhiên',
  'Tin học',
  'Lịch sử & Địa lý',
  'Giáo dục kinh tế & pháp luật',
];

const GRADE_OPTIONS = ['Lớp 12', 'Lớp 11', 'Lớp 10', 'Lớp 9', 'Lớp 8', 'Lớp 7', 'Lớp 6'];

const TEACHING_LEVEL_OPTIONS: Array<{
  id: EnglishTeachingLevel;
  shortTitle: string;
  ratioBadge: string;
  ratioLabel: string;
  desc: string;
  roadmapStage: string;
}> = [
  {
    id: 'level_1',
    shortTitle: 'Mức 1 · Song ngữ hỗ trợ (Cơ bản)',
    ratioBadge: '20% – 30% Tiếng Anh',
    ratioLabel: 'Mức 1 · Song ngữ hỗ trợ (20%–30% EN): Tiếng Việt chuẩn + Phụ đề EN & Glossary',
    desc: 'Giảng kiến thức trọng tâm, phân tích logic & điều hành lớp bằng Tiếng Việt chuẩn (kèm phụ đề EN in nghiêng bên dưới); lồng ghép thuật ngữ chuyên ngành, luyện đọc công thức/ký hiệu và câu giao tiếp lớp học đơn giản.',
    roadmapStage: 'Khởi động: Bảng thuật ngữ (Glossary), đọc ký hiệu & mẫu câu lớp học',
  },
  {
    id: 'level_2',
    shortTitle: 'Mức 2 · Song ngữ kết hợp (Chuyển tiếp)',
    ratioBadge: '50% – 70% Tiếng Anh',
    ratioLabel: 'Mức 2 · Song ngữ kết hợp (50%–70% EN): Câu EN ngắn (Đọc chậm) + Ghi chú VI',
    desc: 'Dùng câu Tiếng Anh ngắn gọn, dễ hiểu (đọc AI chậm & rõ) cho giới thiệu bài, định nghĩa, định lý, đề bài và bước giải mẫu; chuyển Tiếng Việt khi giảng khái niệm trừu tượng, chứng minh phức tạp.',
    roadmapStage: 'Phát triển: Phiếu học tập song ngữ, tóm tắt lời giải theo mẫu câu EN chuẩn',
  },
  {
    id: 'level_3',
    shortTitle: 'Mức 3 · Toàn phần Tiếng Anh (EMI / CLIL)',
    ratioBadge: '90% – 100% Tiếng Anh',
    ratioLabel: 'Mức 3 · Toàn phần Tiếng Anh EMI/CLIL (90%–100% EN)',
    desc: 'Toàn bộ thuyết giảng, câu hỏi gợi mở, thảo luận nhóm, bài tập & đánh giá bằng Tiếng Anh chuẩn CLIL giúp học sinh tư duy trực tiếp bằng Tiếng Anh; Tiếng Việt chỉ đối chiếu thuật ngữ khi thật cần.',
    roadmapStage: 'Hoàn thiện: Dạy học CLIL tích hợp nội dung & ngôn ngữ, tư duy trực tiếp EN',
  },
];

const QUICK_TOPIC_SUGGESTIONS: Record<string, string[]> = {
  'Toán học': [
    'Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm (Measures of Dispersion)',
    'Phương trình mặt phẳng trong không gian Oxyz (Equation of a Plane in Space)',
    'Tính đơn điệu và cực trị của hàm số (Monotonicity and Extrema of Functions)',
    'Xác suất có điều kiện và Công thức Bayes (Conditional Probability & Bayes Theorem)',
  ],
  'Vật lý': [
    'Dao động điều hòa và năng lượng con lắc (Simple Harmonic Motion)',
    'Mạch điện xoay chiều RLC nối tiếp (AC Circuits & Resonance)',
  ],
  'Hóa học': [
    'Pin điện hóa và Thế điện cực chuẩn (Electrochemical Cells)',
    'Phản ứng oxi hóa - khử và cân bằng electron (Redox Reactions)',
  ],
  'Sinh học': [
    'Cơ chế nhân đôi ADN và phiên mã (DNA Replication & Transcription)',
    'Quy luật di truyền Menđen (Mendelian Inheritance Laws)',
  ],
  'Khoa học tự nhiên': [
    'Tốc độ và đồ thị quãng đường - thời gian (Speed & Distance-Time Graphs)',
    'Nồng độ dung dịch và tốc độ phản ứng (Solution Concentration)',
  ],
  'Tin học': [
    'Thuật toán sắp xếp và tìm kiếm nhị phân (Sorting & Binary Search)',
    'Truy vấn cơ sở dữ liệu quan hệ SQL (Relational Database Queries)',
  ],
  'Lịch sử & Địa lý': [
    'Biến đổi khí hậu và phát triển bền vững (Climate Change & Sustainable Development)',
    'Cách mạng công nghiệp lần thứ tư và toàn cầu hóa (Fourth Industrial Revolution)',
  ],
  'Giáo dục kinh tế & pháp luật': [
    'Lạm phát, thất nghiệp và chính sách tiền tệ (Inflation, Unemployment & Monetary Policy)',
    'Quyền và nghĩa vụ cơ bản của công dân theo Hiến pháp (Citizens Rights and Duties)',
  ],
};

export const EnglishTeachingHub: React.FC<EnglishTeachingHubProps> = ({
  teacher,
  currentLesson,
  hasExternalSidePanel = false,
  onSendExercisesToQuiz,
  onOpenCasioCalculator,
  onOpenGlossaryBank,
}) => {
  const teacherId = teacher?.id || 'guest';
  // Mặc định luôn là môn Toán học theo yêu cầu giáo viên
  const defaultSubject = 'Toán học';

  // Form / Generator state
  const [inputMode, setInputMode] = useState<'by_textbook' | 'custom'>('custom');
  const [subject, setSubject] = useState<string>(defaultSubject);
  const [grade, setGrade] = useState<string>('Lớp 12');
  const [topicInput, setTopicInput] = useState<string>('');
  const [teachingLevel, setTeachingLevel] = useState<EnglishTeachingLevel>('level_1');
  const [englishRatio, setEnglishRatio] = useState<string>(TEACHING_LEVEL_OPTIONS[0].ratioLabel);
  const topComposerRef = useRef<HTMLDivElement>(null);
  const [classNameInput, setClassNameInput] = useState<string>(teacher?.classes?.[0]?.name || '12A1');
  const [studentCountInput, setStudentCountInput] = useState<number>(
    teacher?.classes?.[0]?.students?.length || 46
  );
  const [englishCoTeacherInput, setEnglishCoTeacherInput] = useState<string>('Lương Thị Minh Thy');
  const [scheduleInput, setScheduleInput] = useState<string>('1 bài/học kỳ 1, tuần 17, tiết 51');
  const [isComposerOpen, setIsComposerOpen] = useState<boolean>(true);

  // Subject Specialized English Glossary & Symbol Bank state
  const [showGlossaryBank, setShowGlossaryBank] = useState<boolean>(false);
  const [glossaryCategory, setGlossaryCategory] = useState<string>('Tất cả');
  const [glossarySearch, setGlossarySearch] = useState<string>('');
  const [activeSuggestedTermId, setActiveSuggestedTermId] = useState<string | null>(null);
  const [feedbackVoiceEnabled, setFeedbackVoiceEnabled] = useState<boolean>(true);

  const knttChapters = useMemo(() => getKnttLessonsForSubjectGrade(subject, grade), [subject, grade]);
  const allKnttLessons = useMemo(() => knttChapters.flatMap((c) => c.lessons), [knttChapters]);
  const [selectedKnttLesson, setSelectedKnttLesson] = useState<string>(
    () => getKnttLessonsForSubjectGrade(defaultSubject, 'Lớp 12').flatMap((c) => c.lessons)[0] || ''
  );

  // Live subject glossary & topic-matched suggested terms
  const subjectGlossary = useMemo(() => getGlossaryForSubject(subject), [subject]);
  const glossaryCategories = useMemo(() => getGlossaryCategoriesForSubject(subject), [subject]);
  const currentTopicContext = useMemo(
    () =>
      inputMode === 'by_textbook'
        ? `${selectedKnttLesson} ${topicInput}`
        : topicInput,
    [inputMode, selectedKnttLesson, topicInput]
  );
  const suggestedSubjectTerms = useMemo(
    () => findRelevantSubjectTerms(subject, currentTopicContext, 10),
    [subject, currentTopicContext]
  );
  const activeSuggestedTerm = useMemo(
    () => suggestedSubjectTerms.find((t) => t.id === activeSuggestedTermId) || null,
    [suggestedSubjectTerms, activeSuggestedTermId]
  );
  const filteredGlossary = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase();
    return subjectGlossary.filter((t) => {
      if (glossaryCategory !== 'Tất cả' && t.category !== glossaryCategory) return false;
      if (!q) return true;
      return (
        t.termEn.toLowerCase().includes(q) ||
        t.vietnamese.toLowerCase().includes(q) ||
        t.exampleEn.toLowerCase().includes(q) ||
        (t.symbolOrNotation || '').toLowerCase().includes(q)
      );
    });
  }, [subjectGlossary, glossaryCategory, glossarySearch]);

  // Active Package + Saved Library
  const [savedPackages, setSavedPackages] = useState<EnglishTeachingPackage[]>(() =>
    loadLocalEnglishPackages(teacherId)
  );
  const [activePackage, setActivePackage] = useState<EnglishTeachingPackage>(() => {
    const local = loadLocalEnglishPackages(teacherId);
    return local[0] || createSampleDispersionPackage(teacher?.name);
  });
  const [showSavedDrawer, setShowSavedDrawer] = useState<boolean>(false);

  // Registration Sheet state (Column 1-10 matching screenshot)
  const initialReg = useMemo(
    () => loadLocalRegistrationData(teacherId, teacher?.name, subject),
    [teacherId, teacher?.name, subject]
  );
  const [regMeta, setRegMeta] = useState<EnglishRegistrationMeta>(initialReg.meta);
  const [regRows, setRegRows] = useState<EnglishRegistrationRow[]>(initialReg.rows);

  // Studio UI states
  const [subTab, setSubTab] = useState<StudioSubTab>('slides');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isGeneratingMoreEx, setIsGeneratingMoreEx] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [statusToast, setStatusToast] = useState<string>('');

  // Slide Presentation Modal
  const [presentationOpen, setPresentationOpen] = useState<boolean>(false);
  const [presentationStartIdx, setPresentationStartIdx] = useState<number>(0);

  const handleReturnToComposer = () => {
    setIsComposerOpen(true);
    setTimeout(() => {
      topComposerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleOpenPresentation = (startIdx: number) => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch (_) {}
    setPresentationStartIdx(startIdx);
    setPresentationOpen(true);
  };

  // Interactive Sub-tab toggles
  const [showInlineViNotes, setShowInlineViNotes] = useState<boolean>(true);
  const [showWorksheetHints, setShowWorksheetHints] = useState<boolean>(true);
  const [showWorksheetAnswers, setShowWorksheetAnswers] = useState<boolean>(false);
  const [infographicLangMode, setInfographicLangMode] = useState<'bilingual' | 'english_only'>('bilingual');
  const [exerciseLangMode, setExerciseLangMode] = useState<'vi_sub_en' | 'en'>(() =>
    (activePackage.teachingLevel || 'level_1') === 'level_1' ? 'vi_sub_en' : 'en'
  );
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [speechPhase, setSpeechPhase] = useState<DelayedTermSpeechPhase | null>(null);
  const [spotlightState, setSpotlightState] = useState<{
    items: SpotlightTermItem[];
    index: number;
  } | null>(null);

  // Interactive Quiz State
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [checkedExercises, setCheckedExercises] = useState<Record<string, boolean>>({});
  const [visibleViExplanations, setVisibleViExplanations] = useState<Record<string, boolean>>({});

  // Export loading indicator
  const [exportingAction, setExportingAction] = useState<string | null>(null);

  // Auto-select valid grade if current grade has no textbook chapters for the chosen subject
  useEffect(() => {
    const validGrades = Object.keys(KNTT_CURRICULUM_2018[subject] || {});
    if (validGrades.length > 0 && !validGrades.includes(grade)) {
      setGrade(validGrades[0]);
    }
  }, [subject, grade]);

  // Sync textbook selection & glossary category when subject/grade changes
  useEffect(() => {
    if (allKnttLessons.length > 0 && !allKnttLessons.includes(selectedKnttLesson)) {
      setSelectedKnttLesson(allKnttLessons[0]);
    }
  }, [allKnttLessons, selectedKnttLesson]);

  useEffect(() => {
    setGlossaryCategory('Tất cả');
    setGlossarySearch('');
  }, [subject]);

  // Pull & subscribe Firestore data
  useEffect(() => {
    let mounted = true;
    pullEnglishPackagesFromCloud(teacherId).then((list) => {
      if (!mounted || list.length === 0) return;
      setSavedPackages(list);
      setActivePackage((prev) => (prev.id.startsWith('sample_') ? list[0] : prev));
    });
    pullRegistrationDataFromCloud(teacherId, teacher?.name, subject).then(({ meta, rows }) => {
      if (!mounted) return;
      setRegMeta(meta);
      setRegRows(rows);
    });
    const unsub = subscribeEnglishPackagesCloud(teacherId, (items) => {
      if (mounted) setSavedPackages(items);
    });
    return () => {
      mounted = false;
      unsub();
      stopAllSpeech();
    };
  }, [teacherId]);

  const notify = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast((prev) => (prev === msg ? '' : prev)), 3600);
  };

  const activeLevel: EnglishTeachingLevel = activePackage.teachingLevel || 'level_2';
  const activeSuggestedTerms = useMemo(
    () => [
      ...(activePackage.suggestedEnglishTerms || []),
      ...activePackage.vocabulary.map((v) => v.term),
    ],
    [activePackage.suggestedEnglishTerms, activePackage.vocabulary]
  );

  const isLevel1 = activeLevel === 'level_1';
  const autoNormalizedIdsRef = useRef<Set<string>>(new Set());
  const autoExerciseViKeysRef = useRef<Set<string>>(new Set());
  const [isNormalizingSubtitles, setIsNormalizingSubtitles] = useState<boolean>(false);

  useEffect(() => {
    setExerciseLangMode((activePackage.teachingLevel || 'level_1') === 'level_1' ? 'vi_sub_en' : 'en');
  }, [activePackage.id, activePackage.teachingLevel]);

  const handleNormalizeSubtitlesNow = async (targetPkg: EnglishTeachingPackage, manual = false) => {
    setIsNormalizingSubtitles(true);
    try {
      const updated = await normalizeEnglishPackageSubtitlesAI(targetPkg);
      setActivePackage((curr) => (curr.id === updated.id ? updated : curr));
      const saved = await saveEnglishPackage(teacherId, updated);
      setSavedPackages(saved);
      if (!packageNeedsSubtitleNormalization(updated)) {
        autoNormalizedIdsRef.current.add(updated.id);
      }
      if (!packageNeedsExerciseViTranslation(updated)) {
        autoExerciseViKeysRef.current.add(`${updated.id}:${updated.interactiveExercises.length}`);
      }
      if (manual) notify('Đã cập nhật đầy đủ Tiếng Việt và phụ đề Tiếng Anh!');
    } catch (err: any) {
      if (manual) {
        setErrorMsg(err?.message || 'Chưa dịch được nội dung sang Tiếng Việt/Tiếng Anh. Vui lòng thử lại.');
      }
    } finally {
      setIsNormalizingSubtitles(false);
    }
  };

  useEffect(() => {
    if (
      packageNeedsSubtitleNormalization(activePackage) &&
      !autoNormalizedIdsRef.current.has(activePackage.id)
    ) {
      autoNormalizedIdsRef.current.add(activePackage.id);
      let cancelled = false;
      setIsNormalizingSubtitles(true);
      normalizeEnglishPackageSubtitlesAI(activePackage)
        .then(async (updated) => {
          if (cancelled) return;
          setActivePackage((curr) => (curr.id === updated.id ? updated : curr));
          const saved = await saveEnglishPackage(teacherId, updated);
          if (!cancelled) setSavedPackages(saved);
          if (packageNeedsSubtitleNormalization(updated)) {
            autoNormalizedIdsRef.current.delete(updated.id);
          }
        })
        .catch(() => {
          // Clear lock so subsequent opens or manual trigger can retry
          autoNormalizedIdsRef.current.delete(activePackage.id);
        })
        .finally(() => {
          if (!cancelled) setIsNormalizingSubtitles(false);
        });
      return () => {
        cancelled = true;
      };
    }
  }, [activePackage, teacherId]);

  useEffect(() => {
    const exKey = `${activePackage.id}:${activePackage.interactiveExercises.length}`;
    if (
      subTab === 'exercises' &&
      exerciseLangMode === 'vi_sub_en' &&
      packageNeedsExerciseViTranslation(activePackage) &&
      !autoExerciseViKeysRef.current.has(exKey)
    ) {
      autoExerciseViKeysRef.current.add(exKey);
      let cancelled = false;
      setIsNormalizingSubtitles(true);
      normalizeEnglishPackageSubtitlesAI(activePackage)
        .then(async (updated) => {
          if (cancelled) return;
          setActivePackage((curr) => (curr.id === updated.id ? updated : curr));
          const saved = await saveEnglishPackage(teacherId, updated);
          if (!cancelled) setSavedPackages(saved);
          if (packageNeedsExerciseViTranslation(updated)) {
            autoExerciseViKeysRef.current.delete(exKey);
          }
        })
        .catch(() => {
          autoExerciseViKeysRef.current.delete(exKey);
        })
        .finally(() => {
          if (!cancelled) setIsNormalizingSubtitles(false);
        });
      return () => {
        cancelled = true;
      };
    }
  }, [subTab, exerciseLangMode, activePackage, teacherId]);

  const handleToggleSpeak = (
    key: string,
    text: string,
    isEnglish: boolean,
    useLevelAware: boolean = false
  ) => {
    unlockWebAudio();
    if (speakingKey === key) {
      stopAllSpeech();
      setSpeakingKey(null);
      setSpeechPhase(null);
      return;
    }
    setSpeechPhase(null);
    setSpeakingKey(key);
    const slowRate = activeLevel === 'level_2' ? 0.72 : 0.78;
    if (useLevelAware) {
      speakLevelAwareText(text, activeLevel, {
        preset: VOICE_TONE_PRESETS[0],
        suggestedEnglishTerms: activeSuggestedTerms,
        speechRate: slowRate,
        onEnd: () => setSpeakingKey(null),
        onError: () => setSpeakingKey(null),
      });
      return;
    }
    speakText(stripBilingualMarkers(text), {
      preset: VOICE_TONE_PRESETS[0],
      isEnglish,
      subject: isEnglish ? 'English' : undefined,
      speechRate: isEnglish ? 0.74 : undefined,
      onEnd: () => setSpeakingKey(null),
      onError: () => setSpeakingKey(null),
    });
  };

  const handleToggleSpeakTermDelayed = (
    key: string,
    spokenEnglish: string,
    fallbackTerm: string,
    fallbackExample?: string
  ) => {
    unlockWebAudio();
    if (speakingKey === key) {
      stopAllSpeech();
      setSpeakingKey(null);
      setSpeechPhase(null);
      return;
    }
    setSpeakingKey(key);
    setSpeechPhase('term');
    const { termSpeech, exampleSpeech } = splitTermSpokenParts(
      spokenEnglish,
      fallbackTerm,
      fallbackExample
    );
    speakTermWithDelayedExample(termSpeech, exampleSpeech, {
      preset: VOICE_TONE_PRESETS[0],
      pauseMs: 3000,
      onPhaseChange: (phase) => setSpeechPhase(phase),
      onEnd: () => {
        setSpeakingKey(null);
        setSpeechPhase(null);
      },
      onError: () => {
        setSpeakingKey(null);
        setSpeechPhase(null);
      },
    });
  };

  const handleGeneratePackage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const targetTopic =
      inputMode === 'by_textbook'
        ? `${selectedKnttLesson}${topicInput.trim() ? ` — ${topicInput.trim()}` : ''}`
        : topicInput.trim();
    if (!targetTopic) {
      setErrorMsg('Vui lòng chọn bài học SGK hoặc nhập chủ đề giảng dạy Tiếng Anh.');
      return;
    }

    setErrorMsg('');
    setIsGenerating(true);
    try {
      const suggestedList = suggestedSubjectTerms.map(
        (t) => `${t.termEn} (${t.vietnamese})`
      );
      const pkg = await generateEnglishTeachingPackageAI({
        prompt: targetTopic,
        subject,
        grade,
        englishRatio,
        teachingLevel,
        suggestedTerms: suggestedList,
        className: classNameInput,
        studentCount: studentCountInput,
        englishCoTeacher: englishCoTeacherInput,
        scheduleTiming: scheduleInput,
        textbookLesson: inputMode === 'by_textbook' ? selectedKnttLesson : '',
      });
      setActivePackage(pkg);
      setUserAnswers({});
      setCheckedExercises({});
      setVisibleViExplanations({});
      const updated = await saveEnglishPackage(teacherId, pkg);
      setSavedPackages(updated);
      setIsComposerOpen(false);
      setSubTab('slides');
      gameSounds.playCorrectChime();
      notify('Đã biên soạn trọn bộ bài giảng Tiếng Anh & tài liệu minh chứng!');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể tạo bộ bài giảng Tiếng Anh.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLoadSamplePackage = () => {
    const sample = createSampleDispersionPackage(teacher?.name);
    setActivePackage(sample);
    setUserAnswers({});
    setCheckedExercises({});
    setVisibleViExplanations({});
    setIsComposerOpen(false);
    setSubTab('slides');
    notify('Đã mở bộ mẫu Toán 12: Các số đặc trưng đo mức độ phân tán (Song ngữ).');
  };

  const handleAddActiveToRegistry = async () => {
    const cleanSubject = activePackage.subject.replace(' học', '');
    const newRow: EnglishRegistrationRow = {
      id: `reg_${Date.now()}`,
      teacherName: teacher?.name && teacher.name !== 'Quản Trị Viên Hệ Thống' ? teacher.name : 'Giáo viên bộ môn',
      subjectActivity: cleanSubject,
      className: activePackage.className || classNameInput || '12A1',
      studentCount: String(activePackage.studentCount || studentCountInput || 45),
      topicLesson: activePackage.titleVi || activePackage.titleEn,
      organizationMethod: activePackage.organizationMode || DEFAULT_ORGANIZATION_TEXT,
      scheduleTiming: activePackage.scheduleTiming || scheduleInput,
      englishCoTeacher: activePackage.englishCoTeacher || englishCoTeacherInput,
      deliverablesEvidence: DEFAULT_DELIVERABLES_TEXT,
      linkedPackageId: activePackage.id,
      evidenceStatus: {
        lessonPlan: activePackage.lessonPlanStages.length > 0,
        powerPoint: activePackage.slides.length > 0,
        infographic: activePackage.infographic.blocks.length > 0,
        bilingualWorksheet: activePackage.worksheetTasks.length > 0,
      },
      updatedAt: new Date().toISOString(),
    };
    const nextRows = [
      ...regRows.filter((r) => r.linkedPackageId !== activePackage.id),
      newRow,
    ];
    setRegRows(nextRows);
    await saveRegistrationData(teacherId, regMeta, nextRows);
    setSubTab('registry');
    gameSounds.playCorrectChime();
    notify('Đã ghi nhận bài giảng vào Biểu Đăng Ký (Mẫu 35/THPTVTS)!');
  };

  const handleSaveRegistry = async (nextMeta: EnglishRegistrationMeta, nextRows: EnglishRegistrationRow[]) => {
    setRegMeta(nextMeta);
    setRegRows(nextRows);
    await saveRegistrationData(teacherId, nextMeta, nextRows);
  };

  const handleGenerateMoreExercises = async () => {
    setIsGeneratingMoreEx(true);
    setErrorMsg('');
    try {
      const extra = await generateMoreEnglishExercisesAI({
        existingPackage: activePackage,
        exerciseCount: 3,
      });
      const updatedPkg: EnglishTeachingPackage = {
        ...activePackage,
        interactiveExercises: [...activePackage.interactiveExercises, ...extra],
        updatedAt: new Date().toISOString(),
      };
      setActivePackage(updatedPkg);
      const saved = await saveEnglishPackage(teacherId, updatedPkg);
      setSavedPackages(saved);
      notify(`Đã bổ sung ${extra.length} câu bài tập tương tác Tiếng Anh mới!`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể tạo thêm bài tập.');
    } finally {
      setIsGeneratingMoreEx(false);
    }
  };

  const handleSendToLiveQuiz = () => {
    if (!onSendExercisesToQuiz || activePackage.interactiveExercises.length === 0) return;
    const isViMode = exerciseLangMode === 'vi_sub_en';
    const validSubjects: SubjectType[] = [
      'Toán học',
      'Vật lý',
      'Hóa học',
      'Sinh học',
      'Lịch sử',
      'Địa lý',
      'Ngữ văn',
      'Tiếng Anh',
      'Tin học',
      'Khác',
    ];
    const matchedSubject: SubjectType = validSubjects.includes(activePackage.subject as SubjectType)
      ? (activePackage.subject as SubjectType)
      : 'Khác';
    const quizQuestions: QuizQuestion[] = activePackage.interactiveExercises.map((ex, idx) => {
      const cleanEnQ = stripBilingualMarkers(ex.questionEn);
      const qText =
        isViMode && ex.questionVi
          ? `${ex.questionVi}\n(${cleanEnQ})`
          : ex.questionEn;
      const opts =
        ex.type === 'mcq' && ex.optionsEn
          ? ex.optionsEn.map((o) => {
              const viOpt = ex.optionsVi?.find((vo) => vo.key === o.key)?.text || '';
              if (isViMode && viOpt) {
                const cleanEnOpt = stripBilingualMarkers(o.text);
                const sameText = viOpt.trim().toLowerCase() === cleanEnOpt.trim().toLowerCase();
                return {
                  key: o.key,
                  text: sameText ? viOpt : `${viOpt} (${cleanEnOpt})`,
                };
              }
              return o;
            })
          : [
              { key: 'A', text: isViMode ? 'Phương án A' : 'Option A' },
              { key: 'B', text: isViMode ? 'Phương án B' : 'Option B' },
              { key: 'C', text: isViMode ? 'Phương án C' : 'Option C' },
              { key: 'D', text: isViMode ? 'Phương án D' : 'Option D' },
            ];
      return {
        id: `eng_q_${Date.now()}_${idx + 1}`,
        partType: ex.type === 'short_answer' ? 'part_3_short_answer' : 'part_1_choice',
        question: qText,
        options: opts,
        correctAnswer: ex.correctAnswer,
        shortAnswerKey: ex.type === 'short_answer' ? ex.correctAnswer : undefined,
        explanation: isViMode
          ? `${ex.explanationVi}\n\n[English Solution] ${ex.explanationEn}`
          : `[EN] ${ex.explanationEn}\n\n[Giải thích Tiếng Việt] ${ex.explanationVi}`,
        timeLimit: 45,
        subject: isViMode ? matchedSubject : 'Tiếng Anh',
      };
    });
    const quizTitle = isViMode
      ? `${activePackage.titleVi || activePackage.titleEn} (Song ngữ)`
      : `${activePackage.titleEn} (CLIL Quiz)`;
    onSendExercisesToQuiz(quizQuestions, quizTitle);
  };

  const runExport = async (key: string, fn: () => Promise<void> | void, doneMsg: string) => {
    setExportingAction(key);
    try {
      await fn();
      notify(doneMsg);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Lỗi khi xuất tệp.');
    } finally {
      setExportingAction(null);
    }
  };

  // Interactive Quiz stats
  const totalEx = activePackage.interactiveExercises.length;
  const checkedCount = activePackage.interactiveExercises.filter((e) => checkedExercises[e.id]).length;
  const correctCount = activePackage.interactiveExercises.filter((e) => {
    if (!checkedExercises[e.id]) return false;
    const ans = (userAnswers[e.id] || '').trim().toUpperCase();
    return ans === e.correctAnswer.trim().toUpperCase();
  }).length;

  const suggestions = QUICK_TOPIC_SUGGESTIONS[subject] || QUICK_TOPIC_SUGGESTIONS['Toán học'];

  return (
    <div
      className={`h-full min-h-0 w-full overflow-y-auto smooth-touch-scroll touch-pan-y pb-20 sm:pb-6 bg-slate-50 text-slate-900 ${
        hasExternalSidePanel ? 'lg:pr-[390px]' : ''
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
        {/* TOP HEADER BAR */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-emerald-700">
              <Languages className="w-4 h-4" />
              <span>CLIL Studio · Chuẩn SGK Kết nối tri thức (GDPT 2018)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              <MathFormulaRenderer content={activePackage.titleEn} />
            </h1>
            <p className="text-sm sm:text-base text-slate-600 font-medium">
              <MathFormulaRenderer content={activePackage.titleVi} /> · {activePackage.subject} · {activePackage.grade} · Lớp {activePackage.className} ({activePackage.studentCount} HS)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReturnToComposer}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              title="Trở về khung soạn để tạo nội dung bài giảng khác"
            >
              <ArrowLeft className="w-4 h-4 text-emerald-700" />
              <span>Trở về soạn bài khác</span>
            </button>

            <button
              type="button"
              onClick={() => setIsComposerOpen((p) => !p)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                isComposerOpen
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>{isComposerOpen ? 'Thu gọn bảng tạo AI' : 'Soạn Bài Giảng Tiếng Anh Mới'}</span>
            </button>

            <button
              type="button"
              onClick={handleLoadSamplePackage}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title="Mở nhanh bài mẫu chuẩn Toán 12 Chương III"
            >
              <BookOpenCheck className="w-4 h-4 text-emerald-600" />
              <span>Mẫu Toán 12</span>
            </button>

            <button
              type="button"
              onClick={handleAddActiveToRegistry}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ClipboardList className="w-4 h-4" />
              <span>Ghi vào Biểu Đăng Ký</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSavedDrawer(true)}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FolderHeart className="w-4 h-4 text-rose-500" />
              <span>Kho Lưu ({savedPackages.length})</span>
            </button>

            {onOpenCasioCalculator && (
              <button
                type="button"
                onClick={onOpenCasioCalculator}
                className="min-h-[40px] px-3 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Calculator className="w-4 h-4" />
                <span>Casio 580</span>
              </button>
            )}

            {onOpenGlossaryBank && (
              <button
                type="button"
                onClick={onOpenGlossaryBank}
                className="min-h-[40px] px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4" />
                <span>Ngân Hàng Từ</span>
              </button>
            )}
          </div>
        </section>

        {/* STATUS / ERROR BANNERS */}
        {statusToast && (
          <div className="px-4 py-3 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-bold flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusToast}</span>
            </div>
            <button type="button" onClick={() => setStatusToast('')} className="p-1 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-semibold flex items-center justify-between">
            <span>{errorMsg}</span>
            <button type="button" onClick={() => setErrorMsg('')} className="p-1 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* COLLAPSIBLE AI COMPOSER */}
        <div ref={topComposerRef} className="scroll-mt-4">
        {isComposerOpen && (
          <form
            onSubmit={handleGeneratePackage}
            className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  Biên Soạn Trọn Bộ Dạy Học Bằng Tiếng Anh (Bám Sát SGK Kết Nối Tri Thức 2018)
                </h2>
                <p className="text-sm text-slate-600">
                  Tạo đồng bộ 6 slide bài giảng chi tiết có phụ đề Tiếng Việt từng dòng, loa đọc chậm từng dòng, Giáo án, Infographic & Phiếu học tập.
                </p>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-xl">
                <button
                  type="button"
                  onClick={() => setInputMode('custom')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-bold cursor-pointer ${
                    inputMode === 'custom' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Nhập chủ đề / Yêu cầu
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('by_textbook')}
                  className={`px-3.5 py-2 rounded-lg text-sm font-bold cursor-pointer ${
                    inputMode === 'by_textbook' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Chọn bài SGK Kết nối tri thức
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Môn dạy (Mặc định Toán học)
                </label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-base font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
                >
                  {SUBJECT_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">Khối lớp (GDPT 2018)</label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-base font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
                >
                  {GRADE_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 3 MỨC ĐỘ BIÊN SOẠN & GIỌNG ĐỌC AI */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-extrabold uppercase tracking-wider text-emerald-800">
                  Chọn Mức Độ Biên Soạn & Giọng Đọc AI (Đọc Chậm, Diễn Cảm)
                </label>
                <button
                  type="button"
                  onClick={() => setShowGlossaryBank((p) => !p)}
                  className="text-sm font-bold text-indigo-700 hover:underline flex items-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>
                    {showGlossaryBank
                      ? `Ẩn Ngân hàng từ vựng & ký hiệu ${subject}`
                      : `Mở Ngân hàng từ vựng & ký hiệu ${subject} (${subjectGlossary.length})`}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {TEACHING_LEVEL_OPTIONS.map((lvl) => {
                  const active = teachingLevel === lvl.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => {
                        setTeachingLevel(lvl.id);
                        setEnglishRatio(lvl.ratioLabel);
                      }}
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                        active
                          ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500 shadow-xs'
                          : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className={`text-sm sm:text-base font-black leading-snug ${active ? 'text-emerald-800' : 'text-slate-900'}`}>
                            {lvl.shortTitle}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold whitespace-nowrap shrink-0 ${
                              active
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-200/80 text-slate-700'
                            }`}
                          >
                            {lvl.ratioBadge}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 leading-snug">{lvl.desc}</p>
                      </div>
                      <div
                        className={`pt-2 border-t text-[11px] sm:text-xs font-semibold leading-snug ${
                          active
                            ? 'border-emerald-200 text-emerald-800'
                            : 'border-slate-200/80 text-slate-500'
                        }`}
                      >
                        {lvl.roadmapStage}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* NGÂN HÀNG THUẬT NGỮ & KÝ HIỆU TIẾNG ANH CHUYÊN NGÀNH THEO MÔN */}
            {showGlossaryBank && (
              <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-indigo-900">
                      Ngân Hàng Từ Tiếng Anh & Ký Hiệu Chuyên Ngành ({subject} · {subjectGlossary.length} thuật ngữ)
                    </div>
                    <div className="text-sm text-slate-600">
                      Hiển thị từng từ riêng lẻ từng dòng — bấm nút loa để nghe AI phát âm chậm, rõ và diễn cảm.
                    </div>
                  </div>
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={glossarySearch}
                      onChange={(e) => setGlossarySearch(e.target.value)}
                      placeholder="Tìm ký hiệu, từ vựng..."
                      className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 w-56 sm:w-64 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                {/* Gợi ý tự động phù hợp với vấn đề đang soạn */}
                {suggestedSubjectTerms.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-sm font-bold text-emerald-800">
                      Từ Tiếng Anh gợi ý cho chủ đề đang soạn (nhấn loa để nghe & xem ví dụ, nhấn chữ để chèn):
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {suggestedSubjectTerms.map((term) => {
                        const spKey = `sug_term_${term.id}`;
                        const isSp = speakingKey === spKey;
                        const isSelected = activeSuggestedTermId === term.id;
                        return (
                          <div
                            key={term.id}
                            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border text-sm shadow-2xs transition-colors ${
                              isSp || isSelected
                                ? 'border-emerald-600 ring-2 ring-emerald-500/20'
                                : 'border-emerald-300'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setActiveSuggestedTermId(term.id);
                                handleToggleSpeakTermDelayed(
                                  spKey,
                                  term.spokenEnglish,
                                  term.termEn,
                                  term.exampleEn
                                );
                              }}
                              className={`p-1.5 rounded-lg cursor-pointer ${
                                isSp ? 'bg-rose-600 text-white' : 'text-emerald-700 hover:bg-emerald-50'
                              }`}
                              title={`Nghe AI đọc "${term.termEn}" 2 lần (cách 2s), nghỉ 3s rồi đọc chậm Example`}
                            >
                              {isSp ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveSuggestedTermId(term.id);
                                setTopicInput((prev) =>
                                  prev.includes(term.termEn)
                                    ? prev
                                    : `${prev.trim()}${prev.trim() ? ', ' : ''}${term.termEn}`
                                );
                              }}
                              className="text-left cursor-pointer hover:text-emerald-800"
                              title="Nhấn để thêm từ này vào chủ đề đang soạn"
                            >
                              <span className="font-bold text-slate-900">{term.termEn}</span>
                              <span className="text-slate-600 ml-1.5">({term.vietnamese})</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    {activeSuggestedTerm && (
                      <div className="px-3.5 py-2.5 rounded-xl bg-white border border-emerald-300 text-sm text-slate-800 space-y-1 shadow-2xs">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="font-extrabold text-slate-900">{activeSuggestedTerm.termEn}</span>
                          <span className="font-bold text-emerald-700">({activeSuggestedTerm.vietnamese})</span>
                          <span className="text-slate-300 hidden sm:inline">•</span>
                          <span className="text-slate-700">
                            <span className="font-bold text-indigo-700 mr-1.5">Ví dụ:</span>
                            <MathFormulaRenderer content={activeSuggestedTerm.exampleEn} />
                          </span>
                        </div>
                        {activeSuggestedTerm.exampleVi && (
                          <div className="text-xs sm:text-sm italic text-slate-500">
                            <MathFormulaRenderer content={activeSuggestedTerm.exampleVi} />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Lọc theo nhóm ký hiệu / chủ đề */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {['Tất cả', ...glossaryCategories].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setGlossaryCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer ${
                        glossaryCategory === cat
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Danh sách từng thuật ngữ riêng 1 dòng với nút Nghe AI (nghỉ 3s -> Example) & Trình chiếu ngay bên dưới */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 max-h-[28rem] overflow-y-auto pr-1">
                  {filteredGlossary.map((item, idx) => {
                    const spKey = `bank_${item.id}`;
                    const isSp = speakingKey === spKey;
                    const listenLabel =
                      isSp && speechPhase === 'repeat_waiting'
                        ? 'Nghỉ 2s...'
                        : isSp && speechPhase === 'term_repeat'
                        ? 'Lần 2...'
                        : isSp && speechPhase === 'waiting'
                        ? 'Nghỉ 3s...'
                        : isSp && speechPhase === 'example'
                        ? 'Example...'
                        : isSp
                        ? 'Lần 1...'
                        : 'Nghe AI';
                    return (
                      <div
                        key={item.id}
                        className={`p-3 sm:p-3.5 rounded-xl border bg-white flex items-start justify-between gap-3 transition-colors ${
                          isSp
                            ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                            : 'border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            {item.symbolOrNotation && (
                              <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-sm font-bold text-indigo-800">
                                <MathFormulaRenderer content={item.symbolOrNotation} />
                              </span>
                            )}
                            <span className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">
                              {item.termEn}
                            </span>
                            <span className="text-xs sm:text-sm font-mono text-sky-700">{item.ipa}</span>
                          </div>
                          <div className="text-sm sm:text-base font-bold text-emerald-700">
                            {item.vietnamese}
                          </div>
                          <div
                            className={`mt-1 px-2.5 py-1.5 rounded-lg border text-sm leading-snug ${
                              isSp
                                ? 'bg-emerald-50/90 border-emerald-300 text-slate-900 font-medium'
                                : 'bg-slate-50 border-slate-200/80 text-slate-700'
                            }`}
                          >
                            <div>
                              <span className="font-bold text-indigo-700 mr-1.5">Ví dụ:</span>
                              <MathFormulaRenderer content={item.exampleEn} />
                            </div>
                            {item.exampleVi && (
                              <div className="mt-1 text-xs sm:text-sm italic text-slate-500">
                                <MathFormulaRenderer content={item.exampleVi} />
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleSpeakTermDelayed(
                                spKey,
                                item.spokenEnglish,
                                item.termEn,
                                item.exampleEn
                              )
                            }
                            className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                              isSp
                                ? 'bg-rose-600 border-rose-600 text-white'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                            }`}
                            title={`Nghe AI đọc "${item.termEn}" 2 lần (cách 2s), nghỉ 3s rồi đọc chậm Example`}
                          >
                            {isSp ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                            <span>{listenLabel}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setSpotlightState({
                                items: filteredGlossary.map((g) => ({
                                  id: g.id,
                                  subjectLabel: g.subject,
                                  categoryLabel: g.category,
                                  symbolOrNotation: g.symbolOrNotation,
                                  termEn: g.termEn,
                                  ipa: g.ipa,
                                  vietnamese: g.vietnamese,
                                  exampleEn: g.exampleEn,
                                  exampleVi: g.exampleVi,
                                  spokenEnglish: g.spokenEnglish,
                                })),
                                index: idx,
                              })
                            }
                            className="min-h-[36px] px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                            title={`Trình chiếu phóng to "${item.termEn}" cho học sinh`}
                          >
                            <MonitorPlay className="w-4 h-4" />
                            <span>Trình chiếu</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {inputMode === 'by_textbook' && (
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Chọn bài học trong SGK Kết nối tri thức (GDPT 2018)
                </label>
                <select
                  value={selectedKnttLesson}
                  onChange={(e) => setSelectedKnttLesson(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-emerald-300 bg-emerald-50/40 text-base font-semibold text-slate-800 focus:outline-none focus:border-emerald-600"
                >
                  {knttChapters.length > 0 ? (
                    knttChapters.map((chap, idx) => (
                      <optgroup key={idx} label={chap.chapter}>
                        {chap.lessons.map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </optgroup>
                    ))
                  ) : (
                    <option value={topicInput}>Nhập chủ đề bên dưới</option>
                  )}
                </select>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="block text-sm font-bold text-slate-700">
                  {inputMode === 'by_textbook'
                    ? 'Trọng tâm / Ghi chú bổ sung (tùy chọn)'
                    : 'Nội dung, chủ đề, bài học muốn dạy bằng Tiếng Anh (Tự động bám sát SGK Kết nối tri thức 2018)'}
                </label>
                {topicInput.trim() && (
                  <button
                    type="button"
                    onClick={() => setTopicInput('')}
                    className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Xóa nội dung</span>
                  </button>
                )}
              </div>
              <textarea
                rows={2}
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder="Nhập tên bài học, chủ đề hoặc yêu cầu muốn soạn giảng bằng Tiếng Anh..."
                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-base text-slate-900 focus:outline-none focus:border-emerald-500"
              />
              <div className="flex flex-wrap gap-2 mt-2">
                {suggestions.map((sug, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setInputMode('custom');
                      setTopicInput(sug);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-xs sm:text-sm font-medium text-slate-700 text-left cursor-pointer transition-colors"
                  >
                    + {sug}
                  </button>
                ))}
              </div>
            </div>

            {/* Metadata Row matching Registration Table */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">Lớp thực hiện</label>
                <input
                  type="text"
                  value={classNameInput}
                  onChange={(e) => setClassNameInput(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">Sĩ số HS</label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={studentCountInput}
                  onChange={(e) => setStudentCountInput(Number(e.target.value) || 45)}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">Thời gian, tuần, tiết</label>
                <input
                  type="text"
                  value={scheduleInput}
                  onChange={(e) => setScheduleInput(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1">GV Tiếng Anh phối hợp</label>
                <input
                  type="text"
                  value={englishCoTeacherInput}
                  onChange={(e) => setEnglishCoTeacherInput(e.target.value)}
                  placeholder="Họ tên GV Tiếng Anh..."
                  className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {currentLesson && currentLesson.id !== 'empty_lesson' ? (
                <button
                  type="button"
                  onClick={() => {
                    setInputMode('custom');
                    setTopicInput(currentLesson.title);
                    if (SUBJECT_OPTIONS.includes(currentLesson.subject)) setSubject(currentLesson.subject);
                  }}
                  className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
                >
                  Lấy tên bài đang mở: "{currentLesson.title}"
                </button>
              ) : (
                <span className="text-xs text-slate-500">
                  Mọi tài liệu xuất ra tuân thủ định dạng Word / PowerPoint / Excel / PNG chuẩn nộp hồ sơ.
                </span>
              )}

              <button
                type="submit"
                disabled={isGenerating}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-60 text-white text-sm font-black flex items-center gap-2 shadow-sm cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang soạn trọn bộ giảng dạy Tiếng Anh...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Tạo Trọn Bộ Bài Giảng Tiếng Anh AI</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
        </div>

        {/* 6 SUB-WORKSPACE SWITCHER TABS */}
        <nav className="flex items-center gap-1.5 overflow-x-auto bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs">
          {[
            { id: 'slides', label: 'Bài Giảng PP (Slides)', icon: <Presentation className="w-4 h-4" />, count: activePackage.slides.length },
            { id: 'lesson_plan', label: 'Giáo Án & Từ Vựng', icon: <BookOpen className="w-4 h-4" />, count: activePackage.vocabulary.length },
            { id: 'worksheet', label: 'Phiếu Học Tập Song Ngữ', icon: <FileText className="w-4 h-4" />, count: activePackage.worksheetTasks.length },
            { id: 'infographic', label: 'Infographic Song Ngữ', icon: <LayoutGrid className="w-4 h-4" />, count: activePackage.infographic.blocks.length },
            { id: 'exercises', label: 'Bài Tập Tương Tác EN', icon: <HelpCircle className="w-4 h-4" />, count: activePackage.interactiveExercises.length },
            { id: 'registry', label: 'Biểu Đăng Ký (35/THPTVTS)', icon: <FileSpreadsheet className="w-4 h-4" />, count: regRows.length },
          ].map((t) => {
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as StudioSubTab)}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                <span
                  className={`px-2 py-0.5 rounded-md text-xs font-black tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </nav>

        {/* SUB-TAB 1: BÀI GIẢNG PP (SLIDES TIẾNG ANH + PHỤ ĐỀ VIỆT TỪNG DÒNG + HÌNH MINH HỌA) */}
        {subTab === 'slides' && (
          <section className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  Bài Giảng PowerPoint (Giọng AI đọc chậm từng dòng · Có phụ đề Tiếng Việt · Hình minh họa)
                </h2>
                <p className="text-sm text-slate-600">
                  Bấm nút loa trên từng dòng hoặc tiêu đề để nghe AI đọc chậm, rõ ràng; bấm "Trình Chiếu Toàn Màn Hình" để giảng trên lớp.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleReturnToComposer}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  title="Trở về khung soạn để nhập bài học khác"
                >
                  <ArrowLeft className="w-4 h-4 text-emerald-700" />
                  <span>Trở về soạn bài khác</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowInlineViNotes((p) => !p)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {showInlineViNotes ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  <span>
                    {isLevel1
                      ? showInlineViNotes
                        ? 'Ẩn phụ đề Tiếng Anh'
                        : 'Hiện phụ đề Tiếng Anh'
                      : showInlineViNotes
                      ? 'Ẩn phụ đề Tiếng Việt'
                      : 'Hiện phụ đề Tiếng Việt'}
                  </span>
                </button>

                {isLevel1 && (isNormalizingSubtitles || packageNeedsSubtitleNormalization(activePackage)) && (
                  <button
                    type="button"
                    disabled={isNormalizingSubtitles}
                    onClick={() => handleNormalizeSubtitlesNow(activePackage, true)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-70"
                    title="Dịch toàn bộ phụ đề in nghiêng sang 100% Tiếng Anh"
                  >
                    {isNormalizingSubtitles ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Languages className="w-4 h-4" />
                    )}
                    <span>{isNormalizingSubtitles ? 'Đang dịch phụ đề EN...' : 'Dịch phụ đề 100% EN'}</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={exportingAction === 'pptx'}
                  onClick={() =>
                    runExport(
                      'pptx',
                      () => exportEnglishPresentationToPptx(activePackage, teacher?.name),
                      'Đã tải xuống file PowerPoint (.pptx)!'
                    )
                  }
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {exportingAction === 'pptx' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>Xuất PowerPoint (.pptx)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenPresentation(0)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4" />
                  <span>Trình Chiếu Toàn Màn Hình</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {activePackage.slides.map((slide, idx) => {
                const spKey = `slide_en_${slide.slideNumber}`;
                const isSp = speakingKey === spKey;
                const primarySlideTitle = isLevel1
                  ? stripBilingualMarkers(slide.slideTitleVi || slide.slideTitleEn)
                  : slide.slideTitleEn;
                const subSlideTitle = isLevel1
                  ? stripBilingualMarkers(slide.slideTitleEn)
                  : slide.slideTitleVi;
                const slideReadPayload = isLevel1
                  ? `${primarySlideTitle}. ${(slide.bulletPointsVi && slide.bulletPointsVi.length > 0 ? slide.bulletPointsVi : slide.bulletPointsEn).map((x) => stripBilingualMarkers(x)).join('. ')}`
                  : `${slide.slideTitleEn}. ${slide.teacherScriptEn || slide.bulletPointsEn.join('. ')}`;
                const bulletCount = Math.max(
                  slide.bulletPointsEn.length,
                  isLevel1 ? slide.bulletPointsVi?.length || 0 : 0
                );
                return (
                  <article
                    key={slide.slideNumber}
                    className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 flex flex-col justify-between gap-4 hover:border-emerald-300 transition-colors"
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-emerald-700">
                            Slide {slide.slideNumber} {slide.slideSubtitleEn ? `· ${slide.slideSubtitleEn}` : ''}
                          </div>
                          <h3 className="text-lg sm:text-xl font-black text-slate-900">
                            {isLevel1 ? (
                              <MathFormulaRenderer content={primarySlideTitle} />
                            ) : (
                              <BilingualMarkedText content={primarySlideTitle} />
                            )}
                          </h3>
                          {showInlineViNotes &&
                            subSlideTitle &&
                            subSlideTitle.trim().toLowerCase() !== primarySlideTitle.trim().toLowerCase() && (
                              <p className="text-sm italic text-slate-600">
                                {isLevel1 ? (
                                  <HighlightedEnglishSubtitle
                                    content={subSlideTitle}
                                    highlightTerms={activeSuggestedTerms}
                                  />
                                ) : (
                                  <MathFormulaRenderer content={subSlideTitle} />
                                )}
                              </p>
                            )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleSpeak(spKey, slideReadPayload, !isLevel1, !isLevel1)
                            }
                            className={`min-h-[40px] px-2.5 py-2 rounded-xl border text-xs font-bold cursor-pointer flex items-center gap-1 ${
                              isSp
                                ? 'bg-rose-600 border-rose-600 text-white'
                                : 'bg-slate-50 border-slate-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                            title="Nghe toàn bộ slide (giọng AI chậm, rõ lời)"
                          >
                            {isSp ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                            <span className="hidden sm:inline">{isSp ? 'Dừng' : 'Đọc slide'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenPresentation(idx + 1)}
                            className="min-h-[40px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Play className="w-4 h-4" />
                            <span>Chiếu</span>
                          </button>
                        </div>
                      </div>

                      <ul className="space-y-2.5">
                        {Array.from({ length: bulletCount }).map((_, bi) => {
                          const rawEn = slide.bulletPointsEn[bi] || '';
                          const rawVi = slide.bulletPointsVi?.[bi] || '';
                          const primaryBullet = isLevel1
                            ? stripBilingualMarkers(rawVi || rawEn)
                            : rawEn;
                          const subBullet = isLevel1
                            ? stripBilingualMarkers(rawEn)
                            : rawVi;
                          const bKey = `prev_slide_${slide.slideNumber}_b_${bi}`;
                          const bSubKey = `prev_slide_${slide.slideNumber}_bsub_${bi}`;
                          const isBulletSp = speakingKey === bKey;
                          const isSubSp = speakingKey === bSubKey;
                          return (
                            <li
                              key={bi}
                              className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 flex items-start justify-between gap-2.5"
                            >
                              <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                <span className="text-emerald-600 font-black mt-0.5 text-base">•</span>
                                <div className="space-y-1 flex-1 min-w-0">
                                  <div className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed">
                                    {isLevel1 ? (
                                      <MathFormulaRenderer content={primaryBullet} />
                                    ) : (
                                      <BilingualMarkedText content={primaryBullet} />
                                    )}
                                  </div>
                                  {showInlineViNotes &&
                                    subBullet &&
                                    subBullet.trim().toLowerCase() !== primaryBullet.trim().toLowerCase() && (
                                      <div className="flex items-start gap-1.5">
                                        <div className="text-sm italic text-slate-600 leading-snug flex-1">
                                          {isLevel1 ? (
                                            <HighlightedEnglishSubtitle
                                              content={subBullet}
                                              highlightTerms={activeSuggestedTerms}
                                            />
                                          ) : (
                                            <MathFormulaRenderer content={subBullet} />
                                          )}
                                        </div>
                                        {isLevel1 && (
                                          <button
                                            type="button"
                                            onClick={() => handleToggleSpeak(bSubKey, subBullet, false, true)}
                                            className={`p-1 rounded-lg border shrink-0 cursor-pointer ${
                                              isSubSp
                                                ? 'bg-rose-600 border-rose-600 text-white'
                                                : 'border-slate-200 bg-white text-emerald-700 hover:bg-emerald-50'
                                            }`}
                                            title="Nghe phụ đề Tiếng Anh chậm"
                                          >
                                            {isSubSp ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                                          </button>
                                        )}
                                      </div>
                                    )}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleToggleSpeak(bKey, primaryBullet, !isLevel1, !isLevel1)}
                                className={`min-h-[38px] min-w-[38px] p-2 rounded-xl border shrink-0 flex items-center justify-center cursor-pointer transition-colors ${
                                  isBulletSp
                                    ? 'bg-rose-600 border-rose-600 text-white'
                                    : 'bg-white border-slate-200 text-emerald-700 hover:bg-emerald-50'
                                }`}
                                title={`Nghe AI đọc dòng ${bi + 1}`}
                              >
                                {isBulletSp ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                              </button>
                            </li>
                          );
                        })}
                      </ul>

                      {slide.keyFormulaLatex && (
                        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center text-base sm:text-lg text-emerald-950 font-semibold">
                          <MathFormulaRenderer content={slide.keyFormulaLatex} breakOnEquivalence />
                        </div>
                      )}

                      {slide.visualSpec && (
                        <EnglishVisualDiagram
                          visual={slide.visualSpec}
                          compact
                          isLevel1={isLevel1}
                          highlightTerms={activeSuggestedTerms}
                        />
                      )}
                    </div>

                    {showInlineViNotes && slide.vietnameseNotes && (
                      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-950">
                        <span className="font-bold text-amber-700">Ghi chú Tiếng Việt: </span>
                        <MathFormulaRenderer content={slide.vietnameseNotes} />
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* SUB-TAB 2: KẾ HOẠCH BÀI DẠY LỒNG GHÉP TIẾNG ANH & TỪ VỰNG */}
        {subTab === 'lesson_plan' && (
          <section className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  Kế Hoạch Bài Dạy (Có lồng ghép Tiếng Anh) & Thuật Ngữ Chuyên Ngành
                </h2>
                <p className="text-sm text-slate-600">
                  Mỗi thuật ngữ hiển thị riêng 1 dòng — bấm nút loa để nghe phát âm chậm, rõ và diễn cảm.
                </p>
              </div>
              <button
                type="button"
                disabled={exportingAction === 'lesson_plan'}
                onClick={() =>
                  runExport(
                    'lesson_plan',
                    () => exportEnglishLessonPlanToDocx(activePackage, teacher?.name),
                    'Đã xuất Kế hoạch bài dạy song ngữ (.docx)!'
                  )
                }
                className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                {exportingAction === 'lesson_plan' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>Xuất Kế Hoạch Bài Dạy (.docx)</span>
              </button>
            </div>

            {/* Glossary Rows (1 term per row) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3.5">
              <div className="text-sm font-extrabold uppercase tracking-wider text-indigo-700">
                1. Academic Vocabulary Bank (Từ vựng chuyên ngành trọng tâm — Mỗi từ 1 dòng)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activePackage.vocabulary.map((v, idx) => {
                  const k = `vocab_${idx}`;
                  const isSp = speakingKey === k;
                  const listenLabel =
                    isSp && speechPhase === 'repeat_waiting'
                      ? 'Nghỉ 2s...'
                      : isSp && speechPhase === 'term_repeat'
                      ? 'Lần 2...'
                      : isSp && speechPhase === 'waiting'
                      ? 'Nghỉ 3s...'
                      : isSp && speechPhase === 'example'
                      ? 'Example...'
                      : isSp
                      ? 'Lần 1...'
                      : 'Nghe AI';
                  return (
                    <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="font-extrabold text-base sm:text-lg text-slate-900">{v.term}</div>
                          <div className="text-sm font-mono text-sky-700">
                            {v.ipa} <span className="text-slate-500 font-sans">({v.partOfSpeech})</span>
                          </div>
                          <div className="text-sm sm:text-base font-bold text-emerald-700">{v.vietnamese}</div>
                          {v.mathNotation && (
                            <div className="text-sm bg-white px-2.5 py-1 rounded-lg border border-slate-200 inline-block">
                              <MathFormulaRenderer content={v.mathNotation} />
                            </div>
                          )}
                          <div className="space-y-0.5 text-sm text-slate-700 leading-snug">
                            <div className="italic">
                              "<MathFormulaRenderer content={v.exampleSentence} />"
                            </div>
                            {(v.exampleSentenceVi || findGlossaryExampleVi(v.term, v.exampleSentence)) && (
                              <div className="text-xs sm:text-sm italic text-slate-500">
                                <MathFormulaRenderer
                                  content={v.exampleSentenceVi || findGlossaryExampleVi(v.term, v.exampleSentence) || ''}
                                />
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleSpeakTermDelayed(
                                k,
                                '',
                                v.term,
                                v.exampleSentence
                              )
                            }
                            className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                              isSp
                                ? 'bg-rose-600 border-rose-600 text-white'
                                : 'bg-white border-slate-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                            title="Nghe AI đọc từ 2 lần (cách 2s), nghỉ 3s rồi đọc chậm Example"
                          >
                            {isSp ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                            <span>{listenLabel}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setSpotlightState({
                                items: activePackage.vocabulary.map((voc, vi) => ({
                                  id: `lp_vocab_${vi}_${voc.term}`,
                                  subjectLabel: activePackage.subject,
                                  categoryLabel: voc.partOfSpeech,
                                  symbolOrNotation: voc.mathNotation,
                                  termEn: voc.term,
                                  ipa: voc.ipa,
                                  vietnamese: voc.vietnamese,
                                  exampleEn: voc.exampleSentence,
                                  exampleVi:
                                    voc.exampleSentenceVi ||
                                    findGlossaryExampleVi(voc.term, voc.exampleSentence),
                                })),
                                index: idx,
                              })
                            }
                            className="min-h-[36px] px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                            title={`Trình chiếu phóng to "${v.term}" cho học sinh`}
                          >
                            <MonitorPlay className="w-4 h-4" />
                            <span>Trình chiếu</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Classroom Phrases */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
              <div className="text-sm font-extrabold uppercase tracking-wider text-emerald-700">
                2. Classroom English Scripts (Câu lệnh giảng dạy trên lớp cho GV)
              </div>
              <div className="space-y-2.5">
                {activePackage.classroomPhrases.map((p, idx) => {
                  const k = `phrase_${idx}`;
                  const isSp = speakingKey === k;
                  return (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="text-xs font-bold uppercase text-indigo-700">{p.stage}</div>
                        <div className="text-base font-bold text-slate-900">
                          <MathFormulaRenderer content={p.englishPhrase} />
                        </div>
                        <div className="text-sm text-slate-600">{p.vietnameseMeaning}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleSpeak(k, p.englishPhrase, true)}
                        className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-sm font-bold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                          isSp
                            ? 'bg-rose-600 border-rose-600 text-white'
                            : 'bg-white border-slate-200 text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {isSp ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                        <span>{isSp ? 'Dừng' : 'Nghe mẫu'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Lesson Plan Procedures Table */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
              <div className="text-sm font-extrabold uppercase tracking-wider text-slate-800">
                3. Tiến Trình Tổ Chức Tiết Dạy (Lesson Plan Stages)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm sm:text-base">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800">
                      <th className="p-3 border border-slate-200 font-bold w-48">Hoạt động & Thời lượng</th>
                      <th className="p-3 border border-slate-200 font-bold">Hoạt động GV & HS (Tiếng Anh)</th>
                      <th className="p-3 border border-slate-200 font-bold w-72">Ghi chú sư phạm Tiếng Việt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activePackage.lessonPlanStages.map((st, idx) => (
                      <tr key={idx} className="align-top hover:bg-slate-50/70">
                        <td className="p-3.5 border border-slate-200 font-bold text-slate-900">
                          <div>{st.stageName}</div>
                          <div className="text-sm text-emerald-700 mt-1">{st.durationMinutes} phút</div>
                        </td>
                        <td className="p-3.5 border border-slate-200 space-y-2 text-slate-800">
                          <div>
                            <span className="font-bold text-indigo-700">Teacher: </span>
                            <BilingualMarkedText content={st.teacherActivityEn} />
                          </div>
                          <div>
                            <span className="font-bold text-emerald-700">Students: </span>
                            <BilingualMarkedText content={st.studentActivityEn} />
                          </div>
                          {st.boardOrSlideContent && (
                            <div className="p-2.5 rounded-lg bg-slate-100 text-sm font-semibold text-slate-700">
                              Board: <BilingualMarkedText content={st.boardOrSlideContent} />
                            </div>
                          )}
                        </td>
                        <td className="p-3.5 border border-slate-200 bg-amber-50/40 text-slate-700 text-sm">
                          <MathFormulaRenderer content={st.vietnameseNote} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* SUB-TAB 3: PHIẾU HỌC TẬP SONG NGỮ */}
        {subTab === 'worksheet' && (
          <section className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  Phiếu Học Tập Song Ngữ (Bilingual Student Worksheet)
                </h2>
                <p className="text-sm text-slate-600">
                  Thiết kế song ngữ Anh – Việt rõ ràng, có loa đọc đề từng phần, bật/tắt gợi ý và xuất Word in phát cho học sinh.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowWorksheetHints((p) => !p)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-sm font-bold cursor-pointer"
                >
                  {showWorksheetHints ? 'Ẩn gợi ý VI' : 'Hiện gợi ý VI'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowWorksheetAnswers((p) => !p)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-sm font-bold cursor-pointer ${
                    showWorksheetAnswers
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  {showWorksheetAnswers ? 'Ẩn Đáp án mẫu' : 'Hiện Đáp án mẫu'}
                </button>
                <button
                  type="button"
                  disabled={exportingAction === 'worksheet'}
                  onClick={() =>
                    runExport(
                      'worksheet',
                      () => exportBilingualWorksheetToDocx(activePackage),
                      'Đã xuất Phiếu học tập song ngữ (.docx)!'
                    )
                  }
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black flex items-center gap-1.5 cursor-pointer"
                >
                  {exportingAction === 'worksheet' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>Xuất Phiếu Học Tập (.docx)</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 space-y-6 shadow-xs">
              <div className="text-center border-b border-slate-200 pb-4 space-y-1.5">
                <div className="text-sm font-extrabold uppercase tracking-wider text-emerald-700">
                  BILINGUAL STUDENT WORKSHEET · PHIẾU HỌC TẬP SONG NGỮ
                </div>
                <h3 className="text-2xl font-black text-slate-900">
                  <BilingualMarkedText content={activePackage.titleEn} />
                </h3>
                <div className="text-base italic text-slate-600">
                  <MathFormulaRenderer content={activePackage.titleVi} />
                </div>
                <div className="pt-2 text-sm text-slate-600">
                  Student Name (Họ tên): __________________________ · Class (Lớp): {activePackage.className}
                </div>
              </div>

              <div className="space-y-4">
                {activePackage.worksheetTasks.map((task) => {
                  const wsKey = `ws_${task.id}`;
                  const isWsSp = speakingKey === wsKey;
                  return (
                    <div key={task.id} className="p-4 sm:p-5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-extrabold text-base text-emerald-800">{task.partLabel}</div>
                        <button
                          type="button"
                          onClick={() => handleToggleSpeak(wsKey, task.promptEn, true, true)}
                          className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer ${
                            isWsSp
                              ? 'bg-rose-600 border-rose-600 text-white'
                              : 'bg-white border-slate-200 text-emerald-700 hover:bg-emerald-50'
                          }`}
                        >
                          {isWsSp ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                          <span>{isWsSp ? 'Dừng' : 'Nghe AI'}</span>
                        </button>
                      </div>
                      <div className="text-base sm:text-lg font-medium text-slate-900 leading-relaxed">
                        <span className="font-bold text-indigo-700 mr-1.5">[EN]</span>
                        <BilingualMarkedText content={task.promptEn} />
                      </div>
                      <div className="text-sm sm:text-base text-slate-600 italic leading-relaxed">
                        <span className="font-bold text-slate-700 not-italic mr-1.5">[VI]</span>
                        <MathFormulaRenderer content={task.promptVi} />
                      </div>

                      {showWorksheetHints && task.guidedHintVi && (
                        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
                          <span className="font-bold">Gợi ý Tiếng Việt: </span>
                          <MathFormulaRenderer content={task.guidedHintVi} />
                        </div>
                      )}

                      {showWorksheetAnswers && (
                        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm sm:text-base text-emerald-950">
                          <span className="font-bold text-emerald-700">Sample Answer (Đáp án): </span>
                          <BilingualMarkedText content={task.sampleAnswerEn} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* SUB-TAB 4: INFOGRAPHIC SONG NGỮ */}
        {subTab === 'infographic' && (
          <section className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Infographic Tóm Tắt Kiến Thức (Minh chứng trực quan)
                </h2>
                <p className="text-xs text-slate-500">
                  Chuyển đổi giữa Song ngữ Anh – Việt hoặc chỉ Tiếng Anh, sau đó tải ngay ảnh HD (.png) hoặc PDF để đính kèm hồ sơ.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setInfographicLangMode('bilingual')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      infographicLangMode === 'bilingual' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Song ngữ (EN + VI)
                  </button>
                  <button
                    type="button"
                    onClick={() => setInfographicLangMode('english_only')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      infographicLangMode === 'english_only' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    English Only
                  </button>
                </div>

                <button
                  type="button"
                  disabled={exportingAction === 'png'}
                  onClick={() =>
                    runExport(
                      'png',
                      () => exportInfographicToPng('english-infographic-poster', activePackage.titleEn),
                      'Đã tải xuống ảnh Infographic HD (.png)!'
                    )
                  }
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  {exportingAction === 'png' ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
                  <span>Tải Ảnh HD (.png)</span>
                </button>

                <button
                  type="button"
                  disabled={exportingAction === 'pdf'}
                  onClick={() =>
                    runExport(
                      'pdf',
                      () => exportInfographicToPdf('english-infographic-poster', activePackage.titleEn),
                      'Đã xuất Infographic PDF!'
                    )
                  }
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Xuất PDF</span>
                </button>
              </div>
            </div>

            {/* POSTER CANVAS */}
            <div
              id="english-infographic-poster"
              className="rounded-3xl overflow-hidden border border-slate-200 bg-white shadow-md"
            >
              {/* Hero Header */}
              <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white p-6 sm:p-8 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                  <span>{activePackage.subjectEn} · {activePackage.grade} · CLIL Visual Summary</span>
                  <span>Class {activePackage.className}</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                  <BilingualMarkedText content={activePackage.infographic.headlineEn} darkSurface />
                </h3>
                {infographicLangMode === 'bilingual' && (
                  <p className="text-sm sm:text-base text-emerald-200 font-medium">
                    <MathFormulaRenderer content={activePackage.infographic.headlineVi} />
                  </p>
                )}
                <div className="mt-3 p-4 rounded-2xl bg-white/10 border border-white/15">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-0.5">
                    Big Idea · Ý Tưởng Cốt Lõi
                  </div>
                  <div className="text-sm sm:text-base font-bold text-white">
                    <BilingualMarkedText content={activePackage.infographic.bigIdeaEn} darkSurface />
                  </div>
                  {infographicLangMode === 'bilingual' && activePackage.infographic.bigIdeaVi && (
                    <div className="text-xs text-slate-200 italic mt-1">
                      <MathFormulaRenderer content={activePackage.infographic.bigIdeaVi} />
                    </div>
                  )}
                </div>
              </div>

              {/* Body Grid */}
              <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-5 bg-slate-50/70">
                <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activePackage.infographic.blocks.map((block, bIdx) => {
                    const toneMap: Record<string, string> = {
                      emerald: 'border-emerald-200 bg-white',
                      indigo: 'border-indigo-200 bg-white',
                      amber: 'border-amber-200 bg-white',
                      sky: 'border-sky-200 bg-white',
                    };
                    const titleTone: Record<string, string> = {
                      emerald: 'text-emerald-700',
                      indigo: 'text-indigo-700',
                      amber: 'text-amber-700',
                      sky: 'text-sky-700',
                    };
                    const tone = block.accentTone || 'emerald';
                    return (
                      <div key={bIdx} className={`rounded-2xl border p-4 sm:p-5 space-y-3 shadow-xs ${toneMap[tone]}`}>
                        <div>
                          <div className={`text-sm font-black ${titleTone[tone]}`}>
                            <BilingualMarkedText content={block.headingEn} />
                          </div>
                          {infographicLangMode === 'bilingual' && block.headingVi && (
                            <div className="text-xs text-slate-500 italic">{block.headingVi}</div>
                          )}
                        </div>

                        {block.keyFormulaLatex && (
                          <div className="p-3 rounded-xl bg-slate-900 text-white text-center text-sm font-bold">
                            <MathFormulaRenderer content={block.keyFormulaLatex} breakOnEquivalence />
                          </div>
                        )}

                        <ul className="space-y-2 text-xs sm:text-sm">
                          {block.points.map((pt, pi) => (
                            <li key={pi} className="space-y-0.5">
                              <div className="font-semibold text-slate-900">
                                • <BilingualMarkedText content={pt.en} />
                              </div>
                              {infographicLangMode === 'bilingual' && pt.vi && (
                                <div className="text-xs text-slate-600 pl-3 italic">
                                  <MathFormulaRenderer content={pt.vi} />
                                </div>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>

                {/* Right Column: Visual Data Chart + Vocabulary Strip */}
                <div className="lg:col-span-4 space-y-4">
                  {activePackage.infographic.visualChartData.length > 0 && (
                    <EnglishVisualDiagram
                      visual={{
                        visualType: 'distribution_chart',
                        captionEn: activePackage.infographic.visualChartTitleEn,
                        captionVi: infographicLangMode === 'bilingual' ? 'Biểu đồ minh họa trọng tâm' : '',
                        items: activePackage.infographic.visualChartData,
                      }}
                    />
                  )}

                  <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      Key Terms · Từ khóa nhanh
                    </div>
                    <div className="space-y-1.5">
                      {activePackage.vocabulary.slice(0, 6).map((v, vi) => (
                        <div key={vi} className="flex items-center justify-between gap-2 text-xs border-b border-slate-100 pb-1 last:border-0">
                          <span className="font-bold text-slate-900">{v.term}</span>
                          {infographicLangMode === 'bilingual' && (
                            <span className="text-emerald-700 font-medium text-right">{v.vietnamese}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SUB-TAB 5: BÀI TẬP TƯƠNG TÁC (HỖ TRỢ TOÀN TIẾNG VIỆT + PHỤ ĐỀ TIẾNG ANH HOẶC TIẾNG ANH) */}
        {subTab === 'exercises' && (() => {
          const isExViMode = exerciseLangMode === 'vi_sub_en';
          const needsExTranslation = isExViMode && packageNeedsExerciseViTranslation(activePackage);
          const mapDifficultyVi = (diff: string) => {
            const d = diff.trim().toLowerCase();
            if (d === 'foundation') return 'Nhận biết';
            if (d === 'core') return 'Thông hiểu';
            if (d === 'extension') return 'Vận dụng';
            return diff;
          };

          return (
          <section className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {isExViMode
                    ? 'Bài Tập Tương Tác (Toàn Tiếng Việt · Có Phụ Đề Tiếng Anh)'
                    : 'Bài Tập Tương Tác Bằng Tiếng Anh (Có giải thích Tiếng Việt khi cần thiết)'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isExViMode
                    ? 'Hiển thị câu hỏi và đáp án hoàn toàn bằng Tiếng Việt kèm phụ đề Tiếng Anh in nghiêng bên dưới (tô màu thuật ngữ trọng tâm).'
                    : 'Học sinh làm trực tiếp bằng Tiếng Anh, nghe đọc đề AI, kiểm tra đáp án tức thì và mở giải thích Tiếng Việt nếu gặp khó khăn.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setExerciseLangMode('vi_sub_en')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      isExViMode ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Toàn Tiếng Việt + Phụ đề EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setExerciseLangMode('en')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      !isExViMode ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Tiếng Anh (EN)
                  </button>
                </div>

                {needsExTranslation && (
                  <button
                    type="button"
                    disabled={isNormalizingSubtitles}
                    onClick={() => handleNormalizeSubtitlesNow(activePackage, true)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-70"
                    title="Dịch các câu hỏi & đáp án sang Tiếng Việt"
                  >
                    {isNormalizingSubtitles ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Languages className="w-3.5 h-3.5" />
                    )}
                    <span>{isNormalizingSubtitles ? 'Đang dịch Tiếng Việt...' : 'Dịch sang Tiếng Việt'}</span>
                  </button>
                )}

                <div className="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-black text-slate-800 tabular-nums">
                  Kết quả: {correctCount}/{checkedCount} đúng ({totalEx} câu)
                </div>

                <button
                  type="button"
                  onClick={() => setFeedbackVoiceEnabled((p) => !p)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    feedbackVoiceEnabled
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : 'bg-white border-slate-200 text-slate-500'
                  }`}
                  title="Tự động phát lời khen hoặc động viên bằng Tiếng Anh đơn giản khi trả lời đúng/sai"
                >
                  {feedbackVoiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  <span>AI Khen / Động viên EN: {feedbackVoiceEnabled ? 'BẬT' : 'TẮT'}</span>
                </button>

                <button
                  type="button"
                  disabled={isGeneratingMoreEx}
                  onClick={handleGenerateMoreExercises}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {isGeneratingMoreEx ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>{isExViMode ? 'Tạo thêm bài tập' : 'Tạo thêm bài tập EN'}</span>
                </button>

                {onSendExercisesToQuiz && (
                  <button
                    type="button"
                    onClick={handleSendToLiveQuiz}
                    className="min-h-[38px] px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Đưa vào Thi Trực Tiếp (QR/PIN)</span>
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-4">
              {activePackage.interactiveExercises.map((ex, idx) => {
                const selectedVal = userAnswers[ex.id] || '';
                const isChecked = Boolean(checkedExercises[ex.id]);
                const isCorrect =
                  isChecked && selectedVal.trim().toUpperCase() === ex.correctAnswer.trim().toUpperCase();
                const showVi = Boolean(visibleViExplanations[ex.id]);
                const spKey = `ex_en_${ex.id}`;
                const spViKey = `ex_vi_${ex.id}`;
                const isSpEn = speakingKey === spKey;
                const isSpVi = speakingKey === spViKey;
                const hasQuestionVi = Boolean(ex.questionVi && ex.questionVi.trim());

                return (
                  <article
                    key={ex.id}
                    className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-black">
                          {isExViMode ? `Câu ${ex.index || idx + 1}` : `Question ${ex.index || idx + 1}`}
                        </span>
                        <span className="text-emerald-700">
                          {isExViMode ? mapDifficultyVi(ex.difficulty) : ex.difficulty}
                        </span>
                        <span>·</span>
                        <span>
                          {isExViMode
                            ? ex.type === 'short_answer'
                              ? 'Trả lời ngắn'
                              : 'Trắc nghiệm'
                            : ex.type === 'short_answer'
                            ? 'Short Answer'
                            : 'Multiple Choice'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {isExViMode && hasQuestionVi ? (
                          <button
                            type="button"
                            onClick={() => handleToggleSpeak(spViKey, ex.questionVi || '', false, false)}
                            className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                              isSpVi
                                ? 'bg-rose-600 border-rose-600 text-white'
                                : 'bg-slate-50 border-slate-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {isSpVi ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                            <span>{isSpVi ? 'Dừng' : 'Nghe đề VI'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleSpeak(spKey, ex.questionEn, true, true)}
                            className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                              isSpEn
                                ? 'bg-rose-600 border-rose-600 text-white'
                                : 'bg-slate-50 border-slate-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {isSpEn ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                            <span>{isSpEn ? 'Stop' : 'Listen AI'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setVisibleViExplanations((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))
                          }
                          className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                            showVi
                              ? 'bg-amber-500 border-amber-500 text-slate-950'
                              : 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100'
                          }`}
                        >
                          <Languages className="w-3.5 h-3.5" />
                          <span>
                            {isExViMode
                              ? showVi
                                ? 'Ẩn giải thích'
                                : 'Giải thích chi tiết'
                              : showVi
                              ? 'Ẩn giải thích Tiếng Việt'
                              : 'Giải thích Tiếng Việt'}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-lg sm:text-xl font-semibold text-slate-900 leading-relaxed">
                        {isExViMode && hasQuestionVi ? (
                          <MathFormulaRenderer content={ex.questionVi || ''} />
                        ) : (
                          <BilingualMarkedText content={ex.questionEn} />
                        )}
                      </div>

                      {isExViMode &&
                        hasQuestionVi &&
                        ex.questionEn &&
                        ex.questionEn.trim().toLowerCase() !== (ex.questionVi || '').trim().toLowerCase() && (
                          <div className="flex items-start gap-2 pt-0.5">
                            <div className="text-sm sm:text-base italic text-slate-600 leading-relaxed flex-1">
                              <HighlightedEnglishSubtitle
                                content={ex.questionEn}
                                highlightTerms={activeSuggestedTerms}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleSpeak(spKey, ex.questionEn, true, true)}
                              className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
                                isSpEn
                                  ? 'bg-rose-600 border-rose-600 text-white'
                                  : 'bg-slate-50 border-slate-200 text-emerald-700 hover:bg-emerald-50'
                              }`}
                              title="Nghe AI đọc phụ đề Tiếng Anh chậm"
                            >
                              {isSpEn ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                              <span>{isSpEn ? 'Dừng' : 'Nghe EN'}</span>
                            </button>
                          </div>
                        )}
                    </div>

                    {ex.type === 'mcq' && ex.optionsEn ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {ex.optionsEn.map((opt, optIdx) => {
                          const active = selectedVal === opt.key;
                          const rightOpt = isChecked && opt.key === ex.correctAnswer;
                          const wrongOpt = isChecked && active && !rightOpt;
                          const matchedViOpt =
                            ex.optionsVi?.find((vo) => vo.key === opt.key)?.text ||
                            ex.optionsVi?.[optIdx]?.text ||
                            '';
                          const primaryOptText =
                            isExViMode && matchedViOpt.trim() ? matchedViOpt : opt.text;
                          const showSubOptEn =
                            isExViMode &&
                            Boolean(matchedViOpt.trim()) &&
                            matchedViOpt.trim().toLowerCase() !== opt.text.trim().toLowerCase();

                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => {
                                unlockWebAudio();
                                const right = opt.key === ex.correctAnswer;
                                setUserAnswers((prev) => ({ ...prev, [ex.id]: opt.key }));
                                setCheckedExercises((prev) => ({ ...prev, [ex.id]: true }));
                                if (right) {
                                  gameSounds.playCorrectChime();
                                } else {
                                  gameSounds.playWrongBuzz();
                                }
                                if (feedbackVoiceEnabled) {
                                  setTimeout(() => {
                                    speakSimpleEnglishFeedback(
                                      right,
                                      VOICE_TONE_PRESETS[0],
                                      activeLevel === 'level_2'
                                    );
                                  }, 280);
                                }
                              }}
                              className={`p-3.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                                rightOpt
                                  ? 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-1 ring-emerald-400'
                                  : wrongOpt
                                  ? 'bg-rose-50 border-rose-400 text-rose-900'
                                  : active
                                  ? 'bg-indigo-50 border-indigo-500 text-indigo-950'
                                  : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-800'
                              }`}
                            >
                              <span
                                className={`w-7 h-7 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                                  rightOpt
                                    ? 'bg-emerald-600 text-white'
                                    : wrongOpt
                                    ? 'bg-rose-600 text-white'
                                    : 'bg-white border border-slate-300 text-slate-800'
                                }`}
                              >
                                {opt.key}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-medium">
                                  {isExViMode ? (
                                    <MathFormulaRenderer content={primaryOptText} />
                                  ) : (
                                    <BilingualMarkedText content={opt.text} />
                                  )}
                                </div>
                                {showSubOptEn && (
                                  <div className="text-xs italic text-slate-500 mt-0.5 leading-snug">
                                    <HighlightedEnglishSubtitle
                                      content={opt.text}
                                      highlightTerms={activeSuggestedTerms}
                                    />
                                  </div>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={selectedVal}
                          onChange={(e) => setUserAnswers((prev) => ({ ...prev, [ex.id]: e.target.value }))}
                          placeholder={
                            isExViMode ? 'Nhập đáp án (VD: 18)...' : 'Enter your answer (e.g. 18)...'
                          }
                          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-sm font-bold text-slate-900 w-64 focus:outline-none focus:border-emerald-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            unlockWebAudio();
                            const right =
                              selectedVal.trim().toUpperCase() === ex.correctAnswer.trim().toUpperCase();
                            setCheckedExercises((prev) => ({ ...prev, [ex.id]: true }));
                            if (right) {
                              gameSounds.playCorrectChime();
                            } else {
                              gameSounds.playWrongBuzz();
                            }
                            if (feedbackVoiceEnabled) {
                              setTimeout(() => {
                                speakSimpleEnglishFeedback(
                                  right,
                                  VOICE_TONE_PRESETS[0],
                                  activeLevel === 'level_2'
                                );
                              }, 280);
                            }
                          }}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
                        >
                          {isExViMode ? 'Kiểm tra đáp án' : 'Check Answer'}
                        </button>
                      </div>
                    )}

                    {(isChecked || showVi) && (
                      <div
                        className={`p-4 rounded-xl border space-y-2 text-xs sm:text-sm ${
                          isChecked
                            ? isCorrect
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                              : 'bg-rose-50 border-rose-200 text-rose-950'
                            : 'bg-amber-50 border-amber-200 text-amber-950'
                        }`}
                      >
                        {isChecked && (
                          <div className="font-black">
                            {isExViMode
                              ? isCorrect
                                ? `Chính xác! Đáp án: ${ex.correctAnswer}`
                                : `Chưa chính xác. Đáp án đúng: ${ex.correctAnswer}`
                              : isCorrect
                              ? `Correct! Answer: ${ex.correctAnswer}`
                              : `Not quite. Correct Answer: ${ex.correctAnswer}`}
                          </div>
                        )}
                        {isExViMode ? (
                          <>
                            {ex.explanationVi && (
                              <div>
                                <span className="font-bold">[Giải thích Tiếng Việt] </span>
                                <MathFormulaRenderer content={ex.explanationVi} />
                              </div>
                            )}
                            {ex.explanationEn && (
                              <div className="pt-1 border-t border-black/10 italic text-slate-700">
                                <span className="font-bold not-italic">[Phụ đề Tiếng Anh] </span>
                                <HighlightedEnglishSubtitle
                                  content={ex.explanationEn}
                                  highlightTerms={activeSuggestedTerms}
                                />
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            {isChecked && ex.explanationEn && (
                              <div>
                                <span className="font-bold">[English Solution] </span>
                                <MathFormulaRenderer content={ex.explanationEn} />
                              </div>
                            )}
                            {showVi && ex.explanationVi && (
                              <div className="pt-1 border-t border-black/10 text-amber-950">
                                <span className="font-bold">[Giải thích Tiếng Việt] </span>
                                <MathFormulaRenderer content={ex.explanationVi} />
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
          );
        })()}

        {/* SUB-TAB 6: BIỂU ĐĂNG KÝ & HỒ SƠ MINH CHỨNG (MẪU 35/THPTVTS) */}
        {subTab === 'registry' && (
          <section className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Biểu Đăng Ký Dạy Học Có Sử Dụng Tiếng Anh (Chuẩn 10 Cột)
                </h2>
                <p className="text-xs text-slate-500">
                  Chỉnh sửa trực tiếp trên bảng, đồng bộ tự động từ bài vừa soạn và xuất ngay ra file Excel (.xlsx) hoặc Word (.docx).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddActiveToRegistry}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Điền từ bài đang soạn</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const nextRows: EnglishRegistrationRow[] = [
                      ...regRows,
                      {
                        id: `reg_${Date.now()}`,
                        teacherName: teacher?.name || 'Giáo viên bộ môn',
                        subjectActivity: subject.replace(' học', ''),
                        className: classNameInput || '12A1',
                        studentCount: String(studentCountInput || 45),
                        topicLesson: '',
                        organizationMethod: DEFAULT_ORGANIZATION_TEXT,
                        scheduleTiming: scheduleInput,
                        englishCoTeacher: englishCoTeacherInput,
                        deliverablesEvidence: DEFAULT_DELIVERABLES_TEXT,
                        evidenceStatus: {
                          lessonPlan: false,
                          powerPoint: false,
                          infographic: false,
                          bilingualWorksheet: false,
                        },
                        updatedAt: new Date().toISOString(),
                      },
                    ];
                    handleSaveRegistry(regMeta, nextRows);
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm dòng</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    runExport(
                      'xlsx',
                      () => exportRegistrationToExcel(regMeta, regRows),
                      'Đã xuất Biểu Đăng Ký Excel (.xlsx)!'
                    )
                  }
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Xuất Excel (.xlsx)</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    runExport(
                      'reg_docx',
                      () => exportRegistrationToDocx(regMeta, regRows),
                      'Đã xuất Biểu Đăng Ký Word (.docx)!'
                    )
                  }
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Xuất Word (.docx)</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 shadow-xs">
              {/* Editable Official Header Matching Screenshot */}
              <div className="text-center space-y-1.5 max-w-3xl mx-auto">
                <input
                  type="text"
                  value={regMeta.title}
                  onChange={(e) => handleSaveRegistry({ ...regMeta, title: e.target.value }, regRows)}
                  className="w-full text-center text-lg sm:text-xl font-black text-rose-600 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-emerald-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={regMeta.subtitle}
                  onChange={(e) => handleSaveRegistry({ ...regMeta, subtitle: e.target.value }, regRows)}
                  className="w-full text-center text-sm sm:text-base font-bold text-rose-600 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-emerald-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={regMeta.planReference}
                  onChange={(e) => handleSaveRegistry({ ...regMeta, planReference: e.target.value }, regRows)}
                  className="w-full text-center text-xs sm:text-sm font-bold italic text-rose-600 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {/* 10-Column Spreadsheet Table */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs min-w-[1150px]">
                  <thead>
                    <tr className="bg-slate-100 text-slate-900 text-center">
                      <th className="p-2 border border-slate-300 w-10">STT</th>
                      <th className="p-2 border border-slate-300 w-36">Giáo viên thực hiện</th>
                      <th className="p-2 border border-slate-300 w-24">Môn học/ hoạt động</th>
                      <th className="p-2 border border-slate-300 w-20">Lớp thực hiện</th>
                      <th className="p-2 border border-slate-300 w-16">Số HS</th>
                      <th className="p-2 border border-slate-300 w-48">Nội dung, chủ đề, bài học</th>
                      <th className="p-2 border border-slate-300 w-64">
                        Cách tổ chức và cách sử dụng tiếng Anh
                      </th>
                      <th className="p-2 border border-slate-300 w-36">Thời gian, tần suất</th>
                      <th className="p-2 border border-slate-300 w-36">GV Tiếng Anh phối hợp</th>
                      <th className="p-2 border border-slate-300 w-56">Sản phẩm, minh chứng</th>
                      <th className="p-2 border border-slate-300 w-10">Xóa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {regRows.map((row, rIdx) => {
                      const updateRow = (patch: Partial<EnglishRegistrationRow>) => {
                        const next = regRows.map((r) =>
                          r.id === row.id ? { ...r, ...patch, updatedAt: new Date().toISOString() } : r
                        );
                        handleSaveRegistry(regMeta, next);
                      };
                      return (
                        <tr key={row.id} className="align-top hover:bg-slate-50">
                          <td className="p-2 border border-slate-300 text-center font-bold text-rose-600">
                            {rIdx + 1}
                          </td>
                          <td className="p-1.5 border border-slate-300">
                            <input
                              type="text"
                              value={row.teacherName}
                              onChange={(e) => updateRow({ teacherName: e.target.value })}
                              className="w-full p-1 bg-transparent text-slate-900 font-semibold focus:bg-white focus:outline-emerald-500 rounded"
                            />
                          </td>
                          <td className="p-1.5 border border-slate-300">
                            <input
                              type="text"
                              value={row.subjectActivity}
                              onChange={(e) => updateRow({ subjectActivity: e.target.value })}
                              className="w-full p-1 bg-transparent text-center text-rose-700 font-semibold focus:bg-white focus:outline-emerald-500 rounded"
                            />
                          </td>
                          <td className="p-1.5 border border-slate-300">
                            <input
                              type="text"
                              value={row.className}
                              onChange={(e) => updateRow({ className: e.target.value })}
                              className="w-full p-1 bg-transparent text-center text-rose-700 font-semibold focus:bg-white focus:outline-emerald-500 rounded"
                            />
                          </td>
                          <td className="p-1.5 border border-slate-300">
                            <input
                              type="text"
                              value={row.studentCount}
                              onChange={(e) => updateRow({ studentCount: e.target.value })}
                              className="w-full p-1 bg-transparent text-center text-rose-700 font-semibold focus:bg-white focus:outline-emerald-500 rounded"
                            />
                          </td>
                          <td className="p-1.5 border border-slate-300">
                            <textarea
                              rows={3}
                              value={row.topicLesson}
                              onChange={(e) => updateRow({ topicLesson: e.target.value })}
                              className="w-full p-1 bg-transparent text-rose-700 font-medium focus:bg-white focus:outline-emerald-500 rounded"
                            />
                          </td>
                          <td className="p-1.5 border border-slate-300">
                            <textarea
                              rows={3}
                              value={row.organizationMethod}
                              onChange={(e) => updateRow({ organizationMethod: e.target.value })}
                              className="w-full p-1 bg-transparent text-rose-700 focus:bg-white focus:outline-emerald-500 rounded"
                            />
                          </td>
                          <td className="p-1.5 border border-slate-300">
                            <textarea
                              rows={2}
                              value={row.scheduleTiming}
                              onChange={(e) => updateRow({ scheduleTiming: e.target.value })}
                              className="w-full p-1 bg-transparent text-center text-rose-700 focus:bg-white focus:outline-emerald-500 rounded"
                            />
                          </td>
                          <td className="p-1.5 border border-slate-300">
                            <input
                              type="text"
                              value={row.englishCoTeacher}
                              onChange={(e) => updateRow({ englishCoTeacher: e.target.value })}
                              className="w-full p-1 bg-transparent text-center text-rose-700 font-medium focus:bg-white focus:outline-emerald-500 rounded"
                            />
                          </td>
                          <td className="p-1.5 border border-slate-300 space-y-1.5">
                            <textarea
                              rows={3}
                              value={row.deliverablesEvidence}
                              onChange={(e) => updateRow({ deliverablesEvidence: e.target.value })}
                              className="w-full p-1 bg-transparent text-rose-700 focus:bg-white focus:outline-emerald-500 rounded"
                            />
                            <div className="flex flex-wrap gap-1">
                              {[
                                { k: 'lessonPlan', label: 'KHBD' },
                                { k: 'powerPoint', label: 'Slide PP' },
                                { k: 'infographic', label: 'Info' },
                                { k: 'bilingualWorksheet', label: 'Phiếu' },
                              ].map((ev) => {
                                const checked = (row.evidenceStatus as any)?.[ev.k];
                                return (
                                  <button
                                    key={ev.k}
                                    type="button"
                                    onClick={() =>
                                      updateRow({
                                        evidenceStatus: {
                                          ...row.evidenceStatus,
                                          [ev.k]: !checked,
                                        },
                                      })
                                    }
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                                      checked
                                        ? 'bg-emerald-600 border-emerald-600 text-white'
                                        : 'bg-slate-100 border-slate-300 text-slate-600'
                                    }`}
                                  >
                                    {checked ? '✓ ' : ''}
                                    {ev.label}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                          <td className="p-1.5 border border-slate-300 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                handleSaveRegistry(
                                  regMeta,
                                  regRows.filter((r) => r.id !== row.id)
                                )
                              }
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Xóa dòng này"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* SAVED PACKAGES DRAWER */}
      {showSavedDrawer && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex justify-end"
          onClick={() => setShowSavedDrawer(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-white border-l border-slate-200 shadow-2xl flex flex-col"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Kho Bài Giảng Tiếng Anh Đã Lưu</h3>
                <p className="text-xs text-slate-500">Đồng bộ đám mây trên PC & Tivi 75 inch</p>
              </div>
              <button
                type="button"
                onClick={() => setShowSavedDrawer(false)}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {savedPackages.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Chưa có bộ bài giảng nào được lưu.
                </div>
              ) : (
                savedPackages.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setActivePackage(item);
                      setShowSavedDrawer(false);
                      setIsComposerOpen(false);
                    }}
                    className={`p-3.5 rounded-xl border cursor-pointer space-y-1 ${
                      activePackage.id === item.id
                        ? 'border-emerald-500 bg-emerald-50/50'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-bold text-sm text-slate-900">{item.titleEn}</div>
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.stopPropagation();
                          const next = await deleteEnglishPackage(teacherId, item.id);
                          setSavedPackages(next);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-xs text-slate-600">{item.titleVi}</div>
                    <div className="text-[11px] text-emerald-700 font-semibold">
                      {item.subject} · {item.grade} · Lớp {item.className}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* FULLSCREEN PRESENTATION OVERLAY */}
      {presentationOpen && (
        <EnglishSlidePresentation
          pkg={activePackage}
          initialSlideIndex={presentationStartIdx}
          hasExternalSidePanel={hasExternalSidePanel}
          onClose={() => setPresentationOpen(false)}
          onPackageUpdated={async (updated) => {
            setActivePackage((curr) => (curr.id === updated.id ? updated : curr));
            const saved = await saveEnglishPackage(teacherId, updated);
            setSavedPackages(saved);
          }}
          onExportPptx={() =>
            runExport(
              'pptx',
              () => exportEnglishPresentationToPptx(activePackage, teacher?.name),
              'Đã tải xuống file PowerPoint (.pptx)!'
            )
          }
        />
      )}

      {/* TERM SPOTLIGHT PRESENTATION MODAL */}
      <TermSpotlightModal
        isOpen={spotlightState !== null}
        items={spotlightState?.items || []}
        initialIndex={spotlightState?.index ?? 0}
        onClose={() => setSpotlightState(null)}
      />
    </div>
  );
};
