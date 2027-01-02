export type AppThemeId = 'light-sky' | 'mint-edu' | 'warm-cream' | 'lavender-soft' | 'dark-pro';

export interface AppThemeConfig {
  id: AppThemeId;
  name: string;
  shortName: string;
  emoji: string;
  isDark: boolean;
  swatch: string;
  appBg: string;
  headerBg: string;
  headerText: string;
  headerControlBg: string;
  sidebarBg: string;
  sidebarText: string;
  sidebarHover: string;
  sidebarGroupTitle: string;
  sidebarDivider: string;
  mainBg: string;
}

export const APP_THEMES: Record<AppThemeId, AppThemeConfig> = {
  'light-sky': {
    id: 'light-sky',
    name: 'Sáng Hiện Đại',
    shortName: 'Sáng',
    emoji: '☀️',
    isDark: false,
    swatch: 'from-sky-400 to-indigo-500',
    appBg: 'bg-sky-50/40 text-slate-800',
    headerBg: 'bg-white/95 backdrop-blur-md border-slate-200/90',
    headerText: 'text-slate-800',
    headerControlBg: 'bg-slate-100 hover:bg-slate-200/80 border-slate-200 text-slate-700',
    sidebarBg: 'bg-white border-slate-200/90',
    sidebarText: 'text-slate-700',
    sidebarHover: 'hover:bg-sky-50 hover:text-sky-900',
    sidebarGroupTitle: 'text-slate-500',
    sidebarDivider: 'border-slate-200',
    mainBg: 'bg-sky-50/40',
  },
  'mint-edu': {
    id: 'mint-edu',
    name: 'Xanh Ngọc Sư Phạm',
    shortName: 'Xanh Ngọc',
    emoji: '🌿',
    isDark: false,
    swatch: 'from-emerald-400 to-teal-500',
    appBg: 'bg-emerald-50/40 text-slate-800',
    headerBg: 'bg-emerald-50/95 backdrop-blur-md border-emerald-200/90',
    headerText: 'text-emerald-950',
    headerControlBg: 'bg-white hover:bg-emerald-100/80 border-emerald-200 text-emerald-800',
    sidebarBg: 'bg-gradient-to-b from-emerald-50/90 to-white border-emerald-200/90',
    sidebarText: 'text-emerald-900',
    sidebarHover: 'hover:bg-emerald-100/70 hover:text-emerald-950',
    sidebarGroupTitle: 'text-emerald-700/80',
    sidebarDivider: 'border-emerald-200/80',
    mainBg: 'bg-emerald-50/35',
  },
  'warm-cream': {
    id: 'warm-cream',
    name: 'Kem Ấm Dịu Mắt',
    shortName: 'Kem Ấm',
    emoji: '🍑',
    isDark: false,
    swatch: 'from-amber-400 to-orange-400',
    appBg: 'bg-amber-50/35 text-slate-800',
    headerBg: 'bg-amber-50/95 backdrop-blur-md border-amber-200/90',
    headerText: 'text-amber-950',
    headerControlBg: 'bg-white hover:bg-amber-100/80 border-amber-200 text-amber-900',
    sidebarBg: 'bg-gradient-to-b from-amber-50/90 to-orange-50/40 border-amber-200/90',
    sidebarText: 'text-amber-950',
    sidebarHover: 'hover:bg-amber-100/80 hover:text-amber-950',
    sidebarGroupTitle: 'text-amber-800/75',
    sidebarDivider: 'border-amber-200/80',
    mainBg: 'bg-orange-50/30',
  },
  'lavender-soft': {
    id: 'lavender-soft',
    name: 'Oải Hương Thanh Lịch',
    shortName: 'Oải Hương',
    emoji: '💜',
    isDark: false,
    swatch: 'from-violet-400 to-fuchsia-500',
    appBg: 'bg-violet-50/35 text-slate-800',
    headerBg: 'bg-violet-50/95 backdrop-blur-md border-violet-200/90',
    headerText: 'text-violet-950',
    headerControlBg: 'bg-white hover:bg-violet-100/80 border-violet-200 text-violet-900',
    sidebarBg: 'bg-gradient-to-b from-violet-50/90 to-white border-violet-200/90',
    sidebarText: 'text-violet-950',
    sidebarHover: 'hover:bg-violet-100/75 hover:text-violet-950',
    sidebarGroupTitle: 'text-violet-700/80',
    sidebarDivider: 'border-violet-200/80',
    mainBg: 'bg-indigo-50/30',
  },
  'dark-pro': {
    id: 'dark-pro',
    name: 'Tối Dịu Mắt (Dark Pro)',
    shortName: 'Tối Pro',
    emoji: '🌙',
    isDark: true,
    swatch: 'from-slate-700 to-slate-900',
    appBg: 'bg-slate-950 text-slate-100',
    headerBg: 'bg-slate-900 border-slate-800',
    headerText: 'text-white',
    headerControlBg: 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200',
    sidebarBg: 'bg-slate-900 border-slate-800',
    sidebarText: 'text-slate-200',
    sidebarHover: 'hover:bg-slate-800/90 hover:text-white',
    sidebarGroupTitle: 'text-slate-400',
    sidebarDivider: 'border-slate-800',
    mainBg: 'bg-slate-950',
  },
};

export const APP_THEME_LIST: AppThemeConfig[] = [
  APP_THEMES['light-sky'],
  APP_THEMES['mint-edu'],
  APP_THEMES['warm-cream'],
  APP_THEMES['lavender-soft'],
  APP_THEMES['dark-pro'],
];

const THEME_STORAGE_KEY = 'smartboard_app_theme_v1';

export function loadSavedAppTheme(): AppThemeId {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as AppThemeId | null;
    if (saved && APP_THEMES[saved]) return saved;
  } catch {}
  return 'light-sky';
}

export function saveAppTheme(themeId: AppThemeId): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, themeId);
  } catch {}
}
