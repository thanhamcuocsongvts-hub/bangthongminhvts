import { CalculusGraphConfig, CalculusGraphMode, CrossSectionShapeType } from '../types';
import { compileMathExpression } from './mathExpressionParser';

export interface CalculusPresetItem {
  id: string;
  title: string;
  subtitle: string;
  mode: CalculusGraphMode;
  config: CalculusGraphConfig;
}

export interface CalculusComputationResult {
  valid: boolean;
  error?: string;
  value: number;
  valueOverPi?: number;
  displayValue: string;
  formulaLatex: string;
  intersections: number[];
}

/**
 * Parses bound expressions like "0", "-1", "pi", "pi/2", "-pi/4", "2pi", "sqrt(2)", "e"
 */
export function parseBoundExpression(raw: string | number | undefined, fallback: number = 0): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : fallback;
  const trimmed = (raw || '').trim();
  if (!trimmed) return fallback;
  const numDirect = Number(trimmed.replace(',', '.'));
  if (Number.isFinite(numDirect)) return numDirect;

  const compiled = compileMathExpression(trimmed.replace(',', '.'));
  if (!compiled.error) {
    const val = compiled.fn(0);
    if (Number.isFinite(val)) return val;
  }
  return fallback;
}

/**
 * Formats bound value cleanly on axes (recognizes multiples of pi when close)
 */
export function formatBoundLabel(val: number, expr?: string): string {
  if (expr && expr.trim()) {
    const clean = expr.trim().replace(/\bpi\b/gi, 'π');
    if (clean.length <= 8) return clean;
  }
  if (!Number.isFinite(val)) return '?';
  if (Math.abs(val) < 1e-6) return '0';
  const piRatio = val / Math.PI;
  const nicePiRatios: Array<[number, string]> = [
    [1, 'π'], [-1, '-π'],
    [2, '2π'], [-2, '-2π'],
    [0.5, 'π/2'], [-0.5, '-π/2'],
    [0.25, 'π/4'], [-0.25, '-π/4'],
    [1 / 3, 'π/3'], [-1 / 3, '-π/3'],
    [2 / 3, '2π/3'], [-2 / 3, '-2π/3'],
    [1.5, '3π/2'], [-1.5, '-3π/2'],
  ];
  for (const [ratio, lbl] of nicePiRatios) {
    if (Math.abs(piRatio - ratio) < 1e-3) return lbl;
  }
  if (Math.abs(val - Math.round(val)) < 1e-4) return String(Math.round(val));
  return Number(val.toFixed(2)).toString();
}

/**
 * Composite Simpson integration over [a, b]
 */
function simpsonIntegrate(integrand: (x: number) => number, a: number, b: number, intervals: number = 360): number {
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b - a) < 1e-9) return 0;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const n = intervals % 2 === 0 ? intervals : intervals + 1;
  const h = (hi - lo) / n;

  const safeEval = (x: number): number => {
    const v = integrand(x);
    return Number.isFinite(v) ? v : 0;
  };

  let sum = safeEval(lo) + safeEval(hi);
  for (let i = 1; i < n; i++) {
    const x = lo + i * h;
    sum += (i % 2 === 0 ? 2 : 4) * safeEval(x);
  }
  return (sum * h) / 3;
}

/**
 * Finds intersection x-coordinates between fn1 and fn2 within [lo, hi]
 */
export function findCurveIntersections(
  fn1: (x: number) => number,
  fn2: (x: number) => number,
  lo: number,
  hi: number,
  samples: number = 140
): number[] {
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return [];
  const roots: number[] = [];
  const step = (hi - lo) / samples;
  let prevX = lo;
  let prevDiff = fn1(prevX) - fn2(prevX);

  for (let i = 1; i <= samples; i++) {
    const curX = lo + i * step;
    const curDiff = fn1(curX) - fn2(curX);
    if (Number.isFinite(prevDiff) && Number.isFinite(curDiff)) {
      if (Math.abs(curDiff) < 1e-6) {
        if (roots.length === 0 || Math.abs(curX - roots[roots.length - 1]) > step * 1.5) {
          roots.push(curX);
        }
      } else if (prevDiff * curDiff < 0) {
        // Bisection refinement
        let l = prevX;
        let r = curX;
        let fl = prevDiff;
        for (let it = 0; it < 16; it++) {
          const mid = (l + r) / 2;
          const fm = fn1(mid) - fn2(mid);
          if (!Number.isFinite(fm)) break;
          if (fl * fm <= 0) {
            r = mid;
          } else {
            l = mid;
            fl = fm;
          }
        }
        const root = (l + r) / 2;
        if (roots.length === 0 || Math.abs(root - roots[roots.length - 1]) > step * 0.8) {
          roots.push(root);
        }
      }
    }
    prevX = curX;
    prevDiff = curDiff;
  }
  return roots;
}

