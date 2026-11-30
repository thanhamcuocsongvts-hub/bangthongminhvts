import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  PageOrientation,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import pptxgen from 'pptxgenjs';
import * as XLSX from 'xlsx';
import {
  EnglishRegistrationMeta,
  EnglishRegistrationRow,
  EnglishTeachingPackage,
} from '../types';
import { cleanLatexSymbols, parseTextWithLatexToDocxRuns } from './docxExportService';
import { exportElementToHDImage, exportElementToPdf, saveBlobSafely } from './exportUtils';

function sanitizeFile(name: string, fallback = 'Bilingual_Lesson'): string {
  return (name || fallback)
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 72);
}

const CELL_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
};

function cleanEnMarkers(text: string): string {
  if (!text) return '';
  return String(text).replace(/\[\[EN:([^\]]+)\]\]/g, '$1');
}

function stripLatexInline(text: string): string {
  if (!text) return '';
  return cleanLatexSymbols(cleanEnMarkers(text).replace(/\$\$/g, '').replace(/\$/g, ''));
}

function parseDocxRunsClean(text: string, opts: { bold?: boolean; italics?: boolean; size?: number; color?: string }) {
  return parseTextWithLatexToDocxRuns(cleanEnMarkers(text), opts);
}

export async function exportEnglishLessonPlanToDocx(
  pkg: EnglishTeachingPackage,
  teacherName?: string
): Promise<void> {
  const children: (Paragraph | Table)[] = [];

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: 'BILINGUAL LESSON PLAN (KẾ HOẠCH BÀI DẠY LỒNG GHÉP TIẾNG ANH)',
          bold: true,
          size: 22,
          color: '047857',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 60 },
      children: parseDocxRunsClean(pkg.titleEn, {
        bold: true,
        size: 30,
        color: '0F172A',
      }),
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 180 },
      children: parseDocxRunsClean(`(${pkg.titleVi})`, {
        italics: true,
        size: 23,
        color: '475569',
      }),
    })
  );

  // Administrative Metadata Table
  const metaPairs: Array<[string, string]> = [
    ['Subject / Môn học', `${pkg.subjectEn} (${pkg.subject}) — ${pkg.grade}`],
    ['Teacher / GV thực hiện', teacherName || 'Giáo viên bộ môn'],
    ['Co-teacher / GV Tiếng Anh phối hợp', pkg.englishCoTeacher || '—'],
    ['Class & Students / Lớp & Sĩ số', `${pkg.className} (${pkg.studentCount} học sinh)`],
    ['Schedule / Thời gian thực hiện', pkg.scheduleTiming],
    ['English Mode / Hình thức tổ chức', pkg.organizationMode],
  ];

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: metaPairs.map(
        ([k, v]) =>
          new TableRow({
            children: [
              new TableCell({
                width: { size: 34, type: WidthType.PERCENTAGE },
                shading: { type: ShadingType.CLEAR, fill: 'F1F5F9' },
                borders: CELL_BORDERS,
                children: [
                  new Paragraph({
                    spacing: { before: 60, after: 60 },
                    children: [new TextRun({ text: k, bold: true, size: 21, color: '0F172A' })],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 66, type: WidthType.PERCENTAGE },
                borders: CELL_BORDERS,
                children: [
                  new Paragraph({
                    spacing: { before: 60, after: 60 },
                    children: parseDocxRunsClean(v, { size: 21, color: '1E293B' }),
                  }),
                ],
              }),
            ],
          })
      ),
    })
  );

  // Objectives
  children.push(
    new Paragraph({
      spacing: { before: 200, after: 80 },
      children: [
        new TextRun({
          text: 'I. LEARNING OBJECTIVES (MỤC TIÊU BÀI HỌC)',
          bold: true,
          size: 25,
          color: '065F46',
        }),
      ],
    })
  );
  pkg.objectivesEn.forEach((obj, i) => {
    children.push(
      new Paragraph({
        spacing: { after: 50 },
        indent: { left: 240 },
        children: [
          new TextRun({ text: `• [EN] `, bold: true, size: 22, color: '047857' }),
          ...parseDocxRunsClean(obj, { size: 22, color: '0F172A' }),
        ],
      })
    );
    if (pkg.objectivesVi[i]) {
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          indent: { left: 360 },
          children: [
            new TextRun({ text: `[VI] `, bold: true, italics: true, size: 20, color: '64748B' }),
            ...parseDocxRunsClean(pkg.objectivesVi[i], { italics: true, size: 20, color: '475569' }),
          ],
        })
      );
    }
  });

  // Vocabulary
  if (pkg.vocabulary.length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 200, after: 100 },
        children: [
          new TextRun({
            text: 'II. KEY ACADEMIC VOCABULARY (THUẬT NGỮ TIẾNG ANH CHUYÊN NGÀNH)',
            bold: true,
            size: 25,
            color: '1D4ED8',
          }),
        ],
      })
    );

    const vocabHeader = new TableRow({
      children: ['English Term', 'IPA & POS', 'Vietnamese Meaning', 'Notation / Example'].map(
        (h) =>
          new TableCell({
            shading: { type: ShadingType.CLEAR, fill: 'EFF6FF' },
            borders: CELL_BORDERS,
            children: [
              new Paragraph({
                spacing: { before: 70, after: 70 },
                children: [new TextRun({ text: h, bold: true, size: 21, color: '1E3A8A' })],
              }),
            ],
          })
      ),
    });

    const vocabRows = pkg.vocabulary.map(
      (v) =>
        new TableRow({
          children: [
            new TableCell({
              borders: CELL_BORDERS,
              children: [
                new Paragraph({
                  spacing: { before: 60, after: 60 },
                  children: [new TextRun({ text: v.term, bold: true, size: 21, color: '0F172A' })],
                }),
              ],
            }),
            new TableCell({
              borders: CELL_BORDERS,
              children: [
                new Paragraph({
                  spacing: { before: 60, after: 60 },
                  children: [new TextRun({ text: `${v.ipa} (${v.partOfSpeech})`, size: 20, color: '475569' })],
                }),
              ],
            }),
            new TableCell({
              borders: CELL_BORDERS,
              children: [
                new Paragraph({
                  spacing: { before: 60, after: 60 },
                  children: [new TextRun({ text: v.vietnamese, size: 21, color: '065F46' })],
                }),
              ],
            }),
            new TableCell({
              borders: CELL_BORDERS,
              children: [
                new Paragraph({
                  spacing: { before: 60, after: 60 },
                  children: parseDocxRunsClean(
                    v.mathNotation ? `${v.mathNotation} — ${v.exampleSentence}` : v.exampleSentence,
                    { size: 20, color: '334155' }
                  ),
                }),
              ],
            }),
          ],
        })
    );

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [vocabHeader, ...vocabRows],
      })
    );
  }

  // Classroom Procedures
  if (pkg.lessonPlanStages.length > 0) {
    children.push(
      new Paragraph({
        spacing: { before: 240, after: 100 },
        children: [
          new TextRun({
            text: 'III. TEACHING PROCEDURES (TIẾN TRÌNH TỔ CHỨC DẠY HỌC)',
            bold: true,
            size: 25,
            color: '065F46',
          }),
        ],
      })
    );

    const stageHeader = new TableRow({
      children: ['Stage & Time', 'Teacher & Student Activities (English)', 'Vietnamese Support Notes'].map(
        (h) =>
          new TableCell({
            shading: { type: ShadingType.CLEAR, fill: 'ECFDF5' },
            borders: CELL_BORDERS,
            children: [
              new Paragraph({
                spacing: { before: 70, after: 70 },
                children: [new TextRun({ text: h, bold: true, size: 21, color: '065F46' })],
              }),
            ],
          })
      ),
    });

    const stageRows = pkg.lessonPlanStages.map(
      (st) =>
        new TableRow({
          children: [
            new TableCell({
              width: { size: 22, type: WidthType.PERCENTAGE },
              borders: CELL_BORDERS,
              children: [
                new Paragraph({
                  spacing: { before: 60, after: 40 },
                  children: [new TextRun({ text: st.stageName, bold: true, size: 21, color: '0F172A' })],
                }),
                new Paragraph({
                  spacing: { after: 60 },
                  children: [new TextRun({ text: `(${st.durationMinutes} mins)`, italics: true, size: 20, color: '047857' })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 48, type: WidthType.PERCENTAGE },
              borders: CELL_BORDERS,
              children: [
                new Paragraph({
                  spacing: { before: 60, after: 40 },
                  children: [
                    new TextRun({ text: 'Teacher: ', bold: true, size: 20, color: '1E3A8A' }),
                    ...parseDocxRunsClean(st.teacherActivityEn, { size: 20, color: '1E293B' }),
                  ],
                }),
                new Paragraph({
                  spacing: { after: 40 },
                  children: [
                    new TextRun({ text: 'Students: ', bold: true, size: 20, color: '047857' }),
                    ...parseDocxRunsClean(st.studentActivityEn, { size: 20, color: '1E293B' }),
                  ],
                }),
                ...(st.boardOrSlideContent
                  ? [
                      new Paragraph({
                        spacing: { after: 60 },
                        children: [
                          new TextRun({ text: 'Board: ', bold: true, italics: true, size: 19, color: '475569' }),
                          ...parseDocxRunsClean(st.boardOrSlideContent, { italics: true, size: 19, color: '334155' }),
                        ],
                      }),
                    ]
                  : []),
              ],
            }),
            new TableCell({
              width: { size: 30, type: WidthType.PERCENTAGE },
              borders: CELL_BORDERS,
              children: [
                new Paragraph({
                  spacing: { before: 60, after: 60 },
                  children: parseDocxRunsClean(st.vietnameseNote, { size: 20, color: '334155' }),
                }),
              ],
            }),
          ],
        })
    );

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [stageHeader, ...stageRows],
      })
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: { margin: { top: 800, bottom: 800, left: 900, right: 900 } },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveBlobSafely(blob, `KeHoachBaiDay_TiengAnh_${sanitizeFile(pkg.titleEn)}.docx`);
}

export async function exportBilingualWorksheetToDocx(pkg: EnglishTeachingPackage): Promise<void> {
  const children: (Paragraph | Table)[] = [];

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: 'BILINGUAL STUDENT WORKSHEET • PHIẾU HỌC TẬP SONG NGỮ',
          bold: true,
          size: 24,
          color: '047857',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: parseDocxRunsClean(pkg.titleEn, { bold: true, size: 28, color: '0F172A' }),
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 140 },
      children: parseDocxRunsClean(`(${pkg.titleVi}) — ${pkg.subject} ${pkg.grade}`, {
        italics: true,
        size: 21,
        color: '475569',
      }),
    }),
    new Paragraph({
      spacing: { after: 180 },
      children: [
        new TextRun({
          text: `Student Name (Họ và tên): .................................................    Class (Lớp): ${pkg.className || '........'}`,
          size: 22,
          color: '0F172A',
        }),
      ],
    })
  );

  // Quick Key Terms Bank
  if (pkg.vocabulary.length > 0) {
    children.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: 'KEY VOCABULARY REFERENCE (TỪ VỰNG HỖ TRỢ):',
            bold: true,
            size: 22,
            color: '1D4ED8',
          }),
        ],
      })
    );
    const termsLine = pkg.vocabulary.map((v) => `${v.term} (${v.vietnamese})`).join('  •  ');
    children.push(
      new Paragraph({
        spacing: { after: 160 },
        children: [new TextRun({ text: termsLine, size: 20, color: '334155' })],
      })
    );
  }

  // Tasks
  pkg.worksheetTasks.forEach((task) => {
    children.push(
      new Paragraph({
        spacing: { before: 120, after: 50 },
        children: [new TextRun({ text: task.partLabel, bold: true, size: 24, color: '065F46' })],
      }),
      new Paragraph({
        spacing: { after: 40 },
        children: [
          new TextRun({ text: '[EN] ', bold: true, size: 22, color: '1E3A8A' }),
          ...parseDocxRunsClean(task.promptEn, { size: 22, color: '0F172A' }),
        ],
      }),
      new Paragraph({
        spacing: { after: 40 },
        children: [
          new TextRun({ text: '[VI] ', bold: true, italics: true, size: 21, color: '475569' }),
          ...parseDocxRunsClean(task.promptVi, { italics: true, size: 21, color: '475569' }),
        ],
      })
    );
    if (task.guidedHintVi) {
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [
            new TextRun({ text: 'Gợi ý: ', bold: true, size: 20, color: 'B45309' }),
            ...parseDocxRunsClean(task.guidedHintVi, { italics: true, size: 20, color: '92400E' }),
          ],
        })
      );
    }
    children.push(
      new Paragraph({
        spacing: { after: 140 },
        children: [
          new TextRun({
            text: 'Your work / Bài làm: ........................................................................................................................',
            size: 20,
            color: '94A3B8',
          }),
        ],
      })
    );
  });

  // Answer Key section
  children.push(
    new Paragraph({
      spacing: { before: 240, after: 80 },
      children: [
        new TextRun({
          text: 'TEACHER ANSWER KEY (ĐÁP ÁN THAM KHẢO CHO GIÁO VIÊN)',
          bold: true,
          size: 23,
          color: '4338CA',
        }),
      ],
    })
  );
  pkg.worksheetTasks.forEach((task) => {
    children.push(
      new Paragraph({
        spacing: { after: 70 },
        children: [
          new TextRun({ text: `${task.partLabel}: `, bold: true, size: 21, color: '0F172A' }),
          ...parseDocxRunsClean(task.sampleAnswerEn, { size: 21, color: '1E293B' }),
        ],
      })
    );
  });

  const doc = new Document({
    sections: [
      {
        properties: { page: { margin: { top: 800, bottom: 800, left: 900, right: 900 } } },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveBlobSafely(blob, `PhieuHocTapSongNgu_${sanitizeFile(pkg.titleEn)}.docx`);
}

export async function exportEnglishPresentationToPptx(
  pkg: EnglishTeachingPackage,
  teacherName?: string
): Promise<void> {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_16x9';

  // Cover Slide
  const cover = pres.addSlide();
  cover.background = { color: '0F172A' };
  cover.addText(`${pkg.subjectEn.toUpperCase()} • ${pkg.grade.toUpperCase()} • CLIL BILINGUAL LESSON`, {
    x: 0.7,
    y: 0.9,
    w: 8.6,
    h: 0.4,
    fontSize: 12,
    bold: true,
    color: '34D399',
  });
  cover.addText(stripLatexInline(pkg.titleEn), {
    x: 0.7,
    y: 1.5,
    w: 8.6,
    h: 1.4,
    fontSize: 30,
    bold: true,
    color: 'FFFFFF',
  });
  cover.addText(`(${stripLatexInline(pkg.titleVi)})`, {
    x: 0.7,
    y: 3.0,
    w: 8.6,
    h: 0.6,
    fontSize: 16,
    italic: true,
    color: '94A3B8',
  });
  cover.addText(
    `Class: ${pkg.className} (${pkg.studentCount} students)   |   Teacher: ${teacherName || 'Subject Teacher'}   |   English Co-teacher: ${pkg.englishCoTeacher || '—'}`,
    {
      x: 0.7,
      y: 4.5,
      w: 8.6,
      h: 0.5,
      fontSize: 12,
      color: 'CBD5E1',
    }
  );
  cover.addNotes(`Mục tiêu bài học: ${pkg.objectivesVi.join(' | ')}`);

  // Vocabulary Slide
  if (pkg.vocabulary.length > 0) {
    const vSlide = pres.addSlide();
    vSlide.background = { color: 'F8FAFC' };
    vSlide.addText('KEY ACADEMIC VOCABULARY', {
      x: 0.6,
      y: 0.4,
      w: 8.8,
      h: 0.5,
      fontSize: 22,
      bold: true,
      color: '0F172A',
    });
    const tableRows: any[] = [
      [
        { text: 'English Term', options: { bold: true, fill: { color: '047857' }, color: 'FFFFFF' } },
        { text: 'IPA', options: { bold: true, fill: { color: '047857' }, color: 'FFFFFF' } },
        { text: 'Vietnamese Meaning', options: { bold: true, fill: { color: '047857' }, color: 'FFFFFF' } },
      ],
      ...pkg.vocabulary.slice(0, 7).map((v) => [
        { text: v.term, options: { bold: true, color: '0F172A' } },
        { text: v.ipa, options: { color: '475569' } },
        { text: v.vietnamese, options: { color: '065F46' } },
      ]),
    ];
    vSlide.addTable(tableRows, {
      x: 0.6,
      y: 1.1,
      w: 8.8,
      fontSize: 13,
      border: { pt: 1, color: 'CBD5E1' },
      fill: { color: 'FFFFFF' },
    });
    vSlide.addNotes('Giới thiệu thuật ngữ tiếng Anh chuyên ngành trước khi vào bài giảng.');
  }

  // Content Slides
  pkg.slides.forEach((s) => {
    const sl = pres.addSlide();
    sl.background = { color: 'FFFFFF' };
    sl.addShape(pres.ShapeType.rect, { x: 0, y: 0, w: 10, h: 0.14, fill: { color: '059669' } });
    sl.addText(`SLIDE ${s.slideNumber} • ${pkg.subjectEn.toUpperCase()}`, {
      x: 0.6,
      y: 0.3,
      w: 8.8,
      h: 0.3,
      fontSize: 10,
      bold: true,
      color: '059669',
    });
    sl.addText(stripLatexInline(s.slideTitleEn), {
      x: 0.6,
      y: 0.62,
      w: 8.8,
      h: s.slideTitleVi ? 0.45 : 0.65,
      fontSize: 22,
      bold: true,
      color: '0F172A',
    });
    if (s.slideTitleVi) {
      sl.addText(`(${stripLatexInline(s.slideTitleVi)})`, {
        x: 0.6,
        y: 1.04,
        w: 8.8,
        h: 0.34,
        fontSize: 13,
        italic: true,
        color: '475569',
      });
    }

    const hasNumericVisual =
      s.visualSpec?.items &&
      s.visualSpec.items.some((it) => typeof it.value === 'number' && !isNaN(it.value));

    const contentWidth = hasNumericVisual ? 5.1 : 8.8;
    const bullets = s.bulletPointsEn
      .map((b, bi) => {
        const vi = s.bulletPointsVi?.[bi];
        return vi ? `• ${stripLatexInline(b)}\n   (${stripLatexInline(vi)})` : `• ${stripLatexInline(b)}`;
      })
      .join('\n\n');
    sl.addText(bullets, {
      x: 0.6,
      y: 1.45,
      w: contentWidth,
      h: s.keyFormulaLatex ? 2.4 : 3.2,
      fontSize: 13,
      color: '1E293B',
      valign: 'top',
    });

    if (s.keyFormulaLatex) {
      sl.addShape(pres.ShapeType.roundRect, {
        x: 0.6,
        y: 3.95,
        w: contentWidth,
        h: 0.85,
        fill: { color: 'ECFDF5' },
        line: { color: '10B981', pt: 1.2 },
      });
      sl.addText(stripLatexInline(s.keyFormulaLatex), {
        x: 0.75,
        y: 4.02,
        w: contentWidth - 0.3,
        h: 0.7,
        fontSize: 14,
        bold: true,
        color: '065F46',
        align: 'center',
      });
    }

    if (hasNumericVisual && s.visualSpec?.items) {
      const chartItems = s.visualSpec.items.filter((i) => typeof i.value === 'number');
      sl.addChart(
        pres.ChartType.bar,
        [
          {
            name: stripLatexInline(s.visualSpec.captionEn || 'Data'),
            labels: chartItems.map((i) => stripLatexInline(i.label)),
            values: chartItems.map((i) => Number(i.value) || 0),
          },
        ],
        {
          x: 5.9,
          y: 1.45,
          w: 3.6,
          h: 3.2,
          showLegend: false,
          barDir: 'col',
          chartColors: ['059669'],
          title: stripLatexInline(s.visualSpec.captionEn || ''),
          showTitle: Boolean(s.visualSpec.captionEn),
          titleFontSize: 10,
        }
      );
    }

    // Vietnamese note banner at footer
    if (s.vietnameseNotes) {
      sl.addShape(pres.ShapeType.rect, {
        x: 0.6,
        y: 4.95,
        w: 8.8,
        h: 0.5,
        fill: { color: 'FEF3C7' },
      });
      sl.addText(`Ghi chú Tiếng Việt: ${stripLatexInline(s.vietnameseNotes)}`, {
        x: 0.72,
        y: 4.98,
        w: 8.55,
        h: 0.44,
        fontSize: 10,
        italic: true,
        color: '92400E',
      });
    }

    const viLines = Array.isArray(s.bulletPointsVi) && s.bulletPointsVi.length > 0
      ? `\n\n[Phụ đề từng dòng]\n${s.bulletPointsVi.map((v, i) => `${i + 1}. ${v}`).join('\n')}`
      : '';
    sl.addNotes(`[Teacher English Script]\n${s.teacherScriptEn}\n\n[Ghi chú Tiếng Việt]\n${s.vietnameseNotes}${viLines}`);
  });

  await pres.writeFile({ fileName: `BaiGiangPP_TiengAnh_${sanitizeFile(pkg.titleEn)}.pptx` });
}

export function exportRegistrationToExcel(
  meta: EnglishRegistrationMeta,
  rows: EnglishRegistrationRow[]
): void {
  const wb = XLSX.utils.book_new();
  const sheetData: any[][] = [
    [meta.title],
    [meta.subtitle],
    [meta.planReference],
    [],
    [
      'STT',
      'Giáo viên thực hiện',
      'Môn học/ hoạt động',
      'Lớp thực hiện',
      'Số trẻ/ HS/ HV',
      'Nội dung, chủ đề, bài học',
      'Cách tổ chức và cách sử dụng tiếng Anh (tiết học/hoạt động diễn ra như thế nào)',
      'Thời gian, tần suất thực hiện',
      'Giáo viên tiếng Anh phối hợp (họ tên)',
      'Sản phẩm, minh chứng',
    ],
    ...rows.map((r, idx) => [
      idx + 1,
      r.teacherName,
      r.subjectActivity,
      r.className,
      r.studentCount,
      r.topicLesson,
      r.organizationMethod,
      r.scheduleTiming,
      r.englishCoTeacher,
      r.deliverablesEvidence,
    ]),
  ];

  const ws = XLSX.utils.aoa_to_sheet(sheetData);
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 9 } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: 9 } },
  ];
  ws['!cols'] = [
    { wch: 6 },
    { wch: 22 },
    { wch: 16 },
    { wch: 12 },
    { wch: 12 },
    { wch: 30 },
    { wch: 46 },
    { wch: 24 },
    { wch: 22 },
    { wch: 38 },
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Bieu_Dang_Ky');
  XLSX.writeFile(wb, `BieuDangKy_DayHocTiengAnh_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export async function exportRegistrationToDocx(
  meta: EnglishRegistrationMeta,
  rows: EnglishRegistrationRow[]
): Promise<void> {
  const headers = [
    'STT',
    'Giáo viên thực hiện',
    'Môn học/ hoạt động',
    'Lớp thực hiện',
    'Số HS',
    'Nội dung, chủ đề, bài học',
    'Cách tổ chức & sử dụng tiếng Anh',
    'Thời gian, tần suất',
    'GV Tiếng Anh phối hợp',
    'Sản phẩm, minh chứng',
  ];

  const headerRow = new TableRow({
    children: headers.map(
      (h) =>
        new TableCell({
          shading: { type: ShadingType.CLEAR, fill: 'F1F5F9' },
          borders: CELL_BORDERS,
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 60, after: 60 },
              children: [new TextRun({ text: h, bold: true, size: 18, color: '0F172A' })],
            }),
          ],
        })
    ),
  });

  const bodyRows = rows.map(
    (r, idx) =>
      new TableRow({
        children: [
          String(idx + 1),
          r.teacherName,
          r.subjectActivity,
          r.className,
          String(r.studentCount),
          r.topicLesson,
          r.organizationMethod,
          r.scheduleTiming,
          r.englishCoTeacher,
          r.deliverablesEvidence,
        ].map(
          (val, colIdx) =>
            new TableCell({
              borders: CELL_BORDERS,
              children: [
                new Paragraph({
                  alignment: colIdx === 0 || colIdx === 3 || colIdx === 4 ? AlignmentType.CENTER : AlignmentType.LEFT,
                  spacing: { before: 50, after: 50 },
                  children: [new TextRun({ text: val || '', size: 18, color: '1E293B' })],
                }),
              ],
            })
        ),
      })
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.LANDSCAPE },
            margin: { top: 700, bottom: 700, left: 700, right: 700 },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 50 },
            children: [new TextRun({ text: meta.title, bold: true, size: 28, color: 'DC2626' })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 50 },
            children: [new TextRun({ text: meta.subtitle, bold: true, size: 24, color: 'DC2626' })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 180 },
            children: [new TextRun({ text: meta.planReference, bold: true, italics: true, size: 21, color: 'DC2626' })],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [headerRow, ...bodyRows],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveBlobSafely(blob, `BieuDangKy_DayHocTiengAnh_${new Date().toISOString().slice(0, 10)}.docx`);
}

export async function exportInfographicToPng(elementId: string, title: string): Promise<void> {
  await exportElementToHDImage(elementId, `Infographic_${sanitizeFile(title)}`);
}

export async function exportInfographicToPdf(elementId: string, title: string): Promise<void> {
  await exportElementToPdf(elementId, `Infographic_${sanitizeFile(title)}`);
}
