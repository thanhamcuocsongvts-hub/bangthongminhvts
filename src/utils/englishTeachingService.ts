import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  EnglishInteractiveExercise,
  EnglishRegistrationMeta,
  EnglishRegistrationRow,
  EnglishTeachingPackage,
} from '../types';
import { safeSetDoc, getDocServerFirst } from './firebaseSafe';
import { getGeminiApiKey } from './geminiClient';
import { normalizeAllMathInText } from './mathNormalization';
import { normalizeTeacherOwnerId } from './teacherPrivacy';

const PKG_STORAGE_PREFIX = 'smartboard_english_teaching_pkgs_v1_';
const REG_STORAGE_PREFIX = 'smartboard_english_teaching_reg_v1_';
const META_STORAGE_PREFIX = 'smartboard_english_teaching_meta_v1_';

export const DEFAULT_ORGANIZATION_TEXT =
  'Soạn giảng bằng tiếng Anh có ghi chú Tiếng Việt, phiếu học tập song ngữ, có hình ảnh minh họa, có bài tập tương tác bằng tiếng Anh (có giải thích tiếng Việt khi cần thiết)';

export const DEFAULT_DELIVERABLES_TEXT =
  'Kế hoạch bài dạy (có lồng ghép Tiếng Anh), bài giảng PP (chủ yếu tiếng Anh), infographic, phiếu học tập song ngữ.';

export const DEFAULT_REGISTRATION_META: EnglishRegistrationMeta = {
  title: 'BIỂU ĐĂNG KÝ',
  subtitle: 'Dạy học một số môn học và nội dung giáo dục có sử dụng tiếng Anh năm học 2026 - 2027',
  planReference: '(Kèm theo Kế hoạch số 35/THPTVTS ngày 17/11/2026 của Sở Giáo dục và Đào tạo)',
  schoolOrDepartment: 'Trường THPT — Tổ Chuyên Môn',
};

function getPkgStorageKey(teacherId?: string | null): string {
  return `${PKG_STORAGE_PREFIX}${normalizeTeacherOwnerId(teacherId)}`;
}

function getRegStorageKey(teacherId?: string | null): string {
  return `${REG_STORAGE_PREFIX}${normalizeTeacherOwnerId(teacherId)}`;
}

function getMetaStorageKey(teacherId?: string | null): string {
  return `${META_STORAGE_PREFIX}${normalizeTeacherOwnerId(teacherId)}`;
}

function getPackagesDocRef(teacherId?: string | null) {
  const ownerId = normalizeTeacherOwnerId(teacherId);
  return doc(db, 'global_store', `english_teaching_packages_${ownerId}`);
}

function getRegistryDocRef(teacherId?: string | null) {
  const ownerId = normalizeTeacherOwnerId(teacherId);
  return doc(db, 'global_store', `english_teaching_registry_${ownerId}`);
}

export function normalizeEnglishTeachingPackage(raw: any): EnglishTeachingPackage {
  const norm = (v: any) => (v === null || v === undefined ? '' : normalizeAllMathInText(String(v)));
  const now = new Date().toISOString();

  return {
    id: String(raw?.id || `eng_pkg_${Date.now()}`),
    teacherId: raw?.teacherId ? String(raw.teacherId) : undefined,
    titleEn: norm(raw?.titleEn || 'Bilingual Subject Lesson'),
    titleVi: norm(raw?.titleVi || 'Bài giảng song ngữ'),
    subject: String(raw?.subject || 'Toán học'),
    subjectEn: String(raw?.subjectEn || 'Mathematics'),
    grade: String(raw?.grade || 'Lớp 12'),
    topicPrompt: norm(raw?.topicPrompt || ''),
    englishRatio: String(
      raw?.englishRatio || 'Mức 1 · Song ngữ hỗ trợ (20%–30% EN): Tiếng Việt chuẩn + Phụ đề EN & Glossary'
    ),
    teachingLevel:
      raw?.teachingLevel === 'level_2' || raw?.teachingLevel === 'level_3'
        ? raw.teachingLevel
        : 'level_1',
    suggestedEnglishTerms: Array.isArray(raw?.suggestedEnglishTerms)
      ? raw.suggestedEnglishTerms.map((x: any) => String(x || '').trim()).filter(Boolean)
      : [],
    className: String(raw?.className || '12A1'),
    studentCount: Number(raw?.studentCount) || 45,
    englishCoTeacher: String(raw?.englishCoTeacher || ''),
    scheduleTiming: String(raw?.scheduleTiming || '1 bài/học kỳ 1, tuần 17, tiết 51'),
    organizationMode: String(raw?.organizationMode || DEFAULT_ORGANIZATION_TEXT),
    objectivesEn: Array.isArray(raw?.objectivesEn) ? raw.objectivesEn.map(norm).filter(Boolean) : [],
    objectivesVi: Array.isArray(raw?.objectivesVi) ? raw.objectivesVi.map(norm).filter(Boolean) : [],
    vocabulary: Array.isArray(raw?.vocabulary)
      ? raw.vocabulary.map((v: any) => ({
          term: String(v?.term || ''),
          ipa: String(v?.ipa || ''),
          partOfSpeech: String(v?.partOfSpeech || 'noun'),
          vietnamese: String(v?.vietnamese || ''),
          exampleSentence: norm(v?.exampleSentence || ''),
          exampleSentenceVi: v?.exampleSentenceVi ? norm(v.exampleSentenceVi) : undefined,
          mathNotation: v?.mathNotation ? norm(v.mathNotation) : undefined,
        }))
      : [],
    classroomPhrases: Array.isArray(raw?.classroomPhrases)
      ? raw.classroomPhrases.map((p: any) => ({
          stage: String(p?.stage || 'Classroom'),
          englishPhrase: norm(p?.englishPhrase || ''),
          vietnameseMeaning: String(p?.vietnameseMeaning || ''),
          pronunciationTip: p?.pronunciationTip ? String(p.pronunciationTip) : undefined,
        }))
      : [],
    lessonPlanStages: Array.isArray(raw?.lessonPlanStages)
      ? raw.lessonPlanStages.map((s: any, i: number) => ({
          stageName: String(s?.stageName || `Stage ${i + 1}`),
          durationMinutes: Number(s?.durationMinutes) || 10,
          teacherActivityEn: norm(s?.teacherActivityEn || ''),
          studentActivityEn: norm(s?.studentActivityEn || ''),
          vietnameseNote: norm(s?.vietnameseNote || ''),
          boardOrSlideContent: s?.boardOrSlideContent ? norm(s.boardOrSlideContent) : undefined,
        }))
      : [],
    slides: Array.isArray(raw?.slides)
      ? raw.slides.map((sl: any, i: number) => ({
          slideNumber: Number(sl?.slideNumber) || i + 1,
          slideTitleEn: norm(sl?.slideTitleEn || `Slide ${i + 1}`),
          slideTitleVi: sl?.slideTitleVi ? norm(sl.slideTitleVi) : undefined,
          slideSubtitleEn: sl?.slideSubtitleEn ? norm(sl.slideSubtitleEn) : undefined,
          bulletPointsEn: Array.isArray(sl?.bulletPointsEn) ? sl.bulletPointsEn.map(norm).filter(Boolean) : [],
          bulletPointsVi: Array.isArray(sl?.bulletPointsVi) ? sl.bulletPointsVi.map(norm).filter(Boolean) : [],
          keyFormulaLatex: sl?.keyFormulaLatex ? norm(sl.keyFormulaLatex) : undefined,
          teacherScriptEn: norm(sl?.teacherScriptEn || ''),
          vietnameseNotes: norm(sl?.vietnameseNotes || ''),
          visualSpec: sl?.visualSpec
            ? {
                visualType: sl.visualSpec.visualType || 'concept_diagram',
                captionEn: norm(sl.visualSpec.captionEn || ''),
                captionVi: norm(sl.visualSpec.captionVi || ''),
                highlightFormula: sl.visualSpec.highlightFormula ? norm(sl.visualSpec.highlightFormula) : undefined,
                items: Array.isArray(sl.visualSpec.items)
                  ? sl.visualSpec.items.map((it: any) => ({
                      label: norm(it?.label || ''),
                      value: typeof it?.value === 'number' ? it.value : Number(it?.value) || undefined,
                      note: it?.note ? norm(it.note) : undefined,
                    }))
                  : [],
              }
            : undefined,
        }))
      : [],
    worksheetTasks: Array.isArray(raw?.worksheetTasks)
      ? raw.worksheetTasks.map((w: any, i: number) => ({
          id: String(w?.id || `ws_${Date.now()}_${i + 1}`),
          partLabel: String(w?.partLabel || `Part ${String.fromCharCode(65 + i)}`),
          promptEn: norm(w?.promptEn || ''),
          promptVi: norm(w?.promptVi || ''),
          guidedHintVi: w?.guidedHintVi ? norm(w.guidedHintVi) : undefined,
          sampleAnswerEn: norm(w?.sampleAnswerEn || ''),
        }))
      : [],
    infographic: {
      headlineEn: norm(raw?.infographic?.headlineEn || raw?.titleEn || ''),
      headlineVi: norm(raw?.infographic?.headlineVi || raw?.titleVi || ''),
      bigIdeaEn: norm(raw?.infographic?.bigIdeaEn || ''),
      bigIdeaVi: norm(raw?.infographic?.bigIdeaVi || ''),
      visualChartTitleEn: norm(raw?.infographic?.visualChartTitleEn || 'Key Data Overview'),
      visualChartData: Array.isArray(raw?.infographic?.visualChartData)
        ? raw.infographic.visualChartData.map((d: any) => ({
            label: String(d?.label || ''),
            value: Number(d?.value) || 0,
            note: d?.note ? String(d.note) : undefined,
          }))
        : [],
      blocks: Array.isArray(raw?.infographic?.blocks)
        ? raw.infographic.blocks.map((b: any, bi: number) => ({
            headingEn: norm(b?.headingEn || `Section ${bi + 1}`),
            headingVi: norm(b?.headingVi || ''),
            keyFormulaLatex: b?.keyFormulaLatex ? norm(b.keyFormulaLatex) : undefined,
            accentTone: b?.accentTone || (['emerald', 'indigo', 'amber', 'sky'][bi % 4] as any),
            points: Array.isArray(b?.points)
              ? b.points.map((pt: any) => ({
                  en: norm(pt?.en || ''),
                  vi: norm(pt?.vi || ''),
                }))
              : [],
          }))
        : [],
    },
    interactiveExercises: Array.isArray(raw?.interactiveExercises)
      ? raw.interactiveExercises.map((ex: any, i: number) => ({
          id: String(ex?.id || `eng_ex_${Date.now()}_${i + 1}`),
          index: Number(ex?.index) || i + 1,
          type: ex?.type === 'short_answer' ? 'short_answer' : 'mcq',
          difficulty: String(ex?.difficulty || 'Core'),
          questionEn: norm(ex?.questionEn || ''),
          questionVi: ex?.questionVi ? norm(ex.questionVi) : undefined,
          optionsEn: Array.isArray(ex?.optionsEn)
            ? ex.optionsEn.map((o: any, oi: number) => ({
                key: String(o?.key || String.fromCharCode(65 + oi)).toUpperCase(),
                text: norm(o?.text || ''),
              }))
            : undefined,
          optionsVi: Array.isArray(ex?.optionsVi)
            ? ex.optionsVi.map((o: any, oi: number) => ({
                key: String(o?.key || String.fromCharCode(65 + oi)).toUpperCase(),
                text: norm(o?.text || ''),
              }))
            : undefined,
          correctAnswer: String(ex?.correctAnswer || 'A').trim(),
          explanationEn: norm(ex?.explanationEn || ''),
          explanationVi: norm(ex?.explanationVi || ''),
        }))
      : [],
    createdAt: String(raw?.createdAt || now),
    updatedAt: String(raw?.updatedAt || now),
  };
}

