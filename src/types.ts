export type SubjectType = 'Toán học' | 'Vật lý' | 'Hóa học' | 'Sinh học' | 'Lịch sử' | 'Địa lý' | 'Ngữ văn' | 'Tiếng Anh' | 'Tin học' | 'Khác';

export interface SlideItem {
  id: string;
  title: string;
  subtitle?: string;
  content: string; // Markdown or structured bullet points
  keyTakeaway?: string;
  formula?: string;
  imageUrl?: string;
  image?: string;
  imageCaption?: string;
  notes?: string;
}

export interface QuizOption {
  key: string; // 'A' | 'B' | 'C' | 'D'
  text: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: QuizOption[];
  correctAnswer: string;
  explanation: string;
  timeLimit: number; // in seconds
  subject?: SubjectType;
  difficulty?: 'Dễ' | 'Trung bình' | 'Vận dụng cao' | 'Cơ bản' | 'Thông hiểu' | 'Vận dụng' | string;
  diagramType?: string;
  diagramData?: any;
  imageUrl?: string;
  imageCaption?: string;
  // Multi-part matrix exam support (Phần I, Phần II, Phần III, Phần IV theo chuẩn BGD&ĐT)
  partType?: 'part_1_choice' | 'part_2_true_false' | 'part_3_short_answer' | 'part_4_essay';
  partLabel?: string;
  subStatements?: Array<{
    id?: string;
    label?: string; // 'a', 'b', 'c', 'd'
    key?: string;
    statement?: string;
    text?: string;
    correct?: boolean; // true = Đúng, false = Sai
    isCorrect?: boolean;
  }>;
  shortAnswerKey?: string;
  essayRubric?: string;
  maxScore?: number;
}

export interface StudentSubmission {
  studentId: string;
  studentName: string;
  selectedOption: string;
  isCorrect: boolean;
  timeSpentSeconds: number;
  submittedAt: string;
}

export interface ActiveStudent {
  id: string;
  name: string;
  studentName?: string; // Tên hiển thị tương thích
  studentCode?: string; // Số báo danh / Mã học sinh
  joinedAt: string;
  avatarColor?: string;
  isFocusLocked?: boolean; // Thiết bị đang duy trì khóa màn hình / chế độ an toàn
  warningCount?: number; // Số lần vi phạm thoát toàn màn hình hoặc chuyển tab
  lastActiveAt?: string;
  submittedCount?: number;
}

export interface ExamSettings {
  isExamMode: boolean; // Bật / Tắt Chế độ phòng thi
  totalDurationMinutes: number; // Tổng thời gian làm bài (phút)
  startedAtTimestamp?: number | null; // Mốc thời gian bắt đầu (ms)
  endsAtTimestamp?: number | null; // Mốc thời gian kết thúc dự kiến (ms)
  isScreenLocked: boolean; // Yêu cầu khóa toàn màn hình & chặn chuyển tab
  isTeacherLocked: boolean; // Giáo viên tạm dừng hoặc khóa khẩn cấp màn hình học sinh
  allowReview: boolean; // Cho phép xem lại kết quả sau nộp
  isTimerRunning?: boolean; // Trạng thái đang đếm giờ
}

export interface RoomState {
  pin: string;
  title: string;
  activeQuestionIndex: number;
  isLive: boolean;
  startedAt: string;
  questions: QuizQuestion[];
  submissions: Record<string, StudentSubmission[]>; // questionId -> submissions
  activeStudents: ActiveStudent[];
  examSettings?: ExamSettings; // Cấu hình Chế độ phòng thi & đồng hồ tổng
}

