import {
  CalculusGraphConfig,
  GeometryAuxiliary,
  StrokeVertex,
  WhiteboardTool,
} from '../types';
import { getGeminiApiKey } from './geminiClient';
import {
  findCurveIntersections,
  parseBoundExpression,
} from './calculusUtils';
import { compileMathExpression, extractGraphEquationFromOcrText } from './mathExpressionParser';
import { stripVietnameseDiacritics } from './handwritingConceptShapes';

export interface ParsedBoardDiagram {
  recognizedText: string;
  kind: 'geometry' | 'calculus_area' | 'calculus_revolution' | 'graph';
  tool: WhiteboardTool;
  /** Ordered vertex names matching the geometry vertex layout */
  vertexNames?: string[];
  /** Vertex name where there is a 90° angle (e.g., "A" in "tam giác ABC vuông tại A") */
  rightAngleAt?: string;
  /** Vertical edge from apex to base vertex (e.g., "SA" in "SA vuông góc đáy") */
  perpendicularBaseEdge?: string;
  /** Additional geometric elements parsed from the problem */
  auxiliaries?: GeometryAuxiliary[];
  /** Calculus area / solid of revolution parameters */
  calculusConfig?: CalculusGraphConfig;
  /** Function graph equation (e.g. y = x^2 - 2x) */
  equation?: string;
}

const VIBRANT_CALCULUS_PALETTES = [
  { curve1: '#38bdf8', curve2: '#fb7185', fill: 'rgba(56, 189, 248, 0.34)' },
  { curve1: '#34d399', curve2: '#facc15', fill: 'rgba(52, 211, 153, 0.34)' },
  { curve1: '#c084fc', curve2: '#38bdf8', fill: 'rgba(192, 132, 252, 0.34)' },
];

function findCompiledIntersections(fn1Expr: string, fn2Expr?: string): number[] {
  const c1 = compileMathExpression(fn1Expr || 'x^2');
  if (c1.error) return [];
  const c2 = fn2Expr && fn2Expr.trim() ? compileMathExpression(fn2Expr) : null;
  const f2 = c2 && !c2.error ? c2.fn : (_x: number) => 0;
  return findCurveIntersections(c1.fn, f2, -8, 8, 240);
}

function cleanFormulaSnippet(raw: string): string {
  return raw
    .trim()
    .replace(/[.;,]+$/, '')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/−|–|—/g, '-')
    .replace(/×|·/g, '*')
    .replace(/√\(([^)]+)\)/g, 'sqrt($1)')
    .replace(/√([a-zA-Z0-9]+)/g, 'sqrt($1)')
    .replace(/^y\s*=\s*/i, '')
    .replace(/^f\(x\)\s*=\s*/i, '')
    .replace(/^g\(x\)\s*=\s*/i, '')
    .trim();
}

function normalizeMathBound(raw: string): { val: number; expr?: string } | null {
  const cleaned = raw
    .trim()
    .replace(/[.,;]+$/, '')
    .replace(/−|–|—/g, '-')
    .replace(/π/g, 'pi');
  const val = parseBoundExpression(cleaned, NaN);
  if (!Number.isFinite(val)) return null;
  const expr = /pi|\/|sqrt|e/i.test(cleaned) ? cleaned : undefined;
  return { val, expr };
}

/**
 * Parse Vietnamese math geometry / calculus problem text locally with high precision.
 */