export function createSampleDispersionPackage(teacherName?: string): EnglishTeachingPackage {
  const now = new Date().toISOString();
  return normalizeEnglishTeachingPackage({
    id: 'sample_dispersion_grouped_data_2026',
    titleEn: 'Measures of Dispersion for Grouped Data',
    titleVi: 'Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm',
    subject: 'Toán học',
    subjectEn: 'Mathematics',
    grade: 'Lớp 12',
    topicPrompt: 'Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm (SGK Kết nối tri thức - Chương III)',
    englishRatio: 'Mức 1 · Song ngữ hỗ trợ (20%–30% EN): Tiếng Việt chuẩn + Phụ đề EN & Glossary',
    teachingLevel: 'level_1',
    suggestedEnglishTerms: ['Grouped Data', 'Range', 'Interquartile Range', 'Variance', 'Standard Deviation', 'Midpoint', 'Square root'],
    className: '12A1',
    studentCount: 46,
    englishCoTeacher: 'Lương Thị Minh Thy',
    scheduleTiming: '1 bài/học kỳ 1, tuần 17, tiết 51',
    organizationMode: DEFAULT_ORGANIZATION_TEXT,
    objectivesEn: [
      'Define and calculate Range ($R$), Interquartile Range ($\\Delta_Q$), Variance ($s^2$), and Standard Deviation ($s$) for grouped data.',
      'Interpret how spread out a dataset is and compare consistency across real-life distributions in English.',
    ],
    objectivesVi: [
      'Phát biểu và tính được khoảng biến thiên ($R$), khoảng tứ phân vị ($\\Delta_Q$), phương sai ($s^2$) và độ lệch chuẩn ($s$) của mẫu số liệu ghép nhóm.',
      'Giải thích được ý nghĩa mức độ phân tán và trình bày được bằng thuật ngữ Toán tiếng Anh.',
    ],
    vocabulary: [
      {
        term: 'Grouped Data',
        ipa: '/ɡruːpt ˈdeɪtə/',
        partOfSpeech: 'noun phrase',
        vietnamese: 'Mẫu số liệu ghép nhóm',
        exampleSentence: 'We organize 46 students’ test scores into grouped data intervals.',
        exampleSentenceVi: 'Chúng ta sắp xếp điểm kiểm tra của 46 học sinh vào các khoảng số liệu ghép nhóm.',
        mathNotation: '$[a_i; a_{i+1})$',
      },
      {
        term: 'Range',
        ipa: '/reɪndʒ/',
        partOfSpeech: 'noun',
        vietnamese: 'Khoảng biến thiên',
        exampleSentence: 'The range equals the upper bound of the last group minus the lower bound of the first group.',
        exampleSentenceVi: 'Khoảng biến thiên bằng đầu mút trên của nhóm cuối trừ đầu mút dưới của nhóm đầu.',
        mathNotation: '$R = a_{k+1} - a_1$',
      },
      {
        term: 'Interquartile Range (IQR)',
        ipa: '/ˌɪntərˈkwɔːrtaɪl reɪndʒ/',
        partOfSpeech: 'noun phrase',
        vietnamese: 'Khoảng tứ phân vị',
        exampleSentence: 'The interquartile range measures the spread of the middle 50% of the data.',
        exampleSentenceVi: 'Khoảng tứ phân vị đo độ trải rộng của 50% số liệu ở chính giữa.',
        mathNotation: '$\\Delta_Q = Q_3 - Q_1$',
      },
      {
        term: 'Variance',
        ipa: '/ˈveriəns/',
        partOfSpeech: 'noun',
        vietnamese: 'Phương sai',
        exampleSentence: 'A smaller variance shows that data values cluster closely around the mean.',
        exampleSentenceVi: 'Phương sai càng nhỏ cho thấy các giá trị dữ liệu tập trung càng sát quanh số trung bình.',
        mathNotation: '$s^2$',
      },
      {
        term: 'Standard Deviation',
        ipa: '/ˈstændərd ˌdiːviˈeɪʃn/',
        partOfSpeech: 'noun phrase',
        vietnamese: 'Độ lệch chuẩn',
        exampleSentence: 'Standard deviation is the square root of the variance and shares the same unit as the data.',
        exampleSentenceVi: 'Độ lệch chuẩn là căn bậc hai của phương sai và có cùng đơn vị với dữ liệu.',
        mathNotation: '$s = \\sqrt{s^2}$',
      },
      {
        term: 'Midpoint',
        ipa: '/ˈmɪdpɔɪnt/',
        partOfSpeech: 'noun',
        vietnamese: 'Giá trị đại diện của nhóm',
        exampleSentence: 'Use the midpoint $c_i$ of each class interval to estimate the sample mean.',
        exampleSentenceVi: 'Dùng giá trị đại diện $c_i$ của mỗi khoảng nhóm để ước lượng số trung bình mẫu.',
        mathNotation: '$c_i = \\frac{a_i + a_{i+1}}{2}$',
      },
      {
        term: 'Sample Mean',
        ipa: '/ˈsæmpəl miːn/',
        partOfSpeech: 'noun phrase',
        vietnamese: 'Số trung bình mẫu',
        exampleSentence: 'Compute the sample mean $\\bar{x}$ before finding the variance.',
        exampleSentenceVi: 'Tính số trung bình mẫu $\\bar{x}$ trước khi tìm phương sai.',
        mathNotation: '$\\bar{x}$',
      },
      {
        term: 'Cumulative Frequency',
        ipa: '/ˈkjuːmjələtɪv ˈfriːkwənsi/',
        partOfSpeech: 'noun phrase',
        vietnamese: 'Tần số tích lũy',
        exampleSentence: 'We use cumulative frequency to locate the quartile group.',
        exampleSentenceVi: 'Ta sử dụng tần số tích lũy để xác định nhóm chứa tứ phân vị.',
        mathNotation: '$cf$',
      },
    ],
    classroomPhrases: [
      {
        stage: 'Warm-up',
        englishPhrase: 'Good morning, class! Look at the two temperature charts — which city has more consistent weather?',
        vietnameseMeaning: 'Chào cả lớp! Hãy nhìn hai biểu đồ nhiệt độ — thành phố nào có thời tiết ổn định hơn?',
        pronunciationTip: 'Nhấn mạnh từ "consistent" (/kənˈsɪstənt/ - ổn định)',
      },
      {
        stage: 'Presentation',
        englishPhrase: 'First, let us find the midpoint of each interval before computing the variance.',
        vietnameseMeaning: 'Đầu tiên, chúng ta hãy tìm giá trị đại diện của mỗi nhóm trước khi tính phương sai.',
        pronunciationTip: 'Tách rõ "midpoint" và "interval"',
      },
      {
        stage: 'Checking Understanding',
        englishPhrase: 'Which measure is more resistant to extreme outliers: the Range or the IQR?',
        vietnameseMeaning: 'Đại lượng nào ít bị ảnh hưởng bởi giá trị ngoại lai hơn: Khoảng biến thiên hay Khoảng tứ phân vị?',
      },
      {
        stage: 'Guided Practice',
        englishPhrase: 'Work in pairs on your bilingual worksheet for 4 minutes and check the units of standard deviation.',
        vietnameseMeaning: 'Làm việc theo cặp trên phiếu học tập song ngữ trong 4 phút và kiểm tra đơn vị của độ lệch chuẩn.',
      },
      {
        stage: 'Wrap-up',
        englishPhrase: 'Remember: a smaller standard deviation means greater stability and less risk!',
        vietnameseMeaning: 'Ghi nhớ: độ lệch chuẩn càng nhỏ thì mức độ ổn định càng cao và ít rủi ro hơn!',
      },
    ],
    lessonPlanStages: [
      {
        stageName: '1. Warm-up & Hook (Khởi động)',
        durationMinutes: 6,
        teacherActivityEn:
          'Show grouped daily study-time bar charts for Class 12A1 and 12A8. Ask students why two classes with the same mean ($\\bar{x} = 2.5$ hours) can have very different distributions.',
        studentActivityEn: 'Observe the visual chart, answer in short English phrases ("more spread out", "more consistent").',
        vietnameseNote:
          'GV dùng câu hỏi gợi mở Tiếng Anh chậm rãi, giải thích nhanh bằng Tiếng Việt khái niệm "đồng đều / phân tán" để mọi HS nắm bắt.',
        boardOrSlideContent: 'Key question: Same Mean $\\bar{x}$, Different Spread — How do we measure spread?',
      },
      {
        stageName: '2. Knowledge Discovery (Hình thành kiến thức)',
        durationMinutes: 16,
        teacherActivityEn:
          'Present Range ($R = a_{k+1} - a_1$), Quartiles ($Q_1, Q_3$), IQR ($\\Delta_Q = Q_3 - Q_1$), Variance ($s^2$), and Standard Deviation ($s = \\sqrt{s^2}$) via English slides with bilingual callouts.',
        studentActivityEn: 'Take notes of English math terms, practice pronouncing "Variance" and "Standard Deviation", fill in Part A & B of the bilingual worksheet.',
        vietnameseNote:
          'Nhắc HS phân biệt công thức phương sai mẫu số liệu ghép nhóm (dùng $c_i$ làm giá trị đại diện) và nhấn mạnh đơn vị của $s$ trùng đơn vị số liệu.',
        boardOrSlideContent: '$R = a_{k+1} - a_1$; $\\Delta_Q = Q_3 - Q_1$; $s^2 = \\frac{1}{n}\\sum n_i(c_i - \\bar{x})^2$',
      },
      {
        stageName: '3. Guided Practice (Luyện tập theo nhóm)',
        durationMinutes: 14,
        teacherActivityEn:
          'Guide students through a grouped frequency table of 46 students’ math practice scores; demonstrate Casio fx-580VN X verification and English interpretation.',
        studentActivityEn: 'Compute $\\bar{x}$, $s^2$, $s$ in pairs on Part C of the bilingual worksheet and explain their result in English.',
        vietnameseNote:
          'Hỗ trợ HS bấm máy tính Casio fx-580VN X chế độ Thống kê 1-Variable (bật Tần số Frequency: On). Giải thích bằng Tiếng Việt cho nhóm yếu hơn.',
      },
      {
        stageName: '4. Interactive Quiz & Wrap-up (Củng cố & Đánh giá)',
        durationMinutes: 9,
        teacherActivityEn:
          'Launch the 4-question Interactive English Quiz; toggle Vietnamese explanations when needed and summarize with the Bilingual Infographic.',
        studentActivityEn: 'Submit answers interactively and reflect on key takeaways using today’s English glossary.',
        vietnameseNote: `GV ${teacherName || 'bộ môn'} tổng kết phiếu học tập song ngữ và giao bài về nhà.`,
      },
    ],
    slides: [
      {
        slideNumber: 1,
        slideTitleEn: 'Measures of Dispersion for Grouped Data',
        slideTitleVi: 'Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm',
        slideSubtitleEn: 'Grade 12 Mathematics (SGK Kết nối tri thức • Chapter III)',
        bulletPointsEn: [
          'Core Question: Why is the Mean ($\\bar{x}$) not enough to describe a dataset?',
          'Key Goal: Measure how spread out or consistent grouped data really is.',
          'Core Toolkit: Range ($R$), Interquartile Range ($\\Delta_Q$), Variance ($s^2$), Standard Deviation ($s$).',
        ],
        bulletPointsVi: [
          'Vấn đề mở đầu: Tại sao chỉ biết Số trung bình ($\\bar{x}$) là chưa đủ để mô tả một mẫu số liệu?',
          'Mục tiêu trọng tâm: Đo mức độ phân tán hay tính ổn định (đồng đều) của dữ liệu ghép nhóm.',
          'Bộ công cụ cốt lõi: Khoảng biến thiên ($R$), Khoảng tứ phân vị ($\\Delta_Q$), Phương sai ($s^2$), Độ lệch chuẩn ($s$).',
        ],
        keyFormulaLatex: '$\\text{Same Mean } \\bar{x} \\;\\neq\\; \\text{Same Consistency!}$',
        teacherScriptEn:
          'Welcome everyone! Today we explore Measures of Dispersion for Grouped Data. Even when two groups share the same average, their spread can be completely different.',
        vietnameseNotes:
          'Giới thiệu chủ đề bài học (Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm - SGK Kết nối tri thức) và đặt vấn đề tại sao hai mẫu có cùng số trung bình vẫn có độ ổn định khác nhau.',
        visualSpec: {
          visualType: 'distribution_chart',
          captionEn: 'Daily Study Time of 46 Students in Class 12A1 (hours/day)',
          captionVi: 'Biểu đồ phân bố thời gian tự học của 46 HS lớp 12A1',
          items: [
            { label: '[0; 1)', value: 4, note: '4 HS' },
            { label: '[1; 2)', value: 12, note: '12 HS' },
            { label: '[2; 3)', value: 18, note: '18 HS' },
            { label: '[3; 4)', value: 9, note: '9 HS' },
            { label: '[4; 5)', value: 3, note: '3 HS' },
          ],
        },
      },
      {
        slideNumber: 2,
        slideTitleEn: '1. Range ($R$) & Interquartile Range ($\\Delta_Q$)',
        slideTitleVi: '1. Khoảng biến thiên ($R$) và Khoảng tứ phân vị ($\\Delta_Q$)',
        slideSubtitleEn: 'Simple Boundary Spread vs. Robust Middle-50% Spread',
        bulletPointsEn: [
          'Range ($R$): Difference between the upper bound of the last non-empty class and lower bound of the first class.',
          'Quartile ($Q_p$): Uses cumulative frequency ($cf$) to split ordered data into quarters.',
          'Interquartile Range ($\\Delta_Q$): Focuses on the central 50% of data — resistant to outliers!',
        ],
        bulletPointsVi: [
          'Khoảng biến thiên ($R$): Hiệu giữa đầu mút phải của nhóm cuối cùng và đầu mút trái của nhóm đầu tiên có tần số khác 0.',
          'Tứ phân vị ($Q_p$): Sử dụng tần số tích lũy ($cf$) để chia mẫu số liệu đã sắp xếp thành 4 phần bằng nhau.',
          'Khoảng tứ phân vị ($\\Delta_Q$): Đo độ phân tán của 50% số liệu ở giữa nên không bị ảnh hưởng bởi giá trị bất thường!',
        ],
        keyFormulaLatex: '$R = a_{k+1} - a_1 \\quad\\text{and}\\quad \\Delta_Q = Q_3 - Q_1$',
        teacherScriptEn:
          'Notice how Range only looks at the two extreme endpoints, whereas the Interquartile Range ignores extreme outliers by focusing on the middle fifty percent.',
        vietnameseNotes:
          'Lưu ý HS: Khoảng biến thiên R dễ bị ảnh hưởng bởi giá trị bất thường, còn khoảng tứ phân vị ΔQ phản ánh độ phân tán của 50% số liệu ở giữa nên ổn định hơn.',
        visualSpec: {
          visualType: 'formula_spotlight',
          captionEn: 'Quartile Formula inside Interval $[u_m; u_{m+1})$',
          captionVi: 'Công thức xác định tứ phân vị $Q_p$ ($p=1,2,3$)',
          highlightFormula: '$Q_p = u_m + \\frac{\\frac{p \\cdot n}{4} - C}{n_m} \\cdot (u_{m+1} - u_m)$',
          items: [
            { label: 'Q1 (25%)', value: 25, note: 'Lower quartile' },
            { label: 'Q2 (50%)', value: 50, note: 'Median Me' },
            { label: 'Q3 (75%)', value: 75, note: 'Upper quartile' },
          ],
        },
      },
      {
        slideNumber: 3,
        slideTitleEn: '2. Variance ($s^2$) & Standard Deviation ($s$)',
        slideTitleVi: '2. Phương sai ($s^2$) và Độ lệch chuẩn ($s$)',
        slideSubtitleEn: 'Measuring Average Squared & Root Deviation Around the Mean',
        bulletPointsEn: [
          'Step 1: Find the midpoint $c_i = \\frac{a_i + a_{i+1}}{2}$ for each class interval.',
          'Step 2: Compute the sample mean $\\bar{x} = \\frac{1}{n}\\sum_{i=1}^{k} n_i c_i$.',
          'Step 3: Compute Variance ($s^2$) and take its square root for Standard Deviation ($s$).',
        ],
        bulletPointsVi: [
          'Bước 1: Tìm giá trị đại diện $c_i = \\frac{a_i + a_{i+1}}{2}$ của mỗi nhóm số liệu.',
          'Bước 2: Tính số trung bình cộng của mẫu số liệu ghép nhóm $\\bar{x} = \\frac{1}{n}\\sum_{i=1}^{k} n_i c_i$.',
          'Bước 3: Tính Phương sai ($s^2$) rồi lấy căn bậc hai số học để thu được Độ lệch chuẩn ($s$).',
        ],
        keyFormulaLatex: '$s^2 = \\frac{1}{n}\\sum_{i=1}^{k} n_i(c_i - \\bar{x})^2 \\quad\\Longleftrightarrow\\quad s = \\sqrt{s^2}$',
        teacherScriptEn:
          'Since grouped data hides individual exact numbers, we represent each interval by its midpoint c-sub-i. Taking the square root brings standard deviation back to the original unit.',
        vietnameseNotes:
          'Giải thích rõ: Phương sai có đơn vị bình phương, nên lấy căn bậc hai để thu được Độ lệch chuẩn s cùng đơn vị đo với mẫu số liệu ban đầu.',
        visualSpec: {
          visualType: 'process_flow',
          captionEn: '3-Step Computation Pipeline',
          captionVi: 'Quy trình 3 bước tính Phương sai & Độ lệch chuẩn',
          items: [
            { label: 'Step 1: Midpoints c_i', note: '(a_i + a_{i+1})/2' },
            { label: 'Step 2: Mean x̄', note: 'Σ(n_i · c_i) / n' },
            { label: 'Step 3: s² & s', note: 's = √(s²)' },
          ],
        },
      },
      {
        slideNumber: 4,
        slideTitleEn: '3. Worked Example: Class 12A1 Daily Study Hours',
        slideTitleVi: '3. Ví dụ minh họa: Thời gian tự học hàng ngày của lớp 12A1',
        slideSubtitleEn: 'Applying Midpoints & Frequency Table ($n = 46$)',
        bulletPointsEn: [
          'Intervals: $[0;1), [1;2), [2;3), [3;4), [4;5)$ with frequencies $4, 12, 18, 9, 3$.',
          'Midpoints $c_i$: $0.5;\\; 1.5;\\; 2.5;\\; 3.5;\\; 4.5$.',
          'Sample Mean $\\bar{x} = \\frac{4(0.5)+12(1.5)+18(2.5)+9(3.5)+3(4.5)}{46} = \\frac{110}{46} \\approx 2.39\\text{ h}$.',
        ],
        bulletPointsVi: [
          'Các nhóm khoảng thời gian $[0;1), [1;2), [2;3), [3;4), [4;5)$ với tần số tương ứng là $4, 12, 18, 9, 3$.',
          'Giá trị đại diện từng nhóm $c_i$: $0.5;\\; 1.5;\\; 2.5;\\; 3.5;\\; 4.5$.',
          'Số trung bình $\\bar{x} = \\frac{4(0.5)+12(1.5)+18(2.5)+9(3.5)+3(4.5)}{46} = \\frac{110}{46} \\approx 2.39$ giờ.',
        ],
        keyFormulaLatex: '$R = 5 - 0 = 5\\text{ h} \\quad\\text{and}\\quad s \\approx 0.99\\text{ h}$',
        teacherScriptEn:
          'Let us walk through our actual class size of 46 students. First multiply each midpoint by its frequency, divide by 46 to get the mean 2.39 hours, then calculate variance.',
        vietnameseNotes:
          'Hướng dẫn HS kiểm tra nhanh trên máy tính Casio fx-580VN X (Menu 6 -> 1 -> Nhập cột x = c_i và Freq = n_i -> OPTN 3 -> xem σ_x).',
        visualSpec: {
          visualType: 'bar_comparison',
          captionEn: 'Frequency ($n_i$) Across Midpoints $c_i$',
          captionVi: 'Tần số $n_i$ tại các giá trị đại diện $c_i$',
          items: [
            { label: 'c=0.5', value: 4 },
            { label: 'c=1.5', value: 12 },
            { label: 'c=2.5', value: 18 },
            { label: 'c=3.5', value: 9 },
            { label: 'c=4.5', value: 3 },
          ],
        },
      },
      {
        slideNumber: 5,
        slideTitleEn: '4. Interpreting & Comparing Two Classes',
        slideTitleVi: '4. Ý nghĩa thực tiễn & So sánh hai tập dữ liệu',
        slideSubtitleEn: 'Practical Meaning of Dispersion in Real Life',
        bulletPointsEn: [
          'Smaller Dispersion ($s, \\Delta_Q$): Data points cluster tightly around the mean and are MORE CONSISTENT.',
          'Larger Dispersion ($s, R$): Data points are widely scattered and MORE VARIABLE.',
          'Real-life Applications: Used in Finance (investment risk), Education (score stability), and Quality Control.',
        ],
        bulletPointsVi: [
          'Độ phân tán nhỏ ($s, \\Delta_Q$ nhỏ): Dữ liệu tập trung quanh giá trị trung bình, ĐỒNG ĐỀU và ỔN ĐỊNH HƠN.',
          'Độ phân tán lớn ($s, R$ lớn): Dữ liệu phân tán rộng và BIẾN ĐỘNG MẠNH HƠN.',
          'Ứng dụng thực tiễn: Dùng trong Tài chính (rủi ro đầu tư), Giáo dục (độ đồng đều điểm số) và Kiểm soát chất lượng.',
        ],
        keyFormulaLatex: '$s_A < s_B \\;\\Longrightarrow\\; \\text{Group A is more stable than Group B}$',
        teacherScriptEn:
          'Whenever you compare two factories, two athletes, or two classes with equal averages, the one with smaller standard deviation is more reliable and consistent.',
        vietnameseNotes:
          'Lưu ý HS khi làm bài tự luận hoặc trắc nghiệm thực tế: s càng nhỏ => kết quả càng đồng đều / ổn định / ít rủi ro.',
        visualSpec: {
          visualType: 'bar_comparison',
          captionEn: 'Consistency Comparison: Standard Deviation ($s$)',
          captionVi: 'So sánh độ ổn định: 12A1 (s = 0.99) ổn định hơn 12A8 (s = 1.42)',
          items: [
            { label: '12A1 (s)', value: 99, note: '0.99 h (More stable)' },
            { label: '12A8 (s)', value: 142, note: '1.42 h (More spread)' },
          ],
        },
      },
      {
        slideNumber: 6,
        slideTitleEn: 'Summary & Exit Check',
        slideTitleVi: 'Tổng kết kiến thức & Kiểm tra nhanh',
        slideSubtitleEn: 'Quick Checklist Before Interactive Practice',
        bulletPointsEn: [
          'Range ($R$): Fast boundary spread ($a_{k+1} - a_1$).',
          'IQR ($\\Delta_Q = Q_3 - Q_1$): Best when data contains extreme values.',
          'Variance ($s^2$) & Standard Deviation ($s$): Most precise measure around the mean $\\bar{x}$.',
        ],
        bulletPointsVi: [
          'Khoảng biến thiên ($R$): Tính nhanh độ chênh lệch hai đầu mút ($a_{k+1} - a_1$).',
          'Khoảng tứ phân vị ($\\Delta_Q = Q_3 - Q_1$): Ưu tiên dùng khi mẫu có giá trị ngoại lai.',
          'Phương sai ($s^2$) & Độ lệch chuẩn ($s$): Đo chính xác mức độ phân tán quanh số trung bình $\\bar{x}$.',
        ],
        keyFormulaLatex: '$s = \\sqrt{\\frac{1}{n}\\sum n_i c_i^2 - \\bar{x}^2}$',
        teacherScriptEn:
          'Great work! Keep the shortcut variance formula in mind before we jump into our interactive English quiz.',
        vietnameseNotes:
          'Chốt công thức tính nhanh phương sai s² để HS làm bài tập tương tác nhanh và chính xác.',
        visualSpec: {
          visualType: 'concept_diagram',
          captionEn: '4 Measures of Dispersion at a Glance',
          captionVi: 'Sơ đồ 4 số đặc trưng đo độ phân tán',
          items: [
            { label: 'Range (R)', note: 'a_{k+1} - a_1' },
            { label: 'IQR (Δ_Q)', note: 'Q_3 - Q_1' },
            { label: 'Variance (s²)', note: 'Avg squared dev.' },
            { label: 'Std Dev (s)', note: '√(s²) same unit' },
          ],
        },
      },
    ],
    worksheetTasks: [
      {
        id: 'ws_sample_1',
        partLabel: 'Part A: Bilingual Vocabulary Warm-up (Khởi động thuật ngữ)',
        promptEn:
          'Match each English term with its symbol and Vietnamese meaning: (1) Range, (2) Interquartile Range, (3) Variance, (4) Standard Deviation.',
        promptVi:
          'Ghép mỗi thuật ngữ Tiếng Anh với ký hiệu toán học và nghĩa Tiếng Việt tương ứng.',
        guidedHintVi:
          'Gợi ý: "Standard" = chuẩn, "Deviation" = độ lệch; "Variance" ký hiệu bình phương $s^2$.',
        sampleAnswerEn:
          '(1) Range -> $R$ (Khoảng biến thiên); (2) IQR -> $\\Delta_Q = Q_3 - Q_1$ (Khoảng tứ phân vị); (3) Variance -> $s^2$ (Phương sai); (4) Standard Deviation -> $s$ (Độ lệch chuẩn).',
      },
      {
        id: 'ws_sample_2',
        partLabel: 'Part B: Guided Computation Table (Thực hành tính theo bảng ghép nhóm)',
        promptEn:
          'A survey of 40 students’ heights (cm) gives groups $[150;155)$: 6, $[155;160)$: 14, $[160;165)$: 12, $[165;170)$: 8. Find (a) Range $R$, (b) Midpoints $c_i$, and (c) Sample Mean $\\bar{x}$.',
        promptVi:
          'Khảo sát chiều cao (cm) của 40 học sinh cho bởi bảng ghép nhóm trên. Tính khoảng biến thiên $R$, giá trị đại diện $c_i$ và số trung bình $\\bar{x}$.',
        guidedHintVi:
          'Giá trị đại diện $c_1 = \\frac{150+155}{2} = 152.5$. Khoảng biến thiên $R = 170 - 150$.',
        sampleAnswerEn:
          '(a) $R = 170 - 150 = 20\\text{ cm}$. (b) $c_i \\in \\{152.5;\\, 157.5;\\, 162.5;\\, 167.5\\}$. (c) $\\bar{x} = \\frac{6(152.5)+14(157.5)+12(162.5)+8(167.5)}{40} = 160.25\\text{ cm}$.',
      },
      {
        id: 'ws_sample_3',
        partLabel: 'Part C: Consistency Interpretation (Vận dụng thực tiễn)',
        promptEn:
          'Machine A produces bolts with mean $10\\text{ mm}$ and $s_A = 0.12\\text{ mm}$. Machine B has mean $10\\text{ mm}$ and $s_B = 0.35\\text{ mm}$. Which machine should the factory keep? Explain in 1-2 English sentences.',
        promptVi:
          'Máy A và Máy B có cùng chiều dài trung bình $10\\text{ mm}$ nhưng độ lệch chuẩn lần lượt là $0.12\\text{ mm}$ và $0.35\\text{ mm}$. Nhà máy nên ưu tiên máy nào? Giải thích ngắn bằng Tiếng Anh.',
        guidedHintVi:
          'Dùng cấu trúc: "The factory should choose Machine A because $s_A < s_B$, which shows..."',
        sampleAnswerEn:
          'The factory should keep Machine A because it has a smaller standard deviation ($0.12 < 0.35$), meaning its bolt sizes are much more consistent.',
      },
    ],
    infographic: {
      headlineEn: 'MEASURES OF DISPERSION FOR GROUPED DATA',
      headlineVi: 'CÁC SỐ ĐẶC TRƯNG ĐO MỨC ĐỘ PHÂN TÁN CỦA MẪU SỐ LIỆU GHÉP NHÓM',
      bigIdeaEn: 'Mean tells us the CENTER; Dispersion tells us how CONSISTENT or SPREAD OUT the data is!',
      bigIdeaVi: 'Số trung bình cho biết VỊ TRÍ TRUNG TÂM; Độ phân tán cho biết MỨC ĐỘ ĐỒNG ĐỀU của số liệu!',
      visualChartTitleEn: 'Sample Grouped Distribution: Study Hours (12A1, n = 46)',
      visualChartData: [
        { label: '[0; 1)', value: 4 },
        { label: '[1; 2)', value: 12 },
        { label: '[2; 3)', value: 18 },
        { label: '[3; 4)', value: 9 },
        { label: '[4; 5)', value: 3 },
      ],
      blocks: [
        {
          headingEn: '1. Range & Interquartile Range',
          headingVi: 'Khoảng biến thiên & Khoảng tứ phân vị',
          keyFormulaLatex: '$R = a_{k+1} - a_1 \\quad|\\quad \\Delta_Q = Q_3 - Q_1$',
          accentTone: 'emerald',
          points: [
            { en: 'Range uses only the two extreme endpoints.', vi: 'R chỉ phụ thuộc hai đầu mút ngoài cùng.' },
            { en: 'IQR measures the middle 50% and resists outliers.', vi: 'ΔQ đo 50% số liệu giữa, không bị nhiễu bởi ngoại lai.' },
          ],
        },
        {
          headingEn: '2. Variance & Standard Deviation',
          headingVi: 'Phương sai & Độ lệch chuẩn',
          keyFormulaLatex: '$s^2 = \\frac{1}{n}\\sum n_i(c_i - \\bar{x})^2 \\quad|\\quad s = \\sqrt{s^2}$',
          accentTone: 'indigo',
          points: [
            { en: 'Replace each interval with its midpoint $c_i$.', vi: 'Thay mỗi nhóm bằng giá trị đại diện $c_i$.' },
            { en: 'Smaller $s$ means higher consistency & lower risk.', vi: 'Độ lệch chuẩn $s$ càng nhỏ, số liệu càng đồng đều.' },
          ],
        },
        {
          headingEn: '3. Quick Casio Check & Units',
          headingVi: 'Kiểm tra nhanh Casio & Đơn vị đo',
          keyFormulaLatex: '$\\text{Unit}(s) = \\text{Unit}(x) \\quad|\\quad \\text{Unit}(s^2) = [\\text{Unit}(x)]^2$',
          accentTone: 'amber',
          points: [
            { en: 'Standard deviation shares the exact unit of the data.', vi: 'Độ lệch chuẩn s có cùng đơn vị với dữ liệu gốc.' },
            { en: 'Always verify $s \\ge 0$ and $\\Delta_Q \\le R$.', vi: 'Luôn kiểm tra $s \\ge 0$ và $\\Delta_Q \\le R$.' },
          ],
        },
      ],
    },
    interactiveExercises: [
      {
        id: 'eng_ex_sample_1',
        index: 1,
        type: 'mcq',
        difficulty: 'Foundation',
        questionEn:
          'Given a grouped frequency table starting at $[10; 20)$ (freq 5), $[20; 30)$ (freq 12), $[30; 40)$ (freq 8), and ending at $[40; 50)$ (freq 3). What is the Range ($R$) of this grouped data?',
        questionVi:
          'Cho bảng tần số ghép nhóm bắt đầu từ $[10; 20)$ (tần số 5), $[20; 30)$ (tần số 12), $[30; 40)$ (tần số 8) và kết thúc ở $[40; 50)$ (tần số 3). Khoảng biến thiên ($R$) của mẫu số liệu ghép nhóm này bằng bao nhiêu?',
        optionsEn: [
          { key: 'A', text: '$R = 30$' },
          { key: 'B', text: '$R = 40$' },
          { key: 'C', text: '$R = 50$' },
          { key: 'D', text: '$R = 10$' },
        ],
        optionsVi: [
          { key: 'A', text: '$R = 30$' },
          { key: 'B', text: '$R = 40$' },
          { key: 'C', text: '$R = 50$' },
          { key: 'D', text: '$R = 10$' },
        ],
        correctAnswer: 'B',
        explanationEn: 'The lower bound of the first non-empty group is $a_1 = 10$ and the upper bound of the last non-empty group is $a_5 = 50$. Thus, $R = 50 - 10 = 40$.',
        explanationVi: 'Khoảng biến thiên bằng đầu mút phải của nhóm cuối trừ đầu mút trái của nhóm đầu: $R = 50 - 10 = 40$.',
      },
      {
        id: 'eng_ex_sample_2',
        index: 2,
        type: 'mcq',
        difficulty: 'Core',
        questionEn:
          'If the sample Variance of students’ heights (measured in cm) is $s^2 = 25\\text{ cm}^2$, what is the Standard Deviation ($s$)?',
        questionVi:
          'Nếu phương sai mẫu của chiều cao học sinh (đo bằng cm) là $s^2 = 25\\text{ cm}^2$, thì độ lệch chuẩn ($s$) bằng bao nhiêu?',
        optionsEn: [
          { key: 'A', text: '$s = 5\\text{ cm}$' },
          { key: 'B', text: '$s = 12.5\\text{ cm}$' },
          { key: 'C', text: '$s = 50\\text{ cm}$' },
          { key: 'D', text: '$s = 625\\text{ cm}$' },
        ],
        optionsVi: [
          { key: 'A', text: '$s = 5\\text{ cm}$' },
          { key: 'B', text: '$s = 12.5\\text{ cm}$' },
          { key: 'C', text: '$s = 50\\text{ cm}$' },
          { key: 'D', text: '$s = 625\\text{ cm}$' },
        ],
        correctAnswer: 'A',
        explanationEn: 'Standard deviation is the non-negative square root of variance: $s = \\sqrt{s^2} = \\sqrt{25} = 5\\text{ cm}$.',
        explanationVi: 'Độ lệch chuẩn là căn bậc hai số học của phương sai: $s = \\sqrt{25} = 5\\text{ cm}$ (cùng đơn vị cm).',
      },
      {
        id: 'eng_ex_sample_3',
        index: 3,
        type: 'mcq',
        difficulty: 'Core',
        questionEn:
          'Which measure of dispersion is LEAST affected when an unusually large outlier is added to the top interval?',
        questionVi:
          'Số đặc trưng đo mức độ phân tán nào ÍT bị ảnh hưởng nhất khi thêm một giá trị ngoại lai rất lớn vào nhóm cuối cùng?',
        optionsEn: [
          { key: 'A', text: 'Range ($R$)' },
          { key: 'B', text: 'Interquartile Range ($\\Delta_Q$)' },
          { key: 'C', text: 'Maximum value ($a_{k+1}$)' },
          { key: 'D', text: 'Variance ($s^2$)' },
        ],
        optionsVi: [
          { key: 'A', text: 'Khoảng biến thiên ($R$)' },
          { key: 'B', text: 'Khoảng tứ phân vị ($\\Delta_Q$)' },
          { key: 'C', text: 'Giá trị lớn nhất ($a_{k+1}$)' },
          { key: 'D', text: 'Phương sai ($s^2$)' },
        ],
        correctAnswer: 'B',
        explanationEn: 'The Interquartile Range ($\\Delta_Q = Q_3 - Q_1$) measures only the middle 50% of the data, making it resistant to extreme outliers.',
        explanationVi: 'Khoảng tứ phân vị $\\Delta_Q = Q_3 - Q_1$ chỉ đo độ phân tán của 50% số liệu ở giữa nên ít bị ảnh hưởng bởi giá trị ngoại lai nhất.',
      },
      {
        id: 'eng_ex_sample_4',
        index: 4,
        type: 'short_answer',
        difficulty: 'Extension',
        questionEn:
          'Find the midpoint ($c_2$) of the second interval $[14; 22)$ in a grouped frequency table.',
        questionVi:
          'Tìm giá trị đại diện ($c_2$) của nhóm thứ hai $[14; 22)$ trong bảng tần số ghép nhóm.',
        correctAnswer: '18',
        explanationEn: 'The midpoint is the average of the interval endpoints: $c_2 = \\frac{14 + 22}{2} = 18$.',
        explanationVi: 'Giá trị đại diện của nhóm $[14; 22)$ là trung bình cộng hai đầu mút: $c_2 = \\frac{14 + 22}{2} = 18$.',
      },
    ],
    createdAt: now,
    updatedAt: now,
  });
}

