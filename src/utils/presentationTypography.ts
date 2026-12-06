export interface PresentationFontChoice {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  css: string;
}

export interface PresentationTextColorChoice {
  id: string;
  label: string;
  value: string; // empty string = theme default
  swatch: string;
}

export const PRESENTATION_FONT_CHOICES: PresentationFontChoice[] = [
  {
    id: 'default',
    label: 'Mặc định theo mẫu',
    shortLabel: 'Theo mẫu',
    description: 'Giữ font mặc định của giao diện trình chiếu',
    css: '',
  },
  {
    id: 'plus_jakarta',
    label: 'Plus Jakarta Sans',
    shortLabel: 'Jakarta',
    description: 'Hiện đại, sắc nét trên màn hình TV 75 inch',
    css: "'Plus Jakarta Sans', 'Be Vietnam Pro', sans-serif",
  },
  {
    id: 'lexend',
    label: 'Lexend (Dễ đọc xa)',
    shortLabel: 'Lexend',
    description: 'Khoảng chữ thoáng, cuối lớp nhìn rất rõ',
    css: "'Lexend', 'Be Vietnam Pro', sans-serif",
  },
  {
    id: 'be_vietnam',
    label: 'Be Vietnam Pro',
    shortLabel: 'Be Vietnam',
    description: 'Tròn nét chuẩn tiếng Việt & SGK',
    css: "'Be Vietnam Pro', sans-serif",
  },
  {
    id: 'montserrat',
    label: 'Montserrat',
    shortLabel: 'Montserrat',
    description: 'Tiêu đề mạnh mẽ, đậm chất sân khấu',
    css: "'Montserrat', 'Be Vietnam Pro', sans-serif",
  },
  {
    id: 'nunito',
    label: 'Nunito (Thân thiện)',
    shortLabel: 'Nunito',
    description: 'Nét chữ bo tròn nhẹ nhàng, dễ nhìn',
    css: "'Nunito', 'Be Vietnam Pro', sans-serif",
  },
  {
    id: 'lora',
    label: 'Lora Serif (Có chân)',
    shortLabel: 'Lora Serif',
    description: 'Trang trọng, phù hợp văn bản & phân tích',
    css: "'Lora', Georgia, serif",
  },
  {
    id: 'times',
    label: 'Times New Roman',
    shortLabel: 'Times',
    description: 'Font chuẩn văn bản hành chính & đề thi',
    css: "'Times New Roman', Times, serif",
  },
  {
    id: 'handwriting',
    label: 'Chữ viết tay phấn bảng',
    shortLabel: 'Viết tay',
    description: 'Mô phỏng nét chữ giáo viên viết bảng',
    css: "'Playpen Sans', 'Patrick Hand', cursive, sans-serif",
  },
];

export const PRESENTATION_TEXT_COLOR_CHOICES: PresentationTextColorChoice[] = [
  { id: 'default', label: 'Mặc định theo mẫu', value: '', swatch: 'linear-gradient(135deg, #0f172a 50%, #f8fafc 50%)' },
  { id: 'ink_black', label: 'Đen mực đậm', value: '#0f172a', swatch: '#0f172a' },
  { id: 'pure_white', label: 'Trắng tinh', value: '#ffffff', swatch: '#ffffff' },
  { id: 'chalk_yellow', label: 'Vàng phấn', value: '#fde047', swatch: '#fde047' },
  { id: 'emerald_mint', label: 'Xanh ngọc', value: '#34d399', swatch: '#34d399' },
  { id: 'sky_blue', label: 'Xanh dương sáng', value: '#38bdf8', swatch: '#38bdf8' },
  { id: 'royal_blue', label: 'Xanh dương đậm', value: '#1d4ed8', swatch: '#1d4ed8' },
  { id: 'coral_rose', label: 'Hồng san hô', value: '#fb7185', swatch: '#fb7185' },
  { id: 'crimson_red', label: 'Đỏ nổi bật', value: '#dc2626', swatch: '#dc2626' },
  { id: 'amber_orange', label: 'Cam rực', value: '#f97316', swatch: '#f97316' },
  { id: 'deep_purple', label: 'Tím đậm', value: '#7c3aed', swatch: '#7c3aed' },
];

export function resolveFontCssById(fontId?: string): string {
  if (!fontId || fontId === 'default' || fontId === 'theme_default') return '';
  return PRESENTATION_FONT_CHOICES.find((f) => f.id === fontId)?.css || '';
}

export function getSavedStringPref(key: string, fallback: string): string {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveStringPref(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {}
}