export function parseBoardProblemLocally(rawText?: string | null): ParsedBoardDiagram | null {
  if (!rawText || !rawText.trim()) return null;
  const text = rawText.trim();
  const norm = stripVietnameseDiacritics(text)
    .toLowerCase()
    .replace(/△|Δ/g, ' tam giac ')
    .replace(/\s+/g, ' ')
    .trim();

  // =========================================================================
  // 1. THỂ TÍCH VẬT THỂ TRÒN XOAY (QUAY QUANH TRỤC Ox)
  // =========================================================================
  const isRevolution =
    /tron xoay|quay quanh|vat the tron xoay|khoi tron xoay/.test(norm);
  // =========================================================================
  // 2. DIỆN TÍCH HÌNH PHẲNG (TÍCH PHÂN)
  // =========================================================================
  const isAreaProblem =
    !isRevolution &&
    /dien tich hinh phang|hinh thang cong|hinh phang gioi han|tich phan/.test(norm);

  if (isRevolution || isAreaProblem) {
    const eqRegex = /(?:y|f\s*\(\s*x\s*\)|g\s*\(\s*x\s*\))\s*=\s*([^,;]+?)(?=(?:,|;|\bvà\b|\bva\b|\bx\s*=|\btrục\b|\btruc\b|\bquay\b|$))/gi;
    const formulas: string[] = [];
    let m: RegExpExecArray | null;
    while ((m = eqRegex.exec(text)) !== null) {
      const f = cleanFormulaSnippet(m[1]);
      if (f && !/^0$/.test(f)) {
        const test = compileMathExpression(f);
        if (!test.error) {
          formulas.push(f);
        }
      } else if (/^0$/.test(f)) {
        formulas.push('0');
      }
    }

    const mentionsOx = /truc hoanh|\box\b|\by\s*=\s*0\b/.test(norm);
    const nonZeroFormulas = formulas.filter((f) => f !== '0');
    const fn1 = nonZeroFormulas[0] || (isRevolution ? 'sqrt(x)' : 'x^2');
    const hasExplicitFn2 = nonZeroFormulas.length >= 2;
    const fn2 = hasExplicitFn2 ? nonZeroFormulas[1] : undefined;

    const xBoundRegex = /\bx\s*=\s*([-+]?(?:\d+(?:\.\d+)?|\d*pi(?:\/\d+)?|pi\/\d+|e|sqrt\([^)]+\)|[-+]?\d+\/\d+))/gi;
    const bounds: Array<{ val: number; expr?: string }> = [];
    let bm: RegExpExecArray | null;
    while ((bm = xBoundRegex.exec(text)) !== null) {
      const parsedB = normalizeMathBound(bm[1]);
      if (parsedB) bounds.push(parsedB);
    }

    if (bounds.length < 2) {
      const bracketMatch = text.match(/\[\s*([^;,\]]+)\s*[;,]\s*([^;\]]+)\s*\]/);
      if (bracketMatch) {
        const b1 = normalizeMathBound(bracketMatch[1]);
        const b2 = normalizeMathBound(bracketMatch[2]);
        if (b1 && b2) {
          bounds.length = 0;
          bounds.push(b1, b2);
        }
      }
    }

    if (bounds.length === 1 && /truc tung|\boy\b/.test(norm)) {
      bounds.push({ val: 0 });
    }

    let aVal = 0;
    let bVal = 2;
    let aExpr: string | undefined;
    let bExpr: string | undefined;

    if (bounds.length >= 2) {
      const sorted = [bounds[0], bounds[1]].sort((u, v) => u.val - v.val);
      aVal = sorted[0].val;
      bVal = sorted[1].val;
      aExpr = sorted[0].expr;
      bExpr = sorted[1].expr;
    } else if (hasExplicitFn2 || mentionsOx) {
      const roots = findCompiledIntersections(fn1, hasExplicitFn2 ? fn2 : '0');
      if (roots.length >= 2) {
        aVal = roots[0];
        bVal = roots[roots.length - 1];
      } else if (bounds.length === 1 && roots.length >= 1) {
        const r = roots.find((rv) => Math.abs(rv - bounds[0].val) > 0.1) ?? roots[0];
        if (r < bounds[0].val) {
          aVal = r;
          bVal = bounds[0].val;
          bExpr = bounds[0].expr;
        } else {
          aVal = bounds[0].val;
          aExpr = bounds[0].expr;
          bVal = r;
        }
      } else if (bounds.length === 1) {
        aVal = Math.min(0, bounds[0].val);
        bVal = Math.max(2, bounds[0].val);
      }
    } else if (bounds.length === 1) {
      aVal = Math.min(0, bounds[0].val);
      bVal = Math.max(bounds[0].val, aVal + 2);
    }

    const palette = isRevolution ? VIBRANT_CALCULUS_PALETTES[2] : VIBRANT_CALCULUS_PALETTES[0];
    const mode = isRevolution ? 'solid_revolution' : 'area';

    return {
      recognizedText: text,
      kind: isRevolution ? 'calculus_revolution' : 'calculus_area',
      tool: isRevolution ? 'shape_solid_revolution_volume' : 'shape_curved_trapezoid_area',
      calculusConfig: {
        mode,
        fn1,
        fn2,
        hasFn2: Boolean(hasExplicitFn2 && fn2),
        a: aVal,
        b: bVal,
        aExpr,
        bExpr,
        curve1Color: palette.curve1,
        curve2Color: palette.curve2,
        fillColor: palette.fill,
        hatchPattern: !isRevolution,
      },
    };
  }

  // =========================================================================
  // 3. HÌNH HỌC PHẲNG & HÌNH HỌC KHÔNG GIAN (TÊN ĐỈNH + YẾU TỐ PHỤ)
  // =========================================================================
  let tool: WhiteboardTool | null = null;
  let vertexNames: string[] | undefined;
  let rightAngleAt: string | undefined;
  let perpendicularBaseEdge: string | undefined;

  if (/hinh chop\s*(?:tu giac|deu)?\s*(?:s\.?\s*([A-Z]{4}))?/i.test(norm) || /\bs\.?([A-Z]{4})\b/.test(text)) {
    tool = 'pyramid_quad';
    const m = text.match(/\b([A-Z])\.?\s*([A-Z])([A-Z])([A-Z])([A-Z])\b/);
    if (m) vertexNames = [m[1], m[2], m[3], m[4], m[5]];
    else vertexNames = ['S', 'A', 'B', 'C', 'D'];
  } else if (/hinh chop\s*(?:tam giac|deu)?|tu dien/.test(norm) || /\b([A-Z])\.?\s*([A-Z]{3})\b/.test(text)) {
    tool = 'pyramid_tri';
    const m = text.match(/\b([A-Z])\.?\s*([A-Z])([A-Z])([A-Z])\b/);
    if (m) vertexNames = [m[1], m[2], m[3], m[4]];
    else {
      const tdMatch = text.match(/tu\s*dien\s+([A-Z])([A-Z])([A-Z])([A-Z])/i);
      vertexNames = tdMatch
        ? [tdMatch[1].toUpperCase(), tdMatch[2].toUpperCase(), tdMatch[3].toUpperCase(), tdMatch[4].toUpperCase()]
        : ['S', 'A', 'B', 'C'];
    }
  } else if (/lang tru/.test(norm)) {
    tool = 'prism_tri';
    const m = text.match(/([A-Z])([A-Z])([A-Z])\.([A-Z]'?)([A-Z]'?)([A-Z]'?)/);
    if (m) {
      vertexNames = [m[4], m[5], m[6], m[1], m[2], m[3]];
    } else {
      vertexNames = ["A'", "B'", "C'", 'A', 'B', 'C'];
    }
  } else if (/lap phuong/.test(norm)) {
    tool = 'cube';
    const m = text.match(/([A-Z])([A-Z])([A-Z])([A-Z])\.([A-Z]'?)([A-Z]'?)([A-Z]'?)([A-Z]'?)/);
    if (m) {
      vertexNames = [m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8]];
    } else {
      vertexNames = ['A', 'B', 'C', 'D', "A'", "B'", "C'", "D'"];
    }
  } else if (/hinh hop/.test(norm)) {
    tool = 'cuboid';
    const m = text.match(/([A-Z])([A-Z])([A-Z])([A-Z])\.([A-Z]'?)([A-Z]'?)([A-Z]'?)([A-Z]'?)/);
    if (m) {
      vertexNames = [m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8]];
    } else {
      vertexNames = ['A', 'B', 'C', 'D', "A'", "B'", "C'", "D'"];
    }
  } else if (/hinh non|khoi non|mat non/.test(norm)) {
    tool = 'cone';
    const centerMatch = text.match(/(?:tam|đáy tâm|day tam)\s*\(?\s*([A-Z])\s*\)?/i);
    const apexMatch = text.match(/đỉnh\s+([A-Z])/i);
    vertexNames = [apexMatch ? apexMatch[1].toUpperCase() : 'S', centerMatch ? centerMatch[1].toUpperCase() : 'O'];
  } else if (/hinh tru|khoi tru|mat tru/.test(norm)) {
    tool = 'revolution_cylinder';
    vertexNames = ['O', "O'"];
  } else if (/hinh cau|mat cau|khoi cau/.test(norm)) {
    tool = 'sphere';
    const centerMatch = text.match(/(?:tam|\()\s*([A-Z])\s*\)?/);
    vertexNames = [centerMatch ? centerMatch[1] : 'O'];
  } else if (/duong tron|hinh tron/.test(norm)) {
    tool = 'circle';
    const centerMatch = text.match(/(?:duong tron|hinh tron|tam)\s*\(?\s*([A-Z])\s*[;)]?/i);
    vertexNames = [centerMatch ? centerMatch[1].toUpperCase() : 'O'];
  } else if (/elip/.test(norm)) {
    tool = 'ellipse';
  } else if (/hinh vuong/.test(norm)) {
    tool = 'square';
    const m = text.match(/(?:hinh\s*vuong|vuong)\s+([A-Z])([A-Z])([A-Z])([A-Z])/i);
    if (m) vertexNames = [m[1].toUpperCase(), m[2].toUpperCase(), m[3].toUpperCase(), m[4].toUpperCase()];
  } else if (/hinh chu nhat|chu nhat|\bhcn\b/.test(norm)) {
    tool = 'rectangle';
    const m = text.match(/(?:chu\s*nhat|hcn)\s+([A-Z])([A-Z])([A-Z])([A-Z])/i);
    if (m) vertexNames = [m[1].toUpperCase(), m[2].toUpperCase(), m[3].toUpperCase(), m[4].toUpperCase()];
  } else if (/hinh binh hanh|\bhbh\b/.test(norm)) {
    tool = 'parallelogram';
    const m = text.match(/(?:binh\s*hanh|hbh)\s+([A-Z])([A-Z])([A-Z])([A-Z])/i);
    if (m) vertexNames = [m[1].toUpperCase(), m[2].toUpperCase(), m[3].toUpperCase(), m[4].toUpperCase()];
  } else if (/hinh thoi/.test(norm)) {
    tool = 'rhombus';
    const m = text.match(/thoi\s+([A-Z])([A-Z])([A-Z])([A-Z])/i);
    if (m) vertexNames = [m[1].toUpperCase(), m[2].toUpperCase(), m[3].toUpperCase(), m[4].toUpperCase()];
  } else if (/hinh thang/.test(norm)) {
    tool = 'trapezoid';
    const m = text.match(/thang(?:\s+vuong|\s+can)?\s+([A-Z])([A-Z])([A-Z])([A-Z])/i);
    if (m) vertexNames = [m[1].toUpperCase(), m[2].toUpperCase(), m[3].toUpperCase(), m[4].toUpperCase()];
  } else if (/tu giac/.test(norm)) {
    tool = 'quadrilateral';
    const m = text.match(/tu\s*giac\s+([A-Z])([A-Z])([A-Z])([A-Z])/i);
    if (m) vertexNames = [m[1].toUpperCase(), m[2].toUpperCase(), m[3].toUpperCase(), m[4].toUpperCase()];
  } else if (/tam giac/.test(norm)) {
    if (/tam giac(?:\s+[A-Z]{3})?\s+vuong(?:\s+can)?/.test(norm) || /vuong\s+tai\s+[a-z]/.test(norm)) {
      tool = 'right_triangle';
      const raMatch = text.match(/vuông\s+tại\s+([A-Z])/i) || stripVietnameseDiacritics(text).match(/vuong\s+tai\s+([A-Z])/i);
      if (raMatch) rightAngleAt = raMatch[1].toUpperCase();
    } else if (/tam giac(?:\s+[A-Z]{3})?\s+deu/.test(norm)) {
      tool = 'equilateral_triangle';
    } else if (/tam giac(?:\s+[A-Z]{3})?\s+can/.test(norm)) {
      tool = 'isosceles_triangle';
    } else {
      tool = 'triangle';
    }

    const triMatch = text.match(/(?:tam\s*giac|△|Δ)\s*([A-Z])([A-Z])([A-Z])\b/i);
    if (triMatch) {
      vertexNames = [triMatch[1].toUpperCase(), triMatch[2].toUpperCase(), triMatch[3].toUpperCase()];
    } else {
      const plainMatch = text.match(/\b([A-Z])([A-Z])([A-Z])\b/);
      if (plainMatch && !['HCN', 'HBH'].includes(plainMatch[0])) {
        vertexNames = [plainMatch[1], plainMatch[2], plainMatch[3]];
      }
    }
  }

  if (tool) {
    const perpMatch = stripVietnameseDiacritics(text).match(/\b([A-Z]{2})\s*(?:vuong goc|⊥|\|_)\s*(?:voi\s*)?(?:day|mat phang|\([A-Z]+\))/i);
    if (perpMatch) {
      perpendicularBaseEdge = perpMatch[1].toUpperCase();
    }

    const auxiliaries = extractGeometryAuxiliariesFromText(text, tool, vertexNames);
    if (perpendicularBaseEdge && (tool === 'pyramid_tri' || tool === 'pyramid_quad')) {
      const top = perpendicularBaseEdge[0];
      const baseFoot = perpendicularBaseEdge[1];
      const otherBase = (vertexNames || ['S', 'A', 'B', 'C']).find((v) => v !== top && v !== baseFoot) || 'B';
      auxiliaries.push({
        type: 'right_angle',
        at: baseFoot,
        edgeStart: top,
        edgeEnd: otherBase,
      });
    }

    return {
      recognizedText: text,
      kind: 'geometry',
      tool,
      vertexNames,
      rightAngleAt,
      perpendicularBaseEdge,
      auxiliaries,
    };
  }

  // =========================================================================
  // 4. ĐỒ THỊ HÀM SỐ (nếu có công thức y = ...)
  // =========================================================================
  const eqExtracted = extractGraphEquationFromOcrText(text);
  if (eqExtracted) {
    return {
      recognizedText: text,
      kind: 'graph',
      tool: 'func_custom_equation',
      equation: eqExtracted.equation,
    };
  }

  return null;
}