export function loadLocalEnglishPackages(teacherId?: string | null): EnglishTeachingPackage[] {
  try {
    const raw = localStorage.getItem(getPkgStorageKey(teacherId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeEnglishTeachingPackage);
  } catch {
    return [];
  }
}

export function saveLocalEnglishPackages(
  teacherId: string | null | undefined,
  list: EnglishTeachingPackage[]
): void {
  try {
    localStorage.setItem(getPkgStorageKey(teacherId), JSON.stringify(list.slice(0, 60)));
  } catch (err) {
    console.warn('Could not save english teaching packages locally:', err);
  }
}

export async function pullEnglishPackagesFromCloud(
  teacherId?: string | null
): Promise<EnglishTeachingPackage[]> {
  const local = loadLocalEnglishPackages(teacherId);
  try {
    const snap = await getDocServerFirst(getPackagesDocRef(teacherId));
    if (snap.exists() && Array.isArray(snap.data()?.items)) {
      const cloudItems = snap.data().items.map(normalizeEnglishTeachingPackage);
      const map = new Map<string, EnglishTeachingPackage>();
      [...local, ...cloudItems].forEach((item) => {
        const prev = map.get(item.id);
        if (!prev || String(item.updatedAt) >= String(prev.updatedAt)) {
          map.set(item.id, item);
        }
      });
      const merged = Array.from(map.values()).sort((a, b) =>
        String(b.updatedAt).localeCompare(String(a.updatedAt))
      );
      saveLocalEnglishPackages(teacherId, merged);
      return merged;
    }
  } catch (err) {
    console.warn('Pull english teaching packages notice:', err);
  }
  return local;
}

export function subscribeEnglishPackagesCloud(
  teacherId: string | null | undefined,
  onUpdate: (items: EnglishTeachingPackage[]) => void
): () => void {
  return onSnapshot(
    getPackagesDocRef(teacherId),
    (snap) => {
      if (snap.exists() && Array.isArray(snap.data()?.items)) {
        const items = snap.data()
          .items.map(normalizeEnglishTeachingPackage)
          .sort((a: EnglishTeachingPackage, b: EnglishTeachingPackage) =>
            String(b.updatedAt).localeCompare(String(a.updatedAt))
          );
        saveLocalEnglishPackages(teacherId, items);
        onUpdate(items);
      }
    },
    (err) => console.warn('English teaching packages snapshot notice:', err?.message || err)
  );
}

export async function saveEnglishPackage(
  teacherId: string | null | undefined,
  pkg: EnglishTeachingPackage
): Promise<EnglishTeachingPackage[]> {
  const ownerId = normalizeTeacherOwnerId(teacherId);
  const current = loadLocalEnglishPackages(teacherId);
  const stamped: EnglishTeachingPackage = {
    ...pkg,
    teacherId: ownerId,
    updatedAt: new Date().toISOString(),
  };
  const next = [stamped, ...current.filter((item) => item.id !== stamped.id)].slice(0, 60);
  saveLocalEnglishPackages(teacherId, next);

  await safeSetDoc(
    getPackagesDocRef(teacherId),
    {
      teacherId: ownerId,
      items: JSON.parse(JSON.stringify(next)),
      updatedAt: stamped.updatedAt,
    },
    { merge: true }
  );

  return next;
}

export async function deleteEnglishPackage(
  teacherId: string | null | undefined,
  packageId: string
): Promise<EnglishTeachingPackage[]> {
  const ownerId = normalizeTeacherOwnerId(teacherId);
  const current = loadLocalEnglishPackages(teacherId);
  const next = current.filter((item) => item.id !== packageId);
  saveLocalEnglishPackages(teacherId, next);

  await safeSetDoc(
    getPackagesDocRef(teacherId),
    {
      teacherId: ownerId,
      items: JSON.parse(JSON.stringify(next)),
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );

  return next;
}

export function createDefaultRegistrationRows(teacherName?: string, subject?: string): EnglishRegistrationRow[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'reg_row_sample_1',
      teacherName: teacherName && teacherName !== 'Quản Trị Viên Hệ Thống' ? teacherName : 'Trần Đại Toàn',
      subjectActivity: subject && subject !== 'Khác' ? subject : 'Toán',
      className: '12A1',
      studentCount: '46',
      topicLesson: 'Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm',
      organizationMethod: DEFAULT_ORGANIZATION_TEXT,
      scheduleTiming: '1 bài/học kỳ 1, tuần 17, tiết 51',
      englishCoTeacher: 'Lương Thị Minh Thy',
      deliverablesEvidence: DEFAULT_DELIVERABLES_TEXT,
      linkedPackageId: 'sample_dispersion_grouped_data_2026',
      evidenceStatus: {
        lessonPlan: true,
        powerPoint: true,
        infographic: true,
        bilingualWorksheet: true,
      },
      updatedAt: now,
    },
  ];
}