export interface LessonDoc {
  id: string;
  title: string;
  subject: SubjectType;
  grade: string; // e.g. "Lớp 10", "Lớp 11", "Lớp 12"
  lastModified: string;
  syncedToCloud: boolean;
  author: string;
  ownerId?: string;
  teacherId?: string;
  rawText: string;
  slides: SlideItem[];
  quizzes: QuizQuestion[];
  fileUrl?: string; // Persistent URL to view/download file across devices
  localBlobUrl?: string; // In-memory session blob URL for zero-latency local presentation preview
  source?: 'cloud' | 'local';
  fileType?: 'pdf' | 'docx' | 'image' | 'xlsx' | 'xls' | 'pptx' | 'ppt' | 'text' | 'other';
  fileName?: string;
  fileSize?: string;
  extractedSummary?: ExtractedDocSummary;
  htmlContent?: string; // Rich HTML for Word .docx documents
  sheetData?: {
    sheetNames: string[];
    sheets: Record<string, any[][]>;
  };
  attachments?: Array<{
    name: string;
    size: string;
    type: string;
    url?: string;
  }>;
  storagePath?: string;
}

export type WhiteboardTool =
  | 'select'
  | 'pen'
  | 'calligraphy'
  | 'highlighter'
  | 'eraser'
  | 'laser'
  | 'line'
  | 'dashed_line'
  | 'arrow'
  | 'dashed_arrow'
  | 'rect'
  | 'rectangle'
  | 'quadrilateral'
  | 'square'
  | 'triangle'
  | 'right_triangle'
  | 'equilateral_triangle'
  | 'isosceles_triangle'
  | 'parallelogram'
  | 'rhombus'
  | 'trapezoid'
  | 'circle'
  | 'ellipse'
  | 'cube'
  | 'cuboid'
  | 'prism_tri'
  | 'pyramid_tri'
  | 'pyramid_quad'
  | 'cone'
  | 'cylinder'
  | 'revolution_cylinder'
  | 'sphere'
  | 'shape_curved_trapezoid_area'
  | 'shape_solid_revolution_volume'
  | 'func_linear'
  | 'func_quadratic_up'
  | 'func_quadratic_down'
  | 'func_cubic_2extrema_pos'
  | 'func_cubic_2extrema_neg'
  | 'func_cubic_noextrema_pos'
  | 'func_cubic_noextrema_neg'
  | 'func_cubic_inflection_pos'
  | 'func_cubic_inflection_neg'
  | 'func_biquadratic_3extrema_pos'
  | 'func_biquadratic_3extrema_neg'
  | 'func_biquadratic_1extremum_pos'
  | 'func_biquadratic_1extremum_neg'
  | 'func_rational_pos'
  | 'func_rational_neg'
  | 'func_rational_pos_right'
  | 'func_rational_neg_left'
  | 'func_frac21'
  | 'func_frac21_neg_slope'
  | 'func_frac21_noextrema_pos'
  | 'func_frac21_noextrema_neg'
  | 'func_exp_pos'
  | 'func_exp_neg'
  | 'func_log_pos'
  | 'func_log_neg'
  | 'func_custom_equation'
  | 'phys_oscillation'
  | 'phys_shm_displacement'
  | 'phys_shm_velocity'
  | 'phys_shm_acceleration'
  | 'phys_shm_energy'
  | 'phys_shm_damped'
  | 'phys_projectile'
  | 'phys_wave'
  | 'text';

export interface StrokePoint {
  x: number;
  y: number;
  pressure?: number;
  time?: number;
  width?: number;
}

export interface StrokeVertex {
  id?: string;
  name: string;
  x: number;
  y: number;
  role?: 'apex' | 'base' | 'top' | 'control' | 'radius' | 'endpoint';
}

export interface GeometryAuxiliary {
  id?: string;
  type:
    | 'altitude'
    | 'midpoint'
    | 'median'
    | 'angle_bisector'
    | 'centroid'
    | 'segment'
    | 'right_angle'
    | 'diameter'
    | 'circle_radius'
    | 'tangent';
  from?: string;
  to?: string;
  edgeStart?: string;
  edgeEnd?: string;
  at?: string;
  label?: string;
  dashed?: boolean;
  color?: string;
}

