/**
 * High-performance, safe mathematical expression evaluator and MathType-style parser for Math & Physics graphs.
 * Supports natural mathematical notation (implicit multiplication without needing '*'):
 *  - y = 2x^3 - 3x + 1 or y = 2x³ - 3x + 1
 *  - y = (2x + 1)/(x - 1)
 *  - x = 4cos(2πt) or x = 4cos(2*pi*t) or 4cos(2πt - π/3)
 *  - y = 2sin(2x)
 *  - y = 0.5x^4 - 2x^2 + 1
 *  - y = sqrt(4 - x^2) or y = √(4 - x²)
 *  - x = 4e^(-0.2t)cos(2πt)
 *  - (x+1)(x-2), 2(x-1), x cos(x)
 */

export interface ParsedFunctionResult {
  fn: (val: number) => number;
  variableName: 'x' | 't';
  expression: string;
  originalInput: string;
  displayFormula: string;
  latex: string;
  sampleTest?: { at0: number | null; at1: number | null };
  error?: string;
}

/**
 * Converts unicode superscripts (², ³, ⁴, ⁻, etc.) to standard power syntax (^2, ^3, etc.)
 */
export function normalizeSuperscripts(str: string): string {
  const map: Record<string, string> = {
    '⁰': '^0',
    '¹': '^1',
    '²': '^2',
    '³': '^3',
    '⁴': '^4',
    '⁵': '^5',
    '⁶': '^6',
    '⁷': '^7',
    '⁸': '^8',
    '⁹': '^9',
    '⁻': '^-',
    '⁺': '^+',
  };
  return str.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]/g, (char) => map[char] || char);
}

/**
 * Helper: find matching closing delimiter '(' or '{' or '['
 */