export function loadLocalRegistrationData(
  teacherId?: string | null,
  fallbackTeacherName?: string,
  fallbackSubject?: string
): { meta: EnglishRegistrationMeta; rows: EnglishRegistrationRow[] } {
  let meta = DEFAULT_REGISTRATION_META;
  let rows: EnglishRegistrationRow[] = [];
  try {
    const rawMeta = localStorage.getItem(getMetaStorageKey(teacherId));
    if (rawMeta) meta = { ...DEFAULT_REGISTRATION_META, ...JSON.parse(rawMeta) };
  } catch (_) {}
  try {
    const rawRows = localStorage.getItem(getRegStorageKey(teacherId));
    if (rawRows) {
      const parsed = JSON.parse(rawRows);
      if (Array.isArray(parsed) && parsed.length > 0) {
        rows = parsed;
      }
    }
  } catch (_) {}
  if (rows.length === 0) {
    rows = createDefaultRegistrationRows(fallbackTeacherName, fallbackSubject);
  }
  return { meta, rows };
}

export async function saveRegistrationData(
  teacherId: string | null | undefined,
  meta: EnglishRegistrationMeta,
  rows: EnglishRegistrationRow[]
): Promise<void> {
  const ownerId = normalizeTeacherOwnerId(teacherId);
  try {
    localStorage.setItem(getMetaStorageKey(teacherId), JSON.stringify(meta));
    localStorage.setItem(getRegStorageKey(teacherId), JSON.stringify(rows));
  } catch (_) {}

  await safeSetDoc(
    getRegistryDocRef(teacherId),
    {
      teacherId: ownerId,
      meta: JSON.parse(JSON.stringify(meta)),
      rows: JSON.parse(JSON.stringify(rows)),
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

export async function pullRegistrationDataFromCloud(
  teacherId: string | null | undefined,
  fallbackTeacherName?: string,
  fallbackSubject?: string
): Promise<{ meta: EnglishRegistrationMeta; rows: EnglishRegistrationRow[] }> {
  const local = loadLocalRegistrationData(teacherId, fallbackTeacherName, fallbackSubject);
  try {
    const snap = await getDocServerFirst(getRegistryDocRef(teacherId));
    if (snap.exists()) {
      const data = snap.data();
      const cloudMeta = data?.meta ? { ...DEFAULT_REGISTRATION_META, ...data.meta } : local.meta;
      const cloudRows = Array.isArray(data?.rows) && data.rows.length > 0 ? data.rows : local.rows;
      localStorage.setItem(getMetaStorageKey(teacherId), JSON.stringify(cloudMeta));
      localStorage.setItem(getRegStorageKey(teacherId), JSON.stringify(cloudRows));
      return { meta: cloudMeta, rows: cloudRows };
    }
  } catch (_) {}
  return local;
}

export async function generateEnglishTeachingPackageAI(params: {
  prompt: string;
  subject: string;
  grade: string;
  englishRatio: string;
  teachingLevel: 'level_1' | 'level_2' | 'level_3';
  suggestedTerms?: string[];
  className: string;
  studentCount: number;
  englishCoTeacher: string;
  scheduleTiming: string;
  textbookLesson?: string;
}): Promise<EnglishTeachingPackage> {
  const customKey = getGeminiApiKey();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (customKey) headers['x-gemini-api-key'] = customKey;

  let lastError = '';
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch('/api/ai/generate-english-teaching', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...params,
          mode: 'full',
          fastMode: attempt === 1,
          ...(customKey ? { apiKey: customKey } : {}),
        }),
      });
      const text = await res.text();
      let data: any = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null;
      }
      if (res.ok && data?.success && data?.package) {
        return normalizeEnglishTeachingPackage(data.package);
      }
      lastError = data?.error || `Lỗi máy chủ HTTP ${res.status}`;
      if (res.status === 400 || res.status === 401 || res.status === 403) break;
    } catch (err: any) {
      lastError = err?.message || 'Lỗi kết nối tới máy chủ AI.';
    }
  }
  throw new Error(lastError || 'Không thể tạo bộ bài giảng Tiếng Anh lúc này.');
}

