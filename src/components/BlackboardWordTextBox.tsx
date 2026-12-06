import React, { useState, useRef, useEffect } from 'react';
import {
  Move,
  Type,
  Trash2,
  Check,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Plus,
  Minus,
  GripHorizontal,
  StickyNote,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { MathFormulaRenderer } from './MathFormulaRenderer';
import { speakText, stopAllSpeech } from '../utils/aiSpeechService';

export interface BlackboardTextBox {
  id: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  text: string;
  color: string;
  size: number;
  fontFamily?: 'sans' | 'serif' | 'mono' | 'handwriting' | 'calligraphy' | 'cursive' | 'primary' | 'tapviet' | 'luyenchu' | 'tieuhoc_chuan' | 'tieuhoc_oly';
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: 'left' | 'center' | 'right';
  bgColor?: string; // 'transparent' | 'dark' | 'white' | 'yellow' | 'cyan'
  borderColor?: string;
  borderStyle?: 'none' | 'dashed' | 'solid';
}

interface BlackboardWordTextBoxProps {
  textBox: BlackboardTextBox;
  isSelected: boolean;
  boardScrollX: number;
  boardScrollY: number;
  chalkPalette: Array<{ name?: string; label: string; value: string; isFluorescent?: boolean; desc?: string }>;
  onSelect: () => void;
  onChange: (updated: BlackboardTextBox) => void;
  onDelete: () => void;
  onDragStart?: (e: React.PointerEvent) => void;
}

export const BlackboardWordTextBox: React.FC<BlackboardWordTextBoxProps> = ({
  textBox,
  isSelected,
  boardScrollX,
  boardScrollY,
  chalkPalette,
  onSelect,
  onChange,
  onDelete,
}) => {
  const [isEditing, setIsEditing] = useState<boolean>(!textBox.text || textBox.text.trim() === '');
  const [showColorPicker, setShowColorPicker] = useState<boolean>(false);
  const [showBgPicker, setShowBgPicker] = useState<boolean>(false);
  const [showMathPresets, setShowMathPresets] = useState<boolean>(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);

  // Parse text into ordered segments of text lines and structured Bảng Biến Thiên / Bảng Xét Dấu
  const hasStructuredTable = /\[(BBT|BXD)\]/i.test(textBox.text || '');
  const plainLongestLineLen = Math.max(
    1,
    ...(textBox.text || '')
      .replace(/\[(BBT|BXD)\][\s\S]*?\[\/\1\]/gi, '')
      .split(/\r?\n/)
      .map((l) => l.trim().length)
  );

  // Default width and height
  const width =
    textBox.width ||
    Math.max(
      hasStructuredTable ? 520 : 220,
      plainLongestLineLen * (textBox.size * 0.55) + 48
    );
  const height = textBox.height || Math.max(70, textBox.size * 2 + 30);
  const fontFamily = textBox.fontFamily || 'sans';
  const align = textBox.align || 'left';
  const bgColor = textBox.bgColor || 'transparent';
  const borderStyle = textBox.borderStyle || (isSelected ? 'dashed' : 'none');

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isEditing]);

  // Quick font families mapping
  const getFontFamilyCss = () => {
    switch (fontFamily) {
      case 'tieuhoc_chuan':
        return '"Playwrite VN", "HP001 4 hàng normal", "HP001 4 hàng", "HP001", "UNI Tapviet", "Playpen Sans", cursive, sans-serif';
      case 'tieuhoc_oly':
        return '"Playwrite VN Guides", "Playwrite VN", "HP001 4 hàng 1 ô ly", "HP001 4 hàng", cursive, sans-serif';
      case 'tapviet':
        return '"Playwrite VN", "TapVietTieuHoc", "Playpen Sans", "Patrick Hand", "Mali", cursive, sans-serif';
      case 'luyenchu':
        return '"Charm", "Dancing Script", "Playwrite VN", cursive, sans-serif';
      case 'calligraphy':
        return '"Dancing Script", "Caveat", cursive, sans-serif';
      case 'cursive':
        return '"Marck Script", "Dancing Script", cursive, sans-serif';
      case 'primary':
        return '"Playpen Sans", "Mali", "Patrick Hand", cursive, sans-serif';
      case 'handwriting':
        return '"Caveat", "Patrick Hand", cursive, sans-serif';
      case 'serif':
        return '"Times New Roman", Times, "Be Vietnam Pro", serif';
      case 'mono':
        return 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      case 'sans':
      default:
        return '"Be Vietnam Pro", Inter, system-ui, sans-serif';
    }
  };

  // Background styling mapping
  const getBgStyle = () => {
    switch (bgColor) {
      case 'dark':
        return 'bg-slate-950/85 backdrop-blur-md shadow-2xl border-cyan-400/40';
      case 'white':
        return 'bg-white/95 text-slate-900 shadow-2xl border-slate-300';
      case 'yellow':
        return 'bg-amber-100/95 text-slate-900 shadow-2xl border-amber-300';
      case 'cyan':
        return 'bg-sky-100/95 text-slate-900 shadow-2xl border-sky-300';
      case 'transparent':
      default:
        return isSelected
          ? 'bg-slate-900/40 backdrop-blur-[2px] border-cyan-400/60'
          : 'bg-transparent border-transparent';
    }
  };

  // Dragging the whole text box
  const handleHeaderPointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch (_) {}

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const origX = textBox.x;
    const origY = textBox.y;

    const onPointerMove = (moveEv: PointerEvent) => {
      const dx = moveEv.clientX - startMouseX;
      const dy = moveEv.clientY - startMouseY;
      const newX = Math.round(origX + dx);
      const newY = Math.round(origY + dy);
      onChange({ ...textBox, x: newX, y: newY });
    };

    const onPointerUp = (upEv: PointerEvent) => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(upEv.pointerId);
      } catch (_) {}
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  // Resizing the text box via 8 handles
  const handleResizePointerDown = (e: React.PointerEvent, direction: string) => {
    e.stopPropagation();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch (_) {}

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const origX = textBox.x;
    const origY = textBox.y;
    const origW = width;
    const origH = height;

    const onPointerMove = (moveEv: PointerEvent) => {
      const dx = moveEv.clientX - startMouseX;
      const dy = moveEv.clientY - startMouseY;

      let newW = origW;
      let newH = origH;
      let newX = origX;
      let newY = origY;

      if (direction.includes('e')) {
        newW = Math.max(80, origW + dx);
      }
      if (direction.includes('s')) {
        newH = Math.max(40, origH + dy);
      }
      if (direction.includes('w')) {
        const potentialW = Math.max(80, origW - dx);
        newX = origX + (origW - potentialW);
        newW = potentialW;
      }
      if (direction.includes('n')) {
        const potentialH = Math.max(40, origH - dy);
        newY = origY + (origH - potentialH);
        newH = potentialH;
      }

      onChange({
        ...textBox,
        x: Math.round(newX),
        y: Math.round(newY),
        width: Math.round(newW),
        height: Math.round(newH),
      });
    };

    const onPointerUp = (upEv: PointerEvent) => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(upEv.pointerId);
      } catch (_) {}
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  // Quick Math / Science formula insert
  const insertMathFormula = (snippet: string, asNewLine = false) => {
    const prev = textBox.text || '';
    const sep = asNewLine ? '\n' : ' ';
    const updated = prev ? `${prev}${sep}${snippet}` : snippet;
    onChange({ ...textBox, text: updated });
    setIsEditing(true);
  };

  return (
    <div
      ref={boxRef}
      id={`word_textbox_${textBox.id}`}
      className="absolute select-none pointer-events-auto transition-shadow"
      style={{
        left: `${textBox.x - boardScrollX}px`,
        top: `${textBox.y - boardScrollY}px`,
        width: `${width}px`,
        minHeight: `${height}px`,
        zIndex: isSelected ? 45 : 20,
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        setIsEditing(true);
      }}
    >
      {/* 1. FLOATING WORD-STYLE FORMATTING TOOLBAR (WHEN SELECTED) */}
      {isSelected && (
        <div
          className="absolute -top-16 left-0 flex items-center gap-1 bg-slate-950/95 backdrop-blur-md px-2 py-1.5 rounded-2xl border-2 border-cyan-400/90 shadow-2xl text-white pointer-events-auto z-50 whitespace-nowrap"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {/* Header Drag Handle like Word Text Box */}
          <div
            onPointerDown={handleHeaderPointerDown}
            className="flex items-center gap-1 px-2 py-1 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 font-bold text-xs cursor-move"
            title="Kéo thanh này để di chuyển Hộp văn bản"
          >
            <Move className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Text Box</span>
          </div>

          <div className="h-4 w-px bg-white/20 mx-0.5" />

          {/* Font Family Selector */}
          <select
            value={fontFamily}
            onChange={(e) => onChange({ ...textBox, fontFamily: e.target.value as any })}
            className="bg-slate-800 text-white text-xs font-semibold px-2 py-1 rounded-lg border border-slate-700 outline-none focus:ring-1 focus:ring-cyan-400"
            title="Kiểu phông chữ (Chuẩn Word, Sách Giáo Khoa & Chữ Viết Tay Tuyệt Đẹp)"
          >
            <option value="tieuhoc_chuan">🌟 Chữ Mẫu Tiểu Học BGD (Playwrite VN / HP001 Lớp 1-5)</option>
            <option value="tieuhoc_oly">📐 Tập Viết Có Dòng Kẻ Ô Ly (Playwrite VN Guides)</option>
            <option value="luyenchu">✨ Vở Sạch Chữ Đẹp (Nét thanh nét đậm Charm - Mẫu Ảnh 3)</option>
            <option value="tapviet">📖 Tập Viết Nét Tròn (Playpen Sans / HP001)</option>
            <option value="calligraphy">✍️ Thư Pháp Mềm Mại (Dancing Script)</option>
            <option value="handwriting">📝 Bút Mài Giáo Viên (Caveat)</option>
            <option value="primary">🎒 Nét Phấn Học Trò (Playpen / Mali)</option>
            <option value="cursive">🖋️ Nét Cọ Nghệ Thuật (Marck Script)</option>
            <option value="sans">Phông Sans (Arial / Chuẩn)</option>
            <option value="serif">Phông Serif (Times New Roman / SGK)</option>
            <option value="mono">Phông Mono (Toán tin / Mã)</option>
          </select>

          {/* Font Size A- / A+ */}
          <div className="flex items-center bg-white/10 rounded-lg p-0.5">
            <button
              onClick={() => onChange({ ...textBox, size: Math.max(12, textBox.size - 4) })}
              className="p-1 hover:bg-white/20 rounded text-slate-300"
              title="Giảm cỡ chữ"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="text-[11px] font-mono font-bold px-1 text-amber-300">
              {textBox.size}px
            </span>
            <button
              onClick={() => onChange({ ...textBox, size: Math.min(96, textBox.size + 4) })}
              className="p-1 hover:bg-white/20 rounded text-slate-300"
              title="Tăng cỡ chữ"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          <div className="h-4 w-px bg-white/20 mx-0.5" />

          {/* Bold / Italic / Underline */}
          <button
            onClick={() => onChange({ ...textBox, bold: !textBox.bold })}
            className={`p-1.5 rounded-lg text-xs font-black transition-colors ${
              textBox.bold ? 'bg-cyan-500 text-slate-950 shadow' : 'hover:bg-white/10 text-slate-300'
            }`}
            title="In đậm (Bold)"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onChange({ ...textBox, italic: !textBox.italic })}
            className={`p-1.5 rounded-lg text-xs font-black transition-colors ${
              textBox.italic ? 'bg-cyan-500 text-slate-950 shadow' : 'hover:bg-white/10 text-slate-300'
            }`}
            title="In nghiêng (Italic)"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onChange({ ...textBox, underline: !textBox.underline })}
            className={`p-1.5 rounded-lg text-xs font-black transition-colors ${
              textBox.underline ? 'bg-cyan-500 text-slate-950 shadow' : 'hover:bg-white/10 text-slate-300'
            }`}
            title="Gạch chân (Underline)"
          >
            <Underline className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-white/20 mx-0.5" />

          {/* Alignment */}
          <button
            onClick={() => onChange({ ...textBox, align: 'left' })}
            className={`p-1.5 rounded-lg text-xs transition-colors ${
              align === 'left' ? 'bg-cyan-500 text-slate-950 shadow' : 'hover:bg-white/10 text-slate-300'
            }`}
            title="Căn trái"
          >
            <AlignLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onChange({ ...textBox, align: 'center' })}
            className={`p-1.5 rounded-lg text-xs transition-colors ${
              align === 'center' ? 'bg-cyan-500 text-slate-950 shadow' : 'hover:bg-white/10 text-slate-300'
            }`}
            title="Căn giữa"
          >
            <AlignCenter className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onChange({ ...textBox, align: 'right' })}
            className={`p-1.5 rounded-lg text-xs transition-colors ${
              align === 'right' ? 'bg-cyan-500 text-slate-950 shadow' : 'hover:bg-white/10 text-slate-300'
            }`}
            title="Căn phải"
          >
            <AlignRight className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-white/20 mx-0.5" />

          {/* Text Color Picker Toggle */}
          <div className="relative">
            <button
              onClick={() => setShowColorPicker(!showColorPicker)}
              className="p-1.5 rounded-lg hover:bg-white/10 flex items-center gap-1 text-xs"
              title="Màu chữ / Màu phấn"
            >
              <div
                className="w-3.5 h-3.5 rounded-full border border-white"
                style={{ backgroundColor: textBox.color }}
              />
            </button>
            {showColorPicker && (
              <div className="absolute top-10 left-0 bg-slate-900 border border-slate-700 p-2 rounded-xl shadow-2xl flex gap-1 z-50">
                {chalkPalette.map((cp) => (
                  <button
                    key={cp.value}
                    onClick={() => {
                      onChange({ ...textBox, color: cp.value });
                      setShowColorPicker(false);
                    }}
                    className={`w-5 h-5 rounded-full border transition-transform ${
                      textBox.color === cp.value ? 'scale-125 border-white ring-2 ring-cyan-400' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: cp.value }}
                    title={cp.label}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Background Note Style Toggle */}
          <div className="relative">
            <button
              onClick={() => setShowBgPicker(!showBgPicker)}
              className={`p-1.5 rounded-lg flex items-center gap-1 text-xs ${
                bgColor !== 'transparent' ? 'bg-amber-500/20 text-amber-300' : 'hover:bg-white/10 text-slate-300'
              }`}
              title="Kiểu nền / Giấy ghi chú"
            >
              <StickyNote className="w-3.5 h-3.5" />
            </button>
            {showBgPicker && (
              <div className="absolute top-10 left-0 bg-slate-900 border border-slate-700 p-2 rounded-xl shadow-2xl flex flex-col gap-1 text-xs text-white z-50 min-w-[130px]">
                <button
                  onClick={() => {
                    onChange({ ...textBox, bgColor: 'transparent' });
                    setShowBgPicker(false);
                  }}
                  className="px-2 py-1 text-left hover:bg-white/10 rounded"
                >
                  Không nền (Trong suốt)
                </button>
                <button
                  onClick={() => {
                    onChange({ ...textBox, bgColor: 'dark' });
                    setShowBgPicker(false);
                  }}
                  className="px-2 py-1 text-left hover:bg-white/10 rounded"
                >
                  Kính mờ bảng đen
                </button>
                <button
                  onClick={() => {
                    onChange({ ...textBox, bgColor: 'yellow', color: '#0f172a' });
                    setShowBgPicker(false);
                  }}
                  className="px-2 py-1 text-left hover:bg-amber-100/20 rounded text-amber-300 font-bold"
                >
                  Giấy nhớ vàng (Sticky)
                </button>
                <button
                  onClick={() => {
                    onChange({ ...textBox, bgColor: 'white', color: '#0f172a' });
                    setShowBgPicker(false);
                  }}
                  className="px-2 py-1 text-left hover:bg-white/20 rounded font-bold"
                >
                  Giấy trắng học sinh
                </button>
              </div>
            )}
          </div>

          {/* Math Formulas Helper */}
          <div className="relative">
            <button
              onClick={() => setShowMathPresets(!showMathPresets)}
              className="p-1.5 rounded-lg hover:bg-white/10 text-purple-300"
              title="Chèn công thức toán/hóa học chuẩn LaTeX"
            >
              <Sparkles className="w-3.5 h-3.5" />
            </button>
            {showMathPresets && (
              <div className="absolute top-10 right-0 bg-slate-900 border border-slate-700 p-2 rounded-xl shadow-2xl grid grid-cols-2 gap-1 text-xs text-white z-50 min-w-[230px]">
                <button
                  onClick={() => {
                    insertMathFormula('$\\frac{a}{b}$');
                    setShowMathPresets(false);
                  }}
                  className="px-2 py-1 bg-white/5 hover:bg-white/10 rounded font-mono text-left"
                >
                  Phân số \frac
                </button>
                <button
                  onClick={() => {
                    insertMathFormula('$\\sqrt{x}$');
                    setShowMathPresets(false);
                  }}
                  className="px-2 py-1 bg-white/5 hover:bg-white/10 rounded font-mono text-left"
                >
                  Căn \sqrt
                </button>
                <button
                  onClick={() => {
                    insertMathFormula('$\\left[ \\begin{array}{l} x = 0 \\\\ x = 1 \\end{array} \\right.$');
                    setShowMathPresets(false);
                  }}
                  className="px-2 py-1 bg-white/5 hover:bg-white/10 rounded font-mono text-left"
                >
                  Ngoặc "Hoặc" [
                </button>
                <button
                  onClick={() => {
                    insertMathFormula('$\\begin{cases} x = 0 \\\\ y = 1 \\end{cases}$');
                    setShowMathPresets(false);
                  }}
                  className="px-2 py-1 bg-white/5 hover:bg-white/10 rounded font-mono text-left"
                >
                  Hệ "Và" &#123;
                </button>
                <button
                  onClick={() => {
                    insertMathFormula('$\\int_{a}^{b} f(x)dx$');
                    setShowMathPresets(false);
                  }}
                  className="px-2 py-1 bg-white/5 hover:bg-white/10 rounded font-mono text-left"
                >
                  Tích phân \int
                </button>
                <button
                  onClick={() => {
                    insertMathFormula(
                      '[BBT]{"x":["-\\\\infty","0","1","+\\\\infty"],"yPrime":["+","0","-","0","+"],"yArrows":[{"start":"-\\\\infty","end":"2","dir":"up"},{"start":"2","end":"1","dir":"down"},{"start":"1","end":"+\\\\infty","dir":"up"}]}[/BBT]',
                      true
                    );
                    setShowMathPresets(false);
                  }}
                  className="px-2 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 rounded font-bold text-left"
                >
                  Bảng biến thiên
                </button>
              </div>
            )}
          </div>

          <div className="h-4 w-px bg-white/20 mx-0.5" />

          {/* Finish Editing button */}
          <button
            onClick={() => setIsEditing(false)}
            className="px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1 shadow"
            title="Xong / Xem kết quả trình bày"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Xong</span>
          </button>

          {/* AI TTS Read Button */}
          <button
            onClick={() => {
              const readable = (textBox.text || '')
                .replace(/\[BBT\][\s\S]*?\[\/BBT\]/gi, 'Bảng biến thiên.')
                .replace(/\[BXD\][\s\S]*?\[\/BXD\]/gi, 'Bảng xét dấu.')
                .trim();
              if (readable) speakText(readable);
            }}
            className="px-2 py-1 rounded-xl bg-indigo-500/20 hover:bg-indigo-600 text-indigo-300 hover:text-white transition-colors flex items-center gap-1 text-xs font-bold cursor-pointer"
            title="Đọc to nội dung văn bản này bằng AI"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Đọc AI</span>
          </button>

          {/* Delete Button */}
          <button
            onClick={onDelete}
            className="p-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white transition-colors"
            title="Xóa hộp văn bản này"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2. TEXT BOX CONTAINER WITH RESIZE HANDLERS */}
      <div
        className={`relative w-full h-full rounded-xl ${bgColor === 'transparent' ? 'p-1' : 'p-2.5'} transition-all ${getBgStyle()} ${
          isSelected ? 'ring-2 ring-cyan-400/80 shadow-2xl' : ''
        }`}
        style={{
          borderStyle: borderStyle as any,
          borderWidth: isSelected ? '2px' : borderStyle === 'none' ? '0px' : '1.5px',
        }}
      >
        {/* Top Header Grip for dragging - only occupies space when selected */}
        <div
          onPointerDown={handleHeaderPointerDown}
          className={`w-full py-0.5 px-1 items-center justify-between cursor-move rounded-md mb-1 transition-opacity ${
            isSelected ? 'flex opacity-100 bg-white/10' : 'hidden'
          }`}
          title="Kéo để di chuyển vị trí Hộp văn bản trên bảng"
        >
          <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-cyan-300 font-mono">
            <GripHorizontal className="w-3.5 h-3.5" />
            <span>Hộp văn bản Word</span>
          </div>
          <span className="text-[9px] text-slate-400 font-mono">Double click để gõ</span>
        </div>

        {/* Text Body: Either Live Editable Textarea OR Beautiful Multi-line + LaTeX + Variation Table View */}
        {isEditing ? (
          <textarea
            ref={textareaRef}
            value={textBox.text}
            onChange={(e) => onChange({ ...textBox, text: e.target.value })}
            onBlur={() => {
              if (textBox.text.trim()) {
                setIsEditing(false);
              }
            }}
            placeholder="Gõ văn bản, tiêu đề, công thức toán $x^2 + y^2 = r^2$..."
            className="w-full h-full min-h-[30px] bg-transparent resize-none outline-none leading-tight custom-scrollbar-none"
            style={{
              color: textBox.color,
              fontSize: `${textBox.size}px`,
              lineHeight: 1.24,
              fontFamily: getFontFamilyCss(),
              fontWeight: textBox.bold ? 700 : 400,
              fontStyle: textBox.italic ? 'italic' : 'normal',
              textDecoration: textBox.underline ? 'underline' : 'none',
              textAlign: align,
            }}
          />
        ) : (
          <div
            className={`w-full h-full min-h-[30px] break-words cursor-pointer leading-snug ${
              align === 'left'
                ? '[&_.katex-display]:text-left [&_.katex-display]:my-1'
                : align === 'right'
                ? '[&_.katex-display]:text-right [&_.katex-display]:my-1'
                : '[&_.katex-display]:my-1'
            }`}
            style={{
              color: textBox.color,
              fontSize: `${textBox.size}px`,
              lineHeight: 1.28,
              fontFamily: getFontFamilyCss(),
              fontWeight: textBox.bold ? 700 : 400,
              fontStyle: textBox.italic ? 'italic' : 'normal',
              textDecoration: textBox.underline ? 'underline' : 'none',
              textAlign: align,
            }}
            onClick={() => onSelect()}
            onDoubleClick={() => setIsEditing(true)}
          >
            <BlackboardRichContent
              text={textBox.text}
              baseFontSize={textBox.size}
              isLightPaper={bgColor === 'white' || bgColor === 'yellow' || bgColor === 'cyan'}
            />
          </div>
        )}

        {/* 3. EIGHT WORD-LIKE RESIZE HANDLES (VISIBLE WHEN SELECTED) */}
        {isSelected && (
          <>
            {/* Top-Left */}
            <div
              onPointerDown={(e) => handleResizePointerDown(e, 'nw')}
              className="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 bg-white border-2 border-cyan-500 rounded-xs shadow-md cursor-nwse-resize pointer-events-auto hover:scale-125 transition-transform"
              title="Kéo co giãn góc trên-trái"
            />
            {/* Top-Right */}
            <div
              onPointerDown={(e) => handleResizePointerDown(e, 'ne')}
              className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-white border-2 border-cyan-500 rounded-xs shadow-md cursor-nesw-resize pointer-events-auto hover:scale-125 transition-transform"
              title="Kéo co giãn góc trên-phải"
            />
            {/* Bottom-Left */}
            <div
              onPointerDown={(e) => handleResizePointerDown(e, 'sw')}
              className="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 bg-white border-2 border-cyan-500 rounded-xs shadow-md cursor-nesw-resize pointer-events-auto hover:scale-125 transition-transform"
              title="Kéo co giãn góc dưới-trái"
            />
            {/* Bottom-Right */}
            <div
              onPointerDown={(e) => handleResizePointerDown(e, 'se')}
              className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-white border-2 border-cyan-500 rounded-xs shadow-md cursor-nwse-resize pointer-events-auto hover:scale-125 transition-transform"
              title="Kéo co giãn góc dưới-phải"
            />
            {/* Top-Center */}
            <div
              onPointerDown={(e) => handleResizePointerDown(e, 'n')}
              className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 bg-white border-2 border-cyan-500 rounded-xs shadow-md cursor-ns-resize pointer-events-auto hover:scale-125 transition-transform"
              title="Kéo co giãn cạnh trên"
            />
            {/* Bottom-Center */}
            <div
              onPointerDown={(e) => handleResizePointerDown(e, 's')}
              className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 bg-white border-2 border-cyan-500 rounded-xs shadow-md cursor-ns-resize pointer-events-auto hover:scale-125 transition-transform"
              title="Kéo co giãn cạnh dưới"
            />
            {/* Left-Center */}
            <div
              onPointerDown={(e) => handleResizePointerDown(e, 'w')}
              className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-3.5 h-3.5 bg-white border-2 border-cyan-500 rounded-xs shadow-md cursor-ew-resize pointer-events-auto hover:scale-125 transition-transform"
              title="Kéo co giãn cạnh trái"
            />
            {/* Right-Center */}
            <div
              onPointerDown={(e) => handleResizePointerDown(e, 'e')}
              className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-3.5 h-3.5 bg-white border-2 border-cyan-500 rounded-xs shadow-md cursor-ew-resize pointer-events-auto hover:scale-125 transition-transform"
              title="Kéo co giãn cạnh phải"
            />
          </>
        )}
      </div>
    </div>
  );
};

interface BlackboardVariationData {
  x?: string[];
  yPrime?: string[];
  yArrows?: Array<{ start: string; end: string; dir: 'up' | 'down' }>;
}

interface BlackboardSignData {
  x?: string[];
  rows?: Array<{ label: string; signs: string[] }>;
}

function safeParseTableJson<T>(rawJson: string): T | null {
  try {
    return JSON.parse(rawJson) as T;
  } catch {
    try {
      const escaped = rawJson.replace(/\\(?!(?:["\\/bfnrtu]|\\))/g, '\\\\');
      return JSON.parse(escaped) as T;
    } catch {
      return null;
    }
  }
}

function normalizeSgkSigns(
  rawList: string[],
  xCount: number,
  fallbackDirs?: Array<{ dir?: string }>
): { roots: string[]; intervals: string[] } {
  const n = Math.max(2, xCount);
  const list = Array.isArray(rawList) ? rawList.map((s) => (s ?? '').toString().trim()) : [];
  const roots: string[] = [];
  const intervals: string[] = [];

  if (list.length === 2 * n - 3) {
    for (let i = 0; i < n - 1; i++) {
      intervals.push(list[i * 2] || (fallbackDirs?.[i]?.dir === 'up' ? '+' : '-'));
    }
    for (let i = 1; i < n - 1; i++) {
      roots.push(list[i * 2 - 1] || '0');
    }
  } else if (list.length >= 2 * n - 2) {
    for (let i = 0; i < n - 1; i++) {
      intervals.push(list[i * 2 + 1] || list[i * 2] || (fallbackDirs?.[i]?.dir === 'up' ? '+' : '-'));
    }
    for (let i = 1; i < n - 1; i++) {
      roots.push(list[i * 2] || '0');
    }
  } else {
    for (let i = 0; i < n - 1; i++) {
      intervals.push(list[i] || (fallbackDirs?.[i]?.dir === 'up' ? '+' : '-'));
    }
    for (let i = 1; i < n - 1; i++) {
      roots.push('0');
    }
  }
  return { roots, intervals };
}

function tryParseInlineBbtLine(line: string): { prefix?: string; data: BlackboardVariationData } | null {
  // Match fallback inline pattern like: "Bảng biến thiên: x | -∞ 0 1/3 +∞ y' | + 0 - 0 + y | ↗ ↘ ↗"
  const m = line.match(/^(?:(Bảng biến thiên\s*:?)\s*)?x\s*\|\s*([^\n]+?)\s+y'\s*\|\s*([^\n]+?)\s+y\s*\|\s*([^\n]+)$/i);
  if (!m) return null;

  const prefix = m[1]?.trim();
  const xTokens = m[2].trim().split(/\s+/).filter(Boolean);
  const yPrimeTokens = m[3].trim().split(/\s+/).filter(Boolean);
  const arrowTokens = m[4].trim().split(/\s+/).filter(Boolean);

  if (xTokens.length < 2) return null;
  const dirs: Array<'up' | 'down'> = arrowTokens
    .filter((t) => t === '↗' || t === '↘' || t === '↑' || t === '↓')
    .map((t) => (t === '↗' || t === '↑' ? 'up' : 'down'));

  const yArrows: Array<{ start: string; end: string; dir: 'up' | 'down' }> = [];
  for (let i = 0; i < xTokens.length - 1; i++) {
    const dir = dirs[i] || (yPrimeTokens[i * 2] === '-' ? 'down' : 'up');
    yArrows.push({
      start: i === 0 ? (dir === 'up' ? '-\\infty' : '+\\infty') : '',
      end: i === xTokens.length - 2 ? (dir === 'up' ? '+\\infty' : '-\\infty') : '',
      dir,
    });
  }

  return {
    prefix,
    data: {
      x: xTokens,
      yPrime: yPrimeTokens,
      yArrows,
    },
  };
}

const BlackboardVariationTable: React.FC<{
  data: BlackboardVariationData;
  baseFontSize: number;
  isLightPaper: boolean;
}> = ({ data, baseFontSize, isLightPaper }) => {
  const markerId = React.useId().replace(/:/g, '');
  const xVals = data.x && data.x.length >= 2 ? data.x : ['-\\infty', '0', '1', '+\\infty'];
  const n = Math.max(2, xVals.length);
  const padPct = 8;
  const getXPos = (i: number) => padPct + (i * (100 - 2 * padPct)) / (n - 1);

  const rawArrows =
    data.yArrows && data.yArrows.length > 0
      ? data.yArrows
      : Array.from({ length: n - 1 }).map((_, idx) => ({
          start: idx === 0 ? '-\\infty' : '',
          end: idx === n - 2 ? '+\\infty' : '',
          dir: (idx % 2 === 0 ? 'up' : 'down') as 'up' | 'down',
        }));

  const pointValues: Array<{ val: string; isHigh: boolean }> = [];
  for (let i = 0; i < n; i++) {
    if (i === 0) {
      const isHigh = rawArrows[0]?.dir === 'down';
      pointValues.push({ val: rawArrows[0]?.start || (isHigh ? '+\\infty' : '-\\infty'), isHigh });
    } else {
      const prevArr = rawArrows[i - 1];
      const isHigh = prevArr ? prevArr.dir === 'up' : false;
      const nextArr = rawArrows[i];
      const val = prevArr?.end || nextArr?.start || (isHigh ? '+\\infty' : '-\\infty');
      pointValues.push({ val, isHigh });
    }
  }

  const yPrimeList = data.yPrime || ['+', '0', '-', '0', '+'];
  const { roots: yPrimeRoots, intervals: yPrimeIntervals } = normalizeSgkSigns(yPrimeList, n, rawArrows);

  const tableFontPx = Math.max(15, Math.min(26, Math.round(baseFontSize * 0.72)));
  const borderCls = isLightPaper ? 'border-slate-900' : 'border-current/80';
  const cardBgCls = isLightPaper ? 'bg-white text-slate-900' : 'bg-slate-950/35 backdrop-blur-xs';

  return (
    <div
      className={`my-2 w-full min-w-[420px] max-w-[680px] border-2 ${borderCls} ${cardBgCls} rounded-md overflow-hidden select-none font-serif`}
      style={{ fontSize: `${tableFontPx}px` }}
    >
      {/* Hàng 1: x */}
      <div className={`flex border-b-[1.5px] ${borderCls}`}>
        <div className={`w-12 sm:w-14 shrink-0 flex items-center justify-center font-bold italic border-r-[1.5px] ${borderCls} py-2`}>
          <MathFormulaRenderer content="$x$" disableAutoEquivalenceBreak />
        </div>
        <div className="relative flex-1 min-h-[2.4em] flex items-center">
          {xVals.map((val, idx) => (
            <div
              key={idx}
              className="absolute -translate-x-1/2 font-semibold whitespace-nowrap px-1"
              style={{ left: `${getXPos(idx)}%` }}
            >
              <MathFormulaRenderer
                content={val.startsWith('$') ? val : `$${val}$`}
                disableAutoEquivalenceBreak
              />
            </div>
          ))}
        </div>
      </div>

      {/* Hàng 2: y' */}
      <div className={`flex border-b-[1.5px] ${borderCls}`}>
        <div className={`w-12 sm:w-14 shrink-0 flex items-center justify-center font-bold italic border-r-[1.5px] ${borderCls} py-2`}>
          <MathFormulaRenderer content="$y'$" disableAutoEquivalenceBreak />
        </div>
        <div className="relative flex-1 min-h-[2.4em] flex items-center">
          {xVals.map((_, idx) => {
            if (idx === 0 || idx === n - 1) return null;
            const rootSign = yPrimeRoots[idx - 1] || '0';
            const isAsymptote = rootSign === '||' || rootSign === '|';
            return (
              <div
                key={`root-${idx}`}
                className={`absolute -translate-x-1/2 font-bold ${
                  isAsymptote ? 'tracking-tighter font-mono' : ''
                }`}
                style={{ left: `${getXPos(idx)}%` }}
              >
                {isAsymptote ? '||' : rootSign}
              </div>
            );
          })}
          {Array.from({ length: n - 1 }).map((_, idx) => {
            const midLeft = (getXPos(idx) + getXPos(idx + 1)) / 2;
            const sign = (yPrimeIntervals[idx] || '+').trim();
            return (
              <div
                key={`sign-${idx}`}
                className="absolute -translate-x-1/2 font-bold text-[1.08em]"
                style={{ left: `${midLeft}%` }}
              >
                {sign}
              </div>
            );
          })}
        </div>
      </div>

      {/* Hàng 3: y + Mũi tên biến thiên */}
      <div className="flex">
        <div className={`w-12 sm:w-14 shrink-0 flex items-center justify-center font-bold italic border-r-[1.5px] ${borderCls}`}>
          <MathFormulaRenderer content="$y$" disableAutoEquivalenceBreak />
        </div>
        <div className="relative flex-1 h-28 sm:h-32 overflow-hidden">
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <defs>
              <marker
                id={`bbtArrow_${markerId}`}
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto"
              >
                <path d="M 0 1 L 9 5 L 0 9 z" fill="currentColor" />
              </marker>
            </defs>

            {xVals.map((_, idx) => {
              if (idx === 0 || idx === n - 1) return null;
              const rootSign = yPrimeRoots[idx - 1];
              if (rootSign === '||' || rootSign === '|') {
                const xP = getXPos(idx);
                return (
                  <g key={`asymp-${idx}`}>
                    <line x1={xP - 0.45} y1="0" x2={xP - 0.45} y2="100" stroke="currentColor" strokeWidth="0.7" />
                    <line x1={xP + 0.45} y1="0" x2={xP + 0.45} y2="100" stroke="currentColor" strokeWidth="0.7" />
                  </g>
                );
              }
              return null;
            })}

            {rawArrows.map((arr, idx) => {
              if (idx >= n - 1) return null;
              const x1 = getXPos(idx);
              const x2 = getXPos(idx + 1);
              const isUp = arr.dir === 'up';
              return (
                <line
                  key={`arr-${idx}`}
                  x1={x1 + 4}
                  y1={isUp ? 76 : 24}
                  x2={x2 - 4}
                  y2={isUp ? 24 : 76}
                  stroke="currentColor"
                  strokeWidth="1.25"
                  markerEnd={`url(#bbtArrow_${markerId})`}
                />
              );
            })}
          </svg>

          {pointValues.map((pt, idx) => {
            const xPos = getXPos(idx);
            const rootSign = idx > 0 && idx < n - 1 ? yPrimeRoots[idx - 1] : '';
            const isAsym = rootSign === '||' || rootSign === '|';
            if (isAsym && idx > 0 && idx < n - 1) {
              const prevArr = rawArrows[idx - 1];
              const nextArr = rawArrows[idx];
              return (
                <React.Fragment key={`val-${idx}`}>
                  {prevArr?.end && (
                    <div
                      className={`absolute font-semibold px-1 whitespace-nowrap z-10 ${
                        prevArr.dir === 'up' ? 'top-1.5' : 'bottom-1.5'
                      }`}
                      style={{ left: `${xPos - 2}%`, transform: 'translateX(-100%)' }}
                    >
                      <MathFormulaRenderer
                        content={prevArr.end.startsWith('$') ? prevArr.end : `$${prevArr.end}$`}
                        disableAutoEquivalenceBreak
                      />
                    </div>
                  )}
                  {nextArr?.start && (
                    <div
                      className={`absolute font-semibold px-1 whitespace-nowrap z-10 ${
                        nextArr.dir === 'down' ? 'top-1.5' : 'bottom-1.5'
                      }`}
                      style={{ left: `${xPos + 2}%` }}
                    >
                      <MathFormulaRenderer
                        content={nextArr.start.startsWith('$') ? nextArr.start : `$${nextArr.start}$`}
                        disableAutoEquivalenceBreak
                      />
                    </div>
                  )}
                </React.Fragment>
              );
            }
            if (!pt.val) return null;
            return (
              <div
                key={`val-${idx}`}
                className={`absolute -translate-x-1/2 font-semibold px-1 whitespace-nowrap z-10 ${
                  pt.isHigh ? 'top-1.5' : 'bottom-1.5'
                }`}
                style={{ left: `${xPos}%` }}
              >
                <MathFormulaRenderer
                  content={pt.val.startsWith('$') ? pt.val : `$${pt.val}$`}
                  disableAutoEquivalenceBreak
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const BlackboardSignTable: React.FC<{
  data: BlackboardSignData;
  baseFontSize: number;
  isLightPaper: boolean;
}> = ({ data, baseFontSize, isLightPaper }) => {
  const xVals = data.x && data.x.length >= 2 ? data.x : ['-\\infty', '-2', '3', '+\\infty'];
  const n = Math.max(2, xVals.length);
  const padPct = 8;
  const getXPos = (i: number) => padPct + (i * (100 - 2 * padPct)) / (n - 1);
  const rows = data.rows || [{ label: "f'(x)", signs: ['+', '0', '-', '0', '+'] }];

  const tableFontPx = Math.max(15, Math.min(26, Math.round(baseFontSize * 0.72)));
  const borderCls = isLightPaper ? 'border-slate-900' : 'border-current/80';
  const cardBgCls = isLightPaper ? 'bg-white text-slate-900' : 'bg-slate-950/35 backdrop-blur-xs';

  return (
    <div
      className={`my-2 w-full min-w-[380px] max-w-[680px] border-2 ${borderCls} ${cardBgCls} rounded-md overflow-hidden select-none font-serif`}
      style={{ fontSize: `${tableFontPx}px` }}
    >
      <div className={`flex border-b-[1.5px] ${borderCls}`}>
        <div className={`w-16 shrink-0 flex items-center justify-center font-bold italic border-r-[1.5px] ${borderCls} py-2`}>
          <MathFormulaRenderer content="$x$" disableAutoEquivalenceBreak />
        </div>
        <div className="relative flex-1 min-h-[2.3em] flex items-center">
          {xVals.map((val, idx) => (
            <div
              key={idx}
              className="absolute -translate-x-1/2 font-semibold whitespace-nowrap"
              style={{ left: `${getXPos(idx)}%` }}
            >
              <MathFormulaRenderer
                content={val.startsWith('$') ? val : `$${val}$`}
                disableAutoEquivalenceBreak
              />
            </div>
          ))}
        </div>
      </div>
      {rows.map((row, rIdx) => {
        const { roots, intervals } = normalizeSgkSigns(row.signs || [], n);
        return (
          <div key={rIdx} className={`flex border-b-[1.5px] last:border-b-0 ${borderCls}`}>
            <div className={`w-16 shrink-0 flex items-center justify-center font-bold italic border-r-[1.5px] ${borderCls} py-2 px-1`}>
              <MathFormulaRenderer
                content={row.label.includes('$') ? row.label : `$${row.label}$`}
                disableAutoEquivalenceBreak
              />
            </div>
            <div className="relative flex-1 min-h-[2.3em] flex items-center">
              {xVals.map((_, idx) => {
                if (idx === 0 || idx === n - 1) return null;
                const sym = roots[idx - 1] || '0';
                const isAsym = sym === '||' || sym === '|';
                return (
                  <div
                    key={`r-${idx}`}
                    className={`absolute -translate-x-1/2 font-bold ${isAsym ? 'font-mono tracking-tighter' : ''}`}
                    style={{ left: `${getXPos(idx)}%` }}
                  >
                    {isAsym ? '||' : sym}
                  </div>
                );
              })}
              {Array.from({ length: n - 1 }).map((_, idx) => {
                const midLeft = (getXPos(idx) + getXPos(idx + 1)) / 2;
                return (
                  <div
                    key={`s-${idx}`}
                    className="absolute -translate-x-1/2 font-bold text-[1.08em]"
                    style={{ left: `${midLeft}%` }}
                  >
                    {(intervals[idx] || '+').trim()}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const BlackboardRichContent: React.FC<{
  text: string;
  baseFontSize: number;
  isLightPaper: boolean;
}> = ({ text, baseFontSize, isLightPaper }) => {
  if (!text) return null;

  type Part =
    | { type: 'lines'; lines: string[] }
    | { type: 'bbt'; data: BlackboardVariationData }
    | { type: 'bxd'; data: BlackboardSignData };

  const parts: Part[] = [];
  const tagRegex = /\[(BBT|BXD)\]([\s\S]*?)\[\/\1\]/gi;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  const pushTextChunk = (chunk: string) => {
    const rawLines = chunk.split(/\r?\n/);
    let currentLineGroup: string[] = [];
    const flushLines = () => {
      if (currentLineGroup.length > 0) {
        parts.push({ type: 'lines', lines: currentLineGroup });
        currentLineGroup = [];
      }
    };

    for (const rawLine of rawLines) {
      const trimmed = rawLine.trim();
      if (!trimmed) {
        currentLineGroup.push('');
        continue;
      }
      const inlineBbt = tryParseInlineBbtLine(trimmed);
      if (inlineBbt) {
        if (inlineBbt.prefix) currentLineGroup.push(inlineBbt.prefix);
        flushLines();
        parts.push({ type: 'bbt', data: inlineBbt.data });
      } else {
        currentLineGroup.push(trimmed);
      }
    }
    flushLines();
  };

  while ((match = tagRegex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      pushTextChunk(text.slice(lastIdx, match.index));
    }
    const kind = match[1].toUpperCase();
    const payload = match[2].trim();
    if (kind === 'BBT') {
      const parsed = safeParseTableJson<BlackboardVariationData>(payload);
      if (parsed) {
        parts.push({ type: 'bbt', data: parsed });
      }
    } else if (kind === 'BXD') {
      const parsed = safeParseTableJson<BlackboardSignData>(payload);
      if (parsed) {
        parts.push({ type: 'bxd', data: parsed });
      }
    }
    lastIdx = match.index + match[0].length;
  }

  if (lastIdx < text.length) {
    pushTextChunk(text.slice(lastIdx));
  }

  return (
    <div className="flex flex-col gap-1.5">
      {parts.map((part, pIdx) => {
        if (part.type === 'bbt') {
          return (
            <BlackboardVariationTable
              key={`bbt-${pIdx}`}
              data={part.data}
              baseFontSize={baseFontSize}
              isLightPaper={isLightPaper}
            />
          );
        }
        if (part.type === 'bxd') {
          return (
            <BlackboardSignTable
              key={`bxd-${pIdx}`}
              data={part.data}
              baseFontSize={baseFontSize}
              isLightPaper={isLightPaper}
            />
          );
        }
        return part.lines.map((line, lIdx) =>
          line === '' ? (
            <div key={`empty-${pIdx}-${lIdx}`} className="h-[0.45em]" />
          ) : (
            <div key={`line-${pIdx}-${lIdx}`} className="leading-snug">
              <MathFormulaRenderer
                content={line}
                preserveLineBreaks
                disableAutoEquivalenceBreak
              />
            </div>
          )
        );
      })}
    </div>
  );
};