export interface GraphFunctionSeries {
  id: string;
  equation: string;
  color: string;
  visible?: boolean;
}

export type CalculusGraphMode = 'area' | 'solid_cross_section' | 'solid_revolution';
export type CrossSectionShapeType = 'square' | 'equilateral_triangle' | 'semicircle' | 'custom_area';

export interface CalculusGraphConfig {
  mode: CalculusGraphMode;
  fn1: string;
  fn2?: string;
  hasFn2?: boolean;
  crossSectionShape?: CrossSectionShapeType;
  a: number;
  b: number;
  aExpr?: string;
  bExpr?: string;
  sliceX?: number;
  curve1Color?: string;
  curve2Color?: string;
  fillColor?: string;
  hatchPattern?: boolean;
  title?: string;
}

export interface WhiteboardStroke {
  id: string;
  tool: WhiteboardTool;
  points: StrokePoint[];
  color: string;
  size: number;
  opacity?: number;
  rotation?: number; // 0 - 360 degrees
  centerX?: number;
  centerY?: number;
  scale?: number;
  text?: string;
  timestamp?: number;
  customVertices?: StrokeVertex[];
  showVertexLabels?: boolean;
  auxiliaries?: GeometryAuxiliary[];
  graphOffsetX?: number; // For pan feature on graphs
  graphOffsetY?: number; // For pan feature on graphs
  graphCenterX?: number;
  graphCenterY?: number;
  graphScale?: number;   // For zoom feature on graphs
  customEquation?: string; // Math/Physics formula entered by teacher (e.g. y = 2x^3 - 3x + 1)
  extraEquations?: GraphFunctionSeries[]; // Additional curves plotted on the same coordinate axes
  calculusConfig?: CalculusGraphConfig; // Custom integral area / solid cross-section / solid of revolution config
  calculusResultVisible?: boolean; // Toggle formatted KaTeX result on demand (hidden by default)
  calculusSimProgress?: number;    // 0..1 animation progress for solid of revolution simulation
  hatchPattern?: boolean;  // Tô sọc chéo cho hình thang cong
  fillColor?: string;      // Màu tô diện tích / thể tích
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant' | 'system';
  text: string;
  timestamp: string;
  extractedFromDoc?: boolean;
  quickAction?: {
    type: 'create_quiz' | 'show_slide' | 'insert_note';
    payload: any;
    label: string;
  };
}

export type TextScale = 'normal' | 'large' | 'huge'; // 100%, 125%, 150% font scale for 75" TV

export interface ConductRecord {
  id: string;
  type: 'violation' | 'reward';
  category: string;
  points: number; // e.g. -2 or +2
  week: string; // "Tuần 1", "Tuần 2"...
  date: string; // YYYY-MM-DD
  period: string; // "15 phút đầu giờ", "Tiết 1"...
  note?: string;
  recordedBy?: string;
  createdAt: string;
}

export interface SemesterScoreDetail {
  tx1?: number | null; // ĐĐGtx 1
  tx2?: number | null; // ĐĐGtx 2
  tx3?: number | null; // ĐĐGtx 3
  tx4?: number | null; // ĐĐGtx 4
  tx5?: number | null; // ĐĐGtx 5
  gk?: number | null;  // ĐĐGgk (Hệ số 2)
  ck?: number | null;  // ĐĐGck (Hệ số 3)
  dtb?: number | null; // Điểm trung bình môn học kỳ (DTBmhk)
  evaluation?: string; // Nhận xét: "Xuất Sắc", "Giỏi", "Khá", "Đạt", "Chưa Đạt"
}

export interface ClassStudent {
  id: string;
  code: string; // Mã học sinh, e.g. "HS1001"
  name: string;
  gender?: string; // "Nam" | "Nữ"
  birthDate?: string; // "15/08/2009"
  group?: string; // e.g. "Tổ 1", "Tổ 2"
  avatarColor?: string;