export async function generateMoreEnglishExercisesAI(params: {
  existingPackage: EnglishTeachingPackage;
  exerciseCount?: number;
}): Promise<EnglishInteractiveExercise[]> {
  const customKey = getGeminiApiKey();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (customKey) headers['x-gemini-api-key'] = customKey;

  const res = await fetch('/api/ai/generate-english-teaching', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      mode: 'more_exercises',
      subject: params.existingPackage.subject,
      grade: params.existingPackage.grade,
      existingPackage: params.existingPackage,
      exerciseCount: params.exerciseCount || 4,
      ...(customKey ? { apiKey: customKey } : {}),
    }),
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (res.ok && data?.success && Array.isArray(data?.exercises)) {
    const baseIdx = params.existingPackage.interactiveExercises.length;
    return data.exercises.map((ex: any, i: number) => ({
      id: String(ex?.id || `eng_ex_${Date.now()}_${i + 1}`),
      index: baseIdx + i + 1,
      type: ex?.type === 'short_answer' ? 'short_answer' : 'mcq',
      difficulty: String(ex?.difficulty || 'Core'),
      questionEn: normalizeAllMathInText(String(ex?.questionEn || '')),
      questionVi: ex?.questionVi ? normalizeAllMathInText(String(ex.questionVi)) : undefined,
      optionsEn: Array.isArray(ex?.optionsEn)
        ? ex.optionsEn.map((o: any, oi: number) => ({
            key: String(o?.key || String.fromCharCode(65 + oi)).toUpperCase(),
            text: normalizeAllMathInText(String(o?.text || '')),
          }))
        : undefined,
      optionsVi: Array.isArray(ex?.optionsVi)
        ? ex.optionsVi.map((o: any, oi: number) => ({
            key: String(o?.key || String.fromCharCode(65 + oi)).toUpperCase(),
            text: normalizeAllMathInText(String(o?.text || '')),
          }))
        : undefined,
      correctAnswer: String(ex?.correctAnswer || 'A').trim(),
      explanationEn: normalizeAllMathInText(String(ex?.explanationEn || '')),
      explanationVi: normalizeAllMathInText(String(ex?.explanationVi || '')),
    }));
  }
  throw new Error(data?.error || `Không thể tạo thêm bài tập Tiếng Anh (HTTP ${res.status}).`);
}