/**
 * Extracts auxiliary geometric elements (altitude, midpoint, median, bisector, centroid, diameter, tangent, segments)
 * from Vietnamese math problem statements.
 */
export function extractGeometryAuxiliariesFromText(
  text: string,
  tool: WhiteboardTool,
  vertexNames?: string[]
): GeometryAuxiliary[] {
  const aux: GeometryAuxiliary[] = [];
  const norm = stripVietnameseDiacritics(text);
  const vList = vertexNames || [];

  const oppositePairOnTriangle = (fromVertex: string): [string, string] | null => {
    if (vList.length >= 3) {
      const others = vList.slice(0, 3).filter((v) => v !== fromVertex);
      if (others.length === 2) return [others[0], others[1]];
    }
    return null;
  };

  // 1. Đường cao AH (hoặc đường cao AH của BC / kẻ đường cao AH vuông góc BC)
  const altRegex = /(?:duong\s*cao|ke\s*cao|ha\s*duong\s*cao)\s+([A-Z])([A-Z])(?:\s*(?:cua|vuong\s*goc(?:\s*voi)?|xuong|len|tai)\s*([A-Z])([A-Z]))?/gi;
  let am: RegExpExecArray | null;
  while ((am = altRegex.exec(norm)) !== null) {
    const from = am[1].toUpperCase();
    const foot = am[2].toUpperCase();
    let edgeStart = am[3]?.toUpperCase();
    let edgeEnd = am[4]?.toUpperCase();
    if (!edgeStart || !edgeEnd) {
      const opp = oppositePairOnTriangle(from);
      if (opp) {
        edgeStart = opp[0];
        edgeEnd = opp[1];
      }
    }
    if (edgeStart && edgeEnd) {
      aux.push({ type: 'altitude', from, edgeStart, edgeEnd, label: foot });
    }
  }

  // Also "AH ⊥ BC" where A is vertex and H is on BC
  const perpLineRegex = /\b([A-Z])([A-Z])\s*(?:vuong\s*goc(?:\s*voi)?|⊥)\s*([A-Z])([A-Z])\b/gi;
  let pm: RegExpExecArray | null;
  while ((pm = perpLineRegex.exec(norm)) !== null) {
    const p1 = pm[1].toUpperCase();
    const p2 = pm[2].toUpperCase();
    const eA = pm[3].toUpperCase();
    const eB = pm[4].toUpperCase();
    if (tool === 'pyramid_tri' || tool === 'pyramid_quad') continue;
    const exists = aux.some(
      (a) => a.type === 'altitude' && ((a.from === p1 && a.label === p2) || (a.from === p2 && a.label === p1))
    );
    if (!exists && (vList.includes(p1) || vList.includes(p2))) {
      const from = vList.includes(p1) ? p1 : p2;
      const foot = from === p1 ? p2 : p1;
      aux.push({ type: 'altitude', from, edgeStart: eA, edgeEnd: eB, label: foot });
    }
  }

  // 2. Trung điểm M của BC / M, N lần lượt là trung điểm AB, AC
  const midPairRegex = /\b([A-Z])\s*,\s*([A-Z])\s*(?:lan\s*luot\s*)?(?:la\s*)?trung\s*diem\s*(?:cua\s*)?([A-Z]{2})\s*(?:,|va)\s*([A-Z]{2})/gi;
  let mp: RegExpExecArray | null;
  while ((mp = midPairRegex.exec(norm)) !== null) {
    aux.push({
      type: 'midpoint',
      edgeStart: mp[3][0].toUpperCase(),
      edgeEnd: mp[3][1].toUpperCase(),
      label: mp[1].toUpperCase(),
    });
    aux.push({
      type: 'midpoint',
      edgeStart: mp[4][0].toUpperCase(),
      edgeEnd: mp[4][1].toUpperCase(),
      label: mp[2].toUpperCase(),
    });
  }

  const singleMidRegex = /\b([A-Z])\s+(?:la\s*)?trung\s*diem\s*(?:cua\s*)?(?:canh\s*|doan\s*)?([A-Z])([A-Z])\b/gi;
  let sm: RegExpExecArray | null;
  while ((sm = singleMidRegex.exec(norm)) !== null) {
    const label = sm[1].toUpperCase();
    const edgeStart = sm[2].toUpperCase();
    const edgeEnd = sm[3].toUpperCase();
    if (!aux.some((a) => a.type === 'midpoint' && a.label === label)) {
      aux.push({ type: 'midpoint', edgeStart, edgeEnd, label });
    }
  }

  const singleMidAltRegex = /trung\s*diem\s+([A-Z])\s+(?:cua\s*)?(?:canh\s*|doan\s*)?([A-Z])([A-Z])\b/gi;
  let sma: RegExpExecArray | null;
  while ((sma = singleMidAltRegex.exec(norm)) !== null) {
    const label = sma[1].toUpperCase();
    const edgeStart = sma[2].toUpperCase();
    const edgeEnd = sma[3].toUpperCase();
    if (!aux.some((a) => a.type === 'midpoint' && a.label === label)) {
      aux.push({ type: 'midpoint', edgeStart, edgeEnd, label });
    }
  }

  // 3. Đường trung tuyến AM
  const medRegex = /(?:duong\s*)?trung\s*tuyen\s+([A-Z])([A-Z])(?:\s*(?:cua|len|xuong)\s*([A-Z])([A-Z]))?/gi;
  let mm: RegExpExecArray | null;
  while ((mm = medRegex.exec(norm)) !== null) {
    const from = mm[1].toUpperCase();
    const label = mm[2].toUpperCase();
    let edgeStart = mm[3]?.toUpperCase();
    let edgeEnd = mm[4]?.toUpperCase();
    if (!edgeStart || !edgeEnd) {
      const opp = oppositePairOnTriangle(from);
      if (opp) {
        edgeStart = opp[0];
        edgeEnd = opp[1];
      }
    }
    if (edgeStart && edgeEnd) {
      aux.push({ type: 'median', from, edgeStart, edgeEnd, label });
    }
  }

  // 4. Đường phân giác AD
  const bisRegex = /(?:duong\s*|tia\s*)?phan\s*giac\s+(?:trong\s*)?([A-Z])([A-Z])(?:\s*(?:cua|len|xuong|goc)\s*([A-Z])([A-Z]))?/gi;
  let bm: RegExpExecArray | null;
  while ((bm = bisRegex.exec(norm)) !== null) {
    const from = bm[1].toUpperCase();
    const label = bm[2].toUpperCase();
    let edgeStart = bm[3]?.toUpperCase();
    let edgeEnd = bm[4]?.toUpperCase();
    if (!edgeStart || !edgeEnd) {
      const opp = oppositePairOnTriangle(from);
      if (opp) {
        edgeStart = opp[0];
        edgeEnd = opp[1];
      }
    }
    if (edgeStart && edgeEnd) {
      aux.push({ type: 'angle_bisector', from, edgeStart, edgeEnd, label });
    }
  }

  // 5. Trọng tâm G
  const centRegex = /\b([A-Z])\s+la\s*trong\s*tam|trong\s*tam\s+([A-Z])\b/gi;
  const cm = centRegex.exec(norm);
  if (cm) {
    const label = (cm[1] || cm[2] || 'G').toUpperCase();
    aux.push({ type: 'centroid', label });
  }

  // 6. Đường kính AB / Tiếp tuyến (cho đường tròn)
  if (tool === 'circle') {
    const diamRegex = /duong\s*kinh\s+([A-Z])([A-Z])\b/gi;
    const dm = diamRegex.exec(norm);
    if (dm) {
      aux.push({
        type: 'diameter',
        edgeStart: dm[1].toUpperCase(),
        edgeEnd: dm[2].toUpperCase(),
      });
    }
    const tanRegex = /tiep\s*tuyen(?:\s*tai\s*([A-Z]))?/gi;
    const tm = tanRegex.exec(norm);
    if (tm) {
      aux.push({
        type: 'tangent',
        label: tm[1] ? tm[1].toUpperCase() : 'M',
      });
    }
  }

  // 7. Các đoạn nối thêm: "nối MN", "kẻ đoạn MN", "đoạn thẳng MN", "đường chéo AC, BD"
  const segRegex = /(?:noi|ve\s*doan|ke(?:\s*doan)?|duong\s*cheo)\s+([A-Z])([A-Z])(?:\s*(?:,|va)\s*([A-Z])([A-Z]))?/gi;
  let sgm: RegExpExecArray | null;
  while ((sgm = segRegex.exec(norm)) !== null) {
    aux.push({ type: 'segment', from: sgm[1].toUpperCase(), to: sgm[2].toUpperCase() });
    if (sgm[3] && sgm[4]) {
      aux.push({ type: 'segment', from: sgm[3].toUpperCase(), to: sgm[4].toUpperCase() });
    }
  }

  const midpoints = aux.filter((a) => a.type === 'midpoint' && a.label);
  if (midpoints.length >= 2 && /duong\s*trung\s*binh/.test(norm)) {
    aux.push({ type: 'segment', from: midpoints[0].label, to: midpoints[1].label });
  }

  return aux;
}

