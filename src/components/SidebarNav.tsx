import React from 'react';
import {
  Sprout,
  Calculator,
  Layers,
  Compass,
  CheckSquare,
  Gamepad2,
  Dices,
  Languages,
  BookOpen,
  Users,
  FolderOpen,
  Globe,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { ActiveTab } from './HeaderBar';
import { AppThemeId, APP_THEMES } from '../utils/appTheme';

export interface SidebarNavProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  appTheme?: AppThemeId;
  isCasioActive?: boolean;
  onOpenCasioCalculator?: () => void;
  onOpenStepByStepSimulation?: () => void;
  onOpenRandomPicker: () => void;
  onOpenGlossaryBank?: () => void;
}

interface NavItem {
  id: string;
  label: string;
  desc: string;
  icon: React.ReactNode;
  iconBgLight: string;
  iconBgDark: string;
  isActive: boolean;
  accentBg: string;
  accentBorder: string;
  onClick: () => void;
}

interface NavGroup {
  id: string;
  title: string;
  dotColor: string;
  items: NavItem[];
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeTab,
  onTabChange,
  collapsed,
  onToggleCollapse,
  appTheme = 'light-sky',
  isCasioActive = false,
  onOpenCasioCalculator,
  onOpenStepByStepSimulation,
  onOpenRandomPicker,
  onOpenGlossaryBank,
}) => {
  const theme = APP_THEMES[appTheme] || APP_THEMES['light-sky'];
  const isDark = theme.isDark;

  const groups: NavGroup[] = [
    {
      id: 'teaching',
      title: 'Giảng Dạy & Trực Quan',
      dotColor: 'bg-emerald-500',
      items: [
        {
          id: 'whiteboard',
          label: 'Bảng Xanh',
          desc: 'Bảng xanh sư phạm 75", viết vẽ, hình học, đồ thị',
          icon: <Sprout className="w-4 h-4 text-emerald-600 shrink-0" />,
          iconBgLight: 'bg-emerald-100/90 text-emerald-700',
          iconBgDark: 'bg-emerald-500/20 text-emerald-400',
          isActive: activeTab === 'whiteboard',
          accentBg: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/25',
          accentBorder: 'border-emerald-400/80',
          onClick: () => onTabChange('whiteboard'),
        },
        ...(onOpenCasioCalculator
          ? [
              {
                id: 'casio',
                label: 'MTCT',
                desc: 'Máy tính cầm tay fx-580VN X (độc lập hoặc song song bảng)',
                icon: <Calculator className="w-4 h-4 text-sky-600 shrink-0" />,
                iconBgLight: 'bg-sky-100/90 text-sky-700',
                iconBgDark: 'bg-sky-500/20 text-sky-400',
                isActive: isCasioActive,
                accentBg: 'bg-gradient-to-r from-sky-600 to-blue-600 text-white shadow-md shadow-sky-600/25',
                accentBorder: 'border-sky-400/80',
                onClick: onOpenCasioCalculator,
              },
            ]
          : []),
        ...(onOpenStepByStepSimulation
          ? [
              {
                id: 'simulation',
                label: 'Dựng Hình & TN Ảo',
                desc: 'Dựng hình 3D từng bước & thí nghiệm ảo Lý, Hóa, Sinh',
                icon: <Layers className="w-4 h-4 text-purple-600 shrink-0" />,
                iconBgLight: 'bg-purple-100/90 text-purple-700',
                iconBgDark: 'bg-purple-500/20 text-purple-400',
                isActive: false,
                accentBg: 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white',
                accentBorder: 'border-purple-400/80',
                onClick: onOpenStepByStepSimulation,
              },
            ]
          : []),
        {
          id: 'methods',
          label: 'Phương Pháp',
          desc: 'AI thiết kế phương pháp giải bài, ví dụ & luyện tập',
          icon: <Compass className="w-4 h-4 text-teal-600 shrink-0" />,
          iconBgLight: 'bg-teal-100/90 text-teal-700',
          iconBgDark: 'bg-teal-500/20 text-teal-400',
          isActive: activeTab === 'methods',
          accentBg: 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-md shadow-teal-600/25',
          accentBorder: 'border-teal-400/80',
          onClick: () => onTabChange('methods'),
        },
      ],
    },
    {
      id: 'assessment',
      title: 'Kiểm Tra & Tương Tác',
      dotColor: 'bg-orange-500',
      items: [
        {
          id: 'quiz',
          label: 'Tạo Đề',
          desc: 'Soạn đề AI, phòng thi QR/PIN, giao đề Online & xuất Word',
          icon: <CheckSquare className="w-4 h-4 text-orange-600 shrink-0" />,
          iconBgLight: 'bg-orange-100/90 text-orange-700',
          iconBgDark: 'bg-orange-500/20 text-orange-400',
          isActive: activeTab === 'quiz',
          accentBg: 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25',
          accentBorder: 'border-orange-300',
          onClick: () => onTabChange('quiz'),
        },
        {
          id: 'games',
          label: 'Trò Chơi',
          desc: 'Ai là triệu phú, Đối kháng tri thức, Vòng quay, Mảnh ghép',
          icon: <Gamepad2 className="w-4 h-4 text-rose-600 shrink-0" />,
          iconBgLight: 'bg-rose-100/90 text-rose-700',
          iconBgDark: 'bg-rose-500/20 text-rose-400',
          isActive: activeTab === 'games',
          accentBg: 'bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/25',
          accentBorder: 'border-rose-300',
          onClick: () => onTabChange('games'),
        },
        {
          id: 'random-picker',
          label: 'Gọi Học Sinh',
          desc: '10 trò chơi vòng quay, Rubik 3D, sút Penalty gọi học sinh',
          icon: <Dices className="w-4 h-4 text-amber-600 shrink-0" />,
          iconBgLight: 'bg-amber-100/90 text-amber-700',
          iconBgDark: 'bg-amber-500/20 text-amber-400',
          isActive: false,
          accentBg: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white',
          accentBorder: 'border-amber-300',
          onClick: onOpenRandomPicker,
        },
      ],
    },
    {
      id: 'bilingual',
      title: 'Song Ngữ (CLIL)',
      dotColor: 'bg-cyan-500',
      items: [
        {
          id: 'english_teaching',
          label: 'Dạy Tiếng Anh',
          desc: 'Bài giảng song ngữ 3 mức độ, Slide, Phiếu & Biểu mẫu 35',
          icon: <Languages className="w-4 h-4 text-cyan-600 shrink-0" />,
          iconBgLight: 'bg-cyan-100/90 text-cyan-700',
          iconBgDark: 'bg-cyan-500/20 text-cyan-400',
          isActive: activeTab === 'english_teaching',
          accentBg: 'bg-gradient-to-r from-cyan-600 to-sky-600 text-white shadow-md shadow-cyan-600/25',
          accentBorder: 'border-cyan-400/80',
          onClick: () => onTabChange('english_teaching'),
        },
        ...(onOpenGlossaryBank
          ? [
              {
                id: 'glossary',
                label: 'Ngân Hàng Từ',
                desc: '610 thuật ngữ Tiếng Anh chuyên ngành 8 môn kèm phát âm AI',
                icon: <BookOpen className="w-4 h-4 text-indigo-600 shrink-0" />,
                iconBgLight: 'bg-indigo-100/90 text-indigo-700',
                iconBgDark: 'bg-indigo-500/20 text-indigo-400',
                isActive: false,
                accentBg: 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white',
                accentBorder: 'border-indigo-400/80',
                onClick: onOpenGlossaryBank,
              },
            ]
          : []),
      ],
    },
    {
      id: 'management',
      title: 'Quản Lý & Học Liệu',
      dotColor: 'bg-blue-500',
      items: [
        {
          id: 'gradebook',
          label: 'Lớp Học',
          desc: 'Sổ điểm điện tử HK1/HK2, chấm điểm miệng & điểm cộng thi đua',
          icon: <Users className="w-4 h-4 text-blue-600 shrink-0" />,
          iconBgLight: 'bg-blue-100/90 text-blue-700',
          iconBgDark: 'bg-blue-500/20 text-blue-400',
          isActive: activeTab === 'gradebook',
          accentBg: 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/25',
          accentBorder: 'border-blue-400/80',
          onClick: () => onTabChange('gradebook'),
        },
        {
          id: 'reader',
          label: 'Tài Liệu',
          desc: 'Đọc tài liệu gốc (PDF, Word, PPTX, Excel) & trích xuất AI',
          icon: <BookOpen className="w-4 h-4 text-sky-600 shrink-0" />,
          iconBgLight: 'bg-sky-100/90 text-sky-700',
          iconBgDark: 'bg-sky-500/20 text-sky-400',
          isActive: activeTab === 'reader',
          accentBg: 'bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-md shadow-sky-600/25',
          accentBorder: 'border-sky-400/80',
          onClick: () => onTabChange('reader'),
        },
        {
          id: 'documents',
          label: 'Lưu Trữ',
          desc: 'Kho lưu trữ riêng từng giáo viên & đồng bộ Cloud đa thiết bị',
          icon: <FolderOpen className="w-4 h-4 text-amber-600 shrink-0" />,
          iconBgLight: 'bg-amber-100/90 text-amber-700',
          iconBgDark: 'bg-amber-500/20 text-amber-400',
          isActive: activeTab === 'documents',
          accentBg: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25',
          accentBorder: 'border-amber-300',
          onClick: () => onTabChange('documents'),
        },
        {
          id: 'embed',
          label: 'Nhúng Web',
          desc: 'YouTube, GeoGebra 3D, PhET, Google Earth & NotebookLM',
          icon: <Globe className="w-4 h-4 text-violet-600 shrink-0" />,
          iconBgLight: 'bg-violet-100/90 text-violet-700',
          iconBgDark: 'bg-violet-500/20 text-violet-400',
          isActive: activeTab === 'embed',
          accentBg: 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-violet-600/25',
          accentBorder: 'border-violet-400/80',
          onClick: () => onTabChange('embed'),
        },
      ],
    },
  ];

  return (
    <aside
      aria-label="Menu điều hướng dọc theo chủ đề"
      className={`hidden md:flex flex-col shrink-0 h-full border-r transition-all duration-200 select-none z-30 shadow-xs ${
        theme.sidebarBg
      } ${theme.sidebarText} ${collapsed ? 'w-[68px]' : 'w-[240px]'}`}
    >
      {/* Danh sách nhóm chủ đề cuộn mượt */}
      <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden custom-scrollbar px-2.5 py-2.5 space-y-3">
        {groups.map((group, gIdx) => (
          <div key={group.id} className="space-y-1">
            {!collapsed ? (
              <div className="px-2 pt-1 pb-0.5 flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${group.dotColor} shrink-0`} />
                <span className={`text-[10.5px] font-black uppercase tracking-wide whitespace-nowrap ${theme.sidebarGroupTitle}`}>
                  {group.title}
                </span>
              </div>
            ) : (
              gIdx > 0 && <div className={`mx-2 my-1.5 border-t ${theme.sidebarDivider}`} />
            )}

            <div className="space-y-1">
              {group.items.map((item) => (
                <button
                  key={item.id}
                  id={`sidebar-btn-${item.id}`}
                  type="button"
                  onClick={item.onClick}
                  title={collapsed ? `${item.label} — ${item.desc}` : item.desc}
                  className={`w-full rounded-xl transition-all cursor-pointer active:scale-[0.98] flex items-center border ${
                    collapsed ? 'justify-center px-0 py-2' : 'justify-start gap-2.5 px-2.5 py-2'
                  } ${
                    item.isActive
                      ? `${item.accentBg} ${item.accentBorder} font-black`
                      : `border-transparent ${theme.sidebarText} ${theme.sidebarHover} font-bold`
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      item.isActive
                        ? 'bg-white/20 [&>svg]:text-white'
                        : isDark
                        ? `${item.iconBgDark} [&>svg]:text-current`
                        : `${item.iconBgLight} [&>svg]:text-current`
                    }`}
                  >
                    {item.icon}
                  </span>
                  {!collapsed && (
                    <span className="text-[13px] leading-tight truncate">{item.label}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Chân thanh menu dọc: Nút Thu gọn / Mở rộng */}
      <div className={`p-2 border-t shrink-0 ${theme.sidebarDivider}`}>
        <button
          type="button"
          onClick={onToggleCollapse}
          title={collapsed ? 'Mở rộng thanh menu dọc' : 'Thu gọn thành thanh biểu tượng'}
          className={`w-full py-2 rounded-xl border text-xs font-bold flex items-center transition-all cursor-pointer active:scale-95 ${
            theme.headerControlBg
          } ${collapsed ? 'justify-center px-0' : 'justify-center gap-2 px-3'}`}
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4 text-emerald-500" />
          ) : (
            <>
              <PanelLeftClose className="w-4 h-4 text-emerald-500 shrink-0" />
              <span className="truncate">Thu gọn menu</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
};