const VI_DIACRITICS_REGEX = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;

export function hasVietnameseDiacritics(text?: string | null): boolean {
  if (!text) return false;
  return VI_DIACRITICS_REGEX.test(text);
}

function fieldNeedsEnNormalization(enVal?: string, viVal?: string): boolean {
  const cleanEn = String(enVal || '').trim();
  const cleanVi = String(viVal || '').trim();
  if (!cleanEn) return Boolean(cleanVi);
  if (hasVietnameseDiacritics(cleanEn)) return true;
  if (cleanVi && cleanEn.toLowerCase() === cleanVi.toLowerCase() && hasVietnameseDiacritics(cleanVi)) {
    return true;
  }
  return false;
}

const PURE_MATH_OR_NUMBER_RE = /^\s*(\$\$?[^$]+\$\$?|[-+]?\d+(?:[.,]\d+)?%?)\s*$/;

export function packageNeedsExerciseViTranslation(pkg?: EnglishTeachingPackage | null): boolean {
  if (!pkg || !Array.isArray(pkg.interactiveExercises)) return false;
  return pkg.interactiveExercises.some((ex) => {
    if (ex.questionEn && !String(ex.questionVi || '').trim()) return true;
    if (ex.type === 'mcq' && Array.isArray(ex.optionsEn)) {
      const hasTranslatableOptMissingVi = ex.optionsEn.some((o, oi) => {
        const text = String(o?.text || '').trim();
        if (!text || PURE_MATH_OR_NUMBER_RE.test(text)) return false;
        const matchedVi = ex.optionsVi?.find((vo) => vo.key === o.key)?.text || ex.optionsVi?.[oi]?.text || '';
        return !String(matchedVi).trim();
      });
      if (hasTranslatableOptMissingVi) return true;
    }
    return false;
  });
}

