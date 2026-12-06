import React, { useMemo } from 'react';
import { MathFormulaRenderer } from './MathFormulaRenderer';

interface HighlightedEnglishSubtitleProps {
  content: string;
  highlightTerms?: string[];
  darkSurface?: boolean;
  className?: string;
}

const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'of',
  'in',
  'on',
  'at',
  'to',
  'for',
  'with',
  'by',
  'from',
  'and',
  'or',
  'is',
  'are',
  'be',
  'two',
  'one',
  'three',
  'new',
  'key',
  'real',
  'value',
  'values',
  'find',
  'using',
]);

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildHighlightCandidates(rawTerms: string[]): string[] {
  const candidateSet = new Set<string>();
  for (const raw of rawTerms) {
    if (!raw) continue;
    const cleaned = raw
      .replace(/\[\[EN:([^\]]+)\]\]/gi, '$1')
      .replace(/\$[^$]*\$/g, ' ')
      .replace(/\([^)]*\)/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleaned) continue;

    if (cleaned.length >= 3 && !STOP_WORDS.has(cleaned.toLowerCase())) {
      candidateSet.add(cleaned);
    }

    // Also add meaningful constituent words (e.g., "Equation of a Plane" -> "Plane", "Equation")
    const words = cleaned.split(/[\s/,&-]+/).filter(Boolean);
    for (const w of words) {
      const lw = w.toLowerCase();
      if (lw.length >= 4 && !STOP_WORDS.has(lw) && /^[a-zA-Z-]+$/.test(w)) {
        candidateSet.add(w);
      }
    }
  }

  return Array.from(candidateSet).sort((a, b) => b.length - a.length);
}

/**
 * Renders an English subtitle while keeping KaTeX formulas intact and highlighting
 * target academic vocabulary terms (e.g., "plane", "normal vector") in color.
 */
export const HighlightedEnglishSubtitle: React.FC<HighlightedEnglishSubtitleProps> = ({
  content,
  highlightTerms = [],
  darkSurface = false,
  className = '',
}) => {
  const cleanContent = useMemo(
    () =>
      String(content || '')
        .replace(/\[\[EN:([^\]]+)\]\]/gi, '$1')
        .replace(/\s+/g, ' ')
        .trim(),
    [content]
  );

  const candidates = useMemo(
    () => buildHighlightCandidates(highlightTerms),
    [highlightTerms]
  );

  const highlightRegex = useMemo(() => {
    if (candidates.length === 0) return null;
    const pattern = candidates
      .map((term) => `${escapeRegex(term)}(?:s|es)?`)
      .join('|');
    try {
      return new RegExp(`(?<![a-zA-Z0-9])(${pattern})(?![a-zA-Z0-9])`, 'gi');
    } catch {
      return null;
    }
  }, [candidates]);

  if (!cleanContent) return null;

  // Split out KaTeX $$...$$ and $...$ segments so formulas never get altered
  const mathSplitRegex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+\$)/g;
  const segments = cleanContent.split(mathSplitRegex);

  const renderPlainWithHighlights = (text: string, segIdx: number) => {
    if (!highlightRegex || !text) {
      return <React.Fragment key={segIdx}>{text}</React.Fragment>;
    }
    const nodes: React.ReactNode[] = [];
    let lastIndex = 0;
    highlightRegex.lastIndex = 0;
    let match: RegExpExecArray | null;
    let matchIdx = 0;
    while ((match = highlightRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        nodes.push(text.slice(lastIndex, match.index));
      }
      nodes.push(
        <span
          key={`${segIdx}-hl-${matchIdx++}`}
          data-preserve-color="true"
          className={
            darkSurface
              ? 'font-extrabold text-amber-300 bg-amber-500/20 px-1 py-0.5 rounded-md'
              : 'font-extrabold text-emerald-700 bg-emerald-100/90 px-1 py-0.5 rounded-md'
          }
        >
          {match[0]}
        </span>
      );
      lastIndex = highlightRegex.lastIndex;
      if (match[0].length === 0) break;
    }
    if (lastIndex < text.length) {
      nodes.push(text.slice(lastIndex));
    }
    return <React.Fragment key={segIdx}>{nodes}</React.Fragment>;
  };

  return (
    <span className={className}>
      {segments.map((seg, idx) => {
        if (!seg) return null;
        if (
          (seg.startsWith('$$') && seg.endsWith('$$')) ||
          (seg.startsWith('$') && seg.endsWith('$'))
        ) {
          return <MathFormulaRenderer key={idx} content={seg} />;
        }
        return renderPlainWithHighlights(seg, idx);
      })}
    </span>
  );
};
