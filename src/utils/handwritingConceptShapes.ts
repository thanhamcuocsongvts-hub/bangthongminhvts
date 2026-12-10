import { WhiteboardTool } from '../types';

export interface ConceptShapeOption {
  id: string;
  label: string;
  shortLabel: string;
  emoji: string;
  category: '2d' | '3d' | 'graph' | 'calculus' | 'physics';
  kind: 'shape' | 'graph' | 'calculus';
  tool: WhiteboardTool;
  equation?: string;
  calculusPresetId?: string;
  defaultWidth: number;
  defaultHeight: number;
  keywords: string[];
  siblingIds?: string[];
}

export const CONCEPT_SHAPE_CATALOG: ConceptShapeOption[] = [
  // === 1. TAM GIÁC (TRIANGLES) ===
  {
    id: 'triangle',
    label: 'Tam giác thường',
    shortLabel: 'Tam giác',
    emoji: '🔺',
    category: '2d',
    kind: 'shape',
    tool: 'triangle',
    defaultWidth: 190,
    defaultHeight: 165,
    keywords: ['tam giac', 'tam giac thuong', 'hinh tam giac', 'triangle', 'tg', 't giac'],
    siblingIds: ['right_triangle', 'equilateral_triangle', 'isosceles_triangle'],
  },
  {
    id: 'right_triangle',
    label: 'Tam giác vuông',
    shortLabel: 'T.Giác vuông',
    emoji: '📐',
    category: '2d',
    kind: 'shape',
    tool: 'right_triangle',
    defaultWidth: 190,
    defaultHeight: 165,
    keywords: ['tam giac vuong', 'tg vuong', 't giac vuong', 'right triangle', 'vuong tai'],
    siblingIds: ['triangle', 'equilateral_triangle', 'isosceles_triangle'],
  },
  {
    id: 'equilateral_triangle',
    label: 'Tam giác đều',
    shortLabel: 'T.Giác đều',
    emoji: '🔺',
    category: '2d',
    kind: 'shape',
    tool: 'equilateral_triangle',
    defaultWidth: 185,
    defaultHeight: 165,
    keywords: ['tam giac deu', 'tg deu', 't giac deu', 'equilateral', 'equilateral triangle'],
    siblingIds: ['triangle', 'right_triangle', 'isosceles_triangle'],
  },
  {
    id: 'isosceles_triangle',
    label: 'Tam giác cân',
    shortLabel: 'T.Giác cân',
    emoji: '△',
    category: '2d',
    kind: 'shape',
    tool: 'isosceles_triangle',
    defaultWidth: 175,
    defaultHeight: 180,
    keywords: ['tam giac can', 'tg can', 't giac can', 'isosceles', 'isosceles triangle'],
    siblingIds: ['triangle', 'right_triangle', 'equilateral_triangle'],
  },

  // === 2. TỨ GIÁC & ĐƯỜNG CONG 2D ===
  {
    id: 'quadrilateral',
    label: 'Tứ giác thường',
    shortLabel: 'Tứ giác',
    emoji: '⏢',
    category: '2d',
    kind: 'shape',
    tool: 'quadrilateral',
    defaultWidth: 210,
    defaultHeight: 155,
    keywords: ['tu giac', 'hinh tu giac', 'tu giac thuong', 'quadrilateral'],
    siblingIds: ['trapezoid', 'parallelogram', 'rectangle'],
  },
  {
    id: 'square',
    label: 'Hình vuông',
    shortLabel: 'Hình vuông',
    emoji: '⬜',
    category: '2d',
    kind: 'shape',
    tool: 'square',
    defaultWidth: 165,
    defaultHeight: 165,
    keywords: ['hinh vuong', 'vuong', 'square'],
    siblingIds: ['rectangle', 'rhombus', 'cube'],
  },
  {
    id: 'rectangle',
    label: 'Hình chữ nhật',
    shortLabel: 'Chữ nhật',
    emoji: '▭',
    category: '2d',
    kind: 'shape',
    tool: 'rectangle',
    defaultWidth: 220,
    defaultHeight: 140,
    keywords: ['hinh chu nhat', 'chu nhat', 'hcn', 'rectangle'],
    siblingIds: ['square', 'parallelogram', 'cuboid'],
  },
  {
    id: 'parallelogram',
    label: 'Hình bình hành',
    shortLabel: 'Bình hành',
    emoji: '▱',
    category: '2d',
    kind: 'shape',
    tool: 'parallelogram',
    defaultWidth: 220,
    defaultHeight: 135,
    keywords: ['hinh binh hanh', 'binh hanh', 'hbh', 'parallelogram'],
    siblingIds: ['rhombus', 'trapezoid', 'rectangle'],
  },
  {
    id: 'rhombus',
    label: 'Hình thoi',
    shortLabel: 'Hình thoi',
    emoji: '◇',
    category: '2d',
    kind: 'shape',
    tool: 'rhombus',
    defaultWidth: 180,
    defaultHeight: 180,
    keywords: ['hinh thoi', 'thoi', 'rhombus', 'diamond'],
    siblingIds: ['square', 'parallelogram', 'trapezoid'],
  },
  {
    id: 'trapezoid',
    label: 'Hình thang',
    shortLabel: 'Hình thang',
    emoji: '⏢',
    category: '2d',
    kind: 'shape',
    tool: 'trapezoid',
    defaultWidth: 220,
    defaultHeight: 135,
    keywords: ['hinh thang', 'hinh thang vuong', 'hinh thang can', 'trapezoid', 'trapezium'],
    siblingIds: ['parallelogram', 'rectangle', 'calculus_area'],
  },
  {
    id: 'circle',
    label: 'Hình tròn',
    shortLabel: 'Hình tròn',
    emoji: '⭕',
    category: '2d',
    kind: 'shape',
    tool: 'circle',
    defaultWidth: 165,
    defaultHeight: 165,
    keywords: ['hinh tron', 'duong tron', 'tron', 'vong tron', 'circle'],
    siblingIds: ['ellipse', 'sphere', 'cone'],
  },
  {
    id: 'ellipse',
    label: 'Hình Elip',
    shortLabel: 'Elip',
    emoji: '⬭',
    category: '2d',
    kind: 'shape',
    tool: 'ellipse',
    defaultWidth: 215,
    defaultHeight: 130,
    keywords: ['hinh elip', 'elip', 'ellipse', 'oval'],
    siblingIds: ['circle', 'sphere'],
  },
  {
    id: 'arrow',
    label: 'Mũi tên / Vectơ',
    shortLabel: 'Vectơ',
    emoji: '↗️',
    category: '2d',
    kind: 'shape',
    tool: 'arrow',
    defaultWidth: 190,
    defaultHeight: 80,
    keywords: ['vecto', 'vector', 'mui ten', 'tia', 'luc', 'arrow'],
    siblingIds: ['line', 'dashed_line', 'dashed_arrow'],
  },
  {
    id: 'line',
    label: 'Đoạn thẳng',
    shortLabel: 'Đoạn thẳng',
    emoji: '📏',
    category: '2d',
    kind: 'shape',
    tool: 'line',
    defaultWidth: 200,
    defaultHeight: 40,
    keywords: ['doan thang', 'duong thang', 'net lien', 'line'],
    siblingIds: ['dashed_line', 'arrow', 'dashed_arrow'],
  },
  {
    id: 'dashed_line',
    label: 'Nét đứt',
    shortLabel: 'Nét đứt',
    emoji: '┄',
    category: '2d',
    kind: 'shape',
    tool: 'dashed_line',
    defaultWidth: 200,
    defaultHeight: 40,
    keywords: ['net dut', 'duong dut', 'duong khuat', 'dashed'],
    siblingIds: ['line', 'dashed_arrow'],
  },

  // === 3. HÌNH HỌC KHÔNG GIAN 3D ===
  {
    id: 'cube',
    label: 'Hình lập phương',
    shortLabel: 'Lập phương',
    emoji: '🧊',
    category: '3d',
    kind: 'shape',
    tool: 'cube',
    defaultWidth: 180,
    defaultHeight: 180,
    keywords: ['hinh lap phuong', 'lap phuong', 'khoi lap phuong', 'cube'],
    siblingIds: ['cuboid', 'prism_tri', 'square'],
  },
  {
    id: 'cuboid',
    label: 'Hình hộp chữ nhật',
    shortLabel: 'Hộp CN',
    emoji: '📦',
    category: '3d',
    kind: 'shape',
    tool: 'cuboid',
    defaultWidth: 215,
    defaultHeight: 165,
    keywords: ['hinh hop chu nhat', 'hinh hop', 'hop chu nhat', 'khoi hop', 'cuboid'],
    siblingIds: ['cube', 'prism_tri', 'rectangle'],
  },
  {
    id: 'prism_tri',
    label: 'Lăng trụ tam giác',
    shortLabel: 'Lăng trụ',
    emoji: '🏛️',
    category: '3d',
    kind: 'shape',
    tool: 'prism_tri',
    defaultWidth: 180,
    defaultHeight: 205,
    keywords: ['lang tru', 'hinh lang tru', 'lang tru dung', 'lang tru tam giac', 'prism'],
    siblingIds: ['pyramid_tri', 'cube', 'cuboid'],
  },
  {
    id: 'pyramid_tri',
    label: 'Hình chóp tam giác (S.ABC)',
    shortLabel: 'Chóp S.ABC',
    emoji: '🔺',
    category: '3d',
    kind: 'shape',
    tool: 'pyramid_tri',
    defaultWidth: 200,
    defaultHeight: 195,
    keywords: ['chop tam giac', 'hinh chop tam giac', 'tu dien', 's.abc', 'chop s.abc', 'chop deu'],
    siblingIds: ['pyramid_quad', 'prism_tri', 'cone'],
  },
  {
    id: 'pyramid_quad',
    label: 'Hình chóp tứ giác (S.ABCD)',
    shortLabel: 'Chóp S.ABCD',
    emoji: '⛺',
    category: '3d',
    kind: 'shape',
    tool: 'pyramid_quad',
    defaultWidth: 215,
    defaultHeight: 195,
    keywords: ['hinh chop', 'chop tu giac', 'hinh chop tu giac', 's.abcd', 'chop s.abcd', 'pyramid', 'chop'],
    siblingIds: ['pyramid_tri', 'cone', 'prism_tri'],
  },
  {
    id: 'cone',
    label: 'Hình nón',
    shortLabel: 'Hình nón',
    emoji: '🍦',
    category: '3d',
    kind: 'shape',
    tool: 'cone',
    defaultWidth: 185,
    defaultHeight: 205,
    keywords: ['hinh non', 'khoi non', 'mat non', 'non', 'cone'],
    siblingIds: ['cylinder', 'sphere', 'pyramid_quad'],
  },
  {
    id: 'cylinder',
    label: 'Hình trụ tròn xoay',
    shortLabel: 'Hình trụ',
    emoji: '🛢️',
    category: '3d',
    kind: 'shape',
    tool: 'revolution_cylinder',
    defaultWidth: 180,
    defaultHeight: 210,
    keywords: ['hinh tru', 'khoi tru', 'mat tru', 'tru tron xoay', 'cylinder', 'tru'],
    siblingIds: ['cone', 'sphere', 'cuboid'],
  },
  {
    id: 'sphere',
    label: 'Hình cầu',
    shortLabel: 'Hình cầu',
    emoji: '🌐',
    category: '3d',
    kind: 'shape',
    tool: 'sphere',
    defaultWidth: 185,
    defaultHeight: 185,
    keywords: ['hinh cau', 'mat cau', 'khoi cau', 'cau', 'sphere'],
    siblingIds: ['circle', 'cylinder', 'cone'],
  },

  // === 4. ĐỒ THỊ HÀM SỐ, TÍCH PHÂN & VẬT LÝ ===
  {
    id: 'parabol_up',
    label: 'Đồ thị Parabol (y = x²)',
    shortLabel: 'Parabol',
    emoji: '📈',
    category: 'graph',
    kind: 'graph',
    tool: 'func_quadratic_up',
    equation: 'y = x^2',
    defaultWidth: 400,
    defaultHeight: 300,
    keywords: ['parabol', 'parabola', 'bac 2', 'bac hai', 'ham bac 2'],
    siblingIds: ['parabol_down', 'cubic_graph', 'linear_graph'],
  },
  {
    id: 'parabol_down',
    label: 'Parabol úp (y = -x²)',
    shortLabel: 'Parabol úp',
    emoji: '📉',
    category: 'graph',
    kind: 'graph',
    tool: 'func_quadratic_down',
    equation: 'y = -x^2',
    defaultWidth: 400,
    defaultHeight: 300,
    keywords: ['parabol up', 'parabol am'],
    siblingIds: ['parabol_up', 'cubic_graph'],
  },
  {
    id: 'cubic_graph',
    label: 'Đồ thị hàm bậc 3',
    shortLabel: 'Hàm bậc 3',
    emoji: '〰️',
    category: 'graph',
    kind: 'graph',
    tool: 'func_cubic_2extrema_pos',
    equation: 'y = x^3 - 3x',
    defaultWidth: 400,
    defaultHeight: 300,
    keywords: ['bac 3', 'bac ba', 'ham bac 3', 'cuc tri'],
    siblingIds: ['parabol_up', 'rational_graph', 'linear_graph'],
  },
  {
    id: 'rational_graph',
    label: 'Đồ thị phân thức / Tiệm cận',
    shortLabel: 'Nhất biến',
    emoji: '➗',
    category: 'graph',
    kind: 'graph',
    tool: 'func_rational_pos',
    equation: 'y = (2x+1)/(x-1)',
    defaultWidth: 400,
    defaultHeight: 300,
    keywords: ['nhat bien', 'tiem can', 'phan thuc', 'hyperbol'],
    siblingIds: ['cubic_graph', 'parabol_up'],
  },
  {
    id: 'linear_graph',
    label: 'Đồ thị bậc 1 / Hệ trục Oxy',
    shortLabel: 'Hệ trục Oxy',
    emoji: '➕',
    category: 'graph',
    kind: 'graph',
    tool: 'func_linear',
    equation: 'y = x',
    defaultWidth: 380,
    defaultHeight: 280,
    keywords: ['do thi', 'he truc', 'toa do', 'oxy', 'ham so', 'duong thang y'],
    siblingIds: ['parabol_up', 'cubic_graph', 'sine_graph'],
  },
  {
    id: 'sine_graph',
    label: 'Đồ thị lượng giác y = sin(x)',
    shortLabel: 'Hàm Sin(x)',
    emoji: '🌊',
    category: 'graph',
    kind: 'graph',
    tool: 'func_custom_equation',
    equation: 'y = sin(x)',
    defaultWidth: 420,
    defaultHeight: 280,
    keywords: ['sin', 'cos', 'luong giac', 'hinh sin', 'tan'],
    siblingIds: ['phys_wave', 'phys_shm'],
  },
  {
    id: 'calculus_area',
    label: 'Diện tích hình phẳng (Tích phân)',
    shortLabel: 'Hình phẳng ∫',
    emoji: '∫',
    category: 'calculus',
    kind: 'calculus',
    tool: 'shape_curved_trapezoid_area',
    calculusPresetId: 'parabola_area',
    defaultWidth: 440,
    defaultHeight: 320,
    keywords: ['tich phan', 'dien tich hinh phang', 'hinh thang cong', 'nguyen ham'],
    siblingIds: ['calculus_revolution', 'parabol_up'],
  },
  {
    id: 'calculus_revolution',
    label: 'Thể tích vật thể tròn xoay',
    shortLabel: 'Tròn xoay (V)',
    emoji: '🏺',
    category: 'calculus',
    kind: 'calculus',
    tool: 'shape_solid_revolution_volume',
    calculusPresetId: 'revolution_cone_frustum',
    defaultWidth: 440,
    defaultHeight: 320,
    keywords: ['tron xoay', 'the tich tron xoay', 'vat the tron xoay', 'thiet dien'],
    siblingIds: ['calculus_area', 'cone', 'cylinder'],
  },
  {
    id: 'phys_shm',
    label: 'Đồ thị Dao động điều hòa',
    shortLabel: 'Dao động',
    emoji: '〰️',
    category: 'physics',
    kind: 'graph',
    tool: 'phys_shm_displacement',
    defaultWidth: 420,
    defaultHeight: 290,
    keywords: ['dao dong', 'dao dong dieu hoa', 'con lac', 'bien do', 'chu ky', 'li do'],
    siblingIds: ['phys_wave', 'phys_oscillation', 'sine_graph'],
  },
  {
    id: 'phys_wave',
    label: 'Đồ thị Sóng cơ hình sin',
    shortLabel: 'Sóng cơ',
    emoji: '🌊',
    category: 'physics',
    kind: 'graph',
    tool: 'phys_wave',
    defaultWidth: 420,
    defaultHeight: 290,
    keywords: ['song', 'song co', 'buoc song', 'giao thoa', 'song dung'],
    siblingIds: ['phys_shm', 'sine_graph'],
  },
  {
    id: 'phys_oscillation',
    label: 'Đồ thị Vận tốc / Năng lượng',
    shortLabel: 'Con lắc E',
    emoji: '⚡',
    category: 'physics',
    kind: 'graph',
    tool: 'phys_shm_energy',
    defaultWidth: 420,
    defaultHeight: 290,
    keywords: ['dong nang', 'the nang', 'co nang', 'nang luong'],
    siblingIds: ['phys_shm', 'phys_wave'],
  },
  {
    id: 'phys_projectile',
    label: 'Quỹ đạo chuyển động ném xiên',
    shortLabel: 'Ném xiên',
    emoji: '🎯',
    category: 'physics',
    kind: 'graph',
    tool: 'phys_projectile',
    defaultWidth: 420,
    defaultHeight: 290,
    keywords: ['nem xien', 'nem ngang', 'quy dao', 'vat ly'],
    siblingIds: ['parabol_down', 'phys_shm'],
  },
];