export function packageNeedsSubtitleNormalization(pkg?: EnglishTeachingPackage | null): boolean {
  if (!pkg) return false;
  const hasMissingExampleVi = (pkg.vocabulary || []).some(
    (v) => v.exampleSentence && !v.exampleSentenceVi?.trim()
  );
  if (pkg.teachingLevel === 'level_1') {
    if (fieldNeedsEnNormalization(pkg.titleEn, pkg.titleVi)) return true;
    const objVi = pkg.objectivesVi || [];
    const objEn = pkg.objectivesEn || [];
    for (let i = 0; i < Math.max(objVi.length, objEn.length); i++) {
      if (fieldNeedsEnNormalization(objEn[i], objVi[i])) return true;
    }
    for (const s of pkg.slides || []) {
      if (fieldNeedsEnNormalization(s.slideTitleEn, s.slideTitleVi)) return true;
      const bVi = s.bulletPointsVi || [];
      const bEn = s.bulletPointsEn || [];
      for (let bi = 0; bi < Math.max(bVi.length, bEn.length); bi++) {
        if (fieldNeedsEnNormalization(bEn[bi], bVi[bi])) return true;
      }
      if (s.visualSpec && fieldNeedsEnNormalization(s.visualSpec.captionEn, s.visualSpec.captionVi)) {
        return true;
      }
    }
    if (packageNeedsExerciseViTranslation(pkg)) return true;
  }
  return hasMissingExampleVi;
}

const normalizeInFlightMap = new Map<string, Promise<EnglishTeachingPackage>>();

export async function normalizeEnglishPackageSubtitlesAI(
  pkg: EnglishTeachingPackage
): Promise<EnglishTeachingPackage> {
  const existing = normalizeInFlightMap.get(pkg.id);
  if (existing) return existing;

  const task = (async () => {
    const customKey = getGeminiApiKey();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (customKey) headers['x-gemini-api-key'] = customKey;

    const res = await fetch('/api/english-teaching/normalize-subtitles', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        pkg,
        ...(customKey ? { apiKey: customKey } : {}),
      }),
    });
    const text = await res.text();
    let data: any = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    if (res.ok && data?.success && data?.package) {
      return normalizeEnglishTeachingPackage(data.package);
    }
    throw new Error(data?.error || 'Không thể chuẩn hóa phụ đề Tiếng Anh.');
  })();

  normalizeInFlightMap.set(pkg.id, task);
  try {
    return await task;
  } finally {
    normalizeInFlightMap.delete(pkg.id);
  }
}
