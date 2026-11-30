import React from 'react';
import { MathFormulaRenderer } from './MathFormulaRenderer';

interface BilingualMarkedTextProps {
  content: string;
  className?: string;
  breakOnEquivalence?: boolean;
  darkSurface?: boolean;
}

/**
 * Hiển thị nội dung bài giảng song ngữ có thể chứa thẻ [[EN:term]] (ở Mức 1)
 * - Tự động gỡ bỏ dấu [[EN:...]] và làm nổi bật nhẹ từ khóa Tiếng Anh gợi ý
 * - Bảo toàn tuyệt đối khoảng trắng trước/sau thẻ [[EN:...]] để không bị dính chữ (ví dụ "a Normal Vector")
 * - Giữ nguyên khả năng hiển thị công thức KaTeX qua MathFormulaRenderer
 */
export const BilingualMarkedText: React.FC<BilingualMarkedTextProps> = ({
  content,
  className = '',
  breakOnEquivalence = false,
  darkSurface = false,
}) => {
  if (!content) return null;
  const raw = String(content);

  if (!raw.includes('[[EN:')) {
    return (
      <MathFormulaRenderer
        content={raw}
        className={className}
        breakOnEquivalence={breakOnEquivalence}
      />
    );
  }

  // Split around [[EN:...]] tokens cleanly
  const parts: Array<{ isEn: boolean; text: string }> = [];
  const regex = /\[\[EN:([^\]]+)\]\]/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIdx) {
      parts.push({ isEn: false, text: raw.slice(lastIdx, match.index) });
    }
    parts.push({ isEn: true, text: match[1] });
    lastIdx = regex.lastIndex;
  }
  if (lastIdx < raw.length) {
    parts.push({ isEn: false, text: raw.slice(lastIdx) });
  }

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.isEn) {
          const prevPart = idx > 0 ? parts[idx - 1] : null;
          const nextPart = idx < parts.length - 1 ? parts[idx + 1] : null;
          const needsLeadingSpace =
            prevPart &&
            !prevPart.isEn &&
            prevPart.text.length > 0 &&
            !/\s$/.test(prevPart.text) &&
            !/^[\s.,;:!?()\[\]"'“”‘’/\\-]$/.test(prevPart.text.slice(-1));
          const needsTrailingSpace =
            nextPart &&
            !nextPart.isEn &&
            nextPart.text.length > 0 &&
            !/^\s/.test(nextPart.text) &&
            !/^[.,;:!?)\]}"'”’/\\-]/.test(nextPart.text[0]);

          return (
            <React.Fragment key={idx}>
              {needsLeadingSpace ? ' ' : null}
              <span
                className={`font-bold underline decoration-dotted underline-offset-4 ${
                  darkSurface
                    ? 'text-emerald-300 decoration-emerald-400/60'
                    : 'text-emerald-700 decoration-emerald-500/60'
                }`}
              >
                <MathFormulaRenderer content={part.text.trim()} />
              </span>
              {needsTrailingSpace ? ' ' : null}
            </React.Fragment>
          );
        }

        const hasLeadingWs = /^\s/.test(part.text);
        const hasTrailingWs = /\s$/.test(part.text);
        const trimmed = part.text.trim();

        if (!trimmed) {
          return <React.Fragment key={idx}> </React.Fragment>;
        }

        return (
          <React.Fragment key={idx}>
            {hasLeadingWs ? ' ' : null}
            <MathFormulaRenderer
              content={trimmed}
              breakOnEquivalence={breakOnEquivalence}
            />
            {hasTrailingWs ? ' ' : null}
          </React.Fragment>
        );
      })}
    </span>
  );
};