const CATALOG_MAP = new Map<string, ConceptShapeOption>(
  CONCEPT_SHAPE_CATALOG.map((item) => [item.id, item])
);

export function stripVietnameseDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function normalizeConceptText(raw: string): string {
  return stripVietnameseDiacritics(raw || '')
    .toLowerCase()
    .replace(/△|Δ/g, ' tam giac ')
    .replace(/□/g, ' hinh vuong ')
    .replace(/○|◯/g, ' hinh tron ')
    .replace(/[^a-z0-9.\s=+*/^-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Matches handwritten/typed subject words on the blackboard to instant geometry/graph drawing actions.
 * Returns ranked matches: exact match first, followed by closely related shapes in the same topic.
 */
export function matchHandwrittenConcept(rawText?: string | null): ConceptShapeOption[] {
  if (!rawText || !rawText.trim()) return [];
  const norm = normalizeConceptText(rawText);
  if (!norm) return [];

  const scored: Array<{ option: ConceptShapeOption; score: number }> = [];

  for (const option of CONCEPT_SHAPE_CATALOG) {
    let bestScore = 0;

    for (const kw of option.keywords) {
      if (norm === kw) {
        bestScore = Math.max(bestScore, 1000 + kw.length * 10);
      } else if (norm.includes(kw)) {
        // Favor longer, more specific multi-word matches (e.g. "tam giac vuong" > "tam giac" > "vuong")
        const isWholeWordBoundary =
          new RegExp(`(?:^|\\s)${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:$|\\s)`).test(norm);
        const score = (isWholeWordBoundary ? 500 : 250) + kw.length * 12;
        bestScore = Math.max(bestScore, score);
      } else if (kw.length >= 5 && kw.includes(norm) && norm.length >= 4) {
        // Partial word match if teacher selected just e.g. "lập ph" or "chóp"
        bestScore = Math.max(bestScore, 120 + norm.length * 6);
      }
    }

    // Disambiguate "vuông" alone vs "tam giác vuông" or "hình thang vuông"
    if (option.id === 'square' && norm.includes('tam giac') && !norm.includes('hinh vuong')) {
      bestScore = 0;
    }
    if (option.id === 'square' && norm.includes('hinh thang') && !norm.includes('hinh vuong')) {
      bestScore = 0;
    }
    if (option.id === 'cone' && norm.includes('non') && norm.includes('giao') && !norm.includes('hinh')) {
      bestScore = Math.min(bestScore, 150);
    }

    if (bestScore > 0) {
      scored.push({ option, score: bestScore });
    }
  }

  if (scored.length === 0) return [];

  scored.sort((a, b) => b.score - a.score);

  const ordered: ConceptShapeOption[] = [];
  const seen = new Set<string>();

  const pushUnique = (opt?: ConceptShapeOption) => {
    if (opt && !seen.has(opt.id)) {
      seen.add(opt.id);
      ordered.push(opt);
    }
  };

  // Push primary match first
  const primary = scored[0].option;
  pushUnique(primary);

  // If primary has curated sibling variations (e.g. "tam giác" -> vuông, đều, cân), place them right next to it
  if (primary.siblingIds) {
    for (const sibId of primary.siblingIds) {
      pushUnique(CATALOG_MAP.get(sibId));
    }
  }

  // Also include any secondary matches with significant score
  for (let i = 1; i < scored.length && ordered.length < 6; i++) {
    if (scored[i].score >= 250) {
      pushUnique(scored[i].option);
    }
  }

  return ordered.slice(0, 6);
}

/**
 * Fallback quick shape suggestions when the teacher clicks "Vẽ Hình" manually
 */
export const QUICK_CONCEPT_DEFAULTS: ConceptShapeOption[] = [
  'triangle',
  'right_triangle',
  'equilateral_triangle',
  'square',
  'rectangle',
  'circle',
  'cube',
  'pyramid_tri',
  'pyramid_quad',
  'cone',
  'cylinder',
  'sphere',
]
  .map((id) => CATALOG_MAP.get(id))
  .filter((x): x is ConceptShapeOption => Boolean(x));