/**
 * Evaluates cross-section area S(x) for general solid volume
 */
export function evaluateCrossSectionArea(
  val: number,
  shape: CrossSectionShapeType = 'square'
): number {
  if (!Number.isFinite(val)) return 0;
  switch (shape) {
    case 'square':
      return val * val;
    case 'equilateral_triangle':
      return (Math.sqrt(3) / 4) * val * val;
    case 'semicircle':
      return (Math.PI / 8) * val * val;
    case 'custom_area':
      return Math.max(0, val);
    default:
      return val * val;
  }
}

/**
 * Formats a clean multiple of pi or fraction when exact, plus decimal approximation
 */
function formatPiMultiple(ratio: number): string | null {
  if (!Number.isFinite(ratio)) return null;
  if (Math.abs(ratio) < 1e-5) return '0';
  for (let den = 1; den <= 15; den++) {
    const num = Math.round(ratio * den);
    if (Math.abs(ratio - num / den) < 5e-4) {
      if (den === 1) {
        return num === 1 ? 'π' : `${num}π`;
      }
      return num === 1 ? `π/${den}` : `${num}π/${den}`;
    }
  }
  return null;
}

function formatSimpleFraction(val: number): string | null {
  if (!Number.isFinite(val)) return null;
  if (Math.abs(val - Math.round(val)) < 5e-4) return String(Math.round(val));
  for (let den = 2; den <= 12; den++) {
    const num = Math.round(val * den);
    if (Math.abs(val - num / den) < 5e-4) {
      return `${num}/${den}`;
    }
  }
  return null;
}

export function computeCalculusMetrics(config: CalculusGraphConfig): CalculusComputationResult {
  const c1 = compileMathExpression(config.fn1 || 'x^2');
  if (c1.error) {
    return {
      valid: false,
      error: `Lỗi hàm f(x): ${c1.error}`,
      value: 0,
      displayValue: '—',
      formulaLatex: '',
      intersections: [],
    };
  }

  const hasSecond = Boolean(config.hasFn2 && config.fn2 && config.fn2.trim());
  const c2 = hasSecond ? compileMathExpression(config.fn2 || '0') : null;
  if (c2 && c2.error) {
    return {
      valid: false,
      error: `Lỗi hàm g(x): ${c2.error}`,
      value: 0,
      displayValue: '—',
      formulaLatex: '',
      intersections: [],
    };
  }

  const aVal = parseBoundExpression(config.aExpr ?? config.a, config.a);
  const bVal = parseBoundExpression(config.bExpr ?? config.b, config.b);
  const lo = Math.min(aVal, bVal);
  const hi = Math.max(aVal, bVal);

  if (!Number.isFinite(lo) || !Number.isFinite(hi) || Math.abs(hi - lo) < 1e-5) {
    return {
      valid: false,
      error: 'Cận a và b phải khác nhau (a < b).',
      value: 0,
      displayValue: '—',
      formulaLatex: '',
      intersections: [],
    };
  }

  const aLbl = formatBoundLabel(lo, config.aExpr);
  const bLbl = formatBoundLabel(hi, config.bExpr);
  const fn1Clean = c1.displayFormula.replace(/^(y|f\(x\))\s*=\s*/i, '');
  const fn2Clean = c2 ? c2.displayFormula.replace(/^(y|f\(x\)|g\(x\))\s*=\s*/i, '') : '0';

  if (config.mode === 'area') {
    const integrand = (x: number) => {
      const y1 = c1.fn(x);
      const y2 = c2 ? c2.fn(x) : 0;
      if (!Number.isFinite(y1) || !Number.isFinite(y2)) return 0;
      return Math.abs(y1 - y2);
    };
    const areaVal = simpsonIntegrate(integrand, lo, hi, 420);
    const frac = formatSimpleFraction(areaVal);
    const piStr = !frac ? formatPiMultiple(areaVal / Math.PI) : null;
    const decStr = Number(areaVal.toFixed(3)).toString();
    const displayValue = frac && frac !== decStr
      ? `${frac} ≈ ${decStr}`
      : piStr
      ? `${piStr} ≈ ${decStr}`
      : decStr;

    const intersections = findCurveIntersections(
      c1.fn,
      c2 ? c2.fn : () => 0,
      lo,
      hi
    );

    const exprLatex = hasSecond
      ? `\\left|(${fn1Clean}) - (${fn2Clean})\\right|`
      : `\\left|${fn1Clean}\\right|`;
    const formulaLatex = `S = \\int_{${aLbl}}^{${bLbl}} ${exprLatex}\\,dx`;

    return {
      valid: true,
      value: areaVal,
      displayValue,
      formulaLatex,
      intersections,
    };
  }

  if (config.mode === 'solid_cross_section') {
    const shape = config.crossSectionShape || 'square';
    const integrand = (x: number) => evaluateCrossSectionArea(c1.fn(x), shape);
    const volVal = simpsonIntegrate(integrand, lo, hi, 380);
    const frac = formatSimpleFraction(volVal);
    const piStr = !frac ? formatPiMultiple(volVal / Math.PI) : null;
    const decStr = Number(volVal.toFixed(3)).toString();
    const displayValue = frac && frac !== decStr
      ? `${frac} ≈ ${decStr}`
      : piStr
      ? `${piStr} ≈ ${decStr}`
      : decStr;

    let sxFormula = `[f(x)]^2`;
    if (shape === 'equilateral_triangle') sxFormula = `\\dfrac{\\sqrt{3}}{4}[f(x)]^2`;
    else if (shape === 'semicircle') sxFormula = `\\dfrac{\\pi}{8}[f(x)]^2`;
    else if (shape === 'custom_area') sxFormula = `S(x)`;

    const formulaLatex = `V = \\int_{${aLbl}}^{${bLbl}} ${sxFormula}\\,dx`;

    return {
      valid: true,
      value: volVal,
      displayValue,
      formulaLatex,
      intersections: [],
    };
  }

  // solid_revolution around Ox
  const integrand = (x: number) => {
    const y1 = c1.fn(x);
    const y2 = c2 ? c2.fn(x) : 0;
    if (!Number.isFinite(y1) || !Number.isFinite(y2)) return 0;
    return Math.abs(y1 * y1 - y2 * y2);
  };
  const vOverPi = simpsonIntegrate(integrand, lo, hi, 420);
  const volVal = Math.PI * vOverPi;
  const piStr = formatPiMultiple(vOverPi);
  const decStr = Number(volVal.toFixed(3)).toString();
  const displayValue = piStr ? `${piStr} ≈ ${decStr}` : `${Number(vOverPi.toFixed(2))}π ≈ ${decStr}`;

  const exprLatex = hasSecond
    ? `\\left|(${fn1Clean})^2 - (${fn2Clean})^2\\right|`
    : `(${fn1Clean})^2`;
  const formulaLatex = `V = \\pi \\int_{${aLbl}}^{${bLbl}} ${exprLatex}\\,dx`;

  return {
    valid: true,
    value: volVal,
    valueOverPi: vOverPi,
    displayValue,
    formulaLatex,
    intersections: [],
  };
}