/**
 * Applies parsed vertex names and geometric constraints (like "vuông tại A" or "SA ⊥ đáy")
 * onto an existing list of StrokeVertex computed by computeDefaultVertices().
 */
export function applyProblemDetailsToVertices(
  tool: WhiteboardTool,
  baseVertices: StrokeVertex[],
  parsed: ParsedBoardDiagram
): StrokeVertex[] {
  if (!baseVertices || baseVertices.length === 0) return baseVertices;
  const verts = baseVertices.map((v) => ({ ...v }));
  const names = parsed.vertexNames;

  // Special case: right_triangle has vertex[0]=top, vertex[1]=90° corner, vertex[2]=bottom-right
  if (tool === 'right_triangle' && names && names.length >= 3) {
    let ordered = [names[0], names[1], names[2]];
    if (parsed.rightAngleAt) {
      const ra = parsed.rightAngleAt.toUpperCase();
      const others = ordered.filter((n) => n !== ra);
      if (others.length === 2) {
        ordered = [others[0], ra, others[1]];
      }
    }
    for (let i = 0; i < Math.min(3, verts.length); i++) {
      verts[i].name = ordered[i];
    }
    return verts;
  }

  // Triangles
  if (
    (tool === 'triangle' || tool === 'equilateral_triangle' || tool === 'isosceles_triangle') &&
    names &&
    names.length >= 3
  ) {
    for (let i = 0; i < Math.min(3, verts.length); i++) {
      verts[i].name = names[i];
    }
    return verts;
  }

  // Quadrilaterals (4 vertices)
  if (
    (tool === 'quadrilateral' ||
      tool === 'square' ||
      tool === 'rectangle' ||
      tool === 'parallelogram' ||
      tool === 'rhombus' ||
      tool === 'trapezoid') &&
    names &&
    names.length >= 4
  ) {
    for (let i = 0; i < Math.min(4, verts.length); i++) {
      verts[i].name = names[i];
    }
    return verts;
  }

  // Pyramids: vertex[0] is Apex (S), vertex[1..n] are Base (A, B, C[, D])
  if (tool === 'pyramid_tri' || tool === 'pyramid_quad') {
    if (names && names.length >= verts.length) {
      for (let i = 0; i < verts.length; i++) {
        verts[i].name = names[i];
      }
    }
    if (parsed.perpendicularBaseEdge && verts.length >= 2) {
      const footLetter = parsed.perpendicularBaseEdge[1]?.toUpperCase();
      const footIdx = verts.findIndex((v, idx) => idx > 0 && v.name?.toUpperCase() === footLetter);
      const targetIdx = footIdx > 0 ? footIdx : 1;
      verts[0].x = verts[targetIdx].x;
    }
    return verts;
  }

  // Prism / Cube / Cuboid
  if ((tool === 'prism_tri' || tool === 'cube' || tool === 'cuboid') && names && names.length >= verts.length) {
    for (let i = 0; i < verts.length; i++) {
      verts[i].name = names[i];
    }
    return verts;
  }

  // Circle / Sphere / Cone / Cylinder
  if (tool === 'circle' && names && names[0] && verts.length >= 1) {
    verts[0].name = names[0];
    return verts;
  }
  if (tool === 'cone' && names && verts.length >= 2) {
    verts[0].name = names[0] || 'S';
    verts[1].name = names[1] || 'O';
    return verts;
  }
  if ((tool === 'cylinder' || tool === 'revolution_cylinder') && names && verts.length >= 2) {
    verts[0].name = names[0] || 'O';
    verts[1].name = names[1] || "O'";
    return verts;
  }
  if (tool === 'sphere' && names && names[0] && verts.length >= 1) {
    verts[0].name = names[0];
    return verts;
  }

  return verts;
}