  // Chi tiết 2 phiếu điểm Học Kỳ 1 & Học Kỳ 2 chuẩn Bộ GD&ĐT
  hk1?: SemesterScoreDetail;
  hk2?: SemesterScoreDetail;
  finalYearAvg?: number | null; // Điểm TB Cả Năm (CN) = (HK1 + 2*HK2)/3
  yearEvaluation?: string; // Xếp loại Cả Năm

  // Các trường điểm phẳng tương thích và đồng bộ
  oralScore?: number | null; // Điểm kiểm tra miệng (0 - 10)
  test15mScore?: number | null; // Điểm 15 phút
  test1PeriodScore?: number | null; // Điểm 1 tiết / Giữa kỳ
  finalScore?: number | null; // Điểm cuối kỳ / Điểm thi
  quizScore?: number | null; // Điểm trắc nghiệm trực tiếp
  bonusPoints: number; // Tổng Điểm cộng/trừ thi đua
  conductRecords?: ConductRecord[]; // Lịch sử các lần cộng/trừ điểm thi đua
  notes?: string;
  isCalled?: boolean; // Đã được gọi phát biểu trong buổi học hôm nay chưa
  semester1Details?: Record<string, any>;
  customFields?: Record<string, string | number | null | undefined>; // Lưu trữ tất cả các cột mở rộng từ file Excel đã nhập
  [key: string]: any;
}

export interface ClassRoom {
  id: string;
  name: string; // "10A1", "10A2", "11B1", "12A3"
  grade: string; // "Lớp 10", "Lớp 11", "Lớp 12"
  academicYear: string; // "2026 - 2027"
  subject: SubjectType;
  students: ClassStudent[];
  customColumns?: string[]; // Danh sách các cột mở rộng được nhập từ file Excel hoặc tạo thêm
  updatedAt?: string;
}

export type Student = ClassStudent;
export type ClassroomGroup = ClassRoom;

