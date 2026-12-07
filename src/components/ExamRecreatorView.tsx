import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  FileCheck,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Crop,
  Trash2,
  Edit3,
  Check,
  X,
  Tv,
  Sparkles,
  Play,
  Send,
  Save,
  ZoomIn,
  Eye,
  EyeOff,
  RotateCcw,
  Plus,
  ScanSearch,
} from 'lucide-react';
import { SubjectType } from '../types';
import { QuizRichContentRenderer } from './QuizRichContentRenderer';
import { MathFormulaRenderer } from './MathFormulaRenderer';
import {
  recreateExamFromUploadedFiles,
  cropFigureFromPageDataUrl,
  RecreatedExamResult,
  RecreatedExamQuestion,
  RecreateProgressInfo,
} from '../utils/examRecreator';

interface ExamRecreatorViewProps {
  defaultSubject: SubjectType | string;
  apiKey?: string;
  isExportingDocx?: boolean;
  onSyncQuestionsToCreator: (questions: RecreatedExamQuestion[], examTitle: string, subject: string) => void;
  onPresentQuestions: (questions: RecreatedExamQuestion[], examTitle: string, subject: string) => void;
  onDeployQuestionsToLive: (questions: RecreatedExamQuestion[], examTitle: string, subject: string) => void;
  onAssignHomework: (questions: RecreatedExamQuestion[], examTitle: string) => void;
  onOpenSaveQuiz: (questions: RecreatedExamQuestion[], examTitle: string, subject: string) => void;
  onExportWordDocx: (questions: RecreatedExamQuestion[], examTitle: string, subject: string) => void;
}

const SUBJECT_OPTIONS: string[] = [
  'Tự động nhận diện',
  'Toán học',
  'Vật lý',
  'Hóa học',
  'Sinh học',
  'Tiếng Anh',
  'Ngữ văn',
  'Lịch sử',
  'Địa lý',
  'Tin học',
  'Khác',
];