/**
 * Uses server-side Gemini multimodal vision (/api/ai/parse-board-problem) to read a handwritten
 * Vietnamese math problem / diagram request and return structured geometry / calculus parameters.
 */
export async function analyzeHandwrittenProblemWithAI(
  imageDataUrl: string,
  hintText?: string | null
): Promise<ParsedBoardDiagram | null> {
  const localFromHint = hintText ? parseBoardProblemLocally(hintText) : null;

  try {
    const cleanBase64 = imageDataUrl.includes(',') ? imageDataUrl.split(',')[1] : imageDataUrl;
    const mimeMatch = imageDataUrl.match(/^data:(image\/\w+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';

    const customKey = getGeminiApiKey();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (customKey) {
      headers['x-gemini-api-key'] = customKey;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);

    const res = await fetch('/api/ai/parse-board-problem', {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        imageBase64: cleanBase64,
        mimeType,
        hintText: hintText || '',
      }),
    });
    clearTimeout(timer);

    if (!res.ok) {
      return localFromHint;
    }

    const payload = await res.json().catch(() => null);
    const parsed = payload?.parsed;
    if (!parsed || typeof parsed !== 'object') {
      return localFromHint;
    }

    const recognizedText = String(parsed.recognizedText || hintText || '').trim();
    const localCross = recognizedText ? parseBoardProblemLocally(recognizedText) : null;

    if (parsed.kind === 'calculus_area' || parsed.kind === 'calculus_revolution') {
      const isRev = parsed.kind === 'calculus_revolution';
      const c = parsed.calculus || {};
      const fn1 = c.fn1 ? cleanFormulaSnippet(String(c.fn1)) : localCross?.calculusConfig?.fn1 || 'x^2';
      const fn2Raw = c.fn2 ? cleanFormulaSnippet(String(c.fn2)) : undefined;
      const hasFn2 = Boolean(c.hasFn2 && fn2Raw && fn2Raw !== '0');
      let aVal = typeof c.a === 'number' && Number.isFinite(c.a) ? c.a : localCross?.calculusConfig?.a ?? 0;
      let bVal = typeof c.b === 'number' && Number.isFinite(c.b) ? c.b : localCross?.calculusConfig?.b ?? 2;
      if (Math.abs(bVal - aVal) < 0.05) {
        const roots = findCompiledIntersections(fn1, hasFn2 ? fn2Raw : '0');
        if (roots.length >= 2) {
          aVal = roots[0];
          bVal = roots[roots.length - 1];
        } else {
          bVal = aVal + 2;
        }
      }
      const palette = isRev ? VIBRANT_CALCULUS_PALETTES[2] : VIBRANT_CALCULUS_PALETTES[0];
      return {
        recognizedText,
        kind: parsed.kind,
        tool: isRev ? 'shape_solid_revolution_volume' : 'shape_curved_trapezoid_area',
        calculusConfig: {
          mode: isRev ? 'solid_revolution' : 'area',
          fn1,
          fn2: hasFn2 ? fn2Raw : undefined,
          hasFn2,
          a: Math.min(aVal, bVal),
          b: Math.max(aVal, bVal),
          aExpr: c.aExpr || undefined,
          bExpr: c.bExpr || undefined,
          curve1Color: palette.curve1,
          curve2Color: palette.curve2,
          fillColor: palette.fill,
          hatchPattern: !isRev,
        },
      };
    }

    if (parsed.kind === 'graph' && parsed.equation) {
      const eqClean = String(parsed.equation).trim();
      const test = compileMathExpression(eqClean);
      if (!test.error) {
        return {
          recognizedText,
          kind: 'graph',
          tool: 'func_custom_equation',
          equation: eqClean.startsWith('y') ? eqClean : `y = ${eqClean}`,
        };
      }
    }

    if (parsed.kind === 'geometry' && parsed.tool) {
      const auxAI: GeometryAuxiliary[] = Array.isArray(parsed.auxiliaries) ? parsed.auxiliaries : [];
      const mergedAux = auxAI.length > 0 ? auxAI : localCross?.auxiliaries || [];
      return {
        recognizedText,
        kind: 'geometry',
        tool: parsed.tool as WhiteboardTool,
        vertexNames:
          Array.isArray(parsed.vertexNames) && parsed.vertexNames.length > 0
            ? parsed.vertexNames.map((v: any) => String(v).trim())
            : localCross?.vertexNames,
        rightAngleAt: parsed.rightAngleAt ? String(parsed.rightAngleAt).trim().toUpperCase() : localCross?.rightAngleAt,
        perpendicularBaseEdge: parsed.perpendicularBaseEdge
          ? String(parsed.perpendicularBaseEdge).trim().toUpperCase()
          : localCross?.perpendicularBaseEdge,
        auxiliaries: mergedAux,
      };
    }

    if (localCross) return localCross;
  } catch (err) {
    console.warn('[smartBoardProblemParser] Server analysis error:', err);
  }

  return localFromHint;
}