export interface TeacherProfile {
  id: string;
  name: string;
  username?: string;
  password?: string;
  email: string;
  phone?: string;
  avatar?: string;
  role?: 'admin' | 'teacher';
  status?: 'pending' | 'approved' | 'locked';
  subject: SubjectType;
  school: string;
  classes: ClassRoom[];
  savedLessonIds?: string[];
  isGoogleAccount?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ExtractedKeyPoint {
  title: string;
  details: string;
  formula?: string;
  importance?: string;
}

export interface ExtractedDefinition {
  term: string;
  definition: string;
}

export type BlackboardBackground =
  | 'blackboard'
  | 'oli'
  | 'lined'
  | 'graph'
  | 'white'
  | 'slate'
  | 'navy'
  | 'wood';

export interface ExtractedDocSummary {
  summary: string;
  keyPoints: ExtractedKeyPoint[];
  definitions: ExtractedDefinition[];
  discussionQuestions: string[];
}

export type HomeworkAssignMode = 'class' | 'open_link';

export type OnlineExamAntiCheatMode = 'none' | 'shuffle_original' | 'variants_and_shuffle';

export interface OnlineExamVariant {
  id: string;
  code: string; // e.g., '101', '102', '103'
  label: string; // e.g., 'Mã đề 101'
  questions: QuizQuestion[];
}

export interface HomeworkRosterStudent {
  id: string;
  name: string;
  code?: string;
}

export interface HomeworkAssignment {
  id: string;
  code: string;
  title: string;
  subject: string;
  grade: string;
  teacherId: string;
  teacherName: string;
  mode: HomeworkAssignMode;
  classId?: string;
  className?: string;
  classRoster?: HomeworkRosterStudent[];
  questions: QuizQuestion[];
  durationMinutes: number; // 0 = không giới hạn thời gian
  allowRetake: boolean;
  showAnswersAfterSubmit: boolean;
  antiCheatMode?: OnlineExamAntiCheatMode;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  variantCount?: number;
  variants?: OnlineExamVariant[];
  dueDate?: string;
  note?: string;
  status: 'active' | 'closed';
  createdAt: string;
  updatedAt: string;
}

export interface HomeworkSubStatementResult {
  label: string;
  text: string;
  studentChoice: boolean | null;
  correctChoice: boolean;
  isCorrect: boolean;
}

export interface HomeworkQuestionDetail {
  questionId: string;
  questionIndex: number;
  partType: 'part_1_choice' | 'part_2_true_false' | 'part_3_short_answer' | 'part_4_essay';
  isCorrect: boolean;
  isPartiallyCorrect?: boolean;
  scoreEarned: number;
  maxScore: number;
  selectedDisplay: string;
  correctDisplay: string;
  subResults?: HomeworkSubStatementResult[];
  timeSpentSeconds: number;
  changeCount: number;
  answeredAt?: string;
}

export interface HomeworkActivityEvent {
  timestamp: string;
  elapsedSeconds: number;
  type: 'start' | 'view_question' | 'answer' | 'change_answer' | 'submit';
  questionIndex?: number;
  detail: string;
}

export interface HomeworkSubmission {
  id: string;
  assignmentId: string;
  studentAuthUid: string;
  studentRosterId?: string;
  studentName: string;
  studentClassName?: string;
  variantCode?: string;
  variantLabel?: string;
  shuffleSeed?: number;
  attemptNumber: number;
  answers: Record<string, any>;
  questionDetails: HomeworkQuestionDetail[];
  totalScore: number; // 0 - 10 scale
  correctCount: number;
  wrongCount: number;
  totalQuestions: number;
  startedAt: string;
  submittedAt: string;
  totalTimeSeconds: number;
  activityLog: HomeworkActivityEvent[];
}

export type CritiqueIssueType =
  | 'ok'
  | 'wrong_answer'
  | 'no_correct_option'
  | 'ambiguous';

export interface QuizCritiqueSuggestedPatch {
  question?: string;
  options?: QuizOption[];
  subStatements?: QuizQuestion['subStatements'];
  shortAnswerKey?: string;
  correctAnswer: string;
  explanation: string;
}

export interface QuizCritiqueItem {
  questionId: string;
  questionIndex: number;
  status: CritiqueIssueType;
  reason: string;
  reSolvedSteps: string;
  verifiedCorrectAnswer: string;
  suggestedPatch?: QuizCritiqueSuggestedPatch;
  applied?: boolean;
  dismissed?: boolean;
}

export interface TeachingMethodStep {
  stepNumber: number;
  title: string;
  actionGuide: string;
  formula?: string;
  keyNote?: string;
}

export interface TeachingMethodFormula {
  name: string;
  expression: string;
  condition?: string;
}

export interface TeachingMethodExampleStep {
  stepLabel: string;
  content: string;
  resultFormula?: string;
}

export interface TeachingMethodExample {
  title: string;
  problem: string;
  stepByStepSolution: TeachingMethodExampleStep[];
  finalAnswer: string;
  teacherTip?: string;
}

export interface TeachingMethodExercise {
  id: string;
  index: number;
  level: string;
  problem: string;
  hint?: string;
  solutionSteps: string;
  shortAnswer: string;
}

export interface TeachingMethodPlan {
  id: string;
  teacherId?: string;
  title: string;
  prompt: string;
  subject: string;
  grade: string;
  targetLevel: string;
  recognitionSigns: string;
  learningObjective: string;
  commonMistakes: string[];
  steps: TeachingMethodStep[];
  formulas: TeachingMethodFormula[];
  examples: TeachingMethodExample[];
  exercises: TeachingMethodExercise[];
  createdAt: string;
  updatedAt: string;
}

export interface BilingualVocabularyItem {
  term: string;
  ipa: string;
  partOfSpeech: string;
  vietnamese: string;
  exampleSentence: string;
  exampleSentenceVi?: string;
  mathNotation?: string;
}

export interface BilingualClassroomPhrase {
  stage: string;
  englishPhrase: string;
  vietnameseMeaning: string;
  pronunciationTip?: string;
}

export interface BilingualLessonPlanStage {
  stageName: string;
  durationMinutes: number;
  teacherActivityEn: string;
  studentActivityEn: string;
  vietnameseNote: string;
  boardOrSlideContent?: string;
}

export interface EnglishSlideVisualSpec {
  visualType:
    | 'distribution_chart'
    | 'bar_comparison'
    | 'concept_diagram'
    | 'formula_spotlight'
    | 'process_flow';
  captionEn: string;
  captionVi: string;
  items?: Array<{ label: string; value?: number; note?: string }>;
  highlightFormula?: string;
}

export interface EnglishTeachingSlide {
  slideNumber: number;
  slideTitleEn: string;
  slideTitleVi?: string;
  slideSubtitleEn?: string;
  bulletPointsEn: string[];
  bulletPointsVi?: string[];
  keyFormulaLatex?: string;
  teacherScriptEn: string;
  vietnameseNotes: string;
  visualSpec?: EnglishSlideVisualSpec;
}

export interface BilingualWorksheetTask {
  id: string;
  partLabel: string;
  promptEn: string;
  promptVi: string;
  guidedHintVi?: string;
  sampleAnswerEn: string;
}

export interface BilingualInfographicBlock {
  headingEn: string;
  headingVi: string;
  keyFormulaLatex?: string;
  points: Array<{ en: string; vi: string }>;
  accentTone?: 'emerald' | 'indigo' | 'amber' | 'sky';
}

export interface EnglishInteractiveExercise {
  id: string;
  index: number;
  type: 'mcq' | 'short_answer';
  difficulty: string;
  questionEn: string;
  questionVi?: string;
  optionsEn?: Array<{ key: string; text: string }>;
  optionsVi?: Array<{ key: string; text: string }>;
  correctAnswer: string;
  explanationEn: string;
  explanationVi: string;
}

export type EnglishTeachingLevel = 'level_1' | 'level_2' | 'level_3';

export interface EnglishTeachingPackage {
  id: string;
  teacherId?: string;
  titleEn: string;
  titleVi: string;
  subject: string;
  subjectEn: string;
  grade: string;
  topicPrompt: string;
  englishRatio: string;
  teachingLevel?: EnglishTeachingLevel;
  suggestedEnglishTerms?: string[];
  className: string;
  studentCount: number;
  englishCoTeacher: string;
  scheduleTiming: string;
  organizationMode: string;
  objectivesEn: string[];
  objectivesVi: string[];
  vocabulary: BilingualVocabularyItem[];
  classroomPhrases: BilingualClassroomPhrase[];
  lessonPlanStages: BilingualLessonPlanStage[];
  slides: EnglishTeachingSlide[];
  worksheetTasks: BilingualWorksheetTask[];
  infographic: {
    headlineEn: string;
    headlineVi: string;
    bigIdeaEn: string;
    bigIdeaVi: string;
    blocks: BilingualInfographicBlock[];
    visualChartTitleEn: string;
    visualChartData: Array<{ label: string; value: number; note?: string }>;
  };
  interactiveExercises: EnglishInteractiveExercise[];
  createdAt: string;
  updatedAt: string;
}

export interface EnglishRegistrationMeta {
  title: string;
  subtitle: string;
  planReference: string;
  schoolOrDepartment: string;
}

export interface EnglishRegistrationRow {
  id: string;
  teacherName: string;
  subjectActivity: string;
  className: string;
  studentCount: string;
  topicLesson: string;
  organizationMethod: string;
  scheduleTiming: string;
  englishCoTeacher: string;
  deliverablesEvidence: string;
  linkedPackageId?: string;
  evidenceStatus: {
    lessonPlan: boolean;
    powerPoint: boolean;
    infographic: boolean;
    bilingualWorksheet: boolean;
  };
  updatedAt: string;
}

