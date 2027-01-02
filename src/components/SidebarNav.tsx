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

export interface SidebarNavProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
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
  isCasioActive = false,
  onOpenCasioCalculator,
  onOpenStepByStepSimulation,
  onOpenRandomPicker,
  onOpenGlossaryBank,
}) => {
  const groups: NavGroup[] = [
    {
      id: 'teaching',
      title: 'Giảng Dạy & Trực Quan',
      dotColor: 'bg-emerald-400',
      items: [
        {
          id: 'whiteboard',
          label: 'Bảng Xanh',
          desc: 'Bảng xanh sư phạm 75", viết vẽ, hình học, đồ thị',
          icon: <Sprout className="w-4 h-4 text-emerald-400 shrink-0" />,
          isActive: activeTab === 'whiteboard',
          accentBg: 'bg-emerald-600/90 text-white shadow-md shadow-emerald-900/40',
          accentBorder: 'border-emerald-400/80',
          onClick: () => onTabChange('whiteboard'),
        },
        ...(onOpenCasioCalculator
          ? [
              {
                id: 'casio',
                label: 'MTCT',
                desc: 'Máy tính cầm tay fx-580VN X (độc lập hoặc song song bảng)',
                icon: <Calculator className="w-4 h-4 text-sky-400 shrink-0" />,
                isActive: isCasioActive,
                accentBg: 'bg-sky-600/90 text-white shadow-md shadow-sky-900/40',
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
                icon: <Layers className="w-4 h-4 text-purple-400 shrink-0" />,
                isActive: false,
                accentBg: 'bg-purple-600/90 text-white',
                accentBorder: 'border-purple-400/80',
                onClick: onOpenStepByStepSimulation,
              },
            ]
          : []),
        {
          id: 'methods',
          label: 'Phương Pháp',
          desc: 'AI thiết kế phương pháp giải bài, ví dụ & luyện tập',
          icon: <Compass className="w-4 h-4 text-teal-400 shrink-0" />,
          isActive: activeTab === 'methods',
          accentBg: 'bg-teal-600/90 text-white shadow-md shadow-teal-900/40',
          accentBorder: 'border-teal-400/80',
          onClick: () => onTabChange('methods'),
        },
      ],
    },
    {
      id: 'assessment',
      title: 'Kiểm Tra & Tương Tác',
      dotColor: 'bg-amber-400',
      items: [
        {
          id: 'quiz',
          label: 'Tạo Đề',
          desc: 'Soạn đề AI, phòng thi QR/PIN, giao đề Online & xuất Word',
          icon: <CheckSquare className="w-4 h-4 text-orange-400 shrink-0" />,
          isActive: activeTab === 'quiz',
          accentBg: 'bg-orange-600/90 text-white shadow-md shadow-orange-900/40',
          accentBorder: 'border-orange-400/80',
          onClick: () => onTabChange('quiz'),
        },
        {
          id: 'games',
          label: 'Trò Chơi',
          desc: 'Ai là triệu phú, Đối kháng tri thức, Vòng quay, Mảnh ghép',
          icon: <Gamepad2 className="w-4 h-4 text-rose-400 shrink-0" />,
          isActive: activeTab === 'games',
          accentBg: 'bg-rose-600/90 text-white shadow-md shadow-rose-900/40',
          accentBorder: 'border-rose-400/80',
          onClick: () => onTabChange('games'),
        },
        {
          id: 'random-picker',
          label: 'Gọi Học Sinh',
          desc: '10 trò chơi vòng quay, Rubik 3D, sút Penalty gọi học sinh',
          icon: <Dices className="w-4 h-4 text-amber-400 shrink-0" />,
          isActive: false,
          accentBg: 'bg-amber-600/90 text-white',
          accentBorder: 'border-amber-400/80',
          onClick: onOpenRandomPicker,
        },
      ],
    },
    {
      id: 'bilingual',
      title: 'Song Ngữ (CLIL)',
      dotColor: 'bg-cyan-400',
      items: [
        {
          id: 'english_teaching',
          label: 'Dạy Tiếng Anh',
          desc: 'Bài giảng song ngữ 3 mức độ, Slide, Phiếu & Biểu mẫu 35',
          icon: <Languages className="w-4 h-4 text-cyan-400 shrink-0" />,
          isActive: activeTab === 'english_teaching',
          accentBg: 'bg-cyan-600/90 text-white shadow-md shadow-cyan-900/40',
          accentBorder: 'border-cyan-400/80',
          onClick: () => onTabChange('english_teaching'),
        },
        ...(onOpenGlossaryBank
          ? [
              {
                id: 'glossary',
                label: 'Ngân Hàng Từ',
                desc: '610 thuật ngữ Tiếng Anh chuyên ngành 8 môn kèm phát âm AI',
                icon: <BookOpen className="w-4 h-4 text-indigo-400 shrink-0" />,
                isActive: false,
                accentBg: 'bg-indigo-600/90 text-white',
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
      dotColor: 'bg-blue-400',
      items: [
        {
          id: 'gradebook',
          label: 'Lớp Học',
          desc: 'Sổ điểm điện tử HK1/HK2, chấm điểm miệng & điểm cộng thi đua',
          icon: <Users className="w-4 h-4 text-blue-400 shrink-0" />,
          isActive: activeTab === 'gradebook',
          accentBg: 'bg-blue-600/90 text-white shadow-md shadow-blue-900/40',
          accentBorder: 'border-blue-400/80',
          onClick: () => onTabChange('gradebook'),
        },
        {
          id: 'reader',
          label: 'Tài Liệu',
          desc: 'Đọc tài liệu gốc (PDF, Word, PPTX, Excel) & trích xuất AI',
          icon: <BookOpen className="w-4 h-4 text-sky-400 shrink-0" />,
          isActive: activeTab === 'reader',
          accentBg: 'bg-sky-600/90 text-white shadow-md shadow-sky-900/40',
          accentBorder: 'border-sky-400/80',
          onClick: () => onTabChange('reader'),
        },
        {
          id: 'documents',
          label: 'Lưu Trữ',
          desc: 'Kho lưu trữ bài giảng & đồng bộ Cloud đa thiết bị',
          icon: <FolderOpen className="w-4 h-4 text-amber-400 shrink-0" />,
          isActive: activeTab === 'documents',
          accentBg: 'bg-amber-600/90 text-white shadow-md shadow-amber-900/40',
          accentBorder: 'border-amber-400/80',
          onClick: () => onTabChange('documents'),
        },
        {
          id: 'embed',
          label: 'Nhúng Web',
          desc: 'YouTube, GeoGebra 3D, PhET, Google Earth & NotebookLM',
          icon: <Globe className="w-4 h-4 text-violet-400 shrink-0" />,
          isActive: activeTab === 'embed',
          accentBg: 'bg-violet-600/90 text-white shadow-md shadow-violet-900/40',
          accentBorder: 'border-violet-400/80',
          onClick: () => onTabChange('embed'),
        },
      ],
    },
  ];

  return (
    <aside
      aria-label="Menu điều hướng dọc theo chủ đề"
      className={`hidden md:flex flex-col shrink-0 h-full bg-slate-900 border-r border-slate-800 text-slate-200 transition-all duration-200 select-none z-30 ${
        collapsed ? 'w-[66px]' : 'w-[224px] xl:w-[236px]'
      }`}
    >
      {/* Danh sách nhóm chủ đề cuộn mượt */}
      <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden custom-scrollbar px-2 py-2.5 space-y-3">
        {groups.map((group, gIdx) => (
          <div key={group.id} className="space-y-1">
            {/* Tiêu đề nhóm chủ đề (hoặc đường kẻ mảnh khi thu gọn) */}
            {!collapsed ? (
              <div className="px-2.5 pt-1 pb-0.5 flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${group.dotColor} shrink-0`} />
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 truncate">
                  {group.title}
                </span>
              </div>
            ) : (
              gIdx > 0 && <div className="mx-2 my-1.5 border-t border-slate-800" />
            )}

            {/* Các mục trong nhóm */}
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <button
                  key={item.id}
                  id={`sidebar-btn-${item.id}`}
                  type="button"
                  onClick={item.onClick}
                  title={collapsed ? `${item.label} — ${item.desc}` : item.desc}
                  className={`w-full rounded-xl transition-all cursor-pointer active:scale-[0.98] flex items-center border ${
                    collapsed ? 'justify-center px-0 py-2.5' : 'justify-start gap-2.5 px-2.5 py-2'
                  } ${
                    item.isActive
                      ? `${item.accentBg} ${item.accentBorder} font-black`
                      : 'border-transparent text-slate-300 hover:text-white hover:bg-slate-800/90 font-semibold'
                  }`}
                >
                  <span
                    className={`flex items-center justify-center shrink-0 ${
                      item.isActive ? '[&>svg]:text-white' : ''
                    }`}
                  >
                    {item.icon}
                  </span>
                  {!collapsed && (
                    <span className="text-[12.5px] leading-tight truncate">{item.label}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Chân thanh menu dọc: Nút Thu gọn / Mở rộng */}
      <div className="p-2 border-t border-slate-800 shrink-0">
        <button
          type="button"
          onClick={onToggleCollapse}
          title={collapsed ? 'Mở rộng thanh menu dọc' : 'Thu gọn thành thanh biểu tượng'}
          className={`w-full py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 text-slate-300 hover:text-white text-xs font-bold flex items-center transition-all cursor-pointer active:scale-95 ${
            collapsed ? 'justify-center px-0' : 'justify-center gap-2 px-3'
          }`}
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4 text-emerald-400" />
          ) : (
            <>
              <PanelLeftClose className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="truncate">Thu gọn menu</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
};