function findMatchingDelimiter(str: string, openIdx: number, openChar: string, closeChar: string): number {
  let depth = 0;
  for (let i = openIdx; i < str.length; i++) {
    if (str[i] === openChar) depth++;
    else if (str[i] === closeChar) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/**
 * Helper: find matching opening delimiter scanning backward from closeIdx
 */
function findOpeningDelimiterBackward(str: string, closeIdx: number, openChar: string, closeChar: string): number {
  let depth = 0;
  for (let i = closeIdx; i >= 0; i--) {
    if (str[i] === closeChar) depth++;
    else if (str[i] === openChar) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/**
 * Reads an algebraic atom/group immediately before `slashIdx` or immediately after `slashIdx`
 */
function extractSlashOperandLeft(s: string, slashIdx: number): { start: number; text: string; isParen: boolean } | null {
  let end = slashIdx - 1;
  while (end >= 0 && /\s/.test(s[end])) end--;
  if (end < 0) return null;

  if (s[end] === ')') {
    const open = findOpeningDelimiterBackward(s, end, '(', ')');
    if (open === -1) return null;
    // Do not include leading function name like sin(x) unless it's just (...)
    const beforeOpen = s.slice(Math.max(0, open - 8), open);
    const fnMatch = beforeOpen.match(/(sin|cos|tan|cot|sqrt|cbrt|abs|ln|log10|log2|log|exp|√|∛)\s*$/i);
    if (fnMatch) {
      const start = open - fnMatch[0].length;
      return { start, text: s.slice(start, end + 1), isParen: false };
    }
    return { start: open, text: s.slice(open + 1, end), isParen: true };
  }

  // Scan backward over atom (numbers, letters, ^, __CARET__, π, etc.)
  let start = end;
  while (start >= 0 && /[0-9a-zA-Z_.^π\\{}]/.test(s[start])) {
    start--;
  }
  start++;
  if (start > end) return null;
  return { start, text: s.slice(start, end + 1), isParen: false };
}

function extractSlashOperandRight(s: string, slashIdx: number): { end: number; text: string; isParen: boolean } | null {
  let start = slashIdx + 1;
  while (start < s.length && /\s/.test(s[start])) start++;
  if (start >= s.length) return null;

  if (s[start] === '(') {
    const close = findMatchingDelimiter(s, start, '(', ')');
    if (close === -1) {
      // Unclosed paren while typing: take rest of string
      return { end: s.length - 1, text: s.slice(start + 1), isParen: true };
    }
    return { end: close, text: s.slice(start + 1, close), isParen: true };
  }

  // Check function call like √(x) or sin(x)
  const rest = s.slice(start);
  const fnMatch = rest.match(/^(?:sin|cos|tan|cot|sqrt|cbrt|abs|ln|log10|log2|log|exp|√|∛)\s*\(/i);
  if (fnMatch) {
    const openIdx = start + fnMatch[0].length - 1;
    const closeIdx = findMatchingDelimiter(s, openIdx, '(', ')');
    if (closeIdx !== -1) {
      return { end: closeIdx, text: s.slice(start, closeIdx + 1), isParen: false };
    }
  }

  let end = start;
  while (end < s.length && /[0-9a-zA-Z_.^π\\{}]/.test(s[end])) {
    end++;
  }
  end--;
  if (end < start) return null;
  return { end, text: s.slice(start, end + 1), isParen: false };
}

const CARET_SENTINEL = 'CARETMARKTOKEN';

/**
 * Recursively formats RHS expression into clean KaTeX LaTeX, supporting nested fractions, powers, roots, abs, and cursor markers.
 */
function convertRhsFragmentToLatex(fragment: string): string {
  let s = fragment;
  if (!s.trim()) return '';

  s = normalizeSuperscripts(s);

  // Convert nested function calls first using balanced parens: sqrt(...), cbrt(...), abs(...)
  const replaceBalancedFn = (
    input: string,
    regex: RegExp,
    formatter: (inner: string, rawMatch: string) => string
  ): string => {
    let cur = input;
    for (let pass = 0; pass < 6; pass++) {
      regex.lastIndex = 0;
      const m = regex.exec(cur);
      if (!m) break;
      const openIdx = m.index + m[0].length - 1;
      const closeIdx = findMatchingDelimiter(cur, openIdx, '(', ')');
      if (closeIdx === -1) {
        const inner = cur.slice(openIdx + 1);
        cur = cur.slice(0, m.index) + formatter(inner, m[0]);
        break;
      }
      const inner = cur.slice(openIdx + 1, closeIdx);
      const formatted = formatter(inner, m[0]);
      cur = cur.slice(0, m.index) + formatted + cur.slice(closeIdx + 1);
    }
    return cur;
  };

  const formatSlotInner = (inner: string): string => {
    const t = inner.trim();
    if (!t) return '\\square';
    if (t === CARET_SENTINEL) return `${CARET_SENTINEL}\\square`;
    return convertRhsFragmentToLatex(inner);
  };

  // Handle top-level balanced fractions right-to-left or left-to-right BEFORE converting ^() so (x^2+1)/(x-1) stays intact
  // Protect inner expressions by handling '/' carefully from left to right when not inside a function keyword
  for (let pass = 0; pass < 10; pass++) {
    const slashIdx = s.indexOf('/');
    if (slashIdx === -1) break;
    const left = extractSlashOperandLeft(s, slashIdx);
    const right = extractSlashOperandRight(s, slashIdx);
    const numRaw = left ? left.text : '';
    const denRaw = right ? right.text : '';
    const numLatex = formatSlotInner(numRaw);
    const denLatex = formatSlotInner(denRaw);
    const fracLatex = `\\frac{${numLatex}}{${denLatex}}`;
    const replaceStart = left ? left.start : slashIdx;
    const replaceEnd = right ? right.end + 1 : slashIdx + 1;
    // Wrap in placeholder token so outer passes don't re-match slashes inside fracLatex
    s = s.slice(0, replaceStart) + `__LATEXBLK(${fracLatex})__` + s.slice(replaceEnd);
    // Avoid infinite loop if token didn't remove '/'
    if (s.indexOf('/', replaceStart + fracLatex.length + 14) === slashIdx) break;
  }

  // Handle balanced cube root, sqrt, abs, log10, log2, and trig/log functions
  s = replaceBalancedFn(s, /(?:∛|cbrt)\s*\(/gi, (inner) => `\\sqrt[3]{${formatSlotInner(inner)}}`);
  s = replaceBalancedFn(s, /(?:√|sqrt)\s*\(/gi, (inner) => `\\sqrt{${formatSlotInner(inner)}}`);
  s = replaceBalancedFn(s, /\babs\s*\(/gi, (inner) => `\\left|${formatSlotInner(inner)}\\right|`);
  s = replaceBalancedFn(s, /\bexp\s*\(/gi, (inner) => `e^{${formatSlotInner(inner)}}`);
  s = replaceBalancedFn(s, /\blog10\s*\(/gi, (inner) => `\\log_{10}\\left(${formatSlotInner(inner)}\\right)`);
  s = replaceBalancedFn(s, /\blog2\s*\(/gi, (inner) => `\\log_{2}\\left(${formatSlotInner(inner)}\\right)`);
  s = replaceBalancedFn(s, /\b(arcsin|arccos|arctan|sin|cos|tan|cot|ln|log)\s*\(/gi, (inner, rawMatch) => {
    const fnMatch = rawMatch?.match(/([a-zA-Z]+)/);
    const fnName = fnMatch ? fnMatch[1].toLowerCase() : 'sin';
    return `\\${fnName}\\left(${formatSlotInner(inner)}\\right)`;
  });

  // Handle powers with balanced parens: ^( ... )
  for (let pass = 0; pass < 8; pass++) {
    const match = /\^\s*\(/.exec(s);
    if (!match) break;
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingDelimiter(s, openIdx, '(', ')');
    if (closeIdx === -1) {
      const inner = s.slice(openIdx + 1);
      s = s.slice(0, match.index) + `^{${formatSlotInner(inner)}}`;
      break;
    }
    const inner = s.slice(openIdx + 1, closeIdx);
    s = s.slice(0, match.index) + `^{${formatSlotInner(inner)}}` + s.slice(closeIdx + 1);
  }

  // Handle simple roots without parens: √2, ∛x
  s = s.replace(/∛([0-9a-zA-Zπ]+)/g, '\\sqrt[3]{$1}');
  s = s.replace(/∛\s*$/g, '\\sqrt[3]{\\square}');
  s = s.replace(/√([0-9a-zA-Zπ]+)/g, '\\sqrt{$1}');
  s = s.replace(/√\s*$/g, '\\sqrt{\\square}');

  // Handle |x| bars
  s = s.replace(/\|([^|]+)\|/g, '\\left|$1\\right|');

  // Unwrap protected __LATEXBLK(...)__ blocks safely
  for (let pass = 0; pass < 8 && s.includes('__LATEXBLK('); pass++) {
    const idx = s.indexOf('__LATEXBLK(');
    const start = idx + '__LATEXBLK('.length;
    const close = s.indexOf(')__', start);
    if (close === -1) break;
    s = s.slice(0, idx) + s.slice(start, close) + s.slice(close + 3);
  }

  // Convert π -> \pi, multiplication stars, trig/log names, simple powers
  s = s.replace(/π/g, '\\pi ').replace(/\bpi\b/gi, '\\pi ');
  s = s.replace(/(\d)\s*\*\s*([a-zA-Z\\(])/g, '$1$2');
  s = s.replace(/([a-zA-Z\)])\s*\*\s*([a-zA-Z\\(])/g, '$1$2');
  s = s.replace(/\s*\*\s*/g, ' \\cdot ');
  s = s.replace(/(^|[^a-zA-Z\\])(arcsin|arccos|arctan|sin|cos|tan|cot|ln|log)(?![a-zA-Z0-9_])/gi, (_, p1, fn) => `${p1}\\${fn.toLowerCase()} `);
  s = s.replace(/\^(-?[0-9a-zA-Zπ.]+)/g, '^{$1}');
  s = s.replace(/\^\s*$/g, '^{\\square}');
  s = s.replace(/\\square/g, '{\\color{#38bdf8}\\square}');

  return s;
}

/**
 * Formats math formula to LaTeX for professional MathType / KaTeX preview
 */
export function formatEquationToLatex(raw: string, variable: 'x' | 't', prefix?: string): string {
  let s = raw.trim();
  const prefixMatch = s.match(/^([yufxvas]\s*(?:\([^)]*\))?)\s*=\s*/i);
  if (prefixMatch) {
    s = s.substring(prefixMatch[0].length).trim();
  }

  const lhs = prefix || (variable === 't' ? 'x(t)' : 'y');
  const latexBody = convertRhsFragmentToLatex(s);
  return `${lhs} = ${latexBody || '{\\color{#64748b}\\square}'}`;
}

const FN_CALL_RE = /^(arcsin|arccos|arctan|sin|cos|tan|cot|sqrt|cbrt|abs|log10|log2|log|ln|exp|√|∛)\s*\(/i;

type RawToken =
  | { kind: 'fn_open'; name: string; start: number; end: number }
  | { kind: 'unary_root'; degree: 2 | 3; start: number; end: number }
  | { kind: 'lparen'; start: number; end: number }
  | { kind: 'rparen'; start: number; end: number }
  | { kind: 'bar'; start: number; end: number }
  | { kind: 'op'; op: '+' | '-' | '*' | '/'; start: number; end: number }
  | { kind: 'caret'; start: number; end: number }
  | { kind: 'unicode_sup'; digit: string; start: number; end: number }
  | { kind: 'atom'; latex: string; isAlphaNumDot: boolean; start: number; end: number };

function tokenizeRhsForAst(src: string): RawToken[] {
  const tokens: RawToken[] = [];
  const unicodeSupMap: Record<string, string> = {
    '⁰': '0',
    '¹': '1',
    '²': '2',
    '³': '3',
    '⁴': '4',
    '⁵': '5',
    '⁶': '6',
    '⁷': '7',
    '⁸': '8',
    '⁹': '9',
  };

  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    const rest = src.slice(i);
    const fnMatch = FN_CALL_RE.exec(rest);
    if (fnMatch) {
      const prevCh = i > 0 ? src[i - 1] : '';
      const startsOnAlpha = /[a-zA-Z]/.test(fnMatch[1][0]);
      // Avoid matching mid-word identifier
      if (!startsOnAlpha || !/[a-zA-Z]/.test(prevCh)) {
        tokens.push({
          kind: 'fn_open',
          name: fnMatch[1].toLowerCase(),
          start: i,
          end: i + fnMatch[0].length,
        });
        i += fnMatch[0].length;
        continue;
      }
    }

    // Word 'pi'
    if (/^pi(?![a-zA-Z0-9_])/i.test(rest) && (i === 0 || !/[a-zA-Z]/.test(src[i - 1]))) {
      tokens.push({ kind: 'atom', latex: '\\pi', isAlphaNumDot: true, start: i, end: i + 2 });
      i += 2;
      continue;
    }

    if (ch === 'π') {
      tokens.push({ kind: 'atom', latex: '\\pi', isAlphaNumDot: true, start: i, end: i + 1 });
      i++;
      continue;
    }

    if (ch === '√') {
      tokens.push({ kind: 'unary_root', degree: 2, start: i, end: i + 1 });
      i++;
      continue;
    }
    if (ch === '∛') {
      tokens.push({ kind: 'unary_root', degree: 3, start: i, end: i + 1 });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ kind: 'lparen', start: i, end: i + 1 });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ kind: 'rparen', start: i, end: i + 1 });
      i++;
      continue;
    }
    if (ch === '|') {
      tokens.push({ kind: 'bar', start: i, end: i + 1 });
      i++;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      tokens.push({ kind: 'op', op: ch, start: i, end: i + 1 });
      i++;
      continue;
    }
    if (ch === '−') {
      tokens.push({ kind: 'op', op: '-', start: i, end: i + 1 });
      i++;
      continue;
    }
    if (ch === '×' || ch === '·') {
      tokens.push({ kind: 'op', op: '*', start: i, end: i + 1 });
      i++;
      continue;
    }
    if (ch === '÷') {
      tokens.push({ kind: 'op', op: '/', start: i, end: i + 1 });
      i++;
      continue;
    }
    if (ch === '^') {
      tokens.push({ kind: 'caret', start: i, end: i + 1 });
      i++;
      continue;
    }
    if (unicodeSupMap[ch]) {
      tokens.push({ kind: 'unicode_sup', digit: unicodeSupMap[ch], start: i, end: i + 1 });
      i++;
      continue;
    }

    const safeLatex = ch === '{' || ch === '}' || ch === '#' || ch === '$' || ch === '%' || ch === '&' || ch === '_'
      ? `\\${ch}`
      : ch;
    tokens.push({
      kind: 'atom',
      latex: safeLatex,
      isAlphaNumDot: /[0-9a-zA-Z.]/.test(ch),
      start: i,
      end: i + 1,
    });
    i++;
  }
  return tokens;
}

type AstNode =
  | { kind: 'atom'; latex: string; isAlphaNumDot: boolean; start: number; end: number }
  | { kind: 'op'; op: '+' | '-' | '*' | '/'; start: number; end: number }
  | { kind: 'paren'; children: AstNode[]; innerStart: number; innerEnd: number; start: number; end: number; isClosed: boolean }
  | { kind: 'fn'; name: string; children: AstNode[]; innerStart: number; innerEnd: number; start: number; end: number; isClosed: boolean }
  | { kind: 'abs'; children: AstNode[]; innerStart: number; innerEnd: number; start: number; end: number; isClosed: boolean }
  | { kind: 'power'; expNodes: AstNode[]; innerStart: number; innerEnd: number; start: number; end: number; isSlotted: boolean }
  | { kind: 'root'; degree: 2 | 3; child: AstNode | null; innerStart: number; innerEnd: number; start: number; end: number }
  | {
      kind: 'frac';
      numNodes: AstNode[];
      denNodes: AstNode[];
      numInnerStart: number;
      numInnerEnd: number;
      denInnerStart: number;
      denInnerEnd: number;
      slashStart: number;
      slashEnd: number;
      numIsParen: boolean;
      start: number;
      end: number;
    };

function buildAstNodes(tokens: RawToken[], srcLen: number): AstNode[] {
  // 1. Recursively group fn_open(...), lparen(...), and matched |...| pairs
  const groupLevel = (startTokIdx: number, stopOnRparen: boolean): { nodes: AstNode[]; nextTokIdx: number; closeTok?: RawToken } => {
    const rawItems: Array<AstNode | { kind: 'raw_caret'; start: number; end: number } | { kind: 'raw_usup'; digit: string; start: number; end: number } | { kind: 'raw_root'; degree: 2 | 3; start: number; end: number } | { kind: 'raw_bar'; start: number; end: number }> = [];
    let idx = startTokIdx;

    while (idx < tokens.length) {
      const tk = tokens[idx];
      if (stopOnRparen && tk.kind === 'rparen') {
        return { nodes: collapseOperators(rawItems, srcLen), nextTokIdx: idx + 1, closeTok: tk };
      }

      if (tk.kind === 'fn_open') {
        const inner = groupLevel(idx + 1, true);
        const innerStart = tk.end;
        const innerEnd = inner.closeTok ? inner.closeTok.start : srcLen;
        const end = inner.closeTok ? inner.closeTok.end : srcLen;
        rawItems.push({
          kind: 'fn',
          name: tk.name,
          children: inner.nodes,
          innerStart,
          innerEnd,
          start: tk.start,
          end,
          isClosed: Boolean(inner.closeTok),
        });
        idx = inner.nextTokIdx;
        continue;
      }

      if (tk.kind === 'lparen') {
        const inner = groupLevel(idx + 1, true);
        const innerStart = tk.end;
        const innerEnd = inner.closeTok ? inner.closeTok.start : srcLen;
        const end = inner.closeTok ? inner.closeTok.end : srcLen;
        rawItems.push({
          kind: 'paren',
          children: inner.nodes,
          innerStart,
          innerEnd,
          start: tk.start,
          end,
          isClosed: Boolean(inner.closeTok),
        });
        idx = inner.nextTokIdx;
        continue;
      }

      if (tk.kind === 'bar') {
        // Pair matching bar at this level if another exists before end of group
        let closeBarTokIdx = -1;
        let depth = 0;
        for (let scan = idx + 1; scan < tokens.length; scan++) {
          const st = tokens[scan];
          if (st.kind === 'lparen' || st.kind === 'fn_open') depth++;
          else if (st.kind === 'rparen') {
            if (depth === 0 && stopOnRparen) break;
            depth = Math.max(0, depth - 1);
          } else if (st.kind === 'bar' && depth === 0) {
            closeBarTokIdx = scan;
            break;
          }
        }
        if (closeBarTokIdx !== -1) {
          const subSlice = tokens.slice(idx + 1, closeBarTokIdx);
          const subNodes = buildAstNodes(subSlice, tokens[closeBarTokIdx].start);
          rawItems.push({
            kind: 'abs',
            children: subNodes,
            innerStart: tk.end,
            innerEnd: tokens[closeBarTokIdx].start,
            start: tk.start,
            end: tokens[closeBarTokIdx].end,
            isClosed: true,
          });
          idx = closeBarTokIdx + 1;
          continue;
        }
        rawItems.push({ kind: 'atom', latex: '|', isAlphaNumDot: false, start: tk.start, end: tk.end });
        idx++;
        continue;
      }

      if (tk.kind === 'caret') {
        rawItems.push({ kind: 'raw_caret', start: tk.start, end: tk.end });
      } else if (tk.kind === 'unicode_sup') {
        rawItems.push({ kind: 'raw_usup', digit: tk.digit, start: tk.start, end: tk.end });
      } else if (tk.kind === 'unary_root') {
        rawItems.push({ kind: 'raw_root', degree: tk.degree, start: tk.start, end: tk.end });
      } else if (tk.kind === 'rparen') {
        // Unmatched stray ')'
        rawItems.push({ kind: 'atom', latex: ')', isAlphaNumDot: false, start: tk.start, end: tk.end });
      } else if (tk.kind === 'op') {
        rawItems.push({ kind: 'op', op: tk.op, start: tk.start, end: tk.end });
      } else if (tk.kind === 'atom') {
        rawItems.push({ kind: 'atom', latex: tk.latex, isAlphaNumDot: tk.isAlphaNumDot, start: tk.start, end: tk.end });
      }
      idx++;
    }

    return { nodes: collapseOperators(rawItems, srcLen), nextTokIdx: idx };
  };

  return groupLevel(0, false).nodes;
}

function collapseOperators(
  items: Array<AstNode | { kind: 'raw_caret'; start: number; end: number } | { kind: 'raw_usup'; digit: string; start: number; end: number } | { kind: 'raw_root'; degree: 2 | 3; start: number; end: number } | { kind: 'raw_bar'; start: number; end: number }>,
  _srcLen: number
): AstNode[] {
  // Pass A: unary √ / ∛ (without parens) and powers (^ or unicode superscripts)
  const stage1: AstNode[] = [];
  let i = 0;
  while (i < items.length) {
    const it = items[i];
    if (it.kind === 'raw_root') {
      const next = items[i + 1];
      if (next && (next.kind === 'atom' || next.kind === 'paren' || next.kind === 'fn')) {
        stage1.push({
          kind: 'root',
          degree: it.degree,
          child: next,
          innerStart: next.start,
          innerEnd: next.end,
          start: it.start,
          end: next.end,
        });
        i += 2;
        continue;
      }
      stage1.push({
        kind: 'root',
        degree: it.degree,
        child: null,
        innerStart: it.end,
        innerEnd: it.end,
        start: it.start,
        end: it.end,
      });
      i++;
      continue;
    }

    if (it.kind === 'raw_usup') {
      const expNodes: AstNode[] = [{ kind: 'atom', latex: it.digit, isAlphaNumDot: true, start: it.start, end: it.end }];
      let end = it.end;
      while (i + 1 < items.length && items[i + 1].kind === 'raw_usup') {
        const nxt = items[++i] as { kind: 'raw_usup'; digit: string; start: number; end: number };
        expNodes.push({ kind: 'atom', latex: nxt.digit, isAlphaNumDot: true, start: nxt.start, end: nxt.end });
        end = nxt.end;
      }
      stage1.push({
        kind: 'power',
        expNodes,
        innerStart: it.start,
        innerEnd: end,
        start: it.start,
        end,
        isSlotted: false,
      });
      i++;
      continue;
    }

    if (it.kind === 'raw_caret') {
      const next = items[i + 1];
      if (next && next.kind === 'paren') {
        stage1.push({
          kind: 'power',
          expNodes: next.children,
          innerStart: next.innerStart,
          innerEnd: next.innerEnd,
          start: it.start,
          end: next.end,
          isSlotted: true,
        });
        i += 2;
        continue;
      }
      // Inline exponent like ^3, ^-2, ^x
      const expNodes: AstNode[] = [];
      let scan = i + 1;
      if (scan < items.length && items[scan].kind === 'op' && (items[scan] as { op: string }).op === '-') {
        const negOp = items[scan] as Extract<AstNode, { kind: 'op' }>;
        expNodes.push(negOp);
        scan++;
      }
      while (scan < items.length && items[scan].kind === 'atom' && (items[scan] as Extract<AstNode, { kind: 'atom' }>).isAlphaNumDot) {
        expNodes.push(items[scan] as Extract<AstNode, { kind: 'atom' }>);
        scan++;
      }
      if (expNodes.length > 0) {
        stage1.push({
          kind: 'power',
          expNodes,
          innerStart: expNodes[0].start,
          innerEnd: expNodes[expNodes.length - 1].end,
          start: it.start,
          end: expNodes[expNodes.length - 1].end,
          isSlotted: false,
        });
        i = scan;
        continue;
      }
      // Trailing empty ^
      stage1.push({
        kind: 'power',
        expNodes: [],
        innerStart: it.end,
        innerEnd: it.end,
        start: it.start,
        end: it.end,
        isSlotted: true,
      });
      i++;
      continue;
    }

    if (it.kind !== 'raw_bar') {
      stage1.push(it);
    }
    i++;
  }

  // Pass B: collapse '/' fraction nodes left-to-right at the same level
  const isTermBoundary = (node: AstNode): boolean =>
    node.kind === 'op' && (node.op === '+' || node.op === '-' || node.op === '*' || node.op === '/');

  const out: AstNode[] = [];
  for (let k = 0; k < stage1.length; k++) {
    const node = stage1[k];
    if (node.kind === 'op' && node.op === '/') {
      // Collect numerator operand from `out`
      let numNodes: AstNode[] = [];
      let numInnerStart = node.start;
      let numInnerEnd = node.start;
      let numIsParen = false;
      let fracStart = node.start;

      if (out.length > 0 && !isTermBoundary(out[out.length - 1])) {
        const prev = out[out.length - 1];
        if (prev.kind === 'paren') {
          out.pop();
          numNodes = prev.children;
          numInnerStart = prev.innerStart;
          numInnerEnd = prev.innerEnd;
          numIsParen = true;
          fracStart = prev.start;
        } else {
          // Consume multiplicative term leftward until op boundary
          while (out.length > 0 && !isTermBoundary(out[out.length - 1])) {
            const popped = out.pop()!;
            numNodes.unshift(popped);
          }
          if (numNodes.length > 0) {
            numInnerStart = numNodes[0].start;
            numInnerEnd = numNodes[numNodes.length - 1].end;
            fracStart = numInnerStart;
          }
        }
      }

      // Collect denominator operand from `stage1[k + 1 ...]`
      let denNodes: AstNode[] = [];
      let denInnerStart = node.end;
      let denInnerEnd = node.end;
      let fracEnd = node.end;

      if (k + 1 < stage1.length && !isTermBoundary(stage1[k + 1])) {
        const nxt = stage1[k + 1];
        if (nxt.kind === 'paren') {
          denNodes = nxt.children;
          denInnerStart = nxt.innerStart;
          denInnerEnd = nxt.innerEnd;
          fracEnd = nxt.end;
          k += 1;
        } else if (nxt.kind === 'fn' || nxt.kind === 'abs' || nxt.kind === 'root') {
          denNodes = [nxt];
          denInnerStart = nxt.start;
          denInnerEnd = nxt.end;
          fracEnd = nxt.end;
          k += 1;
          // Attach trailing power to denominator fn if present
          if (k + 1 < stage1.length && stage1[k + 1].kind === 'power') {
            const pw = stage1[++k];
            denNodes.push(pw);
            denInnerEnd = pw.end;
            fracEnd = pw.end;
          }
        } else {
          let scan = k + 1;
          while (
            scan < stage1.length &&
            !isTermBoundary(stage1[scan]) &&
            stage1[scan].kind !== 'paren'
          ) {
            denNodes.push(stage1[scan]);
            scan++;
          }
          if (denNodes.length > 0) {
            denInnerStart = denNodes[0].start;
            denInnerEnd = denNodes[denNodes.length - 1].end;
            fracEnd = denInnerEnd;
            k = scan - 1;
          }
        }
      }

      out.push({
        kind: 'frac',
        numNodes,
        denNodes,
        numInnerStart,
        numInnerEnd,
        denInnerStart,
        denInnerEnd,
        slashStart: node.start,
        slashEnd: node.end,
        numIsParen,
        start: fracStart,
        end: fracEnd,
      });
      continue;
    }

    out.push(node);
  }

  return out;
}

const LCD_CARET_LATEX = '{\\color{#b91c1c}{\\rule[-0.18em]{2.6pt}{1.15em}}}';
const LCD_SLOT_COLOR = '#1d4ed8';

function emitAstSlot(
  nodes: AstNode[],
  slotStart: number,
  slotEnd: number,
  cursorPos: number | null,
  state: { caretPlaced: boolean }
): string {
  const tryPlaceCaretAt = (cond: boolean): string => {
    if (!state.caretPlaced && cursorPos !== null && cond) {
      state.caretPlaced = true;
      return LCD_CARET_LATEX;
    }
    return '';
  };

  if (nodes.length === 0) {
    const caret = tryPlaceCaretAt(cursorPos >= slotStart && cursorPos <= slotEnd);
    return `${caret}\\htmlData{s=${slotStart},e=${slotStart}}{{\\color{${LCD_SLOT_COLOR}}\\square}}`;
  }

  let out = '';
  let prevEnd = slotStart;

  for (let idx = 0; idx < nodes.length; idx++) {
    const node = nodes[idx];

    // Check cursor strictly before node (or at start if node is not a container whose start is an interior point)
    if (cursorPos !== null && !state.caretPlaced && cursorPos >= prevEnd && cursorPos <= node.start) {
      if (node.kind === 'frac' && !node.numIsParen && cursorPos === node.start) {
        // Let non-parenthesized numerator emit caret inside numerator when cursor is at start
      } else {
        out += tryPlaceCaretAt(true);
      }
    }

    out += emitAstSingleNode(node, cursorPos, state);
    prevEnd = node.end;
  }

  // Trailing caret at end of this slot
  out += tryPlaceCaretAt(cursorPos !== null && cursorPos >= prevEnd && cursorPos <= slotEnd);
  return out;
}

function emitAstSingleNode(
  node: AstNode,
  cursorPos: number | null,
  state: { caretPlaced: boolean }
): string {
  switch (node.kind) {
    case 'atom':
      return `\\htmlData{s=${node.start},e=${node.end}}{${node.latex}}`;

    case 'op': {
      const sym = node.op === '*' ? '\\cdot ' : node.op;
      return `\\htmlData{s=${node.start},e=${node.end}}{${sym}}`;
    }

    case 'power': {
      const expLatex = emitAstSlot(node.expNodes, node.innerStart, node.innerEnd, cursorPos, state);
      const afterCaret =
        !state.caretPlaced && cursorPos !== null && cursorPos > node.innerEnd && cursorPos <= node.end
          ? (() => {
              state.caretPlaced = true;
              return LCD_CARET_LATEX;
            })()
          : '';
      return `^{${expLatex}}${afterCaret}`;
    }

    case 'root': {
      const prefix = node.degree === 3 ? '\\sqrt[3]' : '\\sqrt';
      if (!node.child) {
        const caret =
          !state.caretPlaced && cursorPos !== null && cursorPos >= node.innerStart && cursorPos <= node.end
            ? (() => {
                state.caretPlaced = true;
                return LCD_CARET_LATEX;
              })()
            : '';
        return `${prefix}{${caret}\\htmlData{s=${node.innerStart},e=${node.innerStart}}{{\\color{${LCD_SLOT_COLOR}}\\square}}}`;
      }
      const inner =
        node.child.kind === 'paren'
          ? emitAstSlot(node.child.children, node.child.innerStart, node.child.innerEnd, cursorPos, state)
          : emitAstSlot([node.child], node.child.start, node.child.end, cursorPos, state);
      return `${prefix}{${inner}}`;
    }

    case 'paren': {
      const inner = emitAstSlot(node.children, node.innerStart, node.innerEnd, cursorPos, state);
      const afterCaret =
        !state.caretPlaced && cursorPos !== null && cursorPos > node.innerEnd && cursorPos <= node.end
          ? (() => {
              state.caretPlaced = true;
              return LCD_CARET_LATEX;
            })()
          : '';
      return `\\left(${inner}\\right)${afterCaret}`;
    }

    case 'abs': {
      const inner = emitAstSlot(node.children, node.innerStart, node.innerEnd, cursorPos, state);
      const afterCaret =
        !state.caretPlaced && cursorPos !== null && cursorPos > node.innerEnd && cursorPos <= node.end
          ? (() => {
              state.caretPlaced = true;
              return LCD_CARET_LATEX;
            })()
          : '';
      return `\\left|${inner}\\right|${afterCaret}`;
    }

    case 'fn': {
      const inner = emitAstSlot(node.children, node.innerStart, node.innerEnd, cursorPos, state);
      const afterCaret =
        !state.caretPlaced && cursorPos !== null && cursorPos > node.innerEnd && cursorPos <= node.end
          ? (() => {
              state.caretPlaced = true;
              return LCD_CARET_LATEX;
            })()
          : '';
      if (node.name === '√' || node.name === 'sqrt') {
        return `\\sqrt{${inner}}${afterCaret}`;
      }
      if (node.name === '∛' || node.name === 'cbrt') {
        return `\\sqrt[3]{${inner}}${afterCaret}`;
      }
      if (node.name === 'abs') {
        return `\\left|${inner}\\right|${afterCaret}`;
      }
      if (node.name === 'exp') {
        return `\\htmlData{s=${node.start},e=${node.innerStart}}{e}^{${inner}}${afterCaret}`;
      }
      if (node.name === 'log10') {
        return `\\htmlData{s=${node.start},e=${node.innerStart}}{\\log_{10}}\\left(${inner}\\right)${afterCaret}`;
      }
      if (node.name === 'log2') {
        return `\\htmlData{s=${node.start},e=${node.innerStart}}{\\log_{2}}\\left(${inner}\\right)${afterCaret}`;
      }
      return `\\htmlData{s=${node.start},e=${node.innerStart}}{\\${node.name}}\\left(${inner}\\right)${afterCaret}`;
    }

    case 'frac': {
      const numLatex = emitAstSlot(
        node.numNodes,
        node.numInnerStart,
        node.slashStart,
        cursorPos,
        state
      );
      const denLatex = emitAstSlot(
        node.denNodes,
        node.denInnerStart,
        node.denInnerEnd,
        cursorPos,
        state
      );
      const afterCaret =
        !state.caretPlaced && cursorPos !== null && cursorPos > node.denInnerEnd && cursorPos <= node.end
          ? (() => {
              state.caretPlaced = true;
              return LCD_CARET_LATEX;
            })()
          : '';
      return `\\frac{${numLatex}}{${denLatex}}${afterCaret}`;
    }
  }
}

/**
 * Formats LHS + RHS with a live MathType/Casio cursor marker at `cursorPos` inside RHS
 * and source-tracked clickable `\htmlData{s=...,e=...}` atoms for direct tap/click cursor positioning.
 */
export function formatRhsWithCursorToLatex(
  rhs: string,
  cursorPos: number | null,
  lhsPrefix = 'y'
): string {
  const safeRhs = rhs || '';
  const state = { caretPlaced: false };
  const clampedCursor =
    cursorPos === null ? null : Math.max(0, Math.min(safeRhs.length, cursorPos));

  let body = '';
  if (!safeRhs.trim()) {
    const caret = clampedCursor !== null ? LCD_CARET_LATEX : '';
    body = `${caret}\\htmlData{s=0,e=0}{{\\color{${LCD_SLOT_COLOR}}\\square}}`;
  } else {
    const tokens = tokenizeRhsForAst(safeRhs);
    const ast = buildAstNodes(tokens, safeRhs.length);
    body = emitAstSlot(ast, 0, safeRhs.length, clampedCursor, state);
    if (!state.caretPlaced && clampedCursor !== null) {
      body += LCD_CARET_LATEX;
    }
  }

  const formattedPrefix = lhsPrefix === 'x(t)' ? 'x(t)' : lhsPrefix;
  return `${formattedPrefix} = ${body}`;
}

/**
 * Converts recognized LaTeX / Unicode / Vietnamese math OCR output into a clean custom graph equation
 * ready for compileMathExpression and drawFunctionGraph.
 */
export function extractGraphEquationFromOcrText(rawText: string): {
  equation: string;
  rhs: string;
  prefix: string;
  isValid: boolean;
  error?: string;
} {
  if (!rawText || !rawText.trim()) {
    return { equation: '', rhs: '', prefix: 'y', isValid: false, error: 'Chưa nhận diện được công thức.' };
  }

  // Strip tables / delimiters and split candidate lines
  let cleaned = rawText
    .replace(/\[(BBT|BXD)\][\s\S]*?\[\/\1\]/gi, '\n')
    .replace(/\$\$/g, '\n')
    .replace(/\$/g, ' ')
    .replace(/\\\[|\\\]|\\\(|\\\)/g, ' ')
    .replace(/\r\n/g, '\n')
    .trim();

  // Helper: read balanced {...} starting at openBraceIdx
  const readBracedGroup = (str: string, openBraceIdx: number): { content: string; nextIdx: number } | null => {
    if (str[openBraceIdx] !== '{') return null;
    const closeIdx = findMatchingDelimiter(str, openBraceIdx, '{', '}');
    if (closeIdx === -1) return null;
    return { content: str.slice(openBraceIdx + 1, closeIdx), nextIdx: closeIdx + 1 };
  };

  // Convert a single candidate LaTeX/math expression into clean parser syntax
  const latexCandidateToEquation = (cand: string): string => {
    let s = cand.trim();

    // Remove introductory Vietnamese phrases before "y = ..." / "f(x) = ..."
    const eqAssignMatch = s.match(/([yfvxag]\s*(?:\([xt]\))?\s*=\s*[^,;:\n]+)$/i);
    if (eqAssignMatch) {
      s = eqAssignMatch[1].trim();
    } else {
      // Strip common leading words like "Cho hàm số", "Hàm số", "Đồ thị"
      s = s.replace(/^(?:cho\s+)?(?:đồ\s+thị\s+)?(?:hàm\s+số|phương\s+trình)\s*[:\-]?\s*/i, '').trim();
    }

    // Standardize delimiters and math symbols
    s = s
      .replace(/\\left\s*\(/g, '(')
      .replace(/\\right\s*\)/g, ')')
      .replace(/\\left\s*\|/g, '|')
      .replace(/\\right\s*\|/g, '|')
      .replace(/\\left\s*\[/g, '(')
      .replace(/\\right\s*\]/g, ')')
      .replace(/\\cdot|\\times/g, '*')
      .replace(/\\div/g, '/')
      .replace(/−|–/g, '-')
      .replace(/\\pi\b/gi, 'π')
      .replace(/\\(arcsin|arccos|arctan|sin|cos|tan|cot|tg|cotg|ln|log|exp)\b/gi, '$1')
      .replace(/\btg\b/gi, 'tan')
      .replace(/\bcotg\b/gi, 'cot')
      .replace(/\\mathrm\{([^}]*)\}|\\text\{([^}]*)\}/g, '$1$2');

    // Convert \dfrac / \tfrac / \frac{num}{den} with nested brace support
    for (let pass = 0; pass < 8; pass++) {
      const m = /\\(?:d|t|c)?frac\s*\{/.exec(s);
      if (!m) break;
      const brace1 = s.indexOf('{', m.index);
      const num = readBracedGroup(s, brace1);
      if (!num) break;
      let denStart = num.nextIdx;
      while (denStart < s.length && /\s/.test(s[denStart])) denStart++;
      const den = readBracedGroup(s, denStart);
      if (!den) break;
      const nTrim = num.content.trim();
      const dTrim = den.content.trim();
      const nOut = /^[a-zA-Z0-9π]+$/.test(nTrim) || (nTrim.startsWith('(') && nTrim.endsWith(')')) ? nTrim : `(${nTrim})`;
      const dOut = /^[a-zA-Z0-9π]+$/.test(dTrim) || (dTrim.startsWith('(') && dTrim.endsWith(')')) ? dTrim : `(${dTrim})`;
      s = s.slice(0, m.index) + `${nOut}/${dOut}` + s.slice(den.nextIdx);
    }

    // Convert \sqrt[3]{...} and \sqrt{...} with nested brace support
    for (let pass = 0; pass < 8; pass++) {
      const m = /\\sqrt(?:\s*\[([^\]]+)\])?\s*\{/.exec(s);
      if (!m) break;
      const braceIdx = s.indexOf('{', m.index);
      const arg = readBracedGroup(s, braceIdx);
      if (!arg) break;
      const degree = (m[1] || '').trim();
      const fnName = degree === '3' ? '∛' : '√';
      s = s.slice(0, m.index) + `${fnName}(${arg.content.trim()})` + s.slice(arg.nextIdx);
    }

    // Convert ^{...} with balanced braces
    for (let pass = 0; pass < 8; pass++) {
      const m = /\^\s*\{/.exec(s);
      if (!m) break;
      const braceIdx = s.indexOf('{', m.index);
      const exp = readBracedGroup(s, braceIdx);
      if (!exp) break;
      const inner = exp.content.trim();
      const formattedExp = /^[0-9a-zA-Z]+$/.test(inner) ? inner : `(${inner})`;
      s = s.slice(0, m.index) + `^${formattedExp}` + s.slice(exp.nextIdx);
    }

    // Clean any remaining braces, comma decimals, spaces around operators
    s = s
      .replace(/[{}]/g, '')
      .replace(/(\d),(\d)/g, '$1.$2')
      .replace(/\s+/g, ' ')
      .trim();

    // Normalize f(x) = ... -> y = ...; keep x(t)/x/v/a if time-based
    s = s.replace(/^f\s*\(\s*x\s*\)\s*=/i, 'y =');
    s = s.replace(/^y\s*\(\s*x\s*\)\s*=/i, 'y =');
    s = s.replace(/^([yufxvas]\s*(?:\([^)]*\))?)\s*=\s*/i, '$1 = ');

    // Remove trailing punctuation like . or , or ;
    s = s.replace(/[.,;!?]+$/g, '').trim();

    if (!/^([yufxvas]\s*(?:\([^)]*\))?)\s*=/i.test(s)) {
      const usesTimeVar = /\bt\b/i.test(s) && !/\bx\b/i.test(s);
      s = `${usesTimeVar ? 'x(t)' : 'y'} = ${s}`;
    }

    return normalizeSuperscripts(s);
  };

  // Try each line/segment and find the strongest valid function candidate
  const segments = cleaned
    .split(/\n|(?<=[^0-9]),(?=\s*[yxf])|;/)
    .map((seg) => seg.trim())
    .filter(Boolean);

  // Prioritize lines containing '=' or 'x'/'t'
  const sortedSegments = [...segments].sort((a, b) => {
    const score = (str: string) => {
      let sc = 0;
      if (/\b(?:y|f\(x\)|x\(t\)|x)\s*=/.test(str)) sc += 10;
      if (/\\frac|\^|²|³|⁴|√|sqrt|sin|cos|tan|ln|log|abs|\|/.test(str)) sc += 5;
      if (/[xt]/i.test(str)) sc += 3;
      if (/[y']\s*=/.test(str)) sc -= 6; // avoid derivative line y' = ... if y = ... exists
      return sc;
    };
    return score(b) - score(a);
  });

  for (const seg of sortedSegments) {
    const eq = latexCandidateToEquation(seg);
    const prefixMatch = eq.match(/^([yufxvas]\s*(?:\([^)]*\))?)\s*=\s*/i);
    const prefix = prefixMatch ? prefixMatch[1].trim() : 'y';
    const rhs = prefixMatch ? eq.slice(prefixMatch[0].length).trim() : eq;
    if (!rhs || /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i.test(rhs)) {
      continue;
    }

    const parsed = compileMathExpression(eq);
    if (!parsed.error) {
      // Verify at least one finite value in [-10..10]
      let hasFinite = false;
      for (let testX = -8; testX <= 8; testX += 0.5) {
        const yVal = parsed.fn(testX);
        if (typeof yVal === 'number' && Number.isFinite(yVal)) {
          hasFinite = true;
          break;
        }
      }
      if (hasFinite) {
        return {
          equation: `${prefix} = ${rhs}`,
          rhs,
          prefix,
          isValid: true,
        };
      }
    }
  }

  // Fallback best attempt even if partially valid
  const firstCand = latexCandidateToEquation(sortedSegments[0] || cleaned);
  const pMatch = firstCand.match(/^([yufxvas]\s*(?:\([^)]*\))?)\s*=\s*/i);
  return {
    equation: firstCand,
    rhs: pMatch ? firstCand.slice(pMatch[0].length).trim() : firstCand,
    prefix: pMatch ? pMatch[1].trim() : 'y',
    isValid: false,
    error: 'Chưa nhận diện rõ công thức hàm số hợp lệ.',
  };
}


/**
 * Normalizes input equation: strips "y =", "f(x) =", "x(t) =", formats natural MathType multiplication,
 * converts pi/π, unicode math symbols, powers, fractions, and square roots.
 */
export function sanitizeMathExpression(raw: string): {
  expr: string;
  variable: 'x' | 't';
  displayFormula: string;
  latex: string;
} {
  let clean = raw.trim();

  // Strip or detect prefixes: y =, f(x) =, x(t) =, x =, v(t) =, a(t) =, etc.
  let prefix = '';
  const prefixMatch = clean.match(/^([yufxvas]\s*(?:\([^)]*\))?)\s*=\s*/i);
  if (prefixMatch) {
    prefix = prefixMatch[1].trim();
    clean = clean.substring(prefixMatch[0].length).trim();
  }

  // Determine variable: default to 'x', detect 't' if used in physics/time equations
  let variable: 'x' | 't' = 'x';
  const hasT = /\b[t]\b/i.test(clean) || /[0-9\(\*\+\-\/][t][0-9\)\*\+\-\/\s]|^[t]\b|\b[t]$/i.test(clean);
  const hasX = /\b[x]\b/i.test(clean) || /[0-9\(\*\+\-\/][x][0-9\)\*\+\-\/\s]|^[x]\b|\b[x]$/i.test(clean);
  
  if (/^[xva]/i.test(prefix) && hasT) {
    variable = 't';
  } else if (hasT && !hasX) {
    variable = 't';
  }

  // Vietnamese / comma decimal notation (e.g., 0,5 -> 0.5)
  clean = clean.replace(/(\d),(\d)/g, '$1.$2');

  // Convert unicode superscripts (e.g. 2x² -> 2x^2)
  clean = normalizeSuperscripts(clean);

  // Support empty Casio fx-580VN Plus templates during live input
  clean = clean.replace(/\(\s*\)\s*\/\s*\(\s*\)/g, '((0)/(1))');
  clean = clean.replace(/\/\s*\(\s*\)/g, '/(1)');
  clean = clean.replace(/\(\s*\)\s*\//g, '((0))/');
  clean = clean.replace(/\/\s*$/g, '/1');
  clean = clean.replace(/(?:∛|cbrt)\s*\(\s*\)/g, 'cbrt(0)');
  clean = clean.replace(/(?:∛|cbrt)\s*$/g, 'cbrt(0)');
  clean = clean.replace(/(?:sqrt|√)\s*\(\s*\)/g, 'sqrt(0)');
  clean = clean.replace(/(?:sqrt|√)\s*$/g, 'sqrt(0)');
  clean = clean.replace(/\^\s*\(\s*\)/g, '^1');
  clean = clean.replace(/\^\s*$/g, '^1');

  // Math symbols normalization
  clean = clean.replace(/[×·•]/g, '*');
  clean = clean.replace(/[÷:]/g, '/');
  clean = clean.replace(/(?:∛|cbrt)\s*\(([^)]+)\)/g, 'cbrt($1)');
  clean = clean.replace(/∛([0-9a-zA-Z_]+)/g, 'cbrt($1)');
  clean = clean.replace(/√\s*\(([^)]+)\)/g, 'sqrt($1)');
  clean = clean.replace(/√([0-9a-zA-Z_]+)/g, 'sqrt($1)');
  clean = clean.replace(/\|([^|]+)\|/g, 'abs($1)');
  clean = clean.replace(/\bln\s*\(/gi, 'log(');
  clean = clean.replace(/\btg\s*\(/gi, 'tan(');
  clean = clean.replace(/\bcotg\s*\(/gi, 'cot(');
  clean = clean.replace(/e\^\(([^)]+)\)/g, 'exp($1)');
  clean = clean.replace(/e\^([0-9a-zA-Z_\.\-]+)/g, 'exp($1)');

  // Standardize pi / π representation using intermediate token __PI__
  clean = clean.replace(/π/g, '__PI__');
  clean = clean.replace(/\bpi\b/gi, '__PI__');

  // MathType Natural Implicit Multiplication
  // (allows typing 4cos(2πt), 2x^3 - 3x + 1, 2(x-1), (x+1)(x-2), x cos(x) without any '*')
  const funcs = 'sin|cos|tan|cot|asin|acos|atan|sqrt|cbrt|abs|exp|log|log10|log2';
  const vars = 'xt'; // variables

  // 1. Number before variable, __PI__, function, or open paren: 2x -> 2*x, 4cos -> 4*cos, 2__PI__ -> 2*__PI__, 3( -> 3*(
  clean = clean.replace(
    new RegExp(`(\\d)\\s*(?:(?<![a-zA-Z])([${vars}])(?![a-zA-Z])|(__PI__)|(\\()|(${funcs}))`, 'g'),
    (m, p1, p2, p3, p4, p5) => `${p1}*${p2 || p3 || p4 || p5}`
  );

  // 2. __PI__ before variable, number, function, or open paren: __PI__t -> __PI__*t, __PI__( -> __PI__*(
  clean = clean.replace(
    new RegExp(`(__PI__)\\s*(?:(?<![a-zA-Z])([${vars}])(?![a-zA-Z])|([0-9\\(])|(${funcs}))`, 'g'),
    (m, p1, p2, p3, p4) => `${p1}*${p2 || p3 || p4}`
  );

  // 3. Variable before __PI__, function, or open paren: x cos(x) -> x*cos(x), x(x+1) -> x*(x+1)
  clean = clean.replace(
    new RegExp(`(?<![a-zA-Z])([${vars}])\\s*(?:(__PI__)|(\\()|(${funcs}))`, 'g'),
    (m, p1, p2, p3, p4) => `${p1}*${p2 || p3 || p4}`
  );

  // 4. Closed paren before variable, __PI__, number, function, or open paren: )( -> )*(, )x -> )*x, )cos -> )*cos
  clean = clean.replace(
    new RegExp(`(\\))\\s*(?:(?<![a-zA-Z])([${vars}])(?![a-zA-Z])|([0-9\\(]|__PI__)|(${funcs}))`, 'g'),
    (m, p1, p2, p3, p4) => `${p1}*${p2 || p3 || p4}`
  );

  // 5. Space between variables: x t -> x*t
  clean = clean.replace(new RegExp(`(?<![a-zA-Z])([${vars}])\\s+([${vars}])(?![a-zA-Z])`, 'g'), '$1*$2');

  // Generate clean display formula (e.g. "x(t) = 4cos(2πt)" or "y = 2x³ - 3x + 1")
  const displayPrefix = prefix || (variable === 't' ? 'x(t)' : 'y');
  let prettyBody = raw.trim();
  if (prefixMatch) {
    prettyBody = prettyBody.substring(prefixMatch[0].length).trim();
  }
  // Beautify for blackboard display:
  prettyBody = prettyBody
    .replace(/\bpi\b/gi, 'π')
    .replace(/(\d)\s*\*\s*([a-zA-Zπ\(])/g, '$1$2')
    .replace(/([a-zA-Zπ\)])\s*\*\s*([a-zA-Zπ\(])/g, '$1$2')
    .replace(/\s*\*\s*/g, '·')
    .replace(/\^2/g, '²')
    .replace(/\^3/g, '³')
    .replace(/\^4/g, '⁴');
  const displayFormula = `${displayPrefix} = ${prettyBody}`;

  // Generate LaTeX for MathType / KaTeX rendering
  const latex = formatEquationToLatex(raw, variable, prefix);

  // Replace __PI__ with Math.PI for JS evaluation
  const codeExpr = clean.replace(/__PI__/g, 'Math.PI');

  return { expr: codeExpr, variable, displayFormula, latex };
}

/**
 * Compiles a mathematical expression into a fast native JavaScript numerical evaluator function
 * with comprehensive error handling and live sample testing.
 */
export function compileMathExpression(rawInput: string): ParsedFunctionResult {
  const { expr, variable, displayFormula, latex } = sanitizeMathExpression(rawInput);

  if (!expr.trim()) {
    return {
      fn: () => 0,
      variableName: variable,
      expression: '0',
      originalInput: rawInput,
      displayFormula: variable === 't' ? 'x(t) = 0' : 'y = 0',
      latex: `${variable === 't' ? 'x(t)' : 'y'} = 0`,
      error: 'Biểu thức trống',
    };
  }

  // Tokenize and transform mathematical operators to JS Math functions
  let jsCode = expr;

  // Power operator ^ -> Math.pow(base, exp)
  // Safely handles nested powers like x^3, (x+1)^3, 10^-2, e^(-0.2*t), ^exp(x), etc.
  let prevCode = '';
  while (jsCode.includes('^') && jsCode !== prevCode) {
    prevCode = jsCode;
    // Match function call exponent first: e.g. base^(exp(...)) or base^exp(...)
    jsCode = jsCode.replace(
      /([a-zA-Z0-9_\.]+|\([^\(\)]+\))\s*\^\s*([a-zA-Z0-9_]+\([^\(\)]*\)|\([^\(\)]+\)|[+-]?[a-zA-Z0-9_\.]+)/,
      'Math.pow($1, $2)'
    );
  }

  // Math constants & functions replacements
  const replacements: Array<[RegExp, string]> = [
    [/\bMath\.PI\b/g, 'Math.PI'],
    [/(?<![a-zA-Z0-9_])e(?![a-zA-Z0-9_])/g, 'Math.E'],
    [/\bsin\s*\(/gi, 'Math.sin('],
    [/\bcos\s*\(/gi, 'Math.cos('],
    [/\btan\s*\(/gi, 'Math.tan('],
    [/\bcot\s*\(([^\)]+)\)/gi, '(1/Math.tan($1))'],
    [/\basin\s*\(/gi, 'Math.asin('],
    [/\bacos\s*\(/gi, 'Math.acos('],
    [/\batan\s*\(/gi, 'Math.atan('],
    [/\bsqrt\s*\(/gi, 'Math.sqrt('],
    [/\bcbrt\s*\(/gi, 'Math.cbrt('],
    [/\babs\s*\(/gi, 'Math.abs('],
    [/\bexp\s*\(/gi, 'Math.exp('],
    [/\blog\s*\(/gi, 'Math.log('],
    [/\blog10\s*\(/gi, 'Math.log10('],
    [/\blog2\s*\(/gi, 'Math.log2('],
  ];

  for (const [re, rep] of replacements) {
    jsCode = jsCode.replace(re, rep);
  }

  // Auto-balance any open parentheses if typing in progress
  const openCount = (jsCode.match(/\(/g) || []).length;
  const closeCount = (jsCode.match(/\)/g) || []).length;
  if (openCount > closeCount) {
    jsCode += ')'.repeat(openCount - closeCount);
  }

  // Handle trailing operators gracefully during live typing (e.g., 2x^3 - 3x +)
  let cleanEvalCode = jsCode.replace(/[+\-*/^]\s*$/g, '');

  // Security check: Only allow safe characters (letters, numbers, operators, parens, Math methods)
  const disallowed = cleanEvalCode
    .replace(/\bMath\.(PI|E|sin|cos|tan|asin|acos|atan|sqrt|cbrt|abs|exp|log|log10|log2|pow)\b/g, '')
    .replace(/[0-9\.\+\-\*\/\(\)\s,xXtT]/g, '');

  if (disallowed.trim().length > 0) {
    const rawDis = disallowed.trim();
    const isTypingFunc = /^(s|si|sin|c|co|cos|t|ta|tan|l|ln|lo|log|e|ex|exp|sq|sqr|sqrt)$/i.test(rawDis);
    return {
      fn: () => NaN,
      variableName: variable,
      expression: jsCode,
      originalInput: rawInput,
      displayFormula,
      latex,
      error: isTypingFunc ? 'Đang nhập hàm toán học...' : `Ký tự chưa hợp lệ: "${rawDis}"`,
    };
  }

  try {
    // Construct evaluator function safely with parameter 'x' or 't'
    const evalFn = new Function(variable, `"use strict"; try { return Number(${cleanEvalCode}); } catch(e) { return NaN; }`);

    // Test evaluation at sample values 0 and 1
    const valAt0 = evalFn(0);
    const valAt1 = evalFn(1);

    if (typeof valAt0 !== 'number' && typeof valAt1 !== 'number') {
      throw new Error('Biểu thức không trả về giá trị số hợp lệ.');
    }

    return {
      fn: (val: number) => {
        try {
          const res = evalFn(val);
          return typeof res === 'number' && !isNaN(res) && isFinite(res) ? res : NaN;
        } catch {
          return NaN;
        }
      },
      variableName: variable,
      expression: jsCode,
      originalInput: rawInput,
      displayFormula,
      latex,
      sampleTest: {
        at0: typeof valAt0 === 'number' && !isNaN(valAt0) && isFinite(valAt0) ? Number(valAt0.toFixed(3)) : null,
        at1: typeof valAt1 === 'number' && !isNaN(valAt1) && isFinite(valAt1) ? Number(valAt1.toFixed(3)) : null,
      },
    };
  } catch (err: any) {
    return {
      fn: () => NaN,
      variableName: variable,
      expression: jsCode,
      originalInput: rawInput,
      displayFormula,
      latex,
      error: `Lỗi công thức: ${err.message || 'Không thể tính toán'}`,
    };
  }
}
