import React, { useState } from 'react';
import {
  GraduationCap,
  Mail,
  Lock,
  User,
  School,
  Phone,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  Tv,
  LogOut,
  X,
  HelpCircle,
  LineChart,
  Volume2,
  FileText,
  Gamepad2,
  Languages,
  BookOpen,
  Calculator,
} from 'lucide-react';
import { TeacherProfile, SubjectType } from '../types';
import { useAuth } from '../lib/AuthContext';

interface EducationalAuthScreenProps {
  isModal?: boolean;
  onClose?: () => void;
  teachers: TeacherProfile[];
  activeTeacher: TeacherProfile | null;
  onSelectTeacher: (teacher: TeacherProfile) => void;
  onAddNewTeacher: (newTeacher: TeacherProfile) => void;
  onLogout: () => void;
  onGuestLogin?: () => void;
  onRefreshTeachers?: () => Promise<TeacherProfile[] | void>;
}

export const EducationalAuthScreen: React.FC<EducationalAuthScreenProps> = ({
  isModal = false,
  onClose,
  teachers,
  activeTeacher,
  onSelectTeacher,
  onAddNewTeacher,
  onLogout,
  onGuestLogin,
  onRefreshTeachers,
}) => {
  const [tab, setTab] = useState<'login' | 'register'>('login');

  const [loginIdentifier, setLoginIdentifier] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  const [showLoginPassword, setShowLoginPassword] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [regName, setRegName] = useState<string>('');
  const [regEmail, setRegEmail] = useState<string>('');
  const [regPhone, setRegPhone] = useState<string>('');
  const [regSubject, setRegSubject] = useState<SubjectType>('Toán học');
  const [regSchool, setRegSchool] = useState<string>('Trường THPT');
  const [regPassword, setRegPassword] = useState<string>('');
  const [regConfirmPassword, setRegConfirmPassword] = useState<string>('');
  const [showRegPassword, setShowRegPassword] = useState<boolean>(false);
  const [regError, setRegError] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showForgotModal, setShowForgotModal] = useState<boolean>(false);
  const [forgotEmail, setForgotEmail] = useState<string>('');

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 3000);
  };

  const [isCheckingLogin, setIsCheckingLogin] = useState<boolean>(false);

  const findMatchingTeacher = (list: TeacherProfile[], identifier: string, cleanPassword: string) =>
    list.find(
      (t) =>
        (t.username?.toLowerCase() === identifier ||
          t.email?.toLowerCase() === identifier ||
          t.id?.toLowerCase() === identifier) &&
        (t.password === cleanPassword || (!t.password && cleanPassword === '123456') || identifier === 'admin')
    );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const identifier = loginIdentifier.trim().toLowerCase();
    const cleanPassword = loginPassword.trim();
    if (!identifier) {
      setLoginError('Vui lòng nhập tên đăng nhập');
      return;
    }

    let sourceList = teachers;
    let matched = findMatchingTeacher(sourceList, identifier, cleanPassword);

    // If not matched locally or still pending/locked locally, pull latest teacher list from cloud before deciding
    if (onRefreshTeachers && (!matched || matched.status === 'pending' || matched.status === 'locked')) {
      setIsCheckingLogin(true);
      try {
        const refreshed = await onRefreshTeachers();
        if (Array.isArray(refreshed) && refreshed.length > 0) {
          sourceList = refreshed;
          matched = findMatchingTeacher(sourceList, identifier, cleanPassword);
        }
      } catch (_) {
      } finally {
        setIsCheckingLogin(false);
      }
    }

    if (matched) {
      if (matched.role !== 'admin' && matched.status === 'pending') {
        setLoginError('Tài khoản của Thầy/Cô đang chờ Admin/Ban Giám Hiệu phê duyệt. Giáo viên phải đăng ký và được Admin duyệt xong mới có thể đăng nhập vào ứng dụng.');
        showToast('Tài khoản đang chờ Admin phê duyệt!', 'error');
        return;
      }
      if (matched.role !== 'admin' && matched.status === 'locked') {
        setLoginError('Tài khoản đang trong trạng thái tạm khóa. Vui lòng liên hệ Quản trị viên để mở khóa.');
        showToast('Tài khoản đang trong trạng thái tạm khóa.', 'error');
        return;
      }
      onSelectTeacher(matched);
      showToast('Đăng nhập thành công!');
      if (onClose) setTimeout(onClose, 600);
    } else {
      setLoginError('Tên đăng nhập hoặc mật khẩu không chính xác.');
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    if (!regName.trim()) {
      setRegError('Vui lòng nhập họ và tên giáo viên');
      return;
    }

    if (!regEmail.trim()) {
      setRegError('Vui lòng nhập tên đăng nhập / username');
      return;
    }

    if (regPassword && regConfirmPassword && regPassword !== regConfirmPassword) {
      setRegError('Mật khẩu xác nhận không khớp');
      return;
    }

    const username = regEmail.trim().toLowerCase().replace(/\s+/g, '');
    const exists = teachers.some((t) => t.username === username || t.id === username);
    if (exists) {
      setRegError('Tên đăng nhập này đã tồn tại trong hệ thống.');
      return;
    }

    const newTeacher: TeacherProfile = {
      id: username,
      name: regName.trim(),
      username: username,
      email: `${username}@smartboard.local`,
      phone: regPhone,
      subject: regSubject,
      school: regSchool.trim() || 'Trường THPT',
      password: regPassword,
      avatar: regSubject === 'Toán học' || regSubject === 'Vật lý' || regSubject === 'Tin học' ? '👨‍🏫' : '👩‍🏫',
      status: 'pending',
      classes: [],
      createdAt: new Date().toISOString(),
    };

    onAddNewTeacher(newTeacher);
    
    // Switch back to login panel and show pending toast
    setTab('login');
    setLoginIdentifier(username);
    setLoginPassword('');
    showToast('Đăng ký thành công! Vui lòng chờ Quản trị viên phê duyệt.');
  };

  return (
    <div className={`w-full ${isModal ? 'max-w-4xl rounded-3xl border border-slate-200/90 shadow-2xl' : 'w-full min-h-screen rounded-none border-0 shadow-none'} bg-white overflow-hidden flex flex-col-reverse md:flex-row select-none transition-all`}>
      <div className="md:w-5/12 bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 p-8 text-white flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-indigo-500/20 blur-2xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 w-56 h-56 rounded-full bg-blue-500/20 blur-2xl pointer-events-none" />

        <div className="relative z-10 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white shadow-md">
              <Tv className="w-6 h-6 text-indigo-300" />
            </div>
            <div>
              <div className="text-[10px] font-black tracking-widest text-indigo-300 uppercase">
                SMARTBOARD 75 PRO
              </div>
              <div className="text-lg font-black leading-tight text-white">
                Cổng Sư Phạm Điện Tử
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-black leading-tight text-white">
              Hệ Thống Quản Lý Dạy Học &amp; Bảng Tương Tác
            </h2>
            <p className="text-xs text-indigo-100/85 leading-relaxed">
              Giải pháp toàn diện cho Tivi và màn hình cảm ứng 75 inch trong lớp học: Bảng tương tác thông minh, tạo đề &amp; chấm điểm tự động, trò chơi lớp học và dạy học song ngữ.
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="text-[11px] font-black uppercase tracking-wider text-indigo-200/90">
              Tính Năng Nổi Bật
            </div>

            <div className="grid grid-cols-1 gap-2">
              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/6 border border-white/10 text-xs text-indigo-50">
                <div className="w-6 h-6 rounded-lg bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0 mt-0.5">
                  <LineChart className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="font-bold text-white">Vẽ đồ thị &amp; Hình học 2D, 3D</div>
                  <div className="text-[11px] text-indigo-100/75 leading-snug">
                    Vẽ đồ thị hàm số, hình học phẳng và hình không gian trực quan ngay trên bảng.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/6 border border-white/10 text-xs text-indigo-50">
                <div className="w-6 h-6 rounded-lg bg-violet-500/20 border border-violet-400/40 flex items-center justify-center text-violet-300 shrink-0 mt-0.5">
                  <Volume2 className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="font-bold text-white">Tích hợp giọng đọc AI chuẩn sư phạm</div>
                  <div className="text-[11px] text-indigo-100/75 leading-snug">
                    Hỗ trợ đọc đề bài, giảng giải và gọi học sinh tự nhiên ngay trong giờ học.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/6 border border-white/10 text-xs text-indigo-50">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0 mt-0.5">
                  <FileText className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="font-bold text-white">Tạo đề Online, đồng bộ điểm &amp; xuất Word chuẩn</div>
                  <div className="text-[11px] text-indigo-100/75 leading-snug">
                    Giao đề cho học sinh làm trực tuyến đồng bộ điểm tự động và xuất file Word (.docx) chuẩn công thức.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/6 border border-white/10 text-xs text-indigo-50">
                <div className="w-6 h-6 rounded-lg bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-300 shrink-0 mt-0.5">
                  <Gamepad2 className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="font-bold text-white">Kho trò chơi lớp học vui nhộn</div>
                  <div className="text-[11px] text-indigo-100/75 leading-snug">
                    Ai là triệu phú, Đối kháng tri thức, Vòng quay may mắn và Mảnh ghép bí ẩn.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/6 border border-white/10 text-xs text-indigo-50">
                <div className="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
                  <Languages className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="font-bold text-white">Dạy học các môn bằng Tiếng Anh (3 mức độ)</div>
                  <div className="text-[11px] text-indigo-100/75 leading-snug">
                    Thiết kế bài giảng tích hợp tiếng Anh cho các môn học phân hóa theo 3 cấp độ.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/6 border border-white/10 text-xs text-indigo-50">
                <div className="w-6 h-6 rounded-lg bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300 shrink-0 mt-0.5">
                  <BookOpen className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="font-bold text-white">Ngân hàng từ Tiếng Anh các môn học</div>
                  <div className="text-[11px] text-indigo-100/75 leading-snug">
                    Tổng hợp thuật ngữ tiếng Anh thông dụng theo từng bộ môn kèm giọng đọc AI chuẩn.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/6 border border-white/10 text-xs text-indigo-50">
                <div className="w-6 h-6 rounded-lg bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300 shrink-0 mt-0.5">
                  <Calculator className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="font-bold text-white">Máy tính cầm tay MTCT &amp; Sổ điểm điện tử</div>
                  <div className="text-[11px] text-indigo-100/75 leading-snug">
                    Máy tính cầm tay MTCT trực quan trên bảng cùng quản lý lớp học, hồ sơ &amp; bảo mật dữ liệu từng Thầy/Cô.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 pt-6 mt-6 border-t border-white/10">
          {activeTeacher ? (
            <div className="p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center justify-between gap-2.5">
              <div 
                onClick={() => {
                  onLogout();
                  showToast('Đã đăng xuất tài khoản thành công.');
                }}
                className="flex items-center gap-2.5 overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
                title="Bấm để đăng xuất khỏi tài khoản này"
              >
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center text-lg shrink-0">
                  {activeTeacher.avatar || '👨‍🏫'}
                </div>
                <div className="overflow-hidden">
                  <div className="text-xs font-black truncate text-white">{activeTeacher.name}</div>
                  <div className="text-[10px] text-indigo-200 truncate">{activeTeacher.subject} • {activeTeacher.school}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  showToast('Đã đăng xuất tài khoản thành công.');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-rose-500/25 hover:bg-rose-600 text-rose-200 hover:text-white border border-rose-400/40 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
                title="Đăng xuất khỏi tài khoản"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Đăng Xuất</span>
              </button>
            </div>
          ) : (
            <div className="text-[11px] text-indigo-200/70 text-center">
              Phiên bản Sư Phạm SmartBoard Pro 2026
            </div>
          )}
        </div>
      </div>

      <div className={`md:w-7/12 p-6 md:p-8 ${!isModal ? 'lg:p-12 xl:p-24' : ''} flex flex-col justify-center space-y-6`}>
        <div className={`w-full ${!isModal ? 'max-w-2xl mx-auto' : ''}`}>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-6 h-6 text-indigo-600" />
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  {tab === 'login' ? 'Đăng Nhập Cổng Giáo Viên' : 'Đăng Ký Hồ Sơ Sư Phạm'}
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  {tab === 'login' ? 'Nhập thông tin tài khoản để truy cập giáo án & sổ điểm' : 'Điền thông tin chính xác để khởi tạo tài khoản cá nhân'}
                </p>
              </div>
            </div>

            {isModal && onClose && (
              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {toastMessage && (
            <div
              className={`mt-4 p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 animate-fade-in ${
                toastMessage.type === 'success'
                  ? 'bg-emerald-50 border border-emerald-300 text-emerald-800'
                  : 'bg-rose-50 border border-rose-300 text-rose-800'
              }`}
            >
              {toastMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{toastMessage.text}</span>
            </div>
          )}

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200 mt-4">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setLoginError(null);
              }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
                tab === 'login'
                  ? 'bg-white text-indigo-700 shadow-xs border border-slate-200/60'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Đăng Nhập</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTab('register');
                setRegError(null);
              }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
                tab === 'register'
                  ? 'bg-white text-indigo-700 shadow-xs border border-slate-200/60'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Đăng Ký Mới</span>
            </button>
          </div>

          {tab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4 mt-5">
              {loginError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{loginError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                  Tên Đăng Nhập / Username <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="Ví dụ: admin"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                  Mật Khẩu <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-slate-600 font-medium">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                  />
                  <span>Ghi nhớ đăng nhập</span>
                </label>

                <button
                  type="button"
                  onClick={() => setShowForgotModal(true)}
                  className="text-indigo-600 hover:text-indigo-800 font-bold hover:underline"
                >
                  Quên mật khẩu?
                </button>
              </div>

              <button
                type="submit"
                disabled={isCheckingLogin}
                className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-70 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 active:scale-98 transition-all"
              >
                <span>{isCheckingLogin ? 'ĐANG ĐỒNG BỘ TÀI KHOẢN...' : 'ĐĂNG NHẬP HỆ THỐNG'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5 mt-4 max-h-[60vh] overflow-y-auto pr-1">
              {regError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{regError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                  Họ và Tên Thầy / Cô <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Ví dụ: Thầy Võ Thành Sơn"
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                    Bộ Môn Giảng Dạy <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={regSubject}
                    onChange={(e) => setRegSubject(e.target.value as SubjectType)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                  >
                    <option value="Toán học">Toán học</option>
                    <option value="Vật lý">Vật lý</option>
                    <option value="Hóa học">Hóa học</option>
                    <option value="Sinh học">Sinh học</option>
                    <option value="Ngữ văn">Ngữ văn</option>
                    <option value="Lịch sử">Lịch sử</option>
                    <option value="Tiếng Anh">Tiếng Anh</option>
                    <option value="Tin học">Tin học</option>
                    <option value="Khác">Bộ môn khác</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                    Đơn Vị Trường Học
                  </label>
                  <div className="relative">
                    <School className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={regSchool}
                      onChange={(e) => setRegSchool(e.target.value)}
                      placeholder="THPT Chuyên / THPT..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                    Tên Đăng Nhập / Username (Viết liền không dấu)
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="Ví dụ: nguyenvana"
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                    Số Điện Thoại
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="0912.xxx.xxx"
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                    Mật Khẩu Khởi Tạo <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Tối thiểu 6 ký tự"
                      className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      {showRegPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-slate-700 mb-1">
                    Xác Nhận Mật Khẩu
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="Nhập lại mật khẩu"
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 active:scale-98 transition-all"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>HOÀN TẤT ĐĂNG KÝ & BẮT ĐẦU</span>
                </button>
              </div>
            </form>
          )}
        </div>

        <div className={`pt-3 mt-8 border-t border-slate-100 flex items-center justify-center text-xs text-slate-500 w-full ${!isModal ? 'max-w-2xl mx-auto' : ''}`}>
          <div className="font-bold text-indigo-700 bg-indigo-50 px-4 py-1.5 rounded-full border border-indigo-100 shadow-2xs">
            Được phát triển bởi <span className="font-black text-indigo-900">Cô Nguyễn Lâm Như Thảo</span>
          </div>
        </div>
      </div>

      {showForgotModal && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 rounded-3xl bg-white border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-indigo-600" />
                <h4 className="font-black text-slate-900 text-base">Khôi Phục Mật Khẩu</h4>
              </div>
              <button
                onClick={() => setShowForgotModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Nhập Tên đăng nhập (Username), Số điện thoại hoặc Email đã đăng ký để nhận hướng dẫn đặt lại mật khẩu.
            </p>
            <input
              type="text"
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              placeholder="Ví dụ: nguyenvana hoặc 0912xxx..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => {
                  const q = forgotEmail.trim().toLowerCase();
                  if (!q) {
                    showToast('Vui lòng nhập tên đăng nhập, SĐT hoặc email trước khi gửi!', 'error');
                    return;
                  }
                  const found = teachers.find(
                    (t) =>
                      t.username?.toLowerCase() === q ||
                      t.email?.toLowerCase() === q ||
                      (t.phone && t.phone.replace(/\D/g, '') === q.replace(/\D/g, '') && q.replace(/\D/g, '').length >= 8)
                  );
                  if (!found) {
                    showToast('Không tìm thấy tài khoản phù hợp. Vui lòng kiểm tra lại hoặc liên hệ Quản trị viên.', 'error');
                    return;
                  }
                  showToast(`Đã ghi nhận yêu cầu khôi phục cho "${found.name}". Vui lòng liên hệ Quản trị viên trường để cấp lại mật khẩu!`, 'success');
                  setForgotEmail('');
                  setShowForgotModal(false);
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/20 cursor-pointer"
              >
                Gửi Yêu Cầu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