/**
 * Trang bị sẵn các hình minh họa chuẩn SGK Toán 12 (Diện tích hình phẳng, Thể tích vật thể & Vật thể tròn xoay)
 */
export const CALCULUS_PRESETS: CalculusPresetItem[] = [
  // 1. Diện tích hình phẳng
  {
    id: 'area_parabol_ox',
    title: 'Hình thang cong Parabol',
    subtitle: 'y = x² + 1, Ox, [0; 2]',
    mode: 'area',
    config: {
      mode: 'area',
      fn1: 'y = x^2 + 1',
      hasFn2: false,
      a: 0,
      b: 2,
      aExpr: '0',
      bExpr: '2',
      curve1Color: '#38bdf8',
      fillColor: 'rgba(56, 189, 248, 0.28)',
      hatchPattern: true,
      title: 'Hình thang cong Parabol',
    },
  },
  {
    id: 'area_two_curves',
    title: 'Miền giữa Parabol & Đường thẳng',
    subtitle: 'y = x² và y = x + 2, [-1; 2]',
    mode: 'area',
    config: {
      mode: 'area',
      fn1: 'y = x^2',
      fn2: 'y = x + 2',
      hasFn2: true,
      a: -1,
      b: 2,
      aExpr: '-1',
      bExpr: '2',
      curve1Color: '#38bdf8',
      curve2Color: '#facc15',
      fillColor: 'rgba(56, 189, 248, 0.28)',
      hatchPattern: true,
      title: 'Diện tích giữa 2 đường cong',
    },
  },
  {
    id: 'area_cubic_cross_ox',
    title: 'Hàm bậc ba cắt trục Ox',
    subtitle: 'y = x³ - 3x, Ox, [-1.7; 2]',
    mode: 'area',
    config: {
      mode: 'area',
      fn1: 'y = x^3 - 3x',
      hasFn2: false,
      a: -1.7,
      b: 2,
      aExpr: '-1.7',
      bExpr: '2',
      curve1Color: '#4ade80',
      fillColor: 'rgba(74, 222, 128, 0.26)',
      hatchPattern: true,
      title: 'Hàm số đổi dấu trên [a; b]',
    },
  },

  // 2. Thể tích vật thể theo thiết diện S(x)
  {
    id: 'solid_square_section',
    title: 'Vật thể thiết diện Hình Vuông',
    subtitle: 'Cạnh f(x) = √(x + 1), [0; 3]',
    mode: 'solid_cross_section',
    config: {
      mode: 'solid_cross_section',
      fn1: 'y = √(x + 1)',
      crossSectionShape: 'square',
      a: 0,
      b: 3,
      aExpr: '0',
      bExpr: '3',
      sliceX: 1.5,
      curve1Color: '#fb923c',
      fillColor: 'rgba(251, 146, 60, 0.28)',
      hatchPattern: true,
      title: 'Thiết diện hình vuông S(x) = f(x)²',
    },
  },
  {
    id: 'solid_triangle_section',
    title: 'Vật thể thiết diện Tam Giác Đều',
    subtitle: 'Cạnh f(x) = 2.2 - 0.35x², [-2; 2]',
    mode: 'solid_cross_section',
    config: {
      mode: 'solid_cross_section',
      fn1: 'y = 2.2 - 0.35x^2',
      crossSectionShape: 'equilateral_triangle',
      a: -2,
      b: 2,
      aExpr: '-2',
      bExpr: '2',
      sliceX: 0,
      curve1Color: '#4ade80',
      fillColor: 'rgba(74, 222, 128, 0.28)',
      hatchPattern: true,
      title: 'Thiết diện tam giác đều',
    },
  },
  {
    id: 'solid_semicircle_section',
    title: 'Vật thể thiết diện Nửa Hình Tròn',
    subtitle: 'Đường kính f(x) = 2sin(x) + 0.8, [0; π]',
    mode: 'solid_cross_section',
    config: {
      mode: 'solid_cross_section',
      fn1: 'y = 2sin(x) + 0.8',
      crossSectionShape: 'semicircle',
      a: 0,
      b: Math.PI,
      aExpr: '0',
      bExpr: 'pi',
      sliceX: Math.PI / 2,
      curve1Color: '#38bdf8',
      fillColor: 'rgba(56, 189, 248, 0.28)',
      hatchPattern: true,
      title: 'Thiết diện nửa hình tròn',
    },
  },

  // 3. Thể tích vật thể tròn xoay quanh Ox
  {
    id: 'rev_cone',
    title: 'Khối Nón Tròn Xoay',
    subtitle: 'y = 0.5x quay quanh Ox, [0; 4]',
    mode: 'solid_revolution',
    config: {
      mode: 'solid_revolution',
      fn1: 'y = 0.5x',
      hasFn2: false,
      a: 0,
      b: 4,
      aExpr: '0',
      bExpr: '4',
      sliceX: 2.6,
      curve1Color: '#facc15',
      fillColor: 'rgba(56, 189, 248, 0.30)',
      title: 'Khối nón tròn xoay',
    },
  },
  {
    id: 'rev_paraboloid',
    title: 'Khối Paraboloid Tròn Xoay',
    subtitle: 'y = √x quay quanh Ox, [0; 4]',
    mode: 'solid_revolution',
    config: {
      mode: 'solid_revolution',
      fn1: 'y = √(x)',
      hasFn2: false,
      a: 0,
      b: 4,
      aExpr: '0',
      bExpr: '4',
      sliceX: 2.2,
      curve1Color: '#38bdf8',
      fillColor: 'rgba(56, 189, 248, 0.30)',
      title: 'Chén Paraboloid tròn xoay',
    },
  },
  {
    id: 'rev_vase_sin',
    title: 'Khối Lọ Hoa Tròn Xoay',
    subtitle: 'y = 1.1 + 0.45sin(x), [0; 4]',
    mode: 'solid_revolution',
    config: {
      mode: 'solid_revolution',
      fn1: 'y = 1.1 + 0.45sin(x)',
      hasFn2: false,
      a: 0,
      b: 4,
      aExpr: '0',
      bExpr: '4',
      sliceX: 2.1,
      curve1Color: '#fb923c',
      fillColor: 'rgba(251, 146, 60, 0.28)',
      title: 'Lọ hoa tròn xoay quanh Ox',
    },
  },
  {
    id: 'rev_washer_hollow',
    title: 'Khối Tròn Xoay Rỗng (2 hàm)',
    subtitle: 'f(x) = 2 - 0.15x², g(x) = 0.7, [-2; 2]',
    mode: 'solid_revolution',
    config: {
      mode: 'solid_revolution',
      fn1: 'y = 2 - 0.15x^2',
      fn2: 'y = 0.7',
      hasFn2: true,
      a: -2,
      b: 2,
      aExpr: '-2',
      bExpr: '2',
      sliceX: 0.4,
      curve1Color: '#38bdf8',
      curve2Color: '#facc15',
      fillColor: 'rgba(56, 189, 248, 0.28)',
      title: 'Vật thể tròn xoay giới hạn bởi 2 đường cong',
    },
  },
];