export const ExamRecreatorView: React.FC<ExamRecreatorViewProps> = ({
  defaultSubject,
  apiKey,
  isExportingDocx = false,
  onSyncQuestionsToCreator,
  onPresentQuestions,
  onDeployQuestionsToLive,
  onAssignHomework,
  onOpenSaveQuiz,
  onExportWordDocx,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceImageInputRef = useRef<HTMLInputElement>(null);

  const [subjectHint, setSubjectHint] = useState<string>('Tự động nhận diện');
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<RecreateProgressInfo>({ percent: 0, stageLabel: '' });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadedFileNames, setUploadedFileNames] = useState<string[]>([]);

  const [result, setResult] = useState<RecreatedExamResult | null>(null);
  const [examTitle, setExamTitle] = useState<string>('');
  const [questions, setQuestions] = useState<RecreatedExamQuestion[]>([]);
  const [showAnswers, setShowAnswers] = useState<boolean>(true);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [editDraftText, setEditDraftText] = useState<string>('');
  const [editDraftAnswer, setEditDraftAnswer] = useState<string>('');
  const [editDraftCaption, setEditDraftCaption] = useState<string>('');
  const [replaceTargetQuestionId, setReplaceTargetQuestionId] = useState<string | null>(null);

  // Image zoom lightbox
  const [zoomImageUrl, setZoomImageUrl] = useState<string | null>(null);

  // Interactive Manual Cropper Modal (for PDF pages & photos)
  const [cropModalQuestionId, setCropModalQuestionId] = useState<string | null>(null);
  const [cropPageIndex, setCropPageIndex] = useState<number>(0);
  const [dragStartNorm, setDragStartNorm] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrentNorm, setDragCurrentNorm] = useState<{ x: number; y: number } | null>(null);
  const [selectedCropBox, setSelectedCropBox] = useState<[number, number, number, number] | null>(null);
  const [isApplyingCrop, setIsApplyingCrop] = useState(false);
  const cropImgRef = useRef<HTMLImageElement>(null);

  const startProcessingFiles = async (fileList: FileList | File[] | null) => {
    if (!fileList) return;
    const files = Array.from(fileList).filter((f) => {
      const n = f.name.toLowerCase();
      return (
        n.endsWith('.docx') ||
        n.endsWith('.doc') ||
        n.endsWith('.pdf') ||
        f.type.startsWith('image/') ||
        /\.(png|jpe?g|webp|gif|bmp)$/i.test(n)
      );
    });

    if (files.length === 0) {
      setErrorMsg('Định dạng tệp không được hỗ trợ. Vui lòng chọn tệp Word (.docx, .doc), PDF (.pdf) hoặc Ảnh (.png, .jpg).');
      return;
    }

    setUploadedFileNames(files.map((f) => f.name));
    setErrorMsg(null);
    setIsProcessing(true);
    setProgress({ percent: 8, stageLabel: 'Đang khởi tạo bộ bóc tách đề thi nguyên bản...' });

    try {
      const effectiveSubject =
        subjectHint === 'Tự động nhận diện' ? defaultSubject || 'Toán học' : subjectHint;
      const recreated = await recreateExamFromUploadedFiles({
        files,
        defaultSubject: effectiveSubject,
        apiKey,
        onProgress: setProgress,
      });

      if (!recreated.questions || recreated.questions.length === 0) {
        throw new Error(
          'Không tìm thấy câu hỏi nào trong tài liệu. Hãy kiểm tra xem tệp có bị mờ hoặc bị khóa bảo mật không.'
        );
      }

      setResult(recreated);
      setExamTitle(recreated.examTitle);
      setQuestions(recreated.questions);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Đã xảy ra lỗi khi tái tạo đề. Vui lòng thử lại.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setQuestions([]);
    setExamTitle('');
    setUploadedFileNames([]);
    setErrorMsg(null);
    setProgress({ percent: 0, stageLabel: '' });
  };

  const handleDeleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const handleRemoveQuestionImage = (id: string) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === id
          ? {
              ...q,
              imageUrl: undefined,
              imageCaption: undefined,
              diagramType: q.diagramType === 'image' ? undefined : q.diagramType,
              diagramData: q.diagramType === 'image' ? undefined : q.diagramData,
            }
          : q
      )
    );
  };

  const openInlineEdit = (q: RecreatedExamQuestion) => {
    setEditingQuestionId(q.id);
    setEditDraftText(q.question || '');
    setEditDraftAnswer(q.partType === 'part_3_short_answer' ? q.shortAnswerKey || q.correctAnswer || '' : q.correctAnswer || '');
    setEditDraftCaption(q.imageCaption || '');
  };

  const saveInlineEdit = (id: string) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        const updatedAnswer = editDraftAnswer.trim();
        return {
          ...q,
          question: editDraftText.trim() || q.question,
          imageCaption: editDraftCaption.trim() || undefined,
          ...(q.imageUrl
            ? {
                diagramType: 'image',
                diagramData: { imageUrl: q.imageUrl, caption: editDraftCaption.trim() || '' },
              }
            : {}),
          ...(q.partType === 'part_3_short_answer'
            ? { shortAnswerKey: updatedAnswer || q.shortAnswerKey, correctAnswer: updatedAnswer || q.correctAnswer }
            : { correctAnswer: updatedAnswer || q.correctAnswer }),
        };
      })
    );
    setEditingQuestionId(null);
  };

  const handleTriggerReplaceImage = (questionId: string) => {
    setReplaceTargetQuestionId(questionId);
    replaceImageInputRef.current?.click();
  };

  const handleReplaceImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !replaceTargetQuestionId) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      setQuestions((prev) =>
        prev.map((q) =>
          q.id === replaceTargetQuestionId
            ? {
                ...q,
                imageUrl: dataUrl,
                diagramType: 'image',
                diagramData: { imageUrl: dataUrl, caption: q.imageCaption || '' },
              }
            : q
        )
      );
      setReplaceTargetQuestionId(null);
    };
    reader.readAsDataURL(file);
  };

  // Manual Crop Modal handlers
  const openManualCropModal = (q: RecreatedExamQuestion) => {
    if (!result?.sourcePages?.length) return;
    const defaultPageIdx =
      typeof q.sourcePageIndex === 'number' &&
      q.sourcePageIndex >= 0 &&
      q.sourcePageIndex < result.sourcePages.length
        ? q.sourcePageIndex
        : 0;
    setCropModalQuestionId(q.id);
    setCropPageIndex(defaultPageIdx);
    setSelectedCropBox(q.figureBox || null);
    setDragStartNorm(null);
    setDragCurrentNorm(null);
  };

  const getNormalizedPointerCoords = (e: React.PointerEvent<HTMLDivElement>): { x: number; y: number } | null => {
    const imgEl = cropImgRef.current;
    if (!imgEl) return null;
    const rect = imgEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.max(0, Math.min(1000, Math.round(((e.clientX - rect.left) / rect.width) * 1000)));
    const y = Math.max(0, Math.min(1000, Math.round(((e.clientY - rect.top) / rect.height) * 1000)));
    return { x, y };
  };

  const handleCropPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = getNormalizedPointerCoords(e);
    if (!pt) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragStartNorm(pt);
    setDragCurrentNorm(pt);
    setSelectedCropBox(null);
  };

  const handleCropPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartNorm) return;
    const pt = getNormalizedPointerCoords(e);
    if (!pt) return;
    setDragCurrentNorm(pt);
  };

  const handleCropPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartNorm || !dragCurrentNorm) {
      setDragStartNorm(null);
      return;
    }
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const xmin = Math.min(dragStartNorm.x, dragCurrentNorm.x);
    const xmax = Math.max(dragStartNorm.x, dragCurrentNorm.x);
    const ymin = Math.min(dragStartNorm.y, dragCurrentNorm.y);
    const ymax = Math.max(dragStartNorm.y, dragCurrentNorm.y);
    setDragStartNorm(null);
    setDragCurrentNorm(null);
    if (xmax - xmin >= 18 && ymax - ymin >= 18) {
      setSelectedCropBox([ymin, xmin, ymax, xmax]);
    }
  };

  const activeSelectionBox: [number, number, number, number] | null = dragStartNorm && dragCurrentNorm
    ? [
        Math.min(dragStartNorm.y, dragCurrentNorm.y),
        Math.min(dragStartNorm.x, dragCurrentNorm.x),
        Math.max(dragStartNorm.y, dragCurrentNorm.y),
        Math.max(dragStartNorm.x, dragCurrentNorm.x),
      ]
    : selectedCropBox;

  const handleApplyManualCrop = async () => {
    if (!cropModalQuestionId || !selectedCropBox || !result?.sourcePages?.[cropPageIndex]) return;
    setIsApplyingCrop(true);
    try {
      const pageDataUrl = result.sourcePages[cropPageIndex].dataUrl;
      const croppedUrl = await cropFigureFromPageDataUrl(pageDataUrl, selectedCropBox, 4);
      if (croppedUrl) {
        setQuestions((prev) =>
          prev.map((q) =>
            q.id === cropModalQuestionId
              ? {
                  ...q,
                  sourcePageIndex: cropPageIndex,
                  figureBox: selectedCropBox,
                  imageUrl: croppedUrl,
                  diagramType: 'image',
                  diagramData: { imageUrl: croppedUrl, caption: q.imageCaption || '' },
                }
              : q
          )
        );
      }
      setCropModalQuestionId(null);
    } finally {
      setIsApplyingCrop(false);
    }
  };

  const figuresCount = questions.filter((q) => Boolean(q.imageUrl || q.diagramData?.imageUrl)).length;
  const resolvedSubject = result?.subject || (subjectHint === 'Tự động nhận diện' ? String(defaultSubject || 'Toán học') : subjectHint);

  return (
    <div className="flex-1 overflow-y-auto bg-slate-50 p-3 sm:p-5 lg:p-6">
      {/* Hidden Input for Replacing Single Question Figure */}
      <input
        ref={replaceImageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleReplaceImageFileChange}
      />

      {/* Hidden Main Upload Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".docx,.doc,.pdf,image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          startProcessingFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <div className="max-w-6xl mx-auto space-y-5">
        {/* UPLOAD / HERO SECTION (when no exam is loaded yet) */}
        {!result && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-5 sm:p-7 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-100 text-violet-800 text-xs font-extrabold border border-violet-200">
                  <ScanSearch className="w-3.5 h-3.5" />
                  <span>TÁI TẠO ĐỀ NGUYÊN BẢN TỪ FILE GỐC</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                  Tải lên file Word, PDF hoặc Ảnh chụp để tái tạo y như đề gốc
                </h2>
                <p className="text-sm text-slate-600">
                  Bảo toàn 100% lời văn, công thức toán học LaTeX, thứ tự A/B/C/D và đặc biệt <strong className="text-slate-900">bóc tách giữ nguyên hình ảnh minh họa</strong> của từng câu.
                </p>
              </div>

              <div className="flex flex-col gap-1.5 shrink-0 min-w-[200px]">
                <label className="text-xs font-bold text-slate-600">Môn học gợi ý</label>
                <select
                  value={subjectHint}
                  onChange={(e) => setSubjectHint(e.target.value)}
                  disabled={isProcessing}
                  className="h-10 px-3 rounded-xl border border-slate-300 bg-slate-50 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  {SUBJECT_OPTIONS.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Drag & Drop Upload Box */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!isProcessing) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (!isProcessing) startProcessingFiles(e.dataTransfer.files);
              }}
              onClick={() => !isProcessing && fileInputRef.current?.click()}
              className={`relative rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center transition-all cursor-pointer select-none ${
                isProcessing
                  ? 'border-violet-300 bg-violet-50/50 cursor-wait'
                  : isDragging
                  ? 'border-violet-600 bg-violet-50 scale-[1.005]'
                  : 'border-slate-300 hover:border-violet-500 hover:bg-violet-50/30 bg-slate-50/60'
              }`}
            >
              {isProcessing ? (
                <div className="max-w-lg mx-auto space-y-4">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-violet-600 text-white flex items-center justify-center shadow-lg">
                    <Loader2 className="w-8 h-8 animate-spin" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-base sm:text-lg font-black text-slate-900">
                      {progress.stageLabel || 'Đang phân tích và tái tạo đề thi...'}
                    </div>
                    {uploadedFileNames.length > 0 && (
                      <div className="text-xs font-semibold text-slate-500 truncate">
                        Tệp: {uploadedFileNames.join(', ')}
                      </div>
                    )}
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-violet-600 to-indigo-600 transition-all duration-300"
                      style={{ width: `${Math.max(8, progress.percent)}%` }}
                    />
                  </div>
                  <div className="text-xs font-extrabold text-violet-700">{progress.percent}%</div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
                    <UploadCloud className="w-8 h-8" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-lg font-black text-slate-900">
                      Kéo thả tệp đề thi vào đây hoặc bấm để chọn tệp
                    </div>
                    <div className="text-sm text-slate-600">
                      Hỗ trợ chọn 1 tệp Word/PDF hoặc chọn nhiều ảnh trang đề cùng lúc
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-black shadow-md">
                    <Plus className="w-4 h-4" />
                    <span>Chọn file Word / PDF / Ảnh đề thi</span>
                  </div>
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="text-sm font-semibold">{errorMsg}</div>
              </div>
            )}

            {/* Format Capabilities Guide */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-1.5">
                <div className="flex items-center gap-2 font-black text-blue-900 text-sm">
                  <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>File Word (.docx / .doc)</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Đọc trực tiếp cấu trúc XML của Word, chuyển công thức OMML/MathType sang LaTeX và <strong>bóc nguyên ảnh nhúng</strong> (đồ thị, hình học, WMF/PNG) gắn đúng câu hỏi.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200/80 space-y-1.5">
                <div className="flex items-center gap-2 font-black text-rose-900 text-sm">
                  <FileCheck className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>File PDF (.pdf - cả PDF scan)</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Kết xuất từng trang nét cao, kết hợp đọc chữ + AI Vision <strong>định vị khung tọa độ hình minh họa để cắt ảnh gốc</strong> (hỗ trợ kéo cắt chỉnh lại theo ý giáo viên).
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-1.5">
                <div className="flex items-center gap-2 font-black text-emerald-900 text-sm">
                  <ImageIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Ảnh chụp đề (.png, .jpg)</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Chọn 1 hoặc nhiều ảnh trang đề thi. Hệ thống số hóa toàn bộ chữ, công thức và tự động tách ảnh minh họa riêng cho từng câu hỏi.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* RECONSTRUCTED RESULT WORKSPACE */}
        {result && (
          <div className="space-y-4">
            {/* Top Summary & Actions Card */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Đã tái tạo {questions.length} câu</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-violet-100 text-violet-800 text-xs font-extrabold">
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>{figuresCount} hình minh họa gốc</span>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold">
                      {result.extractionMethod === 'docx_xml'
                        ? 'Nguồn: Word XML + Media'
                        : result.extractionMethod === 'pdf_vision_hybrid'
                        ? `Nguồn: PDF (${result.stats.pageCount} trang)`
                        : result.extractionMethod === 'image_vision'
                        ? `Nguồn: Ảnh (${result.stats.pageCount} ảnh)`
                        : 'Nguồn: Word (.doc)'}
                    </span>
                  </div>

                  <input
                    type="text"
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    placeholder="Tên đề thi tái tạo..."
                    className="w-full text-lg sm:text-xl font-black text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-violet-500 focus:outline-none py-0.5"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowAnswers((v) => !v)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    {showAnswers ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    <span>{showAnswers ? 'Ẩn đáp án' : 'Hiện đáp án'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Tải tệp khác</span>
                  </button>
                </div>
              </div>

              {/* Action Buttons Bar */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onPresentQuestions(questions, examTitle, resolvedSubject)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 whitespace-nowrap"
                >
                  <Tv className="w-4 h-4 shrink-0" />
                  <span>Trình Chiếu Ngay</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSyncQuestionsToCreator(questions, examTitle, resolvedSubject)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Đưa Vào Soạn Đề AI</span>
                </button>

                <button
                  type="button"
                  onClick={() => onDeployQuestionsToLive(questions, examTitle, resolvedSubject)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 whitespace-nowrap"
                >
                  <Play className="w-4 h-4 shrink-0" />
                  <span>Phát Phòng Thi</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAssignHomework(questions, examTitle)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5 shrink-0" />
                  <span>Giao Đề Online</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenSaveQuiz(questions, examTitle, resolvedSubject)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5 shrink-0" />
                  <span>Lưu Kho Đề</span>
                </button>

                <button
                  type="button"
                  disabled={isExportingDocx}
                  onClick={() => onExportWordDocx(questions, examTitle, resolvedSubject)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-50 whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span>{isExportingDocx ? 'Đang xuất...' : 'Xuất Word (.docx)'}</span>
                </button>
              </div>
            </div>

            {/* Reconstructed Questions List */}
            <div className="space-y-4">
              {questions.map((q, idx) => {
                const isEditing = editingQuestionId === q.id;
                const hasImg = Boolean(q.imageUrl || q.diagramData?.imageUrl);
                const imgUrl = q.imageUrl || q.diagramData?.imageUrl || '';
                const isTf = q.partType === 'part_2_true_false' || (q.subStatements && q.subStatements.length > 0);
                const isShort = !isTf && (q.partType === 'part_3_short_answer' || Boolean(q.shortAnswerKey));
                const isEssay = !isTf && !isShort && (q.partType === 'part_4_essay' || Boolean(q.essayRubric));

                return (
                  <div
                    key={q.id}
                    className="bg-white rounded-3xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-4"
                  >
                    {/* Question Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-xl bg-indigo-600 text-white text-xs font-black">
                          Câu {q.questionNumber || idx + 1}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold">
                          {isTf
                            ? 'Đúng / Sai'
                            : isShort
                            ? 'Trả lời ngắn'
                            : isEssay
                            ? 'Tự luận'
                            : 'Trắc nghiệm'}
                        </span>
                        {hasImg && (
                          <span className="px-2.5 py-1 rounded-lg bg-violet-100 text-violet-800 text-xs font-bold flex items-center gap-1">
                            <ImageIcon className="w-3 h-3" />
                            <span>Có hình minh họa gốc</span>
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {result.sourcePages.length > 0 && (
                          <button
                            type="button"
                            onClick={() => openManualCropModal(q)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            title="Khoanh vùng cắt lại hình minh họa trực tiếp từ trang PDF/Ảnh gốc"
                          >
                            <Crop className="w-3.5 h-3.5" />
                            <span>{hasImg ? 'Cắt lại hình' : '+ Cắt hình từ trang gốc'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleTriggerReplaceImage(q.id)}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          title="Tải ảnh riêng từ máy tính cho câu hỏi này"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>{hasImg ? 'Đổi ảnh' : '+ Thêm ảnh'}</span>
                        </button>

                        {hasImg && (
                          <>
                            <button
                              type="button"
                              onClick={() => setZoomImageUrl(imgUrl)}
                              className="min-h-[34px] px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                              title="Phóng to hình minh họa"
                            >
                              <ZoomIn className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveQuestionImage(q.id)}
                              className="min-h-[34px] px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold flex items-center gap-1 cursor-pointer"
                              title="Xóa hình khỏi câu hỏi"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => (isEditing ? saveInlineEdit(q.id) : openInlineEdit(q))}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                            isEditing
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                          }`}
                        >
                          {isEditing ? <Check className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
                          <span>{isEditing ? 'Lưu sửa' : 'Sửa'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(q.id)}
                          className="min-h-[34px] p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="Xóa câu hỏi"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Question Stem + Extracted Authentic Image */}
                    {isEditing ? (
                      <div className="space-y-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-600">Nội dung câu hỏi (hỗ trợ LaTeX $...$)</label>
                          <textarea
                            rows={3}
                            value={editDraftText}
                            onChange={(e) => setEditDraftText(e.target.value)}
                            className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-600">Đáp án đúng</label>
                            <input
                              type="text"
                              value={editDraftAnswer}
                              onChange={(e) => setEditDraftAnswer(e.target.value)}
                              className="w-full h-9 px-3 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-600">Chú thích hình (nếu có)</label>
                            <input
                              type="text"
                              value={editDraftCaption}
                              onChange={(e) => setEditDraftCaption(e.target.value)}
                              placeholder="Ví dụ: Đồ thị hàm số y = f(x)"
                              className="w-full h-9 px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div onClick={() => hasImg && setZoomImageUrl(imgUrl)} className={hasImg ? 'cursor-zoom-in' : ''}>
                        <QuizRichContentRenderer
                          content={q.question}
                          diagramType={q.diagramType}
                          diagramData={q.diagramData}
                          imageUrl={q.imageUrl}
                          imageCaption={q.imageCaption}
                          textClassName="text-base sm:text-lg font-bold text-slate-900 leading-relaxed"
                        />
                      </div>
                    )}

                    {/* Options / True-False / Short Answer */}
                    {isTf ? (
                      <div className="space-y-2">
                        {(q.subStatements || []).map((sub, sIdx) => {
                          const label = sub.label || sub.key || ['a', 'b', 'c', 'd'][sIdx] || `${sIdx + 1}`;
                          const text = sub.statement || sub.text || '';
                          const isTrue = typeof sub.correct === 'boolean' ? sub.correct : Boolean(sub.isCorrect);
                          return (
                            <div
                              key={sIdx}
                              className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
                            >
                              <div className="flex items-start gap-2.5 flex-1">
                                <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-800 font-black text-xs flex items-center justify-center shrink-0">
                                  {label})
                                </span>
                                <div className="text-sm sm:text-base font-semibold text-slate-800">
                                  <MathFormulaRenderer content={text} />
                                </div>
                              </div>
                              {showAnswers && (
                                <span
                                  className={`px-2.5 py-1 rounded-lg text-xs font-black shrink-0 ${
                                    isTrue
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-rose-100 text-rose-800'
                                  }`}
                                >
                                  {isTrue ? 'Đúng' : 'Sai'}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : isShort ? (
                      showAnswers && (
                        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm font-bold text-emerald-900">
                          Đáp số đúng: <MathFormulaRenderer content={q.shortAnswerKey || q.correctAnswer || ''} />
                        </div>
                      )
                    ) : isEssay ? (
                      showAnswers && (q.essayRubric || q.explanation) && (
                        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-slate-800">
                          <span className="font-bold text-amber-900">Hướng dẫn giải: </span>
                          <MathFormulaRenderer content={q.essayRubric || q.explanation || ''} />
                        </div>
                      )
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {(q.options || []).map((opt, oIdx) => {
                          const key = (opt.key || String.fromCharCode(65 + oIdx)).toUpperCase();
                          const isCorrect = showAnswers && key === String(q.correctAnswer || '').toUpperCase();
                          return (
                            <div
                              key={key}
                              className={`p-3 rounded-2xl border flex items-start gap-2.5 ${
                                isCorrect
                                  ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                                  : 'bg-slate-50 border-slate-200 text-slate-800'
                              }`}
                            >
                              <span
                                className={`w-7 h-7 rounded-xl font-black text-xs flex items-center justify-center shrink-0 ${
                                  isCorrect
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-white border border-slate-300 text-slate-700'
                                }`}
                              >
                                {key}
                              </span>
                              <div className="text-sm sm:text-base font-semibold pt-0.5">
                                <MathFormulaRenderer content={opt.text || ''} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Explanation Footer */}
                    {showAnswers && q.explanation && !isEssay && (
                      <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-200/70 text-xs sm:text-sm text-slate-700">
                        <span className="font-extrabold text-indigo-900">Lời giải gợi ý: </span>
                        <MathFormulaRenderer content={q.explanation} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* LIGHTBOX MODAL FOR EXTRACTED FIGURE */}
      {zoomImageUrl && (
        <div
          className="fixed inset-0 z-[9998] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setZoomImageUrl(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] bg-white rounded-3xl p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomImageUrl(null)}
              className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-slate-900 text-white hover:bg-rose-600 flex items-center justify-center shadow-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={zoomImageUrl}
              alt="Xem chi tiết hình minh họa"
              className="max-h-[82vh] max-w-full object-contain rounded-xl"
            />
          </div>
        </div>
      )}

      {/* MANUAL INTERACTIVE FIGURE CROPPER MODAL (FOR PDF / IMAGE PAGES) */}
      {cropModalQuestionId && result?.sourcePages && result.sourcePages.length > 0 && (
        <div className="fixed inset-0 z-[9997] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-3xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            {/* Modal Header */}
            <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div>
                <h3 className="text-base sm:text-lg font-black flex items-center gap-2">
                  <Crop className="w-5 h-5 text-violet-400" />
                  <span>Khoanh vùng cắt hình minh họa từ trang đề gốc</span>
                </h3>
                <p className="text-xs text-slate-300">
                  Kéo chuột (hoặc vuốt tay trên màn hình cảm ứng) tạo khung bao quanh hình vẽ cần tách cho câu hỏi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCropModalQuestionId(null)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Đóng</span>
              </button>
            </div>

            {/* Page Selector Tabs */}
            {result.sourcePages.length > 1 && (
              <div className="px-5 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center gap-2 overflow-x-auto shrink-0">
                <span className="text-xs font-bold text-slate-600 shrink-0">Chọn trang gốc:</span>
                {result.sourcePages.map((pg, idx) => (
                  <button
                    key={pg.pageIndex}
                    type="button"
                    onClick={() => {
                      setCropPageIndex(idx);
                      setSelectedCropBox(null);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                      cropPageIndex === idx
                        ? 'bg-violet-600 text-white shadow-sm'
                        : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {pg.label}
                  </button>
                ))}
              </div>
            )}

            {/* Interactive Canvas Area */}
            <div className="flex-1 overflow-auto bg-slate-800 p-4 flex items-start justify-center">
              <div
                onPointerDown={handleCropPointerDown}
                onPointerMove={handleCropPointerMove}
                onPointerUp={handleCropPointerUp}
                className="relative inline-block select-none touch-none cursor-crosshair shadow-2xl"
              >
                <img
                  ref={cropImgRef}
                  src={result.sourcePages[cropPageIndex]?.dataUrl}
                  alt={result.sourcePages[cropPageIndex]?.label || 'Trang đề gốc'}
                  draggable={false}
                  className="max-w-full max-h-[65vh] w-auto h-auto block rounded-lg pointer-events-none"
                />

                {activeSelectionBox && (
                  <div
                    className="absolute border-2 border-violet-500 bg-violet-500/20 shadow-[0_0_0_9999px_rgba(15,23,42,0.45)] pointer-events-none"
                    style={{
                      top: `${activeSelectionBox[0] / 10}%`,
                      left: `${activeSelectionBox[1] / 10}%`,
                      height: `${(activeSelectionBox[2] - activeSelectionBox[0]) / 10}%`,
                      width: `${(activeSelectionBox[3] - activeSelectionBox[1]) / 10}%`,
                    }}
                  />
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="text-xs font-semibold text-slate-600">
                {selectedCropBox
                  ? `Đã chọn vùng cắt (${Math.round((selectedCropBox[3] - selectedCropBox[1]) / 10)}% × ${Math.round((selectedCropBox[2] - selectedCropBox[0]) / 10)}%)`
                  : 'Chưa chọn vùng cắt mới — kéo một khung chữ nhật trên trang đề phía trên.'}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCropModalQuestionId(null)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={!selectedCropBox || isApplyingCrop}
                  onClick={handleApplyManualCrop}
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-45 text-white text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer"
                >
                  {isApplyingCrop ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>Áp dụng hình đã cắt</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
